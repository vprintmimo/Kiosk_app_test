import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy endpoint for FastAPI print server
 * This bypasses CORS by making the request server-side
 * 
 * Note: This route is excluded from static export (Capacitor builds).
 * In Capacitor, the frontend calls FastAPI directly.
 */
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // Get FastAPI server URL from environment variable
    const fastApiUrl = process.env.NEXT_PUBLIC_FASTAPI_PRINT_URL || 'http://192.168.29.3:8000/print';
    
    console.log('[API] FastAPI Proxy: Forwarding request to', fastApiUrl);
    
    // Get the FormData from the request
    const formData = await request.formData();
    
    // Check if file is present
    const file = formData.get('file');
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }
    
    console.log('[API] FastAPI Proxy: File received', {
      name: file instanceof File ? file.name : 'unknown',
      size: file instanceof File ? file.size : 'unknown',
      type: file instanceof File ? file.type : 'unknown',
    });
    
    // Create new FormData for forwarding to FastAPI
    const forwardFormData = new FormData();
    forwardFormData.append('file', file);
    
    // Forward the request to FastAPI server
    const response = await fetch(fastApiUrl, {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        // Don't set Content-Type - let fetch set it with boundary
      },
      body: forwardFormData,
    });
    
    console.log('[API] FastAPI Proxy: Response from FastAPI', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
    });
    
    // Get response data
    let responseData;
    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      const text = await response.text();
      responseData = { message: text || 'Print job sent successfully' };
    }
    
    // Forward the response with appropriate status
    return NextResponse.json(
      {
        success: response.ok,
        ...responseData,
      },
      { status: response.status }
    );
    
  } catch (error: any) {
    console.error('[API] FastAPI Proxy: Error', {
      error: error.message,
      stack: error.stack,
    });
    
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to forward request to print server',
      },
      { status: 500 }
    );
  }
}









