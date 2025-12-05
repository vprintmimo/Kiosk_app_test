import { NextRequest, NextResponse } from 'next/server';

/**
 * Download PDF from URL and forward to FastAPI print server
 * This bypasses CORS by handling both download and forwarding server-side
 * 
 * Note: This route is excluded from static export (Capacitor builds).
 * In Capacitor, the frontend calls FastAPI directly.
 */
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentUrl, fileName, printSettings, clientJobId } = body;
    
    if (!documentUrl) {
      return NextResponse.json(
        { success: false, error: 'Document URL is required' },
        { status: 400 }
      );
    }
    
    console.log('[API] Download and Forward: Starting', {
      documentUrl: documentUrl.substring(0, 100) + '...',
      fileName,
    });
    
    // Get FastAPI server URL from environment variable
    const fastApiUrl = process.env.NEXT_PUBLIC_FASTAPI_PRINT_URL || 'http://192.168.29.3:8000/print';
    
    console.log('[API] Download and Forward: FastAPI URL Configuration', {
      fastApiUrl,
      envVar: process.env.NEXT_PUBLIC_FASTAPI_PRINT_URL || 'not set (using default)',
    });
    
    // Step 1: Download PDF from Firebase Storage (server-side, no CORS)
    console.log('[API] Download and Forward: Fetching PDF from Firebase Storage');
    const pdfResponse = await fetch(documentUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/pdf, application/octet-stream, */*',
      },
    });
    
    if (!pdfResponse.ok) {
      console.error('[API] Download and Forward: PDF fetch failed', {
        status: pdfResponse.status,
        statusText: pdfResponse.statusText,
      });
      return NextResponse.json(
        {
          success: false,
          error: `Failed to download PDF: ${pdfResponse.status} ${pdfResponse.statusText}`,
        },
        { status: pdfResponse.status }
      );
    }
    
    // Step 2: Get PDF as blob
    const pdfBlob = await pdfResponse.blob();
    console.log('[API] Download and Forward: PDF downloaded', {
      size: pdfBlob.size,
      type: pdfBlob.type,
    });
    
    if (pdfBlob.size === 0) {
      return NextResponse.json(
        { success: false, error: 'Downloaded PDF is empty' },
        { status: 400 }
      );
    }
    
    // Step 3: Create FormData and forward to FastAPI
    const formData = new FormData();
    const pdfFile = new File([pdfBlob], fileName || 'document.pdf', { type: 'application/pdf' });
    formData.append('file', pdfFile, fileName || 'document.pdf');

    // Add print settings to FormData (both as JSON and individual fields for compatibility)
    if (printSettings) {
      // Primary field FastAPI backend expects
      formData.append('settings', JSON.stringify(printSettings));

      // Also add as alternate name for compatibility if backend uses a different key
      formData.append('printSettings', JSON.stringify(printSettings));
      
      // Also add individual fields for servers that expect them separately
      formData.append('copies', String(printSettings.copies || 1));
      formData.append('orientation', printSettings.orientation || 'portrait');
      formData.append('color', String(printSettings.color || false));
      formData.append('duplex', String(printSettings.duplex || false));
      formData.append('paperSize', printSettings.paperSize || 'A4');
    } else {
      // Default values if no print settings provided
      formData.append('copies', '1');
      formData.append('orientation', 'portrait');
      formData.append('color', 'false');
      formData.append('duplex', 'false');
      formData.append('paperSize', 'A4');
    }

    // Pass through kiosk job ID so FastAPI can echo it back
    if (clientJobId) {
      formData.append('client_job_id', String(clientJobId));
    }
    
    console.log('[API] Download and Forward: Forwarding to FastAPI', {
      fastApiUrl,
      fileName: fileName || 'document.pdf',
      fileSize: pdfBlob.size,
      printSettings: printSettings || 'default',
    });
    
    // Step 4: Forward to FastAPI server with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    let printResponse: Response;
    try {
      printResponse = await fetch(fastApiUrl, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          // Don't set Content-Type - let fetch set it with boundary
        },
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      
      // Handle network errors
      const errorName = fetchError?.name || 'NetworkError';
      const errorMessage = fetchError?.message || 'Failed to connect to print server';
      
      console.error('[API] Download and Forward: Network error connecting to FastAPI', {
        error: errorMessage,
        errorName,
        fastApiUrl,
        possibleCauses: [
          'FastAPI server is not running',
          'Incorrect IP address or port',
          'Network connectivity issue',
          'Firewall blocking connection',
        ],
      });
      
      return NextResponse.json(
        {
          success: false,
          error: `Cannot connect to print server at ${fastApiUrl}`,
          detail: `Network error: ${errorMessage}. Please ensure the FastAPI print server is running and accessible at ${fastApiUrl}`,
          errorType: 'network_error',
        },
        { status: 503 } // Service Unavailable
      );
    }
    
    console.log('[API] Download and Forward: FastAPI response', {
      status: printResponse.status,
      statusText: printResponse.statusText,
      ok: printResponse.ok,
    });
    
    // Step 5: Parse and return response
    let responseData;
    const contentType = printResponse.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      responseData = await printResponse.json();
    } else {
      const text = await printResponse.text();
      responseData = { message: text || 'Print job sent successfully' };
    }
    
    return NextResponse.json(
      {
        success: printResponse.ok,
        ...responseData,
      },
      { status: printResponse.status }
    );
    
  } catch (error: any) {
    const errorMessage = error?.message || String(error) || 'Unknown error';
    const errorName = error?.name || 'Error';
    const errorStack = error?.stack || 'No stack trace';
    
    console.error('[API] Download and Forward: Error', {
      error: errorMessage,
      errorName,
      stack: errorStack,
      errorType: typeof error,
    });
    
    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        detail: 'Failed to process print request. Please check if the print server is running and accessible.',
      },
      { status: 500 }
    );
  }
}






