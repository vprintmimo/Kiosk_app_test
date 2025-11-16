# Alternative Printing Methods - Implementation Plan

## Current Problem
- CORS restrictions prevent direct printing from iframe for cross-origin PDFs
- `window.print()` prints the entire page, not just the PDF
- Need direct printing without opening new windows

---

## 🎯 **Option 1: Fetch + Blob URL Approach** ⭐ RECOMMENDED
**Best for:** Cross-origin PDFs, full control, no CORS issues

### How it works:
1. Fetch the PDF as a blob using fetch API
2. Create a blob URL (same-origin, no CORS)
3. Create a hidden iframe with the blob URL
4. Print from the hidden iframe (now same-origin)

### Advantages:
- ✅ No CORS restrictions (blob URLs are same-origin)
- ✅ Can print directly without new windows
- ✅ Works with any PDF source
- ✅ Full control over print settings

### Implementation:
```typescript
static async printFromBlob(documentUrl: string): Promise<boolean> {
  try {
    // 1. Fetch PDF as blob
    const response = await fetch(documentUrl, {
      mode: 'cors',
      credentials: 'omit'
    });
    const blob = await response.blob();
    
    // 2. Create blob URL
    const blobUrl = URL.createObjectURL(blob);
    
    // 3. Create hidden iframe
    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = 'none';
    printFrame.src = blobUrl;
    
    document.body.appendChild(printFrame);
    
    // 4. Wait for load, then print
    printFrame.onload = () => {
      setTimeout(() => {
        printFrame.contentWindow?.print();
        // Cleanup after print
        setTimeout(() => {
          document.body.removeChild(printFrame);
          URL.revokeObjectURL(blobUrl);
        }, 1000);
      }, 500);
    };
    
    return true;
  } catch (error) {
    console.error('Blob print failed:', error);
    return false;
  }
}
```

### Considerations:
- ⚠️ Requires CORS headers on PDF server (Firebase Storage allows this)
- ⚠️ Uses memory for blob storage
- ⚠️ Need to handle large PDFs

---

## 🎯 **Option 2: Hidden Print Frame with Direct URL**
**Best for:** Same-origin PDFs, simple implementation

### How it works:
1. Create a hidden iframe with the PDF URL
2. Wait for it to load
3. Print from the hidden iframe
4. Remove iframe after printing

### Advantages:
- ✅ Simple implementation
- ✅ No blob memory usage
- ✅ Works for same-origin PDFs

### Implementation:
```typescript
static async printFromHiddenFrame(documentUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const printFrame = document.createElement('iframe');
    printFrame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:none;';
    printFrame.src = documentUrl;
    
    printFrame.onload = () => {
      try {
        printFrame.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(printFrame);
          resolve(true);
        }, 1000);
      } catch (error) {
        document.body.removeChild(printFrame);
        resolve(false);
      }
    };
    
    printFrame.onerror = () => {
      document.body.removeChild(printFrame);
      resolve(false);
    };
    
    document.body.appendChild(printFrame);
  });
}
```

### Considerations:
- ⚠️ Still subject to CORS for cross-origin PDFs
- ⚠️ May not work with Firebase Storage URLs

---

## 🎯 **Option 3: PDF.js Library Approach**
**Best for:** Full PDF control, rendering, and printing

### How it works:
1. Use Mozilla's PDF.js to render PDF client-side
2. Render PDF to canvas or HTML
3. Print the rendered content

### Advantages:
- ✅ Full control over PDF rendering
- ✅ Can apply print settings (color, duplex, etc.)
- ✅ Works with any PDF source
- ✅ Can show print preview

### Implementation:
```typescript
// Install: npm install pdfjs-dist
import * as pdfjsLib from 'pdfjs-dist';

static async printWithPDFJS(documentUrl: string, settings: PrintSettings): Promise<boolean> {
  try {
    const loadingTask = pdfjsLib.getDocument(documentUrl);
    const pdf = await loadingTask.promise;
    
    // Create print container
    const printContainer = document.createElement('div');
    printContainer.style.cssText = 'position:fixed;left:-9999px;';
    
    // Render all pages
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });
      
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      const context = canvas.getContext('2d');
      await page.render({ canvasContext: context, viewport }).promise;
      
      printContainer.appendChild(canvas);
    }
    
    document.body.appendChild(printContainer);
    
    // Apply print styles
    const style = document.createElement('style');
    style.textContent = `
      @media print {
        body > * { display: none; }
        .print-container { display: block !important; }
      }
    `;
    document.head.appendChild(style);
    
    window.print();
    
    // Cleanup
    setTimeout(() => {
      document.body.removeChild(printContainer);
      document.head.removeChild(style);
    }, 1000);
    
    return true;
  } catch (error) {
    console.error('PDF.js print failed:', error);
    return false;
  }
}
```

### Considerations:
- ⚠️ Requires additional library (~500KB)
- ⚠️ More complex implementation
- ⚠️ May be slower for large PDFs

---

## 🎯 **Option 4: Object/Embed Tag Approach**
**Best for:** Alternative to iframe, sometimes bypasses CORS

### How it works:
1. Create an `<object>` or `<embed>` tag with PDF
2. Print from the object's content window
3. More permissive than iframe in some browsers

### Advantages:
- ✅ Sometimes works where iframe fails
- ✅ Simple implementation
- ✅ Native browser PDF viewer

