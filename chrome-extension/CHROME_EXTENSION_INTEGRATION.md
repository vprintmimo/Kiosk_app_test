# Chrome Extension Integration Guide

## Overview

The Chrome extension provides silent printing capabilities without showing the print dialog. This is especially useful for Android tablets in kiosk mode.

## Integration Steps

### 1. Update PrintService to Use Extension

Modify `lib/printService.ts` to check for and use the extension:

```typescript
static async silentDirectPrint(
  job: PrintJob,
  documentUrl: string
): Promise<{ success: boolean; method: string }> {
  return new Promise(async (resolve) => {
    try {
      // Check if Chrome extension is available
      if (typeof window !== 'undefined' && (window as any).VPrintExtension?.available) {
        logger.info('PrintService', 'Using Chrome extension for printing', {
          jobId: job.id,
        });

        try {
          const result = await (window as any).VPrintExtension.print(
            documentUrl,
            job.documentName || job.id,
            {
              copies: job.printSettings.copies || 1,
              orientation: job.printSettings.orientation || 'portrait',
              color: job.printSettings.color ?? false,
              duplex: job.printSettings.duplex ?? false,
              paperSize: job.printSettings.paperSize || 'A4',
            }
          );

          if (result.success) {
            logger.event('PrintService', 'extension-print:success', {
              jobId: job.id,
              printerId: result.result?.printerId,
            });
            resolve({ success: true, method: 'chrome-extension' });
            return;
          } else {
            logger.warn('PrintService', 'extension-print:failed', {
              error: result.error,
            });
            // Fall through to fallback method
          }
        } catch (error: any) {
          logger.warn('PrintService', 'extension-print:error', {
            error: error.message,
          });
          // Fall through to fallback method
        }
      }

      // Fallback to existing iframe method
      // ... existing code ...
    } catch (error: any) {
      logger.error('PrintService', 'silentDirectPrint:error', error);
      resolve({ success: false, method: 'all-methods-failed' });
    }
  });
}
```

### 2. Add Extension Detection in PrintingStatus

Update `components/PrintingStatus.tsx`:

```typescript
const [extensionAvailable, setExtensionAvailable] = useState(false);

useEffect(() => {
  // Check if extension is available
  const checkExtension = () => {
    if (typeof window !== 'undefined' && (window as any).VPrintExtension?.available) {
      setExtensionAvailable(true);
      console.log('Chrome extension detected');
    }
  };

  // Check immediately
  checkExtension();

  // Listen for extension ready event
  window.addEventListener('VPrintExtensionReady', checkExtension);

  return () => {
    window.removeEventListener('VPrintExtensionReady', checkExtension);
  };
}, []);

// Show indicator if extension is available
{extensionAvailable && (
  <div className="text-xs text-green-600 mb-2">
    ✓ Chrome extension active - Silent printing enabled
  </div>
)}
```

### 3. Add Printer Status Monitoring

```typescript
useEffect(() => {
  if (!extensionAvailable) return;

  const handleStatusChange = (event: CustomEvent) => {
    const { printerId, status } = event.detail;
    console.log('Printer status changed:', status);
    
    // Update printer status in store
    if (status === 'connected') {
      setPrinterStatus('ready');
    } else if (status === 'disconnected') {
      setPrinterStatus('disconnected');
    } else if (status === 'printing') {
      setPrinterStatus('printing');
    }
  };

  window.addEventListener('VPrintPrinterStatusChanged', handleStatusChange as EventListener);

  return () => {
    window.removeEventListener('VPrintPrinterStatusChanged', handleStatusChange as EventListener);
  };
}, [extensionAvailable, setPrinterStatus]);
```

### 4. Add Extension Installation Prompt

Create a component to prompt users to install extension:

```typescript
// components/ExtensionPrompt.tsx
export default function ExtensionPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Check if extension is available
    const checkExtension = () => {
      if (typeof window !== 'undefined' && !(window as any).VPrintExtension?.available) {
        // Check if user has dismissed prompt
        const dismissed = localStorage.getItem('extension-prompt-dismissed');
        if (!dismissed) {
          setShowPrompt(true);
        }
      }
    };

    setTimeout(checkExtension, 2000);
  }, []);

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg max-w-sm">
      <h3 className="font-bold mb-2">Install Chrome Extension</h3>
      <p className="text-sm mb-3">
        Install the VPrint extension for silent printing without dialogs.
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => {
            window.open('chrome://extensions/', '_blank');
            setShowPrompt(false);
          }}
          className="px-4 py-2 bg-white text-blue-600 rounded font-semibold"
        >
          Install
        </button>
        <button
          onClick={() => {
            localStorage.setItem('extension-prompt-dismissed', 'true');
            setShowPrompt(false);
          }}
          className="px-4 py-2 bg-blue-700 rounded"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
```

## Benefits

1. **No Print Dialog** - Completely silent printing
2. **Better Android Support** - Works reliably on Android Chrome
3. **Printer Management** - Easy printer selection and monitoring
4. **Automatic Settings** - All print settings applied automatically
5. **Error Handling** - Better error detection and reporting

## Testing

1. Install extension in Chrome
2. Open your web app
3. Check console for "Chrome extension detected"
4. Try printing - should work without dialog
5. Check extension popup for printer status

## Fallback

If extension is not available, the code automatically falls back to the existing iframe printing method, so the app still works without the extension.






