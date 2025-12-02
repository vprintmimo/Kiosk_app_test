import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy endpoint for FastAPI job status
 * Calls FastAPI /jobs/{job_id} and returns the result.
 */
export async function GET(request: NextRequest) {
  try {
    const jobId = request.nextUrl.searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'jobId is required' },
        { status: 400 }
      );
    }

    const fastApiPrintUrl =
      process.env.NEXT_PUBLIC_FASTAPI_PRINT_URL || 'http://192.168.29.3:8000/print';

    // Derive base URL (strip trailing /print)
    const baseUrl = fastApiPrintUrl.replace(/\/print\/?$/, '');
    const fastApiJobsUrl = `${baseUrl}/jobs/${jobId}`;

    const response = await fetch(fastApiJobsUrl, {
      method: 'GET',
      headers: {
        accept: 'application/json',
      },
    });

    const data = await response.json();

    return NextResponse.json(
      { success: response.ok, ...data },
      { status: response.status }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to fetch job status',
      },
      { status: 500 }
    );
  }
}




