import { NextRequest, NextResponse } from 'next/server';

/**
 * Download PDF from URL and forward to FastAPI print server
 * This bypasses CORS by handling both download and forwarding server-side
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentUrl, fileName } = body;
    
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
    
    console.log('[API] Download and Forward: Forwarding to FastAPI', {
      fastApiUrl,
      fileName: fileName || 'document.pdf',
      fileSize: pdfBlob.size,
    });
    
    // Step 4: Forward to FastAPI server
    const printResponse = await fetch(fastApiUrl, {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        // Don't set Content-Type - let fetch set it with boundary
      },
      body: formData,
    });
    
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
    console.error('[API] Download and Forward: Error', {
      error: error.message,
      stack: error.stack,
    });
    
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process print request',
      },
      { status: 500 }
    );
  }
}






