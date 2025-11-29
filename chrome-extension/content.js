// VPrint Kiosk Auto-Print Extension
// Content script - communicates between web app and extension

(function() {
  'use strict';

  // Check if extension is available
  function isExtensionAvailable() {
    return typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
  }

  // Send message to background script
  function sendMessage(action, data) {
    return new Promise((resolve, reject) => {
      if (!isExtensionAvailable()) {
        reject(new Error('Extension not available'));
        return;
      }

      chrome.runtime.sendMessage({ action, data }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (response && response.success) {
          resolve(response);
        } else {
          reject(new Error(response?.error || 'Unknown error'));
        }
      });
    });
  }

  // Inject print API into page
  function injectPrintAPI() {
    const script = document.createElement('script');
    script.textContent = `
      (function() {
        if (window.VPrintExtension) return;
        
        window.VPrintExtension = {
          available: ${isExtensionAvailable()},
          
          async print(documentUrl, documentName, settings) {
            try {
              const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({
                  action: 'print',
                  data: { documentUrl, documentName, settings }
                }, (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                  }
                  if (response && response.success) {
                    resolve(response);
                  } else {
                    reject(new Error(response?.error || 'Unknown error'));
                  }
                });
              });
              
              return { success: true, ...response };
            } catch (error) {
              return { success: false, error: error.message };
            }
          },
          
          async getPrinters() {
            try {
              const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({ action: 'getPrinters' }, (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                  }
                  if (response && response.success) {
                    resolve(response);
                  } else {
                    reject(new Error(response?.error || 'Unknown error'));
                  }
                });
              });
              
              return { success: true, printers: response.printers };
            } catch (error) {
              return { success: false, error: error.message };
            }
          },
          
          async setDefaultPrinter(printerId) {
            try {
              const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({ 
                  action: 'setDefaultPrinter',
                  printerId 
                }, (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                  }
                  if (response && response.success) {
                    resolve(response);
                  } else {
                    reject(new Error(response?.error || 'Unknown error'));
                  }
                });
              });
              
              return { success: true };
            } catch (error) {
              return { success: false, error: error.message };
            }
          },
          
          async getPrinterStatus() {
            try {
              const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({ action: 'getPrinterStatus' }, (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                  }
                  if (response && response.success) {
                    resolve(response);
                  } else {
                    reject(new Error(response?.error || 'Unknown error'));
                  }
                });
              });
              
              return { success: true, ...response };
            } catch (error) {
              return { success: false, error: error.message };
            }
          },
          
          async checkPrinterConnection(printerId) {
            try {
              const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({ 
                  action: 'checkPrinterConnection',
                  printerId 
                }, (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                  }
                  if (response && response.success) {
                    resolve(response);
                  } else {
                    reject(new Error(response?.error || 'Unknown error'));
                  }
                });
              });
              
              return { success: true, ...response };
            } catch (error) {
              return { success: false, error: error.message };
            }
          }
        };
        
        // Dispatch event to notify page
        window.dispatchEvent(new CustomEvent('VPrintExtensionReady', {
          detail: { available: true }
        }));
      })();
    `;
    (document.head || document.documentElement).appendChild(script);
    script.remove();
  }

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'printerStatusChanged') {
      // Notify page
      window.dispatchEvent(new CustomEvent('VPrintPrinterStatusChanged', {
        detail: {
          printerId: request.printerId,
          status: request.status
        }
      }));
    }
    sendResponse({ received: true });
  });

  // Inject API when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectPrintAPI);
  } else {
    injectPrintAPI();
  }

  // Also inject after a short delay to ensure it's available
  setTimeout(injectPrintAPI, 1000);
})();






