// VPrint Kiosk Auto-Print Extension
// Background service worker for print automation and printer management

let defaultPrinter = null;
let printerStatus = 'disconnected';

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('VPrint Kiosk Auto-Print Extension installed');
  loadSettings();
});

// Load saved settings
async function loadSettings() {
  const result = await chrome.storage.local.get(['defaultPrinter', 'printerStatus']);
  defaultPrinter = result.defaultPrinter || null;
  printerStatus = result.printerStatus || 'disconnected';
}

// Save settings
async function saveSettings() {
  await chrome.storage.local.set({
    defaultPrinter,
    printerStatus
  });
}

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'print') {
    handlePrint(request.data)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (request.action === 'getPrinters') {
    getPrinters()
      .then(printers => sendResponse({ success: true, printers }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'setDefaultPrinter') {
    defaultPrinter = request.printerId;
    saveSettings();
    sendResponse({ success: true });
    return true;
  }

  if (request.action === 'getPrinterStatus') {
    sendResponse({ 
      success: true, 
      status: printerStatus,
      defaultPrinter 
    });
    return true;
  }

  if (request.action === 'checkPrinterConnection') {
    checkPrinterConnection(request.printerId)
      .then(status => sendResponse({ success: true, status }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Get available printers
async function getPrinters() {
  return new Promise((resolve, reject) => {
    chrome.printing.getPrinters((printers) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(printers || []);
    });
  });
}

// Check printer connection status
async function checkPrinterConnection(printerId) {
  try {
    const printers = await getPrinters();
    const printer = printers.find(p => p.id === printerId);
    
    if (!printer) {
      printerStatus = 'disconnected';
      return { connected: false, status: 'not_found' };
    }

    // Check if printer is available
    if (printer.status === 'IDLE' || printer.status === 'PRINTING') {
      printerStatus = 'connected';
      return { connected: true, status: printer.status };
    } else {
      printerStatus = 'error';
      return { connected: false, status: printer.status };
    }
  } catch (error) {
    printerStatus = 'error';
    return { connected: false, status: 'error', error: error.message };
  }
}

// Handle print request
async function handlePrint(printData) {
  try {
    const {
      documentUrl,
      documentName,
      settings: {
        copies = 1,
        orientation = 'portrait',
        color = false,
        duplex = false,
        paperSize = 'A4'
      }
    } = printData;

    console.log('Print request received:', {
      documentName,
      copies,
      orientation,
      color,
      duplex,
      paperSize
    });

    // Get printers
    const printers = await getPrinters();
    if (printers.length === 0) {
      throw new Error('No printers available');
    }

    // Use default printer or first available
    const printerId = defaultPrinter || printers[0].id;
    const printer = printers.find(p => p.id === printerId);

    if (!printer) {
      throw new Error(`Printer ${printerId} not found`);
    }

    // Check printer status
    const connectionStatus = await checkPrinterConnection(printerId);
    if (!connectionStatus.connected) {
      throw new Error(`Printer ${printer.name} is not available: ${connectionStatus.status}`);
    }

    // Fetch document
    const response = await fetch(documentUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch document: ${response.statusText}`);
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    // Create print job
    const printJob = {
      printerId: printerId,
      title: documentName,
      ticket: {
        version: '1.0',
        print: {
          vendor_ticket_item: [
            {
              id: 'page',
              type: 'document',
              print: {
                page: {
                  media_size: {
                    width_microns: paperSize === 'A4' ? 210000 : paperSize === 'A3' ? 297000 : 216000,
                    height_microns: paperSize === 'A4' ? 297000 : paperSize === 'A3' ? 420000 : 279000,
                    is_continuous_feed: false
                  },
                  orientation: orientation === 'landscape' ? 'LANDSCAPE' : 'PORTRAIT',
                  color: {
                    type: color ? 'STANDARD_COLOR' : 'STANDARD_MONOCHROME'
                  },
                  duplex: duplex ? {
                    type: 'LONG_EDGE'
                  } : undefined,
                  copies: {
                    copies: copies
                  },
                  margins: {
                    top: 12700,  // 0.5in in microns
                    right: 12700,
                    bottom: 12700,
                    left: 12700
                  }
                }
              }
            }
          ]
        }
      }
    };

    // Submit print job
    return new Promise((resolve, reject) => {
      chrome.printing.submitJob({
        printerId: printerId,
        jobTitle: documentName,
        ticket: printJob.ticket,
        document: blobUrl
      }, (jobId) => {
        if (chrome.runtime.lastError) {
          URL.revokeObjectURL(blobUrl);
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        console.log('Print job submitted:', jobId);
        
        // Clean up blob URL after a delay
        setTimeout(() => {
          URL.revokeObjectURL(blobUrl);
        }, 5000);

        resolve({
          jobId,
          printerId,
          printerName: printer.name,
          status: 'submitted'
        });
      });
    });
  } catch (error) {
    console.error('Print error:', error);
    throw error;
  }
}

// Monitor printer status
chrome.printing.onPrinterStatusChanged.addListener((printerId, status) => {
  console.log('Printer status changed:', printerId, status);
  
  if (printerId === defaultPrinter) {
    printerStatus = status.status === 'IDLE' ? 'connected' : 
                   status.status === 'PRINTING' ? 'printing' : 'error';
    saveSettings();
    
    // Notify content script
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'printerStatusChanged',
          printerId,
          status: printerStatus
        }).catch(() => {
          // Ignore errors for tabs that don't have content script
        });
      });
    });
  }
});

// Listen for printer updates
chrome.printing.onPrintersChanged.addListener(() => {
  console.log('Printers list changed');
  // Refresh printer list
  getPrinters().then(printers => {
    console.log('Available printers:', printers);
  });
});






