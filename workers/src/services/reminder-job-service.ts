import { fetchFromSupabase } from '../clients/supabase';
import { buildDeliveryPayload, sendAndRecordDelivery } from './message-delivery-service';
import type { Env } from '../types/env';

interface FollowRelationshipRow {
  follower_user:
    | {
        line_user_id: string;
      }
    | null;
  id: string;
  reminder_delay_minutes: number;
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
  sent_at: string | null;
  status: string;
}

interface CheckInResponseRow {
  check_in_job_id: string;
}

interface MessageDeliveryRow {
  check_in_job_id: string | null;
  delivery_status?: string;
  delivery_type: string;
}

const DEFAULT_REMINDER_DELAY_MINUTES = 30;
const REMINDER_GRACE_MINUTES = 120;

const minutesSince = (value: string): number => {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) {
    return 0;
  }

  return Math.max(0, Math.floor((Date.now() - timestamp) / (1000 * 60)));
};

const updateCheckInJobStatus = async ({
  env,
  jobId,
  status,
}: {
  env: Env;
  jobId: string;
  status: 'overdue' | 'reminded';
}) => {
  await fetchFromSupabase<CheckInJobRow[]>(env, `check_in_jobs?id=eq.${jobId}&select=id`, {
    body: JSON.stringify({
      status,
    }),
    headers: {
      Prefer: 'return=representation',
    },
    method: 'PATCH',
  });
};

export const runReminderJobScan = async (env: Env) => {
  const relationships = await fetchFromSupabase<FollowRelationshipRow[]>(
    env,
    'follow_relationships?select=id,reminder_delay_minutes,follower_user:users!follow_relationships_follower_user_id_fkey(line_user_id),target_user:users!follow_relationships_target_user_id_fkey(display_name,line_user_id)',
  );

  if (relationships.length === 0) {
    return {
      escalatedCount: 0,
      remindedCount: 0,
      scannedCount: 0,
    };
  }

  const reminderDelayByRelationshipId = new Map(
    relationships.map((row) => [row.id, row.reminder_delay_minutes] as const),
  );
  const relationshipFilter = relationships.map((row) => `"${row.id}"`).join(',');

  const jobs = await fetchFromSupabase<CheckInJobRow[]>(
    env,
    `check_in_jobs?follow_relationship_id=in.(${relationshipFilter})&status=in.(sent,reminded)&select=id,follow_relationship_id,scheduled_at,sent_at,status&order=scheduled_at.desc`,
  );

  if (jobs.length === 0) {
    return {
      escalatedCount: 0,
      remindedCount: 0,
      scannedCount: 0,
    };
  }

  const jobFilter = jobs.map((job) => `"${job.id}"`).join(',');
  const responses = await fetchFromSupabase<CheckInResponseRow[]>(
    env,
    `check_in_responses?check_in_job_id=in.(${jobFilter})&select=check_in_job_id`,
  );
  const deliveries = await fetchFromSupabase<MessageDeliveryRow[]>(
    env,
    `message_deliveries?check_in_job_id=in.(${jobFilter})&delivery_type=in.(reminder,overdue_alert)&select=check_in_job_id,delivery_type,delivery_status`,
  );

  const respondedJobIds = new Set(responses.map((row) => row.check_in_job_id));
  const relationshipById = new Map(relationships.map((row) => [row.id, row] as const));
  const reminderDeliveryJobIds = new Set(
    deliveries
      .filter((row) => row.delivery_type === 'reminder' && row.delivery_status === 'sent')
      .map((row) => row.check_in_job_id ?? ''),
  );
  const overdueDeliveryJobIds = new Set(
    deliveries
      .filter((row) => row.delivery_type === 'overdue_alert' && row.delivery_status === 'sent')
      .map((row) => row.check_in_job_id ?? ''),
  );

  let remindedCount = 0;
  let escalatedCount = 0;

  for (const job of jobs) {
    if (respondedJobIds.has(job.id)) {
      continue;
    }

    const reminderDelayMinutes =
      reminderDelayByRelationshipId.get(job.follow_relationship_id) ?? DEFAULT_REMINDER_DELAY_MINUTES;
    const relationship = relationshipById.get(job.follow_relationship_id);
    const elapsedMinutes = minutesSince(job.sent_at ?? job.scheduled_at);

    if (job.status === 'sent' && elapsedMinutes >= reminderDelayMinutes) {
      if (!reminderDeliveryJobIds.has(job.id)) {
        const recipientLineUserId = relationship?.target_user?.line_user_id;
        const subjectName = relationship?.target_user?.display_name ?? 'ご家族';

        if (recipientLineUserId) {
          const result = await sendAndRecordDelivery({
            checkInJobId: job.id,
            env,
            payload: buildDeliveryPayload({
              checkInJobId: job.id,
              deliveryType: 'reminder',
              env,
              recipientLineUserId,
              subjectName,
            }),
          });

          if (result.status !== 'sent') {
            continue;
          }
        } else {
          continue;
        }
      }

      await updateCheckInJobStatus({
        env,
        jobId: job.id,
        status: 'reminded',
      });

      remindedCount += 1;
      continue;
    }

    if (job.status === 'reminded' && elapsedMinutes >= reminderDelayMinutes + REMINDER_GRACE_MINUTES) {
      if (!overdueDeliveryJobIds.has(job.id)) {
        const recipientLineUserId = relationship?.follower_user?.line_user_id;
        const subjectName = relationship?.target_user?.display_name ?? 'ご家族';

        if (recipientLineUserId) {
          const result = await sendAndRecordDelivery({
            checkInJobId: job.id,
            env,
            payload: buildDeliveryPayload({
              checkInJobId: job.id,
              deliveryType: 'overdue_alert',
              env,
              recipientLineUserId,
              subjectName,
            }),
          });

          if (result.status !== 'sent') {
            continue;
          }
        } else {
          continue;
        }
      }

      await updateCheckInJobStatus({
        env,
        jobId: job.id,
        status: 'overdue',
      });

      escalatedCount += 1;
      continue;
    }

    if (job.status === 'sent' || job.status === 'reminded') {
      continue;
    }
  }

  return {
    escalatedCount,
    remindedCount,
    scannedCount: jobs.length,
  };
};
