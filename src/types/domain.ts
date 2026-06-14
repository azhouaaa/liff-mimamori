export type SafetyStatus = 'safe' | 'pending' | 'help';

export interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  prefecture: string;
  city: string;
  lastConfirmedAt: string;
  nextCheckAt: string;
  status: SafetyStatus;
  reminderDelayMinutes: number;
  note: string;
}

export interface SafetyRecord {
  id: string;
  memberId: string;
  memberName: string;
  sentAt: string;
  repliedAt: string | null;
  status: SafetyStatus;
  channel: 'daily' | 'manual' | 'disaster';
}

export interface InvitePlan {
  inviteeName: string;
  relationship: string;
  message: string;
  inviteUrl: string;
}

export interface SessionProfile {
  displayName: string;
  lineUserId: string;
  avatarUrl: string;
  loggedIn: boolean;
  inClient: boolean;
}
