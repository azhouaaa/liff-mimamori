import { NextResponse } from 'next/server';
import { familyMembers } from '@/lib/mock/data';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { hasSupabaseServerAccess, listFamilyMembersByLineUserId } from '@/lib/server/supabase';

export const runtime = 'nodejs';

export const GET = async () => {
  const session = await readSessionFromCookieStore();

  if (!session) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication is required.',
        },
        success: false,
      },
      {
        status: 401,
      },
    );
  }

  const databaseItems = await listFamilyMembersByLineUserId(session.lineUserId);

  return NextResponse.json({
    data: {
      items: databaseItems && databaseItems.length > 0 ? databaseItems : familyMembers,
      source: hasSupabaseServerAccess() ? (databaseItems && databaseItems.length > 0 ? 'supabase' : 'mock_fallback') : 'mock',
    },
    error: null,
    success: true,
  });
};
