import { randomBytes } from 'node:crypto';
import type { FamilyMember, InvitePlan, SafetyRecord, SessionProfile } from '@/types/domain';

interface SupabaseUserRow {
  id: string;
  line_user_id: string;
  display_name: string;
  notify_on_safe_response?: boolean;
  picture_url: string | null;
  prefecture: string | null;
  city: string | null;
}

interface SupabaseFollowRow {
  id: string;
  follower_user_id?: string;
  relationship_label: string;
  daily_check_time: string;
  reminder_delay_minutes: number;
  status: string;
  target_user:
    | {
        id: string;
        display_name: string;
        prefecture: string | null;
        city: string | null;
      }
    | null;
}

interface SupabaseInvitationRow {
  id: string;
  accepted_at?: string | null;
  expires_at: string;
  follow_relationship_id?: string | null;
  invitee_line_user_id?: string | null;
  inviter_user?:
    | {
        display_name: string;
        id: string;
        line_user_id: string;
      }
    | null;
  token: string;
  status: string;
}

interface SupabaseCheckInJobRow {
  id: string;
  follow_relationship_id: string;
  source: string;
  scheduled_at: string;
  sent_at: string | null;
  status: string;
}

interface SupabaseCheckInResponseRow {
  id?: string;
  check_in_job_id: string;
  responded_at: string;
  response_channel: string;
  response_status: string;
}

interface SupabaseMessageDeliveryRow {
  check_in_job_id: string | null;
  delivery_status?: string;
  delivery_type: string;
  error_message?: string | null;
  id?: string;
  provider?: string | null;
  provider_message_id?: string | null;
  recipient_line_user_id?: string | null;
}

const normalizeSupabaseUrl = (value: string): string => value.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');

const getSupabaseBaseUrl = (): string | null => {
  const url = process.env.SUPABASE_URL;
  if (!url) {
    return null;
  }

  return normalizeSupabaseUrl(url);
};

const getSupabaseServiceRoleKey = (): string | null => process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;

const INVITATION_EXPIRES_IN_DAYS = 7;
const DEFAULT_DAILY_CHECK_TIME = '20:00';
const DEFAULT_RELATIONSHIP_LABEL = '家族';
const DEFAULT_REMINDER_DELAY_MINUTES = 30;

const createSupabaseHeaders = (): HeadersInit => {
  const serviceRoleKey = getSupabaseServiceRoleKey();

  return {
    apikey: serviceRoleKey ?? '',
    Authorization: `Bearer ${serviceRoleKey ?? ''}`,
    'Content-Type': 'application/json',
  };
};

const createInviteToken = (): string => randomBytes(24).toString('base64url');

const createInviteMessage = (inviteeName: string): string =>
  `${inviteeName}さんへ、安心守りの招待リンクをお送りします。LINE のメッセージから「無事です」または「助けが必要です」をタップして返信できます。`;

const trimOrFallback = (value: string | undefined, fallback: string): string => {
  const normalized = value?.trim();
  return normalized && normalized.length > 0 ? normalized : fallback;
};

const isExpired = (expiresAt: string): boolean => new Date(expiresAt).getTime() <= Date.now();

const buildInvitationSelect = (): string =>
  [
    'id',
    'token',
    'status',
    'expires_at',
    'accepted_at',
    'invitee_line_user_id',
    'follow_relationship_id',
    'inviter_user:users!invitations_inviter_user_id_fkey(id,line_user_id,display_name)',
  ].join(',');

const resolveInvitationStatus = (invitation: SupabaseInvitationRow | null): InvitationStatus => {
  if (!invitation) {
    return 'invalid';
  }

  if (invitation.status === 'accepted' || invitation.follow_relationship_id) {
    return 'accepted';
  }

  if (isExpired(invitation.expires_at)) {
    return 'expired';
  }

  return 'pending';
};

