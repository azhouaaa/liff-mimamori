import { jsonSuccess } from '../utils/response';

export const handleListFollows = (requestId: string): Response =>
  jsonSuccess(
    {
      items: [],
      routeStatus: 'skeleton_ready',
      summary: 'Follow relationship route is ready for Supabase integration.',
    },
    {
      requestId,
      status: 200,
    },
  );
