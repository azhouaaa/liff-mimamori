import { fetchFromSupabase } from '../clients/supabase';
import { buildDeliveryPayload, sendAndRecordDelivery } from './message-delivery-service';
import type { Env } from '../types/env';

interface FollowRelationshipRow {
  daily_check_time: string;
  id: string;
  target_user:
    | {
        display_name: string;
        line_user_id: string;
      }
    | null;
}

interface CheckInJobRow {
  follow_relationship_id: string;
  id: string;
  scheduled_at: string;
  source: string;
}

const DAILY_JOB_WINDOW_MINUTES = 10;
const FORCED_DAILY_JOB_SOURCE = 'daily_force';
const STANDARD_DAILY_JOB_SOURCE = 'daily';

const getTodayDateKey = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDailyTimeToToday = (dailyCheckTime: string): Date => {
  const [hour = '20', minute = '00'] = dailyCheckTime.split(':');
  const now = new Date();
  const date = new Date(now);
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date;
};

const minutesBetween = (target: Date, base: Date): number =>
  Math.abs(Math.floor((target.getTime() - base.getTime()) / (1000 * 60)));

export const runDailyCheckInJob = async (
  env: Env,
  options?: {
    force?: boolean;
  },
) => {
  const relationships = await fetchFromSupabase<FollowRelationshipRow[]>(
    env,
    'follow_relationships?status=eq.active&select=id,daily_check_time,target_user:users!follow_relationships_target_user_id_fkey(display_name,line_user_id)',
  );

  if (relationships.length === 0) {
    return {
      createdCount: 0,
      eligibleCount: 0,
      skippedCount: 0,
    };
  }

  const todayDateKey = getTodayDateKey();
  const force = options?.force === true;
  const existingJobs = force
    ? []
    : await fetchFromSupabase<CheckInJobRow[]>(
        env,
        `check_in_jobs?scheduled_at=gte.${todayDateKey}T00:00:00&scheduled_at=lt.${todayDateKey}T23:59:59.999&source=eq.${STANDARD_DAILY_JOB_SOURCE}&select=id,follow_relationship_id,scheduled_at,source`,
      );

  const existingRelationshipIds = new Set(existingJobs.map((job) => job.follow_relationship_id));
  const now = new Date();

  let eligibleCount = 0;
  let createdCount = 0;

  for (const relationship of relationships) {
    const scheduledToday = parseDailyTimeToToday(relationship.daily_check_time);

    if (!force && minutesBetween(scheduledToday, now) > DAILY_JOB_WINDOW_MINUTES) {
      continue;
    }

    eligibleCount += 1;

    if (existingRelationshipIds.has(relationship.id)) {
      continue;
    }

    const createdJobs = await fetchFromSupabase<CheckInJobRow[]>(
      env,
      'check_in_jobs?select=id,follow_relationship_id,scheduled_at,source',
      {
        body: JSON.stringify({
          follow_relationship_id: relationship.id,
          scheduled_at: force ? now.toISOString() : scheduledToday.toISOString(),
          source: force ? FORCED_DAILY_JOB_SOURCE : STANDARD_DAILY_JOB_SOURCE,
          status: 'sent',
        }),
        headers: {
          Prefer: 'return=representation',
        },
        method: 'POST',
      },
    );

    const createdJob = createdJobs[0];
    if (createdJob && relationship.target_user?.line_user_id) {
      await sendAndRecordDelivery({
        checkInJobId: createdJob.id,
        env,
        payload: buildDeliveryPayload({
          checkInJobId: createdJob.id,
          deliveryType: 'daily_check_in',
          env,
          recipientLineUserId: relationship.target_user.line_user_id,
          subjectName: relationship.target_user.display_name,
        }),
      });
    }

    createdCount += 1;
  }

  return {
    createdCount,
    eligibleCount,
    forceApplied: force,
    skippedCount: Math.max(0, eligibleCount - createdCount),
  };
};