const markInvitationStatus = async ({
  acceptedAt,
  followRelationshipId,
  id,
  inviteeLineUserId,
  status,
}: {
  acceptedAt?: string | null;
  followRelationshipId?: string | null;
  id: string;
  inviteeLineUserId?: string | null;
  status: 'accepted' | 'expired';
}) => {
  await fetchFromSupabase<SupabaseInvitationRow[]>(
    `invitations?id=eq.${id}&select=${buildInvitationSelect()}`,
    {
      body: JSON.stringify({
        ...(acceptedAt !== undefined ? { accepted_at: acceptedAt } : {}),
        ...(followRelationshipId !== undefined ? { follow_relationship_id: followRelationshipId } : {}),
        ...(inviteeLineUserId !== undefined ? { invitee_line_user_id: inviteeLineUserId } : {}),
        status,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'PATCH',
    },
  );
};

export type InvitationStatus = 'accepted' | 'expired' | 'invalid' | 'pending';

export interface InvitationDetails {
  acceptedAt: string | null;
  canAccept: boolean;
  expiresAt: string | null;
  inviterName: string;
  status: InvitationStatus;
  token: string;
}

export interface AcceptInvitationResult {
  followRelationshipId: string | null;
  status: 'accepted' | 'already_accepted';
}

export interface CheckInActionResult {
  alreadyResponded?: boolean;
  jobId: string;
  status: 'completed' | 'help' | 'overdue' | 'reminded' | 'sent';
}

export interface CheckInScanResult {
  escalatedCount: number;
  remindedCount: number;
  scannedCount: number;
}

export interface DeliverySummary {
  failedCount: number;
  overdueAlertCount: number;
  reminderCount: number;
  totalCount: number;
}

export interface NotificationPreferences {
  notifyOnSafeResponse: boolean;
}

export interface CheckInNotificationContext {
  checkInJobId: string;
  followerLineUserId: string | null;
  followerName: string;
  notifyOnSafeResponse: boolean;
  targetLineUserId: string | null;
  targetName: string;
}

export interface MessageDeliveryRecordInput {
  checkInJobId: string | null;
  deliveredAt?: string;
  deliveryStatus: 'failed' | 'pending' | 'sent';
  deliveryType: string;
  errorMessage?: string | null;
  provider?: string | null;
  providerMessageId?: string | null;
  recipientLineUserId?: string | null;
}

export class InvitationOperationError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'InvitationOperationError';
  }
}

export class CheckInOperationError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'CheckInOperationError';
  }
}

const REMINDER_GRACE_MINUTES = 120;

