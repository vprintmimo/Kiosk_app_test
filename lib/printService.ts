import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  updateDoc, 
  query, 
  where, 
  getDocs,
  Timestamp 
} from 'firebase/firestore';
import { PrintJob } from './types';
import { StatisticsService } from './statisticsService';
import { logger } from './utils';

export class PrintService {
  /**
   * Fetch print job by token or QR code
   */
  static async fetchPrintJob(identifier: string): Promise<PrintJob | null> {
    try {
      logger.event('PrintService', 'fetchPrintJob:start', { identifier });
      const jobsRef = collection(db, 'printJobs');
      
      // Try to find by token with status 'pending'
      let q = query(jobsRef, where('token', '==', identifier), where('status', '==', 'pending'));
      let querySnapshot = await getDocs(q);

      // Fallback: token without status (in case rules/data use a different state)
      if (querySnapshot.empty) {
        q = query(jobsRef, where('token', '==', identifier));
        querySnapshot = await getDocs(q);
      }

      // If not found by tokenId alias, try by tokenId with 'pending'
      if (querySnapshot.empty) {
        q = query(jobsRef, where('tokenId', '==', identifier), where('status', '==', 'pending'));
        querySnapshot = await getDocs(q);
      }

      // Fallback: tokenId without status
      if (querySnapshot.empty) {
        q = query(jobsRef, where('tokenId', '==', identifier));
        querySnapshot = await getDocs(q);
      }

      // If not found by token, try by QR code with 'pending'
      if (querySnapshot.empty) {
        q = query(jobsRef, where('qrCode', '==', identifier), where('status', '==', 'pending'));
        querySnapshot = await getDocs(q);
      }

      // Fallback: QR code without status
      if (querySnapshot.empty) {
        q = query(jobsRef, where('qrCode', '==', identifier));
        querySnapshot = await getDocs(q);
      }
      
      if (querySnapshot.empty) {
        logger.info('PrintService', 'no job found', { identifier });
        return null;
      }
      
      const jobDoc = querySnapshot.docs[0];
      const data = jobDoc.data() as any;

      // Normalize external uploader schema → kiosk schema
      const normalizedStatus: PrintJob['status'] = ((): PrintJob['status'] => {
        const s = (data.status || '').toString().toLowerCase();
        if (s === 'ready' || s === '') return 'pending';
        if (['pending','processing','printing','completed','failed'].includes(s)) return s as PrintJob['status'];
        return 'pending';
      })();

      const documentUrl: string = data.documentUrl || data.url || data.fileUrl || (Array.isArray(data.files) && data.files[0]?.url) || '';
      const documentName: string = data.documentName || data.fileName || (Array.isArray(data.files) && data.files[0]?.name) || 'document';

      const settings = data.printSettings || data.settings || {};
      const colorMode = (settings.colorMode || data.colorMode || '').toString().toLowerCase();
      const color = colorMode === 'color' || colorMode === 'colour' || colorMode === 'c' ? true : false;

      const job: PrintJob = {
        id: jobDoc.id,
        token: data.token || data.tokenId || identifier,
        qrCode: data.qrCode || data.token || data.tokenId || identifier,
        documentUrl,
        documentName,
        status: normalizedStatus,
        printSettings: {
          copies: Number(settings.copies || data.copies || 1),
          color,
          duplex: Boolean(settings.duplex ?? data.duplex ?? false),
          paperSize: (settings.paperSize || data.paperSize || 'A4') as any,
          orientation: (settings.orientation || data.orientation || 'portrait') as any,
        },
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt || new Date()),
        printedAt: data.printedAt?.toDate ? data.printedAt.toDate() : undefined,
        kioskId: data.kioskId,
        userId: data.userId || '',
        paymentStatus: data.paymentStatus || 'completed',
        amount: Number(data.amount || data.totalCost || 0),
      };
      logger.event('PrintService', 'fetchPrintJob:success', { id: jobDoc.id, status: (data as any).status });
      return job;
    } catch (error) {
      logger.error('PrintService', 'fetchPrintJob:error', error);
      throw error;
    }
  }
  
  /**
   * Update print job status
   */
  static async updateJobStatus(
    jobId: string, 
    status: PrintJob['status'],
    kioskId?: string
  ): Promise<void> {
    try {
      logger.event('PrintService', 'updateJobStatus', { jobId, status, kioskId });
      const jobRef = doc(db, 'printJobs', jobId);
      const updateData: any = { 
        status,
        updatedAt: Timestamp.now()
      };
      
      if (status === 'printing') {
        updateData.printedAt = Timestamp.now();
        if (kioskId) {
          updateData.kioskId = kioskId;
        }
      }
      
      await updateDoc(jobRef, updateData);

      // Note: Statistics updates require admin permissions
      // They will be updated when admin reviews the jobs
    } catch (error) {
      logger.error('PrintService', 'updateJobStatus:error', error);
      throw error;
    }
  }
  
  /**
   * Send print command to printer (Brother HL-L5210DN optimized)
   */
  static async printDocument(job: PrintJob): Promise<boolean> {
    try {
      // For Brother HL-L5210DN, we'll use browser print
      // The printer should be set as default in system settings
      
      // Create iframe for printing
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = job.documentUrl;
      document.body.appendChild(iframe);
      
      // Wait for document to load
      await new Promise((resolve, reject) => {
        iframe.onload = resolve;
        iframe.onerror = reject;
        setTimeout(reject, 10000); // 10s timeout
      });
      
      // Configure print settings for Brother printer
      await iframe.contentWindow?.print();
      
      // Cleanup
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
      
      return true;
    } catch (error) {
      console.error('Error printing document:', error);
      return false;
    }
  }
  
  /**
   * Smart print function that tries multiple strategies to enable printing
   * Strategy 1: Hidden iframe with auto-print (best for same-origin)
   * Strategy 2: Popup window with auto-print (works for cross-origin on Android)
   * Strategy 3: New tab with manual instructions (fallback)
   */
  static async autoPrint(job: PrintJob): Promise<{ success: boolean; method: string }> {
    return new Promise((resolve) => {
      console.log('🖨️ Attempting to enable printer for:', job.documentName);
      
      // Strategy 1: Try hidden iframe with auto-print (works if CORS allows)
      const tryIframePrint = () => {
        return new Promise<boolean>((iframeResolve) => {
          try {
            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.top = '-9999px';
            iframe.style.left = '-9999px';
            iframe.style.width = '1px';
            iframe.style.height = '1px';
            iframe.style.opacity = '0';
            iframe.style.pointerEvents = 'none';
            iframe.style.border = 'none';
            
            let loaded = false;
            let printAttempted = false;
            
            const attemptPrint = () => {
              if (loaded && !printAttempted) {
                printAttempted = true;
                try {
                  // Try to access contentWindow and trigger print
                  const contentWindow = iframe.contentWindow;
                  if (contentWindow) {
                    // Wait a bit more for PDF to fully render
                    setTimeout(() => {
                      try {
                        contentWindow.print();
                        console.log('✅ Iframe print dialog triggered');
                        iframeResolve(true);
                        // Cleanup after 5 seconds
                        setTimeout(() => {
                          if (iframe.parentNode) {
                            document.body.removeChild(iframe);
                          }
                        }, 5000);
                      } catch (e) {
                        console.log('⚠️ Iframe print failed (CORS):', e);
                        iframeResolve(false);
                        if (iframe.parentNode) {
                          document.body.removeChild(iframe);
                        }
                      }
                    }, 2000);
                  } else {
                    iframeResolve(false);
                  }
                } catch (e) {
                  console.log('⚠️ Cannot access iframe contentWindow:', e);
                  iframeResolve(false);
                  if (iframe.parentNode) {
                    document.body.removeChild(iframe);
                  }
                }
              }
            };
            
            iframe.onload = () => {
              loaded = true;
              attemptPrint();
            };
            
            iframe.onerror = () => {
              console.log('⚠️ Iframe failed to load');
              iframeResolve(false);
              if (iframe.parentNode) {
                document.body.removeChild(iframe);
              }
            };
            
            iframe.src = job.documentUrl;
            document.body.appendChild(iframe);
            
            // Timeout after 10 seconds
            setTimeout(() => {
              if (!printAttempted) {
                console.log('⚠️ Iframe print timeout');
                iframeResolve(false);
                if (iframe.parentNode) {
                  document.body.removeChild(iframe);
                }
              }
            }, 10000);
          } catch (error) {
            console.log('⚠️ Iframe strategy failed:', error);
            iframeResolve(false);
          }
        });
      };
      
      // Strategy 2: Popup window with auto-print (better for cross-origin on Android)
      const tryPopupPrint = () => {
        return new Promise<boolean>((popupResolve) => {
          try {
            const printWindow = window.open(job.documentUrl, '_print', 'width=800,height=600');
            
            if (!printWindow) {
              console.log('⚠️ Popup blocked');
              popupResolve(false);
              return;
            }
            
            console.log('📄 Popup window opened, waiting for load...');
            
            let printAttempted = false;
            
            // Try to trigger print after window loads
            const checkAndPrint = () => {
              try {
                // Check if window is still open and try to print
                if (!printWindow.closed && !printAttempted) {
                  printAttempted = true;
                  
                  // Wait for document to load, then trigger print
                  setTimeout(() => {
                    try {
                      printWindow.print();
                      console.log('✅ Popup print dialog triggered');
                      popupResolve(true);
                      
                      // Close window after 10 seconds if user doesn't interact
                      setTimeout(() => {
                        if (!printWindow.closed) {
                          printWindow.close();
                        }
                      }, 10000);
                    } catch (e) {
                      console.log('⚠️ Popup print failed:', e);
                      // Don't close - let user print manually
                      popupResolve(false);
                    }
                  }, 2500);
                }
              } catch (e) {
                console.log('⚠️ Cannot access popup window:', e);
                popupResolve(false);
              }
            };
            
            // Try multiple times as document loads
            const interval = setInterval(() => {
              if (printWindow.closed) {
                clearInterval(interval);
                if (!printAttempted) {
                  popupResolve(false);
                }
              } else {
                checkAndPrint();
              }
            }, 500);
            
            // Timeout after 8 seconds
            setTimeout(() => {
              clearInterval(interval);
              if (!printAttempted) {
                console.log('⚠️ Popup print timeout');
                popupResolve(false);
              }
            }, 8000);
          } catch (error) {
            console.log('⚠️ Popup strategy failed:', error);
            popupResolve(false);
          }
        });
      };
      
      // Strategy 3: Fallback to new tab (manual)
      const fallbackManual = () => {
        try {
          const newTab = window.open(job.documentUrl, '_blank');
          if (newTab) {
            console.log('📋 Opened in new tab (manual print required)');
            return true;
          }
          return false;
        } catch (error) {
          console.error('❌ All print strategies failed:', error);
          return false;
        }
      };
      
      // Execute strategies in sequence
      (async () => {
        // Try iframe first (fastest if it works)
        const iframeSuccess = await tryIframePrint();
        if (iframeSuccess) {
          resolve({ success: true, method: 'iframe-auto' });
          return;
        }
        
        console.log('🔄 Trying popup window strategy...');
        
        // Try popup window (works better on Android)
        const popupSuccess = await tryPopupPrint();
        if (popupSuccess) {
          resolve({ success: true, method: 'popup-auto' });
          return;
        }
        
        console.log('🔄 Falling back to manual print...');
        
        // Fallback to manual
        const manualSuccess = fallbackManual();
        resolve({ success: manualSuccess, method: manualSuccess ? 'manual-tab' : 'failed' });
      })();
    });
  }

  /**
   * Print document from preview iframe
   * This is called when user clicks the Print button in preview
   * For cross-origin PDFs, opens in new window for printing
   */
  static async printFromPreview(iframe: HTMLIFrameElement | null): Promise<{ success: boolean; method: string; needsNewWindow?: boolean }> {
    return new Promise((resolve) => {
      if (!iframe) {
        console.error('❌ No iframe provided for printing');
        resolve({ success: false, method: 'no-iframe' });
        return;
      }

      try {
        const contentWindow = iframe.contentWindow;
        const iframeSrc = iframe.src;
        
        if (!contentWindow) {
          console.error('❌ Cannot access iframe contentWindow');
          resolve({ success: false, method: 'no-content-window' });
          return;
        }

        // Wait a moment for iframe to be fully ready
        setTimeout(() => {
          try {
            // Try to trigger print dialog directly from iframe
            contentWindow.print();
            console.log('✅ Print dialog triggered from preview iframe');
            resolve({ success: true, method: 'iframe-direct' });
          } catch (error) {
            // CORS error - we need to open in new window for printing
            console.log('⚠️ CORS restriction detected, opening in new window for printing');
            
            try {
              // Remove hash parameters that might interfere
              const cleanUrl = iframeSrc.split('#')[0];
              const printWindow = window.open(cleanUrl, '_blank', 'width=800,height=600');
              
              if (!printWindow) {
                console.error('❌ Popup blocked');
                resolve({ success: false, method: 'popup-blocked' });
                return;
              }
              
              // Wait for window to load, then trigger print
              const checkAndPrint = () => {
                try {
                  if (!printWindow.closed) {
                    printWindow.print();
                    console.log('✅ Print dialog triggered from new window');
                    resolve({ success: true, method: 'new-window', needsNewWindow: true });
                  } else {
                    resolve({ success: false, method: 'window-closed' });
                  }
                } catch (e) {
                  console.log('⚠️ Could not auto-print, user can print manually');
                  resolve({ success: true, method: 'new-window-manual', needsNewWindow: true });
                }
              };
              
              // Try to print after window loads
              setTimeout(checkAndPrint, 1500);
              
              // Fallback: if print doesn't trigger automatically, window is still open for manual print
              setTimeout(() => {
                if (!printWindow.closed) {
                  console.log('📄 Window opened for manual printing');
                }
              }, 3000);
              
            } catch (fallbackError) {
              console.error('❌ Fallback print method failed:', fallbackError);
              resolve({ success: false, method: 'fallback-failed' });
            }
          }
        }, 500);
      } catch (error) {
        console.error('❌ Error in printFromPreview:', error);
        resolve({ success: false, method: 'error' });
      }
    });
  }

  /**
   * Check if Brother printer is ready
   * This is a helper method for Brother HL-L5210DN
   */
  static async checkBrotherPrinter(): Promise<{
    available: boolean;
    status: string;
  }> {
    try {
      // Check if print capability is available
      if (!window.print) {
        return { available: false, status: 'Print not supported' };
      }

      // For Brother printers, we rely on system printer status
      // In production, you might integrate with Brother's Web Services API
      return { available: true, status: 'Ready' };
    } catch (error) {
      return { available: false, status: 'Error checking printer' };
    }
  }
}
