'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Liff } from '@line/liff';
import { mockSessionProfile } from '@/lib/mock/data';
import type { SessionProfile } from '@/types/domain';

interface LiffState {
  errorMessage: string | null;
  isLoading: boolean;
  profile: SessionProfile;
  isReady: boolean;
}

interface SessionResponse {
  data: {
    user: SessionProfile;
  } | null;
  error: {
    code: string;
    message: string;
  } | null;
  success: boolean;
}

const fetchCurrentSession = async (): Promise<SessionProfile | null> => {
  const response = await fetch('/api/v1/auth/me', {
    credentials: 'include',
  });

  if (!response.ok) {
    return null;
  }

  const result = (await response.json()) as SessionResponse;
  return result.data?.user ?? null;
};

const createServerSession = async ({
  idToken,
  inClient,
  profile,
}: {
  idToken?: string;
  inClient: boolean;
  profile: {
    displayName: string;
    pictureUrl?: string;
    userId: string;
  };
}): Promise<SessionProfile> => {
  const response = await fetch('/api/v1/auth/liff/login', {
    body: JSON.stringify({
      idToken,
      inClient,
      profile,
    }),
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
  });

  const result = (await response.json()) as SessionResponse;
  if (!response.ok || !result.success || !result.data?.user) {
    throw new Error(result.error?.message ?? 'Failed to create session.');
  }

  return result.data.user;
};

export const useLiffSession = () => {
  const [state, setState] = useState<LiffState>({
    errorMessage: null,
    isLoading: true,
    isReady: false,
    profile: {
      ...mockSessionProfile,
      loggedIn: false,
    },
  });

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      const liffId = process.env.NEXT_PUBLIC_LIFF_ID;

      if (!liffId) {
        const session = await fetchCurrentSession();
        if (isMounted) {
          setState({
            errorMessage: null,
            isLoading: false,
            isReady: true,
            profile: session ?? mockSessionProfile,
          });
        }
        return;
      }

      try {
        const liffModule = await import('@line/liff');
        const liff = (liffModule.default ?? liffModule) as Liff;
        await liff.init({
          liffId,
          withLoginOnExternalBrowser: true,
        });

        const inClient = liff.isInClient();
        const loggedIn = liff.isLoggedIn();

        if (!loggedIn) {
          if (isMounted) {
            setState({
              errorMessage: null,
              isLoading: false,
              isReady: true,
              profile: {
                ...mockSessionProfile,
                inClient,
                loggedIn: false,
              },
            });
          }
          return;
        }

        const profile = await liff.getProfile();
        const session = await createServerSession({
          idToken: liff.getIDToken() ?? undefined,
          inClient,
          profile: {
            displayName: profile.displayName,
            pictureUrl: profile.pictureUrl ?? undefined,
            userId: profile.userId,
          },
        });

        if (isMounted) {
          setState({
            errorMessage: null,
            isLoading: false,
            isReady: true,
            profile: session,
          });
        }
      } catch (error) {
        console.error('[LIFF] Failed to initialize session', error);
        const fallbackSession = await fetchCurrentSession();

        if (isMounted) {
          setState({
            errorMessage: error instanceof Error ? error.message : 'LINE login is not available right now.',
            isLoading: false,
            isReady: true,
            profile: fallbackSession ?? mockSessionProfile,
          });
        }
      }
    };

    void initialize();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async () => {
    const liffId = process.env.NEXT_PUBLIC_LIFF_ID;

    if (!liffId) {
      const session = await createServerSession({
        inClient: false,
        profile: {
          displayName: mockSessionProfile.displayName,
          pictureUrl: mockSessionProfile.avatarUrl,
          userId: mockSessionProfile.lineUserId,
        },
      });

      setState((current) => ({
        ...current,
        errorMessage: null,
        profile: session,
      }));
      return;
    }

    const liffModule = await import('@line/liff');
    const liff = (liffModule.default ?? liffModule) as Liff;
    if (!liff.isLoggedIn()) {
      liff.login({
        redirectUri: typeof window !== 'undefined' ? window.location.href : undefined,
      });
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/v1/auth/logout', {
      credentials: 'include',
      method: 'POST',
    });

    const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
    if (liffId) {
      const liffModule = await import('@line/liff');
      const liff = (liffModule.default ?? liffModule) as Liff;
      if (liff.isLoggedIn()) {
        liff.logout();
      }
    }

    setState((current) => ({
      ...current,
      errorMessage: null,
      profile: {
        ...mockSessionProfile,
        inClient: current.profile.inClient,
      },
    }));
  }, []);

  return useMemo(
    () => ({
      ...state,
      login,
      logout,
    }),
    [login, logout, state],
  );
};
