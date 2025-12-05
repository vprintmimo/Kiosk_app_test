'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Printer, FileText, CheckCircle, AlertCircle, Clock, Eye, Instagram, Star, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { useKioskStore } from '@/lib/store';
import { PrintService } from '@/lib/printService';
import { KioskService } from '@/lib/kioskService';
import { PrintJob } from '@/lib/types';
import { playSound, logger, getStatusColor } from '@/lib/utils';
import { PrinterStatusService } from '@/lib/printerStatusService';
import PrintSettings from './PrintSettings';
import { Button } from './ui/button';
import { Capacitor } from '@capacitor/core';
import { AccessibilitySetup } from '@/lib/accessibilitySetup';
import { DocumentLoader, LoadedDocument } from '@/lib/documentLoader';
import { FileTypeUtils } from '@/lib/fileTypeUtils';
import { documentCache } from '@/lib/documentCache';

const KIOSK_ID = process.env.NEXT_PUBLIC_KIOSK_ID || 'KIOSK_001';

interface Props {
  job: PrintJob;
}

export default function PrintingStatus({ job }: Props) {
  const [status, setStatus] = useState<'processing' | 'preview' | 'printing' | 'completed' | 'failed'>('processing');
  const [progress, setProgress] = useState(0);
  const [documentLoaded, setDocumentLoaded] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(45); // seconds
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedDocumentIndex, setSelectedDocumentIndex] = useState(0);
  const [loadedDocument, setLoadedDocument] = useState<LoadedDocument | null>(null);
  const [isLoadingDocument, setIsLoadingDocument] = useState(true);
  
  // Initialize printed documents from job data (if documents already have printed flag)
  const initialPrintedDocs = useMemo(() => {
    const printed = new Set<number>();
    if (job.documents && job.documents.length > 0) {
      job.documents.forEach((doc, index) => {
        if (doc.printed) {
          printed.add(index);
        }
      });
    }
    return printed;
  }, [job.documents]);
  
  const [printedDocuments, setPrintedDocuments] = useState<Set<number>>(initialPrintedDocs);
  
  // Editable print settings state (initialized from job settings)
  const [printSettings, setPrintSettings] = useState<PrintJob['printSettings']>(job.printSettings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  
  // Accessibility service state
  const [accessibilityEnabled, setAccessibilityEnabled] = useState(false);
  const [showAccessibilityPrompt, setShowAccessibilityPrompt] = useState(false);
  
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const ratingRef = useRef<HTMLDivElement>(null);
  const { setCurrentJob, setPrinterStatus, printerStatus } = useKioskStore();

  // Get available documents (support both single and multiple documents)
  const availableDocuments = useMemo(() => {
    return job.documents && job.documents.length > 0
      ? job.documents.map((doc, index) => ({
          ...doc,
          printed: doc.printed || printedDocuments.has(index)
        }))
      : [{ url: job.documentUrl, name: job.documentName, printed: printedDocuments.has(0) }];
  }, [job.documents, job.documentUrl, job.documentName, printedDocuments]);
  
  const currentDocument = availableDocuments[selectedDocumentIndex] || availableDocuments[0];
  const isCurrentDocumentPrinted = currentDocument.printed || printedDocuments.has(selectedDocumentIndex);
  
  // Get unprinted documents count
  const unprintedCount = useMemo(() => {
    return availableDocuments.filter((doc, index) => 
      !doc.printed && !printedDocuments.has(index)
    ).length;
  }, [availableDocuments, printedDocuments]);
  
  // Check accessibility service status on mount (native Android only)
  useEffect(() => {
    const checkAccessibility = async () => {
      if (AccessibilitySetup.isNativeAndroid()) {
        const enabled = await AccessibilitySetup.isAccessibilityEnabled();
        setAccessibilityEnabled(enabled);
        if (!enabled && status === 'preview') {
          // Show prompt after a short delay so user sees document first
          setTimeout(() => setShowAccessibilityPrompt(true), 2000);
        }
      }
    };
    checkAccessibility();
  }, [status]);

  // Auto-select first unprinted document if current is printed
  useEffect(() => {
    if (isCurrentDocumentPrinted && unprintedCount > 0) {
      const firstUnprintedIndex = availableDocuments.findIndex((doc, idx) => 
        !doc.printed && !printedDocuments.has(idx)
      );
      if (firstUnprintedIndex !== -1) {
        setSelectedDocumentIndex(firstUnprintedIndex);
      }
    }
  }, [isCurrentDocumentPrinted, unprintedCount, availableDocuments, printedDocuments]);

  // Load document with caching - optimized for instant cache loading
  useEffect(() => {
    let blobUrl: string | null = null;
    let isMounted = true;

    const loadDoc = async () => {
      setIsLoadingDocument(true);
      setDocumentLoaded(false);
      
      try {
        // Check cache first for instant loading
        const cached = await documentCache.get(currentDocument.url);
        
        if (cached && isMounted) {
          // Instant load from cache - no waiting!
          const blobUrl = URL.createObjectURL(cached.blob);
          const info = FileTypeUtils.getFileTypeInfo(currentDocument.url, cached.mimeType);
          
          setLoadedDocument({
            url: currentDocument.url,
            blob: cached.blob,
            blobUrl,
            type: cached.type,
            info,
            cached: true,
            loadTime: 0, // Instant from cache
          });
          
          // Mark as loaded immediately for cached documents
          setDocumentLoaded(true);
          setIsLoadingDocument(false);
          
          logger.info('PrintingStatus', 'Document loaded instantly from cache', {
            url: currentDocument.url.substring(0, 50),
          });
          
          return;
        }
        
        // Not in cache - download it
        const loaded = await DocumentLoader.load(currentDocument.url, {
          name: currentDocument.name,
        });
        
        if (!isMounted) {
          // Component unmounted, clean up
          DocumentLoader.revokeBlobUrl(loaded.blobUrl);
          return;
        }
        
        setLoadedDocument(loaded);
        blobUrl = loaded.blobUrl;
        
        // Log performance
        logger.info('PrintingStatus', 'Document downloaded and cached', {
          url: currentDocument.url.substring(0, 50),
          loadTime: `${loaded.loadTime.toFixed(0)}ms`,
          type: loaded.type,
        });
      } catch (error) {
        console.error('Failed to load document:', error);
        logger.error('PrintingStatus', 'Document load failed', {
          url: currentDocument.url.substring(0, 50),
          error: error instanceof Error ? error.message : String(error),
        });
        
        // Fallback: set document as loaded even if caching failed
        if (isMounted) {
          setDocumentLoaded(true);
        }
      } finally {
        if (isMounted) {
          setIsLoadingDocument(false);
        }
      }
    };

    loadDoc();

    return () => {
      isMounted = false;
      if (blobUrl) {
        DocumentLoader.revokeBlobUrl(blobUrl);
      }
    };
  }, [currentDocument.url, currentDocument.name]);

  // Update print settings helper
  const updatePrintSetting = async <K extends keyof PrintJob['printSettings']>(
    key: K,
    value: PrintJob['printSettings'][K]
  ) => {
    const newSettings = { ...printSettings, [key]: value };
    setPrintSettings(newSettings);
    
    // If orientation changes, reset document loaded state to reload preview
    if (key === 'orientation') {
      setDocumentLoaded(false);
    }
    
    // Save to Firestore
    setIsSavingSettings(true);
    try {
      await PrintService.updatePrintSettings(job.id, newSettings);
      // Update job in store to reflect changes
      setCurrentJob({ ...job, printSettings: newSettings });
    } catch (error) {
      console.error('Failed to update print settings:', error);
      // Revert on error
      setPrintSettings(printSettings);
      toast.error('Failed to save print settings');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Derived values for display
  const layout = printSettings.orientation || 'portrait';
  const colorMode = printSettings.color ? 'Color' : 'B/W';
  const printType = printSettings.duplex ? 'Duplex' : 'Single';
  const copies = printSettings.copies || 1;

  // Helper function to get preview URL using FileTypeUtils
  const getPreviewUrl = (url: string, page?: number): string => {
    return FileTypeUtils.getPreviewUrl(
      url, 
      fileTypeInfo.type, 
      page, 
      printSettings.orientation
    );
  };

  // Get print-ready URL with all settings applied (for iframe printing)
  const getPrintUrl = (url: string): string => {
    // Add print settings to URL for cross-origin iframes
    const orientation = printSettings.orientation;
    const params = new URLSearchParams();
    params.set('print', 'true');
    params.set('orientation', orientation);
    params.set('grayscale', (!printSettings.color).toString());
    params.set('duplex', printSettings.duplex.toString());
    
    if (url.includes('?')) {
      return `${url}&${params.toString()}`;
    }
    return `${url}?${params.toString()}`;
  };

  // Get file type information using the new utility
  const fileTypeInfo = useMemo(() => {
    return FileTypeUtils.getFileTypeInfo(currentDocument.url);
  }, [currentDocument.url]);

  // Check if document is PDF or image (for backward compatibility)
  const isPdf = fileTypeInfo.type === 'pdf';
  const isImage = fileTypeInfo.type === 'image';

  // Get total pages for preview
  const totalPagesForPreview = currentDocument.pages || 1;
  const [previewPage, setPreviewPage] = useState(1);
  
  // Ensure page is within bounds
  const effectivePage = Math.min(Math.max(1, previewPage), totalPagesForPreview);

  // Grayscale filter (always applied since color is not available)
  const grayscale = 'grayscale(1)';

  // Container style with aspect ratio based on orientation
  const containerStyle: React.CSSProperties = {
    aspectRatio: printSettings.orientation === 'landscape' ? 297 / 210 : 210 / 297, // A4 ratio
    width: '100%',
    maxWidth: '100%',
    margin: '0 auto',
  };

  // Content style with grayscale filter
  const contentStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    filter: grayscale,
  };

  // Render single preview (for PDF or image)
  const renderSinglePreview = (url: string, page?: number) => {
    if (isPdf) {
      return (
        <iframe
          title={`preview-${currentDocument.name}-${page || effectivePage}`}
          src={getPreviewUrl(url, page || effectivePage)}
          style={{ ...contentStyle, border: '0' }}
          className="w-full h-full"
        />
      );
    } else if (isImage) {
      return (
        <img
          src={url}
          alt={currentDocument.name}
          style={contentStyle}
          className="w-full h-full object-contain"
        />
      );
    }
    // Fallback for other file types
    return (
      <iframe
        title={`preview-${currentDocument.name}`}
        src={url}
        style={{ ...contentStyle, border: '0' }}
        className="w-full h-full"
      />
    );
  };

  // Countdown timer for printing
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (status === 'printing' && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [status, timeRemaining]);

  // Handle global mouse up to stop dragging
  useEffect(() => {
    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
        if (rating > 0) {
          KioskService.logActivity(KIOSK_ID, 'rating_submitted', {
            jobId: job.id,
            rating: rating
          }).catch(console.error);
        }
      }
    };

    if (isDragging) {
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, rating, job.id]);

  // Monitor job status from Firestore (Pi print server will update status)
  useEffect(() => {
    // Start monitoring job status changes from Firestore
    const unsubscribe = PrintService.monitorJobStatus(job.id, (updatedJob, newStatus) => {
      if (!updatedJob) {
        logger.warn('PrintingStatus', 'Job not found in Firestore', { jobId: job.id });
        return;
      }

      // Update local status based on Firestore status
      logger.info('PrintingStatus', 'Status update from Firestore', { 
        jobId: job.id, 
        status: newStatus 
      });

      // Map Firestore status to component status
      // IMPORTANT: Don't auto-trigger printing - user must click Print button
      if (newStatus === 'pending' || newStatus === 'ready') {
        setStatus('preview');
        setProgress(20);
        setPrinterStatus('ready');
        // Don't show toast - user will click Print button
      } else if (newStatus === 'processing') {
        setStatus('preview'); // Show preview instead of processing
        setProgress(20);
        setPrinterStatus('ready');
      } else if (newStatus === 'printing') {
        // Only update to printing if user already clicked print button (status is already 'printing')
        // Otherwise, keep showing preview so user can click the button
        if (status === 'printing') {
          setProgress(70);
          setPrinterStatus('printing');
          toast.info('Sending print job to server...', { duration: 2000 });
        } else {
          // Firestore says printing but user hasn't clicked - show preview
          setStatus('preview');
          setProgress(20);
          setPrinterStatus('ready');
        }
      } else if (newStatus === 'completed') {
        // Only show completed if we were actually printing
        if (status === 'printing' || status === 'preview') {
          setStatus('completed');
          setProgress(100);
          setPrinterStatus('ready');
          playSound('success');
          toast.success('Print completed successfully!', { duration: 3000 });
        }
        
        // Mark all documents as printed
        setPrintedDocuments(new Set(availableDocuments.map((_, idx) => idx)));
        
        // Return to main screen after delay
        setTimeout(() => {
          setCurrentJob(null);
          setPrinterStatus('ready');
        }, 5000);
      } else if (newStatus === 'failed') {
        setStatus('failed');
        setProgress(0);
        setPrinterStatus('error');
        playSound('error');
        const errorMsg = updatedJob.error || 'Print job failed';
        toast.error(`Print failed: ${errorMsg}`, { duration: 5000 });
        
        // Reset after delay
        setTimeout(() => {
          setCurrentJob(null);
          setPrinterStatus('ready');
        }, 5000);
      }

      // Update job in store with latest data
      setCurrentJob(updatedJob);
    });

    // Initial status check - Always start in preview mode for user to review and click print
    const currentStatus = job.status || 'pending';
    if (currentStatus === 'pending' || currentStatus === 'ready') {
      setStatus('preview');
      setProgress(20);
      // Don't show toast - user will click Print button when ready
    } else if (currentStatus === 'processing') {
      setStatus('preview'); // Show preview instead of processing
      setProgress(20);
    } else if (currentStatus === 'printing') {
      // If job is already printing, still show preview so user can see what's happening
      // But don't auto-trigger - only show status
      setStatus('preview');
      setProgress(20);
    } else if (currentStatus === 'completed') {
      setStatus('completed');
      setProgress(100);
    } else if (currentStatus === 'failed') {
      setStatus('preview'); // Show preview so user can retry
      setProgress(20);
    }

    // Cleanup listener on unmount
    return () => {
      unsubscribe();
    };
  }, [job.id, setCurrentJob, setPrinterStatus, availableDocuments.length]);

  const handlePrint = async () => {
    console.log('🖨️ [PrintingStatus] handlePrint called!', {
      status,
      jobId: job.id,
      documentUrl: currentDocument.url,
      documentLoaded,
      isCurrentDocumentPrinted,
    });
    
    try {
      // Reset status from failed if retrying
      if (status === 'failed') {
        console.log('🔄 [PrintingStatus] Resetting from failed status');
        setStatus('preview');
        setProgress(20);
      }
      
      // Update status to printing
      console.log('📤 [PrintingStatus] Setting status to printing');
      setStatus('printing');
      setProgress(30);
      
      // Update job status in Firestore
      console.log('💾 [PrintingStatus] Updating job status in Firestore');
      await PrintService.updateJobStatus(job.id, 'printing', KIOSK_ID);
      
      // Get current document URL
      const documentUrl = currentDocument.url;
      console.log('📄 [PrintingStatus] Document URL:', documentUrl);
      
      if (!documentUrl) {
        console.error('❌ [PrintingStatus] No document URL found!');
        toast.error('No document URL found');
        setStatus('failed');
        return;
      }

      // Use FastAPI print server
      // logger.info('PrintingStatus', 'handlePrint:using-fastapi', {
      //   jobId: job.id,
      //   documentUrl: documentUrl.substring(0, 100) + '...',
      // });
      console.log('[PrintingStatus] handlePrint:using-fastapi', {
        jobId: job.id,
        documentUrl: documentUrl.substring(0, 100) + '...',
      });

      toast.info('Sending print job to server...', {
        duration: 2000,
      });

      console.log('🚀 [PrintingStatus] Calling printWithFastAPI...');
      const printResult = await PrintService.printWithFastAPI(job, documentUrl);
      console.log('📥 [PrintingStatus] printWithFastAPI result:', printResult);

      if (printResult.success) {
        // If we have a CUPS job id from FastAPI, poll its status to reflect real printer state
        if (printResult.cupsJobId != null && !Number.isNaN(printResult.cupsJobId)) {
          console.log('🕒 [PrintingStatus] Polling FastAPI job status', {
            cupsJobId: printResult.cupsJobId,
          });

          setStatus('printing');
          setProgress(60);
          setPrinterStatus('printing');

          const { finalState } = await PrintService.waitForFastAPIJob(printResult.cupsJobId);
          console.log('✅ [PrintingStatus] FastAPI job final state', {
            cupsJobId: printResult.cupsJobId,
            finalState,
          });

          if (finalState === 'completed') {
            // Mark document as printed locally
            const newPrintedDocs = new Set(printedDocuments);
            newPrintedDocs.add(selectedDocumentIndex);
            setPrintedDocuments(newPrintedDocs);

            // Update Firestore job status to completed
            await PrintService.updateJobStatus(job.id, 'completed', KIOSK_ID);

            setStatus('completed');
            setProgress(100);
            setPrinterStatus('ready');

            toast.success('Print completed successfully!', {
              duration: 3000,
            });

            await KioskService.logActivity(KIOSK_ID, 'print_job_completed', {
              jobId: job.id,
              documentIndex: selectedDocumentIndex,
              documentName: currentDocument.name,
              printMethod: 'fastapi-print-server',
              cupsJobId: printResult.cupsJobId,
            });

            playSound('success');
          } else {
            // Any non-completed terminal state from CUPS is treated as failure
            await PrintService.updateJobStatus(job.id, 'failed', KIOSK_ID);

            setStatus('failed');
            setProgress(0);
            setPrinterStatus('error');

            const msg = `Print failed (printer state: ${finalState})`;
            toast.error(msg, { duration: 5000 });
            playSound('error');

            await KioskService.logActivity(KIOSK_ID, 'print_job_failed', {
              jobId: job.id,
              documentIndex: selectedDocumentIndex,
              documentName: currentDocument.name,
              printMethod: 'fastapi-print-server',
              cupsJobId: printResult.cupsJobId,
              printerState: finalState,
            });
          }
        } else {
          // Fallback: legacy behavior when server doesn't return a CUPS job id
          const newPrintedDocs = new Set(printedDocuments);
          newPrintedDocs.add(selectedDocumentIndex);
          setPrintedDocuments(newPrintedDocs);

          await PrintService.updateJobStatus(job.id, 'completed', KIOSK_ID);

          setStatus('completed');
          setProgress(100);

          toast.success('Print job sent successfully!', {
            duration: 3000,
          });

          await KioskService.logActivity(KIOSK_ID, 'print_job_completed', {
            jobId: job.id,
            documentIndex: selectedDocumentIndex,
            documentName: currentDocument.name,
            printMethod: 'fastapi-print-server',
          });

          playSound('success');
        }
      } else {
        // logger.error('PrintingStatus', 'handlePrint:failed', {
        //   error: printResult.error || 'Unknown error',
        //   jobId: job.id,
        //   method: printResult.method || 'unknown',
        // });
        const errorDetails = {
          error: printResult.error || 'Unknown error',
          jobId: job.id,
          method: printResult.method || 'unknown',
          documentUrl: currentDocument.url?.substring(0, 100) || 'NO URL',
          documentName: currentDocument.name,
        };
        console.error('[PrintingStatus] handlePrint:failed', errorDetails);

        setStatus('failed');
        setProgress(0);
        toast.error(`Print failed: ${printResult.error || 'Unknown error'}`, {
          duration: 5000,
        });

        // Don't update job status to failed immediately - allow retry
        // Only update if user doesn't retry after some time

        // Log activity
        await KioskService.logActivity(KIOSK_ID, 'print_job_failed', {
          jobId: job.id,
          documentIndex: selectedDocumentIndex,
          documentName: currentDocument.name,
          error: printResult.error,
          printMethod: 'fastapi-print-server',
        });
      }
    } catch (error: any) {
      // logger.error('PrintingStatus', 'handlePrint:error', {
      //   error: error?.message || String(error),
      //   stack: error?.stack,
      //   jobId: job.id,
      // });
      console.error('[PrintingStatus] handlePrint:error', {
        error: error?.message || String(error),
        stack: error?.stack,
        jobId: job.id,
      });
      setStatus('failed');
      setProgress(0);
      toast.error(`Print error: ${error?.message || 'Unknown error'}`, {
        duration: 5000,
      });
      
      // Don't update job status to failed immediately - allow retry
      // Only update if user doesn't retry after some time
    }
  };

  const handleDocumentLoad = async () => {
    setDocumentLoaded(true);
    setProgress(100);
    setIsLoadingDocument(false);
    
    // Set status to preview when document loads
    if (status === 'processing') {
      setStatus('preview');
    }
  };

  // Update document loaded state when loadedDocument changes (for cached documents)
  useEffect(() => {
    if (loadedDocument && loadedDocument.cached) {
      // Cached documents are ready immediately - don't wait for iframe
      setDocumentLoaded(true);
      setProgress(100);
      setIsLoadingDocument(false);
      
      if (status === 'processing') {
        setStatus('preview');
      }
    }
  }, [loadedDocument, status]);

  const getStatusIcon = () => {
    switch (status) {
      case 'processing':
        return <Clock className="w-16 h-16 text-[#1e3a8a] animate-spin-slow" />;
      case 'preview':
        return <Eye className="w-16 h-16 text-[#1e3a8a]" />;
      case 'printing':
        return <Printer className="w-16 h-16 text-[#1e3a8a] animate-pulse" />;
      case 'completed':
        return <CheckCircle className="w-16 h-16 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-16 h-16 text-red-500" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'processing':
        return 'Preparing your document...';
      case 'preview':
        return 'Review your document and click Print when ready.';
      case 'printing':
        return 'Sending print job to server...';
      case 'completed':
        return 'Print job sent successfully!';
      case 'failed':
        return 'Print failed. Please contact support.';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full h-full bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#1e40af] p-4 md:p-6 lg:p-8"
    >
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 right-10 w-64 h-64 bg-white/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-10 left-10 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Header - Preview + Printer Status */}
      <div className="relative mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-white uppercase tracking-wide drop-shadow-lg">
          Preview
        </h1>
        <div className="flex items-center gap-3 bg-white/10 backdrop-blur-lg px-4 py-2 rounded-full border border-white/20 shadow-xl">
          <div className={`w-3 h-3 rounded-full ${getStatusColor(printerStatus)} shadow-lg`} />
          <span className="text-xs text-white/90 font-medium">Printer</span>
          <span className="text-sm font-bold capitalize text-white">
            {printerStatus}
          </span>
        </div>
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="flex flex-col lg:flex-row gap-4 md:gap-6 h-[calc(100vh-120px)]">
        {/* Left Panel - Print Settings (1/3 width) */}
        <div className="w-full lg:w-1/3 flex flex-col">
          <div className="relative bg-white/10 backdrop-blur-xl border-2 border-white/20 rounded-3xl p-4 md:p-6 flex-1 flex flex-col overflow-y-auto shadow-2xl">
            {/* Greeting */}
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <p className="text-lg md:text-xl font-semibold text-white drop-shadow-lg">
                  Hello, {job.userName || (job.userId ? job.userId.split('@')[0] : 'User')}
                </p>
                {isSavingSettings && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-2 text-xs text-gray-500"
                  >
                    <Clock className="w-3 h-3 animate-spin" />
                    <span>Saving...</span>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Document Selector (if multiple documents) */}
            {availableDocuments.length > 1 && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Document {unprintedCount > 0 && `(${unprintedCount} remaining)`}
                </label>
                <select
                  value={selectedDocumentIndex}
                  onChange={(e) => {
                    setSelectedDocumentIndex(Number(e.target.value));
                    setDocumentLoaded(false); // Reset loaded state when changing document
                    setPreviewPage(1); // Reset to first page
                  }}
                  className="w-full bg-white/20 backdrop-blur-sm border-2 border-white/30 rounded-lg px-4 py-3 text-sm md:text-base text-white placeholder-white/50 focus:outline-none focus:border-white focus:ring-2 focus:ring-white/50"
                >
                  {availableDocuments.map((doc, index) => {
                    const isPrinted = doc.printed || printedDocuments.has(index);
                    return (
                      <option key={index} value={index}>
                        {doc.name || `Document ${index + 1}`} {isPrinted ? '✓ Printed' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* File Name */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">File name</label>
              <div className={`border-2 rounded-lg px-4 py-3 ${
                isCurrentDocumentPrinted 
                  ? 'bg-green-50 border-green-200' 
                  : 'bg-white/20 backdrop-blur-sm border-white/30'
              }`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm md:text-base text-white truncate flex-1">
                    {currentDocument.name}
                  </p>
                  {isCurrentDocumentPrinted && (
                    <span className="ml-2 text-green-600 font-semibold text-sm">✓ Printed</span>
                  )}
                </div>
              </div>
            </div>

            {/* Enhanced Print Settings Component (Read-Only for Kiosk) */}
            <PrintSettings
              job={job}
              printSettings={printSettings}
              currentDocument={currentDocument}
              isSavingSettings={isSavingSettings}
              isCurrentDocumentPrinted={isCurrentDocumentPrinted}
              readOnly={true} // Kiosk mode: users cannot change settings
            />
          </div>

          {/* Auto-Printing Status - Below Left Panel */}
          {status === 'printing' ? (
            <div className="w-full mt-4 py-4 md:py-5 text-xl md:text-2xl font-black text-white rounded-2xl bg-[#1e3a8a] border-2 border-[#1e3a8a] text-center">
              <div className="flex items-center justify-center gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-6 h-6 border-3 border-white border-t-transparent rounded-full"
                />
                Printing...
              </div>
            </div>
          ) : isCurrentDocumentPrinted ? (
            <div className="w-full mt-4 py-4 md:py-5 text-xl md:text-2xl font-black text-green-600 rounded-2xl bg-green-50 border-2 border-green-200 text-center">
              ✓ Already Printed
            </div>
          ) : documentLoaded ? (
            <>
              {status === 'preview' ? (
                <Button
                  onClick={(e) => {
                    console.log('🔘 [PrintingStatus] Print button clicked!', {
                      status,
                      documentLoaded,
                      isCurrentDocumentPrinted,
                      currentDocument: currentDocument.url,
                    });
                    e.preventDefault();
                    handlePrint();
                  }}
                  disabled={!documentLoaded || isCurrentDocumentPrinted}
                  className="w-full mt-4 py-6 md:py-8 text-xl md:text-2xl font-black text-white rounded-2xl bg-[#1e3a8a] border-2 border-[#1e3a8a] hover:bg-[#1e40af] hover:border-[#1e40af] transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Printer className="w-6 h-6 md:w-8 md:h-8 mr-2 inline" />
                  Print Document
                </Button>
              ) : status === 'processing' ? (
                <div className="w-full mt-4 py-4 md:py-5 text-lg md:text-xl font-semibold text-[#1e3a8a] rounded-2xl bg-blue-50 border-2 border-blue-200 text-center">
                  <div className="mb-2">📥 Loading document...</div>
                  <div className="text-sm text-gray-600">Please wait</div>
                </div>
              ) : (status as any) === 'printing' ? (
                <div className="w-full mt-4 py-4 md:py-5 text-lg md:text-xl font-semibold text-[#1e3a8a] rounded-2xl bg-blue-50 border-2 border-blue-200 text-center">
                  <div className="mb-2">🖨️ Sending to print server...</div>
                  <div className="text-sm text-gray-600">Please wait while your document is sent</div>
                </div>
              ) : status === 'completed' ? (
                <div className="w-full mt-4 py-4 md:py-5 text-lg md:text-xl font-semibold text-green-600 rounded-2xl bg-green-50 border-2 border-green-200 text-center">
                  <div className="mb-2">✓ Print job sent!</div>
                  <div className="text-sm text-gray-600">Your document has been sent to the printer</div>
                </div>
              ) : status === 'failed' ? (
                <div className="w-full mt-4 space-y-3">
                  <div className="py-4 md:py-5 text-lg md:text-xl font-semibold text-red-600 rounded-2xl bg-red-50 border-2 border-red-200 text-center">
                    <div className="mb-2">✗ Print failed</div>
                    <div className="text-sm text-gray-600">Please try again</div>
                  </div>
                  <Button
                    onClick={(e) => {
                      console.log('🔘 [PrintingStatus] Retry button clicked!', {
                        status,
                        documentLoaded,
                        currentDocument: currentDocument.url,
                      });
                      e.preventDefault();
                      handlePrint();
                    }}
                    disabled={!documentLoaded}
                    className="w-full py-6 md:py-8 text-xl md:text-2xl font-black text-white rounded-2xl bg-[#1e3a8a] border-2 border-[#1e3a8a] hover:bg-[#1e40af] hover:border-[#1e40af] transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Printer className="w-6 h-6 md:w-8 md:h-8 mr-2 inline" />
                    Retry Print
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="w-full mt-4 py-4 md:py-5 text-xl md:text-2xl font-black text-white rounded-2xl bg-white/10 backdrop-blur-sm border-2 border-white/20 text-center shadow-xl">
              Loading Document...
            </div>
          )}
          
          {/* Accessibility Service Setup Prompt */}
          {showAccessibilityPrompt && AccessibilitySetup.isNativeAndroid() && !accessibilityEnabled && documentLoaded && !isCurrentDocumentPrinted && (
            <div className="mt-4 p-4 bg-amber-50 border-2 border-amber-300 rounded-xl shadow-sm">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-900 mb-2">
                    Enable Auto-Print for Best Experience
                  </p>
                  <p className="text-xs text-amber-800 mb-3">
                    Turn on VPrint Auto-Print accessibility service to enable automatic printing without dialogs.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        AccessibilitySetup.showSetupDialog();
                      }}
                      className="text-xs bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition font-semibold"
                    >
                      View Instructions
                    </button>
                    <button
                      onClick={() => {
                        AccessibilitySetup.markSetupComplete();
                        setAccessibilityEnabled(true);
                        setShowAccessibilityPrompt(false);
                      }}
                      className="text-xs bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                    >
                      I've Enabled It
                    </button>
                    <button
                      onClick={() => setShowAccessibilityPrompt(false)}
                      className="text-xs text-white/80 px-2 hover:text-white"
                    >
                      Later
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Info Message - Print Instructions */}
          {documentLoaded && !isCurrentDocumentPrinted && status === 'preview' && (
            <>
              <div className="mt-3 p-3 bg-blue-50 border-2 border-blue-200 rounded-lg">
                <p className="text-xs md:text-sm text-blue-800 text-center font-semibold">
                  📄 Review your document above, then click the Print button to send it to the printer.
                </p>
              </div>
            </>
          )}
          
          {/* Show message if all documents are printed */}
          {unprintedCount === 0 && availableDocuments.length > 1 && (
            <div className="mt-4 p-4 bg-green-50 border-2 border-green-200 rounded-lg">
              <p className="text-sm md:text-base text-green-800 font-semibold text-center">
                ✓ All documents have been printed
              </p>
            </div>
          )}
        </div>

        {/* Right Panel - Document Preview (2/3 width) */}
        <div className="w-full lg:w-2/3 flex flex-col">
          <div className="relative bg-white/10 backdrop-blur-xl border-2 border-white/20 rounded-3xl p-4 md:p-6 flex flex-col h-full shadow-2xl">
            {/* Document Preview Header */}
            <h2 className="text-xl md:text-2xl font-bold text-white mb-4 text-center flex-shrink-0 drop-shadow-lg">
              Document preview
            </h2>

            {/* Enhanced Preview Area with Grayscale, Orientation, and Duplex Preview */}
            <div className="flex-1 relative bg-white/5 backdrop-blur-sm rounded-lg border-2 border-white/20 overflow-auto shadow-inner" style={{ minHeight: '600px', height: 'calc(100vh - 250px)' }}>
              {(!documentLoaded || isLoadingDocument) && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
                  <div className="text-center">
                    <Clock className="w-12 h-12 text-gray-400 animate-spin mx-auto mb-2" />
                    <p className="text-gray-600">
                      {loadedDocument?.cached ? 'Loading from cache...' : 'Loading document...'}
                    </p>
                    {loadedDocument && !loadedDocument.cached && (
                      <p className="text-xs text-gray-500 mt-2">
                        First time loading - this will be faster next time
                      </p>
                    )}
                  </div>
                </div>
              )}
              
              {/* Page Navigation (if multiple pages) */}
              {totalPagesForPreview > 1 && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-white/20 backdrop-blur-lg px-4 py-2 rounded-lg border-2 border-white/30 shadow-xl">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPreviewPage(Math.max(1, previewPage - 1));
                      setDocumentLoaded(false);
                    }}
                    disabled={previewPage <= 1}
                  >
                    ←
                  </Button>
                  <span className="text-sm font-semibold text-gray-700 min-w-[80px] text-center">
                    Page {effectivePage} / {totalPagesForPreview}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPreviewPage(Math.min(totalPagesForPreview, previewPage + 1));
                      setDocumentLoaded(false);
                    }}
                    disabled={previewPage >= totalPagesForPreview}
                  >
                    →
                  </Button>
                </div>
              )}

              {/* Preview Container with Orientation-based Aspect Ratio */}
              <div className="p-4 md:p-6 flex items-center justify-center min-h-full">
                {/* Always use single-frame preview for performance (even in duplex mode) */}
                <div className="relative w-full" style={containerStyle}>
                  {/* Use cached blob URL if available, otherwise fallback to original URL */}
                  {loadedDocument && (() => {
                    // Always use cached blob URL if available for instant loading
                    const previewUrl = loadedDocument.blobUrl;
                    const previewSrc = isPdf || fileTypeInfo.type === 'text' 
                      ? getPreviewUrl(previewUrl, effectivePage)
                      : previewUrl;

                    if (isPdf || fileTypeInfo.type === 'text') {
                      return (
                        <iframe
                          ref={iframeRef}
                          title={`preview-${currentDocument.name}-${effectivePage}`}
                          src={previewSrc}
                          onLoad={handleDocumentLoad}
                          style={{ ...contentStyle, border: '0' }}
                          className="w-full h-full"
                          key={`${selectedDocumentIndex}-${printSettings.orientation}-${effectivePage}-${loadedDocument.cached ? 'cached' : 'fresh'}`}
                        />
                      );
                    } else if (isImage) {
                      return (
                        <img
                          ref={iframeRef as any}
                          src={previewSrc}
                          alt={currentDocument.name}
                          onLoad={handleDocumentLoad}
                          style={contentStyle}
                          className="w-full h-full object-contain"
                          key={`${selectedDocumentIndex}-${printSettings.orientation}-${loadedDocument.cached ? 'cached' : 'fresh'}`}
                        />
                      );
                    } else {
                      // For other file types (Word, PowerPoint, etc.), use appropriate viewer
                      if (fileTypeInfo.previewMethod === 'object') {
                        // Use Google Docs Viewer for Office files
                        const viewerUrl = FileTypeUtils.getPreviewUrl(currentDocument.url, fileTypeInfo.type);
                        return (
                          <iframe
                            ref={iframeRef}
                            title={`preview-${currentDocument.name}`}
                            src={viewerUrl}
                            onLoad={handleDocumentLoad}
                            style={{ ...contentStyle, border: '0' }}
                            className="w-full h-full"
                            key={`${selectedDocumentIndex}-${printSettings.orientation}-${loadedDocument.cached ? 'cached' : 'fresh'}`}
                          />
                        );
                      } else {
                        // Fallback to iframe
                        return (
                          <iframe
                            ref={iframeRef}
                            title={`preview-${currentDocument.name}`}
                            src={previewSrc}
                            onLoad={handleDocumentLoad}
                            style={{ ...contentStyle, border: '0' }}
                            className="w-full h-full"
                            key={`${selectedDocumentIndex}-${printSettings.orientation}-${effectivePage}-${loadedDocument.cached ? 'cached' : 'fresh'}`}
                          />
                        );
                      }
                    }
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Printing Status Bar - Modern Design */}
      {status === 'printing' && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed bottom-0 left-0 right-0 z-50"
        >
          <div className="bg-gradient-to-r from-[#1e3a8a] via-[#2563eb] to-[#1e3a8a] shadow-2xl">
            <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-5">
              {/* Header with Status */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-8 h-8 md:w-10 md:h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/30"
                  >
                    <Printer className="w-4 h-4 md:w-5 md:h-5 text-white" />
                  </motion.div>
                  <div>
                    <h3 className="text-sm md:text-base font-semibold text-white/90 uppercase tracking-wide">
                      Printing in Progress
                    </h3>
                    <p className="text-xs md:text-sm text-white/70">
                      {currentDocument?.name || job.documentName}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg md:text-2xl font-bold text-white">
                    {progress}%
                  </div>
                  <div className="text-xs md:text-sm text-white/70">
                    Complete
                  </div>
                </div>
              </div>

              {/* Modern Progress Bar */}
              <div className="relative h-2 md:h-3 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
                {/* Animated Shimmer Effect */}
                <motion.div
                  animate={{
                    x: ['-100%', '200%'],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                />
                
                {/* Progress Fill with Gradient */}
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="absolute top-0 left-0 h-full bg-gradient-to-r from-white via-white/90 to-white rounded-full shadow-lg"
                >
                  {/* Inner Glow */}
                  <div className="absolute inset-0 bg-white/50 blur-sm" />
                </motion.div>

                {/* Progress Markers */}
                {[0, 25, 50, 75, 100].map((marker) => (
                  <div
                    key={marker}
                    className={`absolute top-1/2 -translate-y-1/2 w-1 h-1 rounded-full ${
                      progress >= marker ? 'bg-white' : 'bg-white/30'
                    }`}
                    style={{ left: `${marker}%` }}
                  />
                ))}
              </div>

              {/* Status Info Row */}
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/20">
                <div className="flex items-center gap-4 md:gap-6">
                  {/* Time Remaining */}
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span className="text-xs md:text-sm text-white/90 font-medium">
                      {String(Math.floor(timeRemaining / 60)).padStart(2, '0')}:{String(timeRemaining % 60).padStart(2, '0')} remaining
                    </span>
                  </div>
                  
                  {/* Page Info */}
                  {currentDocument && (
                    <div className="hidden md:flex items-center gap-2 text-xs text-white/70">
                      <span>•</span>
                      <span>{currentDocument.pages || 1} page{currentDocument.pages !== 1 ? 's' : ''}</span>
                    </div>
                  )}
                </div>

                {/* Status Indicator */}
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="w-2 h-2 bg-white rounded-full"
                  />
                  <span className="text-xs md:text-sm text-white/90 font-medium uppercase tracking-wide">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {status === 'completed' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex flex-col"
        >
          {/* White Top Section (30%) */}
          <div className="h-[30vh] bg-white flex items-start justify-center pt-8 md:pt-12">
            <motion.h1
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-6xl md:text-8xl lg:text-9xl font-black text-[#1e3a8a] uppercase tracking-tight"
              style={{ lineHeight: '0.9' }}
            >
              PRINT COMPLETE...!
            </motion.h1>
          </div>

          {/* Dark Blue Bottom Section (70%) */}
          <div className="flex-1 bg-[#1e3a8a] flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 px-4 md:px-8 py-8 md:py-12">
            {/* Left Side - Collect Now */}
            <motion.div
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex flex-col items-center justify-center text-center"
            >
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-white uppercase mb-6 md:mb-8 tracking-wider">
                COLLECT NOW
              </h2>
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6, type: 'spring', stiffness: 200 }}
                className="relative"
              >
                <Printer className="w-32 h-32 md:w-40 md:h-40 lg:w-48 lg:h-48 text-white stroke-[3]" />
              </motion.div>
            </motion.div>

            {/* Center - Star Rating */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="flex flex-col items-center justify-center text-center"
            >
              <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white uppercase mb-4 md:mb-6 tracking-wide">
                Rate Your Experience
              </h3>
              {/* Draggable Star Rating */}
              <div
                ref={ratingRef}
                className="flex gap-2 md:gap-3 lg:gap-4 items-center cursor-pointer select-none"
                onMouseMove={(e) => {
                  if (!ratingRef.current) return;
                  const rect = ratingRef.current.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const starWidth = rect.width / 5;
                  const newRating = Math.min(5, Math.max(1, Math.ceil(x / starWidth)));
                  setHoveredRating(newRating);
                }}
                onMouseLeave={() => setHoveredRating(0)}
                onMouseDown={(e) => {
                  setIsDragging(true);
                  if (!ratingRef.current) return;
                  const rect = ratingRef.current.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const starWidth = rect.width / 5;
                  const newRating = Math.min(5, Math.max(1, Math.ceil(x / starWidth)));
                  setRating(newRating);
                  playSound('success');
                }}
                onMouseMoveCapture={(e) => {
                  if (isDragging && ratingRef.current) {
                    const rect = ratingRef.current.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const starWidth = rect.width / 5;
                    const newRating = Math.min(5, Math.max(1, Math.ceil(x / starWidth)));
                    setRating(newRating);
                  }
                }}
                onMouseUp={() => {
                  setIsDragging(false);
                  if (rating > 0) {
                    // Log rating to Firebase
                    KioskService.logActivity(KIOSK_ID, 'rating_submitted', {
                      jobId: job.id,
                      rating: rating
                    }).catch(console.error);
                  }
                }}
                onTouchMove={(e) => {
                  if (!ratingRef.current) return;
                  const touch = e.touches[0];
                  const rect = ratingRef.current.getBoundingClientRect();
                  const x = touch.clientX - rect.left;
                  const starWidth = rect.width / 5;
                  const newRating = Math.min(5, Math.max(1, Math.ceil(x / starWidth)));
                  setRating(newRating);
                  setHoveredRating(newRating);
                }}
                onTouchEnd={() => {
                  if (rating > 0) {
                    playSound('success');
                    KioskService.logActivity(KIOSK_ID, 'rating_submitted', {
                      jobId: job.id,
                      rating: rating
                    }).catch(console.error);
                  }
                }}
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const activeRating = hoveredRating || rating;
                  const isActive = star <= activeRating;
                  return (
                    <motion.div
                      key={star}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      className="relative"
                    >
                      <Star
                        className={`w-10 h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 transition-all duration-200 ${
                          isActive
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'fill-gray-400 text-gray-400'
                        }`}
                        strokeWidth={2}
                      />
                    </motion.div>
                  );
                })}
              </div>
              {rating > 0 && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-white text-lg md:text-xl font-semibold mt-4"
                >
                  Thank you for your feedback!
                </motion.p>
              )}
            </motion.div>

            {/* Right Side - Instagram QR Code */}
            <motion.div
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-col items-center justify-center text-center"
            >
              {/* QR Code - Using external QR code API or placeholder */}
              <div className="w-48 h-48 md:w-56 md:h-56 lg:w-64 lg:h-64 bg-white rounded-lg p-4 mb-4 flex items-center justify-center shadow-2xl">
                {/* Replace with your actual Instagram URL */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://instagram.com/mimo')}`}
                  alt="Instagram QR Code"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    // Fallback to placeholder if QR code fails to load
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent) {
                      parent.innerHTML = `
                        <div class="w-full h-full bg-white border-4 border-gray-300 rounded flex items-center justify-center relative">
                          <svg class="w-12 h-12 md:w-16 md:h-16 text-pink-500" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                          </svg>
                        </div>
                      `;
                    }
                  }}
                />
              </div>
              <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white uppercase tracking-wide">
                Follow us on Instagram
              </p>
            </motion.div>
          </div>

          {/* Auto-return after delay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2 }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2"
          >
            <motion.button
              onClick={() => {
                setCurrentJob(null);
                setPrinterStatus('ready');
              }}
              className="bg-white/20 hover:bg-white/30 text-white font-semibold px-6 py-2 rounded-lg backdrop-blur-sm transition-all"
            >
              Return to Main Screen
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}

