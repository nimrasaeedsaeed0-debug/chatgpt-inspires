import { NextRequest } from 'next/server';
import {
  DEFAULT_MEMORY_STATE,
  isMemoryConfigured,
  loadMemoryState,
  saveMemoryState,
} from '../../../lib/server-memory';

export const runtime = 'nodejs';

export async function GET() {
  const configured = isMemoryConfigured();
  const memory = configured ? await loadMemoryState() : DEFAULT_MEMORY_STATE;

  return Response.json({
    configured,
    memory,
    error: configured
      ? ''
      : 'Supabase memory storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY server-side.',
  });
}

export async function PUT(req: NextRequest) {
  if (!isMemoryConfigured()) {
    return Response.json(
      {
        error:
          'Supabase memory storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY server-side.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const memory = await saveMemoryState(body?.memory || body);
    return Response.json({ configured: true, memory });
  } catch (error: any) {
    return Response.json(
      { error: error?.message || 'Could not save memory.' },
      { status: 400 }
    );
  }
}