const fetchFromSupabase = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const baseUrl = getSupabaseBaseUrl();
  const serviceRoleKey = getSupabaseServiceRoleKey();

  if (!baseUrl || !serviceRoleKey) {
    throw new Error('Supabase server env is not configured.');
  }

  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      ...createSupabaseHeaders(),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase request failed: ${response.status} ${errorText}`);
  }

  return (await response.json()) as T;
};

export const hasSupabaseServerAccess = (): boolean =>
  Boolean(getSupabaseBaseUrl() && getSupabaseServiceRoleKey());

export const upsertUserProfile = async (profile: SessionProfile): Promise<SupabaseUserRow | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const rows = await fetchFromSupabase<SupabaseUserRow[]>(
    'users?on_conflict=line_user_id&select=id,line_user_id,display_name,picture_url,prefecture,city,notify_on_safe_response',
    {
      body: JSON.stringify({
        display_name: profile.displayName,
        line_user_id: profile.lineUserId,
        picture_url: profile.avatarUrl,
      }),
      headers: {
        Prefer: 'return=representation,resolution=merge-duplicates',
      },
      method: 'POST',
    },
  );

  return rows[0] ?? null;
};

export const getUserByLineUserId = async (lineUserId: string): Promise<SupabaseUserRow | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const rows = await fetchFromSupabase<SupabaseUserRow[]>(
    `users?line_user_id=eq.${encodeURIComponent(lineUserId)}&select=id,line_user_id,display_name,picture_url,prefecture,city,notify_on_safe_response&limit=1`,
  );

  return rows[0] ?? null;
};

const getUserById = async (userId: string): Promise<SupabaseUserRow | null> => {
  const rows = await fetchFromSupabase<SupabaseUserRow[]>(
    `users?id=eq.${encodeURIComponent(userId)}&select=id,line_user_id,display_name,picture_url,prefecture,city,notify_on_safe_response&limit=1`,
  );

  return rows[0] ?? null;
};

export const getNotificationPreferencesByLineUserId = async (
  lineUserId: string,
): Promise<NotificationPreferences | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    return null;
  }

  return {
    notifyOnSafeResponse: user.notify_on_safe_response === true,
  };
};

export const updateNotificationPreferencesByLineUserId = async ({
  lineUserId,
  notifyOnSafeResponse,
}: {
  lineUserId: string;
  notifyOnSafeResponse: boolean;
}): Promise<NotificationPreferences> => {
  if (!hasSupabaseServerAccess()) {
    throw new Error('Supabase server env is not configured.');
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    throw new Error('User was not found.');
  }

  const rows = await fetchFromSupabase<SupabaseUserRow[]>(
    `users?id=eq.${encodeURIComponent(user.id)}&select=id,line_user_id,display_name,picture_url,prefecture,city,notify_on_safe_response`,
    {
      body: JSON.stringify({
        notify_on_safe_response: notifyOnSafeResponse,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'PATCH',
    },
  );

  return {
    notifyOnSafeResponse: rows[0]?.notify_on_safe_response === true,
  };
};

export const createInvitationByLineUserId = async ({
  inviteeName,
  lineUserId,
  origin,
  relationship,
}: {
  inviteeName?: string;
  lineUserId: string;
  origin: string;
  relationship?: string;
}): Promise<InvitePlan | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const inviter = await getUserByLineUserId(lineUserId);
  if (!inviter) {
    throw new Error('Inviter user was not found in Supabase.');
  }

  const normalizedInviteeName = trimOrFallback(inviteeName, '家族');
  const normalizedRelationship = trimOrFallback(relationship, '家族');
  const token = createInviteToken();
  const expiresAt = new Date(Date.now() + INVITATION_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const safeOrigin = origin.replace(/\/$/, '');

  const rows = await fetchFromSupabase<SupabaseInvitationRow[]>(
    'invitations?select=id,token,status,expires_at',
    {
      body: JSON.stringify({
        expires_at: expiresAt,
        inviter_user_id: inviter.id,
        token,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'POST',
    },
  );

  const invitation = rows[0];
  if (!invitation) {
    throw new Error('Invitation could not be created.');
  }

  return {
    inviteUrl: `${safeOrigin}/?inviteToken=${encodeURIComponent(invitation.token)}`,
    inviteeName: normalizedInviteeName,
    message: createInviteMessage(normalizedInviteeName),
    relationship: normalizedRelationship,
  };
};

export const getInvitationDetailsByToken = async ({
  lineUserId,
  token,
}: {
  lineUserId?: string;
  token: string;
}): Promise<InvitationDetails> => {
  if (!hasSupabaseServerAccess()) {
    throw new InvitationOperationError('SUPABASE_NOT_CONFIGURED', 'Supabase server env is not configured.');
  }

  const rows = await fetchFromSupabase<SupabaseInvitationRow[]>(
    `invitations?token=eq.${encodeURIComponent(token)}&select=${buildInvitationSelect()}&limit=1`,
  );

  const invitation = rows[0] ?? null;
  const status = resolveInvitationStatus(invitation);

  if (invitation && status === 'expired' && invitation.status !== 'expired') {
    await markInvitationStatus({
      id: invitation.id,
      status: 'expired',
    });
  }

  return {
    acceptedAt: invitation?.accepted_at ?? null,
    canAccept: Boolean(
      invitation &&
        lineUserId &&
        status === 'pending' &&
        invitation.inviter_user?.line_user_id !== lineUserId,
    ),
    expiresAt: invitation?.expires_at ?? null,
    inviterName: invitation?.inviter_user?.display_name ?? 'ご家族',
    status,
    token,
  };
};

export const acceptInvitationByToken = async ({
  profile,
  token,
}: {
  profile: SessionProfile;
  token: string;
}): Promise<AcceptInvitationResult> => {
  if (!hasSupabaseServerAccess()) {
    throw new InvitationOperationError('SUPABASE_NOT_CONFIGURED', 'Supabase server env is not configured.');
  }

  const invitee = await upsertUserProfile(profile);
  if (!invitee) {
    throw new InvitationOperationError('INVITEE_NOT_FOUND', 'Invitee user could not be prepared.');
  }

  const rows = await fetchFromSupabase<SupabaseInvitationRow[]>(
    `invitations?token=eq.${encodeURIComponent(token)}&select=${buildInvitationSelect()}&limit=1`,
  );

  const invitation = rows[0] ?? null;
  const status = resolveInvitationStatus(invitation);

  if (!invitation) {
    throw new InvitationOperationError('INVITATION_NOT_FOUND', 'Invitation was not found.');
  }

  if (status === 'expired') {
    if (invitation.status !== 'expired') {
      await markInvitationStatus({
        id: invitation.id,
        status: 'expired',
      });
    }
    throw new InvitationOperationError('INVITATION_EXPIRED', 'Invitation has expired.');
  }

  if (invitation.inviter_user?.line_user_id === profile.lineUserId) {
    throw new InvitationOperationError(
      'SELF_INVITATION_NOT_ALLOWED',
      'You cannot accept your own invitation.',
    );
  }

  if (!invitation.inviter_user?.id) {
    throw new InvitationOperationError(
      'INVITER_NOT_FOUND',
      'Invitation owner could not be resolved.',
    );
  }

  const existingRelationships = await fetchFromSupabase<Array<{ id: string }>>(
    `follow_relationships?follower_user_id=eq.${invitation.inviter_user.id}&target_user_id=eq.${invitee.id}&select=id&limit=1`,
  );

  const existingRelationshipId = existingRelationships[0]?.id ?? invitation.follow_relationship_id ?? null;

  if (status === 'accepted' || existingRelationshipId) {
    if (invitation.status !== 'accepted') {
      await markInvitationStatus({
        acceptedAt: invitation.accepted_at ?? new Date().toISOString(),
        followRelationshipId: existingRelationshipId,
        id: invitation.id,
        inviteeLineUserId: profile.lineUserId,
        status: 'accepted',
      });
    }

    return {
      followRelationshipId: existingRelationshipId,
      status: 'already_accepted',
    };
  }

  const followRows = await fetchFromSupabase<Array<{ id: string }>>(
    'follow_relationships?select=id',
    {
      body: JSON.stringify({
        daily_check_time: DEFAULT_DAILY_CHECK_TIME,
        follower_user_id: invitation.inviter_user.id,
        relationship_label: DEFAULT_RELATIONSHIP_LABEL,
        reminder_delay_minutes: DEFAULT_REMINDER_DELAY_MINUTES,
        status: 'active',
        target_user_id: invitee.id,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'POST',
    },
  );

  const followRelationshipId = followRows[0]?.id ?? null;
  if (!followRelationshipId) {
    throw new InvitationOperationError(
      'FOLLOW_RELATIONSHIP_CREATE_FAILED',
      'Follow relationship could not be created.',
    );
  }

  await markInvitationStatus({
    acceptedAt: new Date().toISOString(),
    followRelationshipId,
    id: invitation.id,
    inviteeLineUserId: profile.lineUserId,
    status: 'accepted',
  });

  return {
    followRelationshipId,
    status: 'accepted',
  };
};

export const listFamilyMembersByLineUserId = async (lineUserId: string): Promise<FamilyMember[] | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    return [];
  }

  const rows = await fetchFromSupabase<SupabaseFollowRow[]>(
    `follow_relationships?follower_user_id=eq.${user.id}&select=id,relationship_label,daily_check_time,reminder_delay_minutes,status,target_user:users!follow_relationships_target_user_id_fkey(id,display_name,prefecture,city)&order=created_at.desc`,
  );

  return rows
    .filter((row) => row.target_user)
    .map((row) => ({
      city: row.target_user?.city ?? '',
      id: row.id,
      lastConfirmedAt: '',
      name: row.target_user?.display_name ?? '家族',
      nextCheckAt: buildNextCheckAt(row.daily_check_time),
      note: 'Supabase に保存された見守り設定です。',
      prefecture: row.target_user?.prefecture ?? '',
      relationship: row.relationship_label,
      reminderDelayMinutes: row.reminder_delay_minutes,
      status: mapRelationshipStatusToSafetyStatus(row.status),
    }));
};

const getFollowRelationshipById = async (followRelationshipId: string): Promise<SupabaseFollowRow | null> => {
  const rows = await fetchFromSupabase<SupabaseFollowRow[]>(
    `follow_relationships?id=eq.${followRelationshipId}&select=id,follower_user_id,relationship_label,daily_check_time,reminder_delay_minutes,status,target_user:users!follow_relationships_target_user_id_fkey(id,display_name,prefecture,city)&limit=1`,
  );

  return rows[0] ?? null;
};

const getCheckInJobById = async (
  checkInJobId: string,
): Promise<
  Pick<SupabaseCheckInJobRow, 'follow_relationship_id' | 'id' | 'scheduled_at' | 'sent_at' | 'status'> | null
> => {
  const rows = await fetchFromSupabase<
    Array<Pick<SupabaseCheckInJobRow, 'follow_relationship_id' | 'id' | 'scheduled_at' | 'sent_at' | 'status'>>
  >(
    `check_in_jobs?id=eq.${checkInJobId}&select=id,follow_relationship_id,scheduled_at,sent_at,status&limit=1`,
  );

  return rows[0] ?? null;
};

const getLatestCheckInResponseByJobId = async (
  checkInJobId: string,
): Promise<Pick<SupabaseCheckInResponseRow, 'response_status'> | null> => {
  const rows = await fetchFromSupabase<Array<Pick<SupabaseCheckInResponseRow, 'response_status'>>>(
    `check_in_responses?check_in_job_id=eq.${checkInJobId}&select=response_status&order=responded_at.desc&limit=1`,
  );

  return rows[0] ?? null;
};

const updateCheckInJobStatus = async ({
  jobId,
  sentAt,
  status,
}: {
  jobId: string;
  sentAt?: string;
  status: string;
}) => {
  await fetchFromSupabase<SupabaseCheckInJobRow[]>(`check_in_jobs?id=eq.${jobId}&select=id`, {
    body: JSON.stringify({
      ...(sentAt ? { sent_at: sentAt } : {}),
      status,
    }),
    headers: {
      Prefer: 'return=representation',
    },
    method: 'PATCH',
  });
};

const hasResponseForCheckInJob = async (checkInJobId: string): Promise<boolean> => {
  const rows = await fetchFromSupabase<SupabaseCheckInResponseRow[]>(
    `check_in_responses?check_in_job_id=eq.${checkInJobId}&select=check_in_job_id&limit=1`,
  );

  return rows.length > 0;
};

const hasDeliveryForCheckInJob = async ({
  checkInJobId,
  deliveryType,
}: {
  checkInJobId: string;
  deliveryType: string;
}): Promise<boolean> => {
  const rows = await fetchFromSupabase<SupabaseMessageDeliveryRow[]>(
    `message_deliveries?check_in_job_id=eq.${checkInJobId}&delivery_type=eq.${deliveryType}&select=id,check_in_job_id,delivery_type&limit=1`,
  );

  return rows.length > 0;
};

const recordMessageDelivery = async ({
  checkInJobId,
  deliveryType,
}: {
  checkInJobId: string;
  deliveryType: 'reminder' | 'overdue_alert';
}) => {
  if (await hasDeliveryForCheckInJob({ checkInJobId, deliveryType })) {
    return;
  }

  await fetchFromSupabase<SupabaseMessageDeliveryRow[]>(
    'message_deliveries?select=id,check_in_job_id,delivery_type',
    {
      body: JSON.stringify({
        check_in_job_id: checkInJobId,
        delivered_at: new Date().toISOString(),
        delivery_status: 'sent',
        delivery_type: deliveryType,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'POST',
    },
  );
};

const minutesSince = (value: string): number => {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) {
    return 0;
  }

  return Math.max(0, Math.floor((Date.now() - timestamp) / (1000 * 60)));
};

export const createCheckInByRelationshipId = async ({
  followRelationshipId,
  lineUserId,
}: {
  followRelationshipId: string;
  lineUserId: string;
}): Promise<CheckInActionResult> => {
  if (!hasSupabaseServerAccess()) {
    throw new CheckInOperationError('SUPABASE_NOT_CONFIGURED', 'Supabase server env is not configured.');
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    throw new CheckInOperationError('FOLLOWER_NOT_FOUND', 'Follower user was not found.');
  }

  const relationship = await getFollowRelationshipById(followRelationshipId);
  if (!relationship) {
    throw new CheckInOperationError('FOLLOW_RELATIONSHIP_NOT_FOUND', 'Follow relationship was not found.');
  }

  if (relationship.follower_user_id !== user.id) {
    throw new CheckInOperationError('FORBIDDEN', 'You cannot create a check-in for this relationship.');
  }

  const sentAt = new Date().toISOString();
  const rows = await fetchFromSupabase<Array<Pick<SupabaseCheckInJobRow, 'id' | 'status'>>>(
    'check_in_jobs?select=id,status',
    {
      body: JSON.stringify({
        follow_relationship_id: followRelationshipId,
        scheduled_at: sentAt,
        sent_at: sentAt,
        source: 'manual',
        status: 'sent',
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'POST',
    },
  );

  const job = rows[0];
  if (!job) {
    throw new CheckInOperationError('CHECK_IN_CREATE_FAILED', 'Check-in job could not be created.');
  }

  return {
    jobId: job.id,
    status: 'sent',
  };
};

export const submitCheckInResponse = async ({
  checkInJobId,
  lineUserId,
  responseStatus,
  responseChannel = 'mini_app_manual',
}: {
  checkInJobId: string;
  lineUserId: string;
  responseChannel?: string;
  responseStatus: 'help' | 'safe';
}): Promise<CheckInActionResult> => {
  if (!hasSupabaseServerAccess()) {
    throw new CheckInOperationError('SUPABASE_NOT_CONFIGURED', 'Supabase server env is not configured.');
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    throw new CheckInOperationError('TARGET_USER_NOT_FOUND', 'Target user was not found.');
  }

  const job = await getCheckInJobById(checkInJobId);
  if (!job) {
    throw new CheckInOperationError('CHECK_IN_NOT_FOUND', 'Check-in job was not found.');
  }

  const relationship = await getFollowRelationshipById(job.follow_relationship_id);
  if (!relationship) {
    throw new CheckInOperationError('FOLLOW_RELATIONSHIP_NOT_FOUND', 'Follow relationship was not found.');
  }

  if (relationship.target_user?.id !== user.id) {
    throw new CheckInOperationError('FORBIDDEN', 'You cannot reply to this check-in.');
  }

  const existingResponse = await getLatestCheckInResponseByJobId(checkInJobId);
  if (existingResponse) {
    return {
      alreadyResponded: true,
      jobId: checkInJobId,
      status: existingResponse.response_status === 'help' ? 'help' : 'completed',
    };
  }

  const respondedAt = new Date().toISOString();

  await fetchFromSupabase<SupabaseCheckInResponseRow[]>('check_in_responses?select=check_in_job_id,response_status,responded_at,response_channel', {
    body: JSON.stringify({
      check_in_job_id: checkInJobId,
      responded_at: respondedAt,
      response_channel: responseChannel,
      response_status: responseStatus,
    }),
    headers: {
      Prefer: 'return=representation',
    },
    method: 'POST',
  });

  await updateCheckInJobStatus({
    jobId: checkInJobId,
    status: responseStatus === 'help' ? 'help' : 'completed',
  });

  return {
    alreadyResponded: false,
    jobId: checkInJobId,
    status: responseStatus === 'help' ? 'help' : 'completed',
  };
};

export const getCheckInNotificationContext = async (
  checkInJobId: string,
): Promise<CheckInNotificationContext | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const job = await getCheckInJobById(checkInJobId);
  if (!job) {
    return null;
  }

  const relationship = await getFollowRelationshipById(job.follow_relationship_id);
  if (!relationship?.follower_user_id) {
    return null;
  }

  const [follower, target] = await Promise.all([
    getUserById(relationship.follower_user_id),
    relationship.target_user?.id ? getUserById(relationship.target_user.id) : Promise.resolve(null),
  ]);

  return {
    checkInJobId,
    followerLineUserId: follower?.line_user_id ?? null,
    followerName: follower?.display_name ?? '確認者',
    notifyOnSafeResponse: follower?.notify_on_safe_response === true,
    targetLineUserId: target?.line_user_id ?? null,
    targetName: target?.display_name ?? relationship.target_user?.display_name ?? 'ご家族',
  };
};

export const recordMessageDeliveryResult = async ({
  checkInJobId,
  deliveredAt,
  deliveryStatus,
  deliveryType,
  errorMessage,
  provider,
  providerMessageId,
  recipientLineUserId,
}: MessageDeliveryRecordInput): Promise<void> => {
  if (!hasSupabaseServerAccess()) {
    throw new Error('Supabase server env is not configured.');
  }

  await fetchFromSupabase<SupabaseMessageDeliveryRow[]>(
    'message_deliveries?select=id,check_in_job_id,delivery_type',
    {
      body: JSON.stringify({
        check_in_job_id: checkInJobId,
        delivered_at: deliveredAt ?? new Date().toISOString(),
        delivery_status: deliveryStatus,
        delivery_type: deliveryType,
        error_message: errorMessage ?? null,
        provider: provider ?? null,
        provider_message_id: providerMessageId ?? null,
        recipient_line_user_id: recipientLineUserId ?? null,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'POST',
    },
  );
};

export const advanceCheckInReminderStatus = async ({
  action,
  checkInJobId,
  lineUserId,
}: {
  action: 'mark_overdue' | 'run_reminder_check';
  checkInJobId: string;
  lineUserId: string;
}): Promise<CheckInActionResult> => {
  if (!hasSupabaseServerAccess()) {
    throw new CheckInOperationError('SUPABASE_NOT_CONFIGURED', 'Supabase server env is not configured.');
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    throw new CheckInOperationError('FOLLOWER_NOT_FOUND', 'Follower user was not found.');
  }

  const job = await getCheckInJobById(checkInJobId);
  if (!job) {
    throw new CheckInOperationError('CHECK_IN_NOT_FOUND', 'Check-in job was not found.');
  }

  const relationship = await getFollowRelationshipById(job.follow_relationship_id);
  if (!relationship) {
    throw new CheckInOperationError('FOLLOW_RELATIONSHIP_NOT_FOUND', 'Follow relationship was not found.');
  }

  if (relationship.follower_user_id !== user.id) {
    throw new CheckInOperationError('FORBIDDEN', 'You cannot update this check-in status.');
  }

  if (job.status === 'completed' || job.status === 'help' || (await hasResponseForCheckInJob(checkInJobId))) {
    throw new CheckInOperationError('CHECK_IN_ALREADY_RESOLVED', 'This check-in already has a response.');
  }

  if (action === 'run_reminder_check') {
    if (job.status === 'reminded') {
      return {
        jobId: checkInJobId,
        status: 'reminded',
      };
    }

    const elapsedMinutes = minutesSince(job.sent_at ?? job.scheduled_at);
    if (elapsedMinutes < relationship.reminder_delay_minutes) {
      throw new CheckInOperationError(
        'REMINDER_NOT_READY',
        `Reminder can be triggered after ${relationship.reminder_delay_minutes} minutes.`,
      );
    }

    await updateCheckInJobStatus({
      jobId: checkInJobId,
      status: 'reminded',
    });

    return {
      jobId: checkInJobId,
      status: 'reminded',
    };
  }

  if (job.status === 'overdue') {
    return {
      jobId: checkInJobId,
      status: 'overdue',
    };
  }

  if (job.status !== 'reminded') {
    throw new CheckInOperationError(
      'CHECK_IN_NOT_REMinded',
      'Check-in must be reminded before marking it as overdue.',
    );
  }

  const elapsedMinutes = minutesSince(job.sent_at ?? job.scheduled_at);
  if (elapsedMinutes < relationship.reminder_delay_minutes + REMINDER_GRACE_MINUTES) {
    throw new CheckInOperationError(
      'OVERDUE_NOT_READY',
      `Overdue can be triggered after ${relationship.reminder_delay_minutes + REMINDER_GRACE_MINUTES} minutes.`,
    );
  }

  await updateCheckInJobStatus({
    jobId: checkInJobId,
    status: 'overdue',
  });

  return {
    jobId: checkInJobId,
    status: 'overdue',
  };
};

export const scanCheckInProgressByFollower = async (lineUserId: string): Promise<CheckInScanResult> => {
  if (!hasSupabaseServerAccess()) {
    throw new CheckInOperationError('SUPABASE_NOT_CONFIGURED', 'Supabase server env is not configured.');
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    throw new CheckInOperationError('FOLLOWER_NOT_FOUND', 'Follower user was not found.');
  }

  const relationshipRows = await fetchFromSupabase<Array<Pick<SupabaseFollowRow, 'id' | 'reminder_delay_minutes'>>>(
    `follow_relationships?follower_user_id=eq.${user.id}&select=id,reminder_delay_minutes`,
  );

  if (relationshipRows.length === 0) {
    return {
      escalatedCount: 0,
      remindedCount: 0,
      scannedCount: 0,
    };
  }

  const reminderDelayByRelationshipId = new Map(
    relationshipRows.map((row) => [row.id, row.reminder_delay_minutes] as const),
  );
  const relationshipFilter = relationshipRows.map((row) => `"${row.id}"`).join(',');

  const jobRows = await fetchFromSupabase<
    Array<Pick<SupabaseCheckInJobRow, 'follow_relationship_id' | 'id' | 'scheduled_at' | 'sent_at' | 'status'>>
  >(
    `check_in_jobs?follow_relationship_id=in.(${relationshipFilter})&status=in.(sent,reminded)&select=id,follow_relationship_id,scheduled_at,sent_at,status&order=scheduled_at.desc`,
  );

  if (jobRows.length === 0) {
    return {
      escalatedCount: 0,
      remindedCount: 0,
      scannedCount: 0,
    };
  }

  const jobIds = jobRows.map((row) => `"${row.id}"`).join(',');
  const responseRows = await fetchFromSupabase<SupabaseCheckInResponseRow[]>(
    `check_in_responses?check_in_job_id=in.(${jobIds})&select=check_in_job_id,response_status,responded_at,response_channel`,
  );
  const respondedJobIds = new Set(responseRows.map((row) => row.check_in_job_id));

  let remindedCount = 0;
  let escalatedCount = 0;

  for (const job of jobRows) {
    if (respondedJobIds.has(job.id)) {
      continue;
    }

    const reminderDelayMinutes = reminderDelayByRelationshipId.get(job.follow_relationship_id) ?? DEFAULT_REMINDER_DELAY_MINUTES;
    const elapsedMinutes = minutesSince(job.sent_at ?? job.scheduled_at);

    if (job.status === 'sent' && elapsedMinutes >= reminderDelayMinutes) {
      await updateCheckInJobStatus({
        jobId: job.id,
        status: 'reminded',
      });
      await recordMessageDelivery({
        checkInJobId: job.id,
        deliveryType: 'reminder',
      });
      remindedCount += 1;
      continue;
    }

    if (job.status === 'reminded' && elapsedMinutes >= reminderDelayMinutes + REMINDER_GRACE_MINUTES) {
      await updateCheckInJobStatus({
        jobId: job.id,
        status: 'overdue',
      });
      await recordMessageDelivery({
        checkInJobId: job.id,
        deliveryType: 'overdue_alert',
      });
      escalatedCount += 1;
    }
  }

  return {
    escalatedCount,
    remindedCount,
    scannedCount: jobRows.length,
  };
};

export const getDeliverySummaryByLineUserId = async (lineUserId: string): Promise<DeliverySummary | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    return {
      failedCount: 0,
      overdueAlertCount: 0,
      reminderCount: 0,
      totalCount: 0,
    };
  }

  const relationshipRows = await fetchFromSupabase<Array<{ id: string }>>(
    `follow_relationships?follower_user_id=eq.${user.id}&select=id`,
  );

  if (relationshipRows.length === 0) {
    return {
      failedCount: 0,
      overdueAlertCount: 0,
      reminderCount: 0,
      totalCount: 0,
    };
  }

  const relationshipFilter = relationshipRows.map((row) => `"${row.id}"`).join(',');
  const jobRows = await fetchFromSupabase<Array<{ id: string }>>(
    `check_in_jobs?follow_relationship_id=in.(${relationshipFilter})&select=id`,
  );

  if (jobRows.length === 0) {
    return {
      failedCount: 0,
      overdueAlertCount: 0,
      reminderCount: 0,
      totalCount: 0,
    };
  }

  const jobFilter = jobRows.map((row) => `"${row.id}"`).join(',');
  const deliveryRows = await fetchFromSupabase<SupabaseMessageDeliveryRow[]>(
    `message_deliveries?check_in_job_id=in.(${jobFilter})&select=check_in_job_id,delivery_type,delivery_status,error_message,provider,provider_message_id,recipient_line_user_id`,
  );

  const reminderCount = deliveryRows.filter((row) => row.delivery_type === 'reminder').length;
  const overdueAlertCount = deliveryRows.filter((row) => row.delivery_type === 'overdue_alert').length;
  const failedCount = deliveryRows.filter((row) => row.delivery_status === 'failed').length;

  return {
    failedCount,
    overdueAlertCount,
    reminderCount,
    totalCount: deliveryRows.length,
  };
};

export const listSafetyRecordsByLineUserId = async (lineUserId: string): Promise<SafetyRecord[] | null> => {
  if (!hasSupabaseServerAccess()) {
    return null;
  }

  const user = await getUserByLineUserId(lineUserId);
  if (!user) {
    return [];
  }

  const relationshipRows = await fetchFromSupabase<
    Array<{
      id: string;
      target_user:
        | {
            display_name: string;
          }
        | null;
    }>
  >(
    `follow_relationships?follower_user_id=eq.${user.id}&select=id,target_user:users!follow_relationships_target_user_id_fkey(display_name)`,
  );

  if (relationshipRows.length === 0) {
    return [];
  }

  const relationshipIds = relationshipRows.map((row) => row.id);
  const relationNameMap = new Map(
    relationshipRows.map((row) => [row.id, row.target_user?.display_name ?? '家族'] as const),
  );

  const jobFilter = relationshipIds.map((id) => `"${id}"`).join(',');

  const jobRows = await fetchFromSupabase<SupabaseCheckInJobRow[]>(
    `check_in_jobs?follow_relationship_id=in.(${jobFilter})&select=id,follow_relationship_id,source,scheduled_at,sent_at,status&order=scheduled_at.desc`,
  );

  if (jobRows.length === 0) {
    return [];
  }

  const jobIds = jobRows.map((row) => row.id);
  const responseFilter = jobIds.map((id) => `"${id}"`).join(',');

  const responseRows = await fetchFromSupabase<SupabaseCheckInResponseRow[]>(
    `check_in_responses?check_in_job_id=in.(${responseFilter})&select=check_in_job_id,response_status,responded_at,response_channel&order=responded_at.desc`,
  );

  const latestResponseByJobId = new Map<string, SupabaseCheckInResponseRow>();

  for (const response of responseRows) {
    if (!latestResponseByJobId.has(response.check_in_job_id)) {
      latestResponseByJobId.set(response.check_in_job_id, response);
    }
  }

  return jobRows.map((job) => {
    const response = latestResponseByJobId.get(job.id);

    return {
      channel: mapSourceToChannel(job.source),
      id: job.id,
      memberId: job.follow_relationship_id,
      memberName: relationNameMap.get(job.follow_relationship_id) ?? '家族',
      progressStatus: mapJobStatus(job.status),
      repliedAt: response?.responded_at ?? null,
      sentAt: job.sent_at ?? job.scheduled_at,
      status: mapResponseToSafetyStatus(response?.response_status, job.status),
    };
  });
};

const mapJobStatus = (jobStatus: string): SafetyRecord['progressStatus'] => {
  if (jobStatus === 'completed') {
    return 'completed';
  }

  if (jobStatus === 'help') {
    return 'help';
  }

  if (jobStatus === 'reminded') {
    return 'reminded';
  }

  if (jobStatus === 'overdue') {
    return 'overdue';
  }

  return 'sent';
};

const buildNextCheckAt = (dailyCheckTime: string): string => {
  const [hour = '20', minute = '00'] = dailyCheckTime.split(':');
  const now = new Date();
  const date = new Date(now);
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date.toISOString();
};

const mapRelationshipStatusToSafetyStatus = (status: string): FamilyMember['status'] => {
  if (status === 'help') {
    return 'help';
  }

  if (status === 'active') {
    return 'pending';
  }

  return 'pending';
};

const mapSourceToChannel = (source: string): SafetyRecord['channel'] => {
  if (source === 'manual') {
    return 'manual';
  }

  if (source === 'disaster') {
    return 'disaster';
  }

  return 'daily';
};

const mapResponseToSafetyStatus = (
  responseStatus: string | undefined,
  jobStatus: string,
): SafetyRecord['status'] => {
  if (responseStatus === 'help') {
    return 'help';
  }

  if (responseStatus === 'safe') {
    return 'safe';
  }

  if (jobStatus === 'completed') {
    return 'safe';
  }

  if (jobStatus === 'help') {
    return 'help';
  }

  return 'pending';
};
