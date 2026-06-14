import type { FamilyMember, InvitePlan, SafetyRecord, SessionProfile } from '@/types/domain';

export const mockSessionProfile: SessionProfile = {
  displayName: '山田 太郎',
  lineUserId: 'Udemo-123456789',
  avatarUrl:
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
  loggedIn: false,
  inClient: true,
};

export const familyMembers: FamilyMember[] = [
  {
    id: 'mother',
    name: '母',
    relationship: '母',
    prefecture: '神奈川県',
    city: '横浜市',
    lastConfirmedAt: '2026-06-10T20:03:00+09:00',
    nextCheckAt: '2026-06-11T20:00:00+09:00',
    status: 'safe',
    reminderDelayMinutes: 30,
    note: '夜は 20 時に安否確認を送信',
  },
  {
    id: 'wife',
    name: '妻',
    relationship: '配偶者',
    prefecture: '東京都',
    city: '世田谷区',
    lastConfirmedAt: '2026-06-10T20:00:00+09:00',
    nextCheckAt: '2026-06-11T20:00:00+09:00',
    status: 'safe',
    reminderDelayMinutes: 30,
    note: '通勤時間帯の災害通知を優先',
  },
  {
    id: 'grandmother',
    name: '祖母',
    relationship: '祖母',
    prefecture: '埼玉県',
    city: '川越市',
    lastConfirmedAt: '2026-06-10T18:30:00+09:00',
    nextCheckAt: '2026-06-11T20:00:00+09:00',
    status: 'pending',
    reminderDelayMinutes: 30,
    note: '返答がない場合は 30 分後に再通知',
  },
];

export const safetyRecords: SafetyRecord[] = [
  {
    id: 'rec-1',
    memberId: 'mother',
    memberName: '母',
    sentAt: '2026-06-10T20:00:00+09:00',
    repliedAt: '2026-06-10T20:03:00+09:00',
    status: 'safe',
    channel: 'daily',
  },
  {
    id: 'rec-2',
    memberId: 'wife',
    memberName: '妻',
    sentAt: '2026-06-10T20:00:00+09:00',
    repliedAt: '2026-06-10T20:00:00+09:00',
    status: 'safe',
    channel: 'daily',
  },
  {
    id: 'rec-3',
    memberId: 'grandmother',
    memberName: '祖母',
    sentAt: '2026-06-10T20:00:00+09:00',
    repliedAt: null,
    status: 'pending',
    channel: 'daily',
  },
  {
    id: 'rec-4',
    memberId: 'mother',
    memberName: '母',
    sentAt: '2026-06-09T20:00:00+09:00',
    repliedAt: '2026-06-09T20:02:00+09:00',
    status: 'safe',
    channel: 'daily',
  },
  {
    id: 'rec-5',
    memberId: 'wife',
    memberName: '妻',
    sentAt: '2026-06-09T20:00:00+09:00',
    repliedAt: '2026-06-09T20:01:00+09:00',
    status: 'safe',
    channel: 'daily',
  },
];

export const invitePlan: InvitePlan = {
  inviteeName: '母',
  relationship: '母',
  message:
    '安心守りで毎日の安否確認を始めませんか。LINE のメッセージから「無事です」または「助けが必要です」を押すだけで返信できます。',
  inviteUrl: 'https://miniapp.line.me/demo/mimamori/invite?code=ANSHIN-2026',
};

export const getFamilyMemberById = (id: string): FamilyMember | undefined =>
  familyMembers.find((member) => member.id === id);

export const getRecordsByMemberId = (memberId: string): SafetyRecord[] =>
  safetyRecords.filter((record) => record.memberId === memberId);
