import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy endpoint to fetch job status from FastAPI print server.
 * This allows the kiosk frontend to poll CUPS job state without CORS issues.
 * 
 * Note: This route is excluded from static export (Capacitor builds).
 * In Capacitor, the frontend calls FastAPI directly.
 */
export const dynamic = 'force-dynamic';

// In Next.js App Router, dynamic route params are passed as a Promise.
// We must await them to avoid the "params is a Promise" error.
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;

    // Base FastAPI URL is configured as /print; derive base to hit /jobs/{id}
    const printUrl =
      process.env.NEXT_PUBLIC_FASTAPI_PRINT_URL || 'http://192.168.29.3:8000/print';

    // Strip trailing /print or /print/
    const baseUrl = printUrl.replace(/\/print\/?$/, '');
    const fastApiJobUrl = `${baseUrl}/jobs/${encodeURIComponent(jobId)}`;

    console.log('[API] Job Status Proxy: Forwarding to', fastApiJobUrl);

    const resp = await fetch(fastApiJobUrl, {
      method: 'GET',
      headers: {
        accept: 'application/json',
      },
    });

    const contentType = resp.headers.get('content-type') || '';
    let data: any;

    if (contentType.includes('application/json')) {
      data = await resp.json();
    } else {
      const text = await resp.text();
      data = { message: text };
    }

    return NextResponse.json(
      {
        success: resp.ok,
        ...data,
      },
      { status: resp.status }
    );
  } catch (error: any) {
    console.error('[API] Job Status Proxy: Error', {
      error: error?.message || String(error),
      stack: error?.stack,
    });

    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to fetch job status from print server',
      },
      { status: 500 }
    );
  }
}