### Implementation:
```typescript
static async printFromObject(documentUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const object = document.createElement('object');
    object.data = documentUrl;
    object.type = 'application/pdf';
    object.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;';
    
    object.onload = () => {
      try {
        const objWindow = (object as any).contentWindow || 
                         (object as any).contentDocument?.defaultView;
        if (objWindow) {
          objWindow.print();
          setTimeout(() => {
            document.body.removeChild(object);
            resolve(true);
          }, 1000);
        } else {
          document.body.removeChild(object);
          resolve(false);
        }
      } catch (error) {
        document.body.removeChild(object);
        resolve(false);
      }
    };
    
    document.body.appendChild(object);
  });
}
```

### Considerations:
- ⚠️ Still subject to CORS restrictions
- ⚠️ Browser support varies

---

## 🎯 **Option 5: Print Media Query + CSS Approach**
**Best for:** Printing current page with only PDF visible

### How it works:
1. Keep PDF in iframe for preview
2. Use CSS `@media print` to hide everything except iframe
3. Trigger `window.print()` - only PDF will print

### Advantages:
- ✅ Simple CSS-only solution
- ✅ No new windows
- ✅ Works with current setup

### Implementation:
```typescript
static async printWithMediaQuery(iframe: HTMLIFrameElement): Promise<boolean> {
  // Add print styles
  const style = document.createElement('style');
  style.id = 'print-styles';
  style.textContent = `
    @media print {
      body > * { 
        visibility: hidden !important;
        display: none !important;
      }
      iframe[title="Document Preview"],
      iframe[title="Document Preview"] * {
        visibility: visible !important;
        display: block !important;
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        height: 100% !important;
      }
    }
  `;
  document.head.appendChild(style);
  
  // Trigger print
  window.print();
  
  // Cleanup after print dialog closes
  setTimeout(() => {
    const styleEl = document.getElementById('print-styles');
    if (styleEl) {
      document.head.removeChild(styleEl);
    }
  }, 1000);
  
  return true;
}
```

### Considerations:
- ⚠️ May still print page elements
- ⚠️ Browser print dialog shows full page
- ⚠️ User needs to select "Print only this frame" if available

---

## 🎯 **Option 6: Service Worker Proxy** (Advanced)
**Best for:** Making cross-origin PDFs appear same-origin

### How it works:
1. Register a service worker
2. Intercept PDF requests
3. Fetch PDF and serve from service worker (same-origin)
4. Print from same-origin URL

### Advantages:
- ✅ Makes cross-origin PDFs same-origin
- ✅ Works with any PDF source
- ✅ No CORS issues

### Considerations:
- ⚠️ Complex implementation
- ⚠️ Requires service worker setup
- ⚠️ May have caching issues

---

## 🎯 **Option 7: Download + Auto-Print** (Mobile-friendly)
**Best for:** Android tablets, mobile devices

### How it works:
1. Download PDF to device
2. Open downloaded PDF in system viewer
3. System viewer has print option

### Advantages:
- ✅ Works on mobile/Android
- ✅ Uses system PDF viewer
- ✅ Native print integration

### Implementation:
```typescript
static async downloadAndPrint(documentUrl: string, fileName: string): Promise<boolean> {
  try {
    // Download PDF
    const link = document.createElement('a');
    link.href = documentUrl;
    link.download = fileName;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // On mobile, this opens in system viewer where user can print
    return true;
  } catch (error) {
    return false;
  }
}
```

### Considerations:
- ⚠️ Requires user to manually print from system viewer
- ⚠️ Not fully automatic

---

## 📊 Comparison Matrix

| Method | CORS Bypass | No New Window | Complexity | Mobile Support | Recommended |
|--------|-------------|--------------|------------|----------------|-------------|
| **Fetch + Blob** | ✅ Yes | ✅ Yes | Medium | ✅ Yes | ⭐⭐⭐⭐⭐ |
| Hidden Frame | ❌ No | ✅ Yes | Low | ✅ Yes | ⭐⭐⭐ |
| PDF.js | ✅ Yes | ✅ Yes | High | ⚠️ Limited | ⭐⭐⭐⭐ |
| Object/Embed | ❌ No | ✅ Yes | Low | ✅ Yes | ⭐⭐ |
| Media Query | ❌ No | ✅ Yes | Low | ✅ Yes | ⭐⭐⭐ |
| Service Worker | ✅ Yes | ✅ Yes | High | ✅ Yes | ⭐⭐⭐ |
| Download | N/A | ❌ No | Low | ✅ Yes | ⭐⭐ |

---

## 🎯 **Recommended Implementation: Option 1 (Fetch + Blob)**

### Why:
1. **Best CORS solution** - Blob URLs are same-origin
2. **No new windows** - Hidden iframe approach
3. **Works everywhere** - Desktop and mobile
4. **Full control** - Can apply print settings
5. **Reliable** - Most consistent across browsers

### Implementation Steps:
1. Modify `printFromPreview()` to use blob approach
2. Add error handling for fetch failures
3. Add loading state while fetching
4. Clean up blob URLs after printing
5. Fallback to current method if blob fails

---

## 🚀 Quick Start Implementation

Would you like me to implement **Option 1 (Fetch + Blob)**? It's the most reliable solution that will work with cross-origin PDFs from Firebase Storage.

