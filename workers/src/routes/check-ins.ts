import { jsonSuccess } from '../utils/response';

export const handleListCheckIns = (requestId: string): Response =>
  jsonSuccess(
    {
      items: [],
      routeStatus: 'skeleton_ready',
      summary: 'Check-in route is ready for Supabase integration.',
    },
    {
      requestId,
      status: 200,
    },
  );
