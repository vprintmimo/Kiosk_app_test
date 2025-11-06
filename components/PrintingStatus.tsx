'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Printer, FileText, CheckCircle, AlertCircle, Clock, Eye, Instagram, Star } from 'lucide-react';
import { toast } from 'sonner';
import { useKioskStore } from '@/lib/store';
import { PrintService } from '@/lib/printService';
import { KioskService } from '@/lib/kioskService';
import { PrintJob } from '@/lib/types';
import { playSound } from '@/lib/utils';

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
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const ratingRef = useRef<HTMLDivElement>(null);
  const { setCurrentJob, setPrinterStatus } = useKioskStore();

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

  // Get settings from job (read-only)
  const layout = job.printSettings.orientation || 'portrait';
  const colorMode = job.printSettings.color ? 'Color' : 'B/W';
  const printType = job.printSettings.duplex ? 'Duplex' : 'Single';
  const copies = job.printSettings.copies || 1;

  // Helper function to get PDF URL with toolbar disabled (aligned with printing_kiosk implementation)
  const getPreviewUrl = (url: string): string => {
    // If it's a Google Docs Viewer URL, modify it
    if (url.includes('docs.google.com/viewer')) {
      return url.includes('embedded=true') 
        ? url.replace(/embedded=[^&]*/, 'embedded=true&toolbar=0&navpanes=0&statusbar=0')
        : `${url}${url.includes('?') ? '&' : '?'}embedded=true&toolbar=0&navpanes=0&statusbar=0`;
    }
    // For direct PDF URLs, add parameters to disable toolbar and status bar, enable scrolling, and fit horizontally
    // Using same approach as printing_kiosk: toolbar=0&statusbar=0&navpanes=0&view=FitH&scrollbar=1
    if (url.toLowerCase().endsWith('.pdf')) {
      return `${url}#toolbar=0&statusbar=0&navpanes=0&view=FitH&scrollbar=1`;
    }
    // For Firebase Storage or other URLs, try to disable toolbar and status bar
    return `${url}#toolbar=0&statusbar=0&navpanes=0&view=FitH&scrollbar=1`;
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

  useEffect(() => {
    const processPrint = async () => {
      try {
        // Update job to processing
        await PrintService.updateJobStatus(job.id, 'processing', KIOSK_ID);
        setPrinterStatus('printing');
        
        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        setProgress(30);
        
        // Move to preview state - document will load in iframe
        setStatus('preview');
        setProgress(60);
        
      } catch (error) {
        console.error('Print error:', error);
        setStatus('failed');
        await PrintService.updateJobStatus(job.id, 'failed', KIOSK_ID);
        
        // Serialize error for logging
        const errorMsg = error instanceof Error ? error.message : String(error);
        await KioskService.logActivity(KIOSK_ID, 'print_failed', { 
          jobId: job.id, 
          errorMessage: errorMsg 
        });
        
        playSound('error');
        toast.error('Print job failed');
        
        // Reset after delay
        setTimeout(() => {
          setCurrentJob(null);
          setPrinterStatus('ready');
        }, 5000);
      }
    };

    processPrint();
  }, [job, setCurrentJob, setPrinterStatus]);

  const handlePrint = async () => {
    try {
      setStatus('printing');
      setProgress(30);
      setTimeRemaining(45); // Reset countdown
      await PrintService.updateJobStatus(job.id, 'printing', KIOSK_ID);
      
      // Simulate progress
      let progressInterval: NodeJS.Timeout | null = null;
      progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 95) {
            if (progressInterval) clearInterval(progressInterval);
            return 95;
          }
          return prev + 2;
        });
      }, 500);
      
      // Trigger print using blob method (best for cross-origin PDFs)
      // This fetches the PDF, creates a blob URL, and prints from hidden iframe
      toast.info('Preparing document for printing...', {
        duration: 2000,
      });
      
      const printResult = await PrintService.printFromPreview(iframeRef.current, currentDocument.url);
      
      if (printResult.success) {
        // Print dialog should have appeared - wait for user to complete printing
        const methodName = printResult.method === 'blob-iframe' 
          ? 'Document ready for printing' 
          : 'Print dialog opened';
        
        toast.success(methodName + '. Please complete printing.', {
          duration: 3000,
        });
        
        // Wait a bit for print dialog to appear and user to print
        setTimeout(async () => {
          if (progressInterval) clearInterval(progressInterval);
          
          // Mark this document as printed
          setPrintedDocuments(prev => {
            const newSet = new Set(prev);
            newSet.add(selectedDocumentIndex);
            return newSet;
          });
          
          // Update document in job if it has documents array
          if (job.documents && job.documents.length > 0) {
            job.documents[selectedDocumentIndex].printed = true;
            job.documents[selectedDocumentIndex].printedAt = new Date();
          }
          
          // Log print activity
          await KioskService.logActivity(KIOSK_ID, 'print_triggered', { 
            jobId: job.id,
            documentIndex: selectedDocumentIndex,
            documentName: currentDocument.name,
            printMethod: printResult.method
          });
          
          playSound('success');
          
          // Return to preview state instead of completed
          // This allows user to print other documents
          setStatus('preview');
          setProgress(0);
          setTimeRemaining(45);
          
          // Check if there are more unprinted documents
          const remainingUnprinted = availableDocuments.filter((doc, idx) => 
            idx !== selectedDocumentIndex && !doc.printed && !printedDocuments.has(idx)
          ).length;
          
          if (remainingUnprinted > 0) {
            toast.success(`Document printed! ${remainingUnprinted} document(s) remaining.`, {
              duration: 4000,
            });
          } else {
            toast.success('All documents printed!', {
              duration: 4000,
            });
            
            // All documents printed - mark job as completed and return to main screen
            setTimeout(async () => {
              await PrintService.updateJobStatus(job.id, 'completed', KIOSK_ID);
              await KioskService.logActivity(KIOSK_ID, 'print_completed', { 
                jobId: job.id,
                totalDocuments: availableDocuments.length
              });
              
              setTimeout(() => {
                setCurrentJob(null);
                setPrinterStatus('ready');
              }, 5000);
            }, 10000); // 10 seconds delay before marking as completed
          }
        }, 15000); // Give user 15 seconds to complete printing
      } else {
        // Print failed - show helpful message
        if (progressInterval) clearInterval(progressInterval);
        setStatus('preview'); // Return to preview state
        setProgress(60);
        
        toast.error('Unable to print automatically. Please use your browser\'s print function (Ctrl+P or Cmd+P).', {
          duration: 8000,
        });
        
        await KioskService.logActivity(KIOSK_ID, 'print_failed', { 
          jobId: job.id,
          errorMessage: `Print method failed: ${printResult.method}`
        });
      }
    } catch (error) {
      console.error('Print error:', error);
      setStatus('failed');
      await PrintService.updateJobStatus(job.id, 'failed', KIOSK_ID);
      
      const errorMsg = error instanceof Error ? error.message : String(error);
      await KioskService.logActivity(KIOSK_ID, 'print_failed', { 
        jobId: job.id, 
        errorMessage: errorMsg 
      });
      
      playSound('error');
      toast.error('Print failed. Please try again.');
    }
  };

  const handleDocumentLoad = () => {
    setDocumentLoaded(true);
    setProgress(100);
  };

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
        return 'Loading your document...';
      case 'preview':
        return 'Review your document below';
      case 'printing':
        return 'Printing in progress...';
      case 'completed':
        return 'Print completed successfully!';
      case 'failed':
        return 'Print failed. Please try again.';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full h-full bg-white p-4 md:p-6 lg:p-8"
    >
      {/* Header - Preview */}
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-[#1e3a8a] uppercase tracking-wide">
          Preview
        </h1>
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="flex flex-col lg:flex-row gap-4 md:gap-6 h-[calc(100vh-120px)]">
        {/* Left Panel - Print Settings (1/3 width) */}
        <div className="w-full lg:w-1/3 flex flex-col">
          <div className="bg-white border-2 border-gray-300 rounded-2xl p-4 md:p-6 flex-1 flex flex-col">
            {/* Greeting */}
            <div className="mb-6">
              <p className="text-lg md:text-xl font-semibold text-gray-800">
                Hello, {job.userId ? job.userId.split('@')[0] || 'User' : 'User'}
              </p>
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
                  }}
                  className="w-full bg-gray-50 border-2 border-gray-200 rounded-lg px-4 py-3 text-sm md:text-base text-gray-800 focus:outline-none focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/20"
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
                  : 'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm md:text-base text-gray-800 truncate flex-1">
                    {currentDocument.name}
                  </p>
                  {isCurrentDocumentPrinted && (
                    <span className="ml-2 text-green-600 font-semibold text-sm">✓ Printed</span>
                  )}
                </div>
              </div>
            </div>

            {/* Pages */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Pages</label>
              <div className="bg-gray-50 border-2 border-gray-200 rounded-lg px-4 py-3">
                <p className="text-sm md:text-base text-gray-800">All pages</p>
              </div>
            </div>

            {/* Copies */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Copies</label>
              <div className="bg-gray-50 border-2 border-gray-200 rounded-lg px-4 py-3 text-center">
                <p className="text-lg font-semibold text-gray-800">{copies}</p>
              </div>
            </div>

            {/* Layout: Portrait/Landscape */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Layout</label>
              <div className="flex gap-2">
                <div
                  className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold ${
                    layout === 'portrait'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-gray-100 text-gray-500 border-gray-300'
                  }`}
                >
                  Portrait
                </div>
                <div
                  className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold ${
                    layout === 'landscape'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-gray-100 text-gray-500 border-gray-300'
                  }`}
                >
                  Landscape
                </div>
              </div>
            </div>

            {/* Color: B/W */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
              <div className="flex gap-2">
                <div
                  className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold ${
                    colorMode === 'B/W'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-gray-100 text-gray-500 border-gray-300'
                  }`}
                >
                  B/W
                </div>
                <div
                  className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold ${
                    colorMode === 'Color'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-gray-100 text-gray-500 border-gray-300'
                  }`}
                >
                  Color
                </div>
              </div>
            </div>

            {/* Type: Single / Duplex */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
              <div className="flex gap-2">
                <div
                  className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold ${
                    printType === 'Single'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-gray-100 text-gray-500 border-gray-300'
                  }`}
                >
                  Single
                </div>
                <div
                  className={`flex-1 py-3 px-4 rounded-lg border-2 font-semibold ${
                    printType === 'Duplex'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-gray-100 text-gray-500 border-gray-300'
                  }`}
                >
                  Duplex
                </div>
              </div>
            </div>
          </div>

          {/* Start Printing Button - Below Left Panel */}
          <motion.button
            onClick={handlePrint}
            disabled={!documentLoaded || status !== 'preview' || isCurrentDocumentPrinted}
            whileHover={{ scale: documentLoaded && !isCurrentDocumentPrinted ? 1.02 : 1 }}
            whileTap={{ scale: documentLoaded && !isCurrentDocumentPrinted ? 0.98 : 1 }}
            className={`
              w-full mt-4 py-4 md:py-5 text-xl md:text-2xl font-black text-white rounded-2xl
              border-2 transition-all shadow-lg
              ${documentLoaded && status === 'preview' && !isCurrentDocumentPrinted
                ? 'bg-[#1e3a8a] hover:bg-[#2563eb] border-[#1e3a8a] cursor-pointer'
                : 'bg-gray-400 border-gray-400 cursor-not-allowed'
              }
            `}
          >
            {isCurrentDocumentPrinted 
              ? '✓ Already Printed' 
              : documentLoaded 
                ? 'Start Printing' 
                : 'Loading...'}
          </motion.button>
          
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
          <div className="bg-white border-2 border-gray-300 rounded-2xl p-4 md:p-6 flex flex-col h-full">
            {/* Document Preview Header */}
            <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 text-center flex-shrink-0">
              Document preview
            </h2>

            {/* PDF Preview Area - Scrollable */}
            <div className="flex-1 relative bg-gray-50 rounded-lg border-2 border-gray-200" style={{ minHeight: '600px', height: 'calc(100vh - 250px)' }}>
              {!documentLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
                  <div className="text-center">
                    <Clock className="w-12 h-12 text-gray-400 animate-spin mx-auto mb-2" />
                    <p className="text-gray-600">Loading document...</p>
                  </div>
                </div>
              )}
              
              <iframe
                ref={iframeRef}
                src={getPreviewUrl(currentDocument.url)}
                onLoad={handleDocumentLoad}
                className="w-full h-full"
                style={{ 
                  border: 'none',
                  display: 'block'
                }}
                title="Document Preview"
                scrolling="yes"
                key={selectedDocumentIndex} // Force reload when document changes
              />
            </div>
          </div>
        </div>
      </div>

      {/* Printing Status Bar */}
      {status === 'printing' && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-0 left-0 right-0 z-50"
        >
          {/* Status Bar Header */}
          <div className="bg-[#1e3a8a] py-3 md:py-4">
            <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-wider text-center">
              STATUS BAR
            </h3>
          </div>

          {/* Progress Bar Container */}
          <div className="bg-white px-4 md:px-6 py-4 md:py-6 border-t-2 border-gray-200">
            <div className="relative h-16 md:h-20 bg-white border-4 border-[#1e3a8a] rounded-2xl overflow-hidden max-w-6xl mx-auto">
              {/* Logo/Icon on Left */}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 z-10">
                <div className="w-14 h-14 md:w-16 md:h-16 bg-white border-2 border-[#1e3a8a] rounded-full flex items-center justify-center shadow-lg">
                  <Printer className="w-6 h-6 md:w-8 md:h-8 text-[#1e3a8a]" />
                </div>
              </div>

              {/* Progress Fill */}
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="absolute top-0 left-0 h-full bg-[#1e3a8a] rounded-l-2xl"
              />

              {/* Progress Percentage Text */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <span className="text-lg md:text-2xl font-black text-[#1e3a8a]">
                  {progress}%
                </span>
              </div>
            </div>

            {/* Expected Finish Time */}
            <div className="mt-4 text-left max-w-6xl mx-auto">
              <p className="text-base md:text-lg font-bold text-gray-900">
                Expected finish in {String(Math.floor(timeRemaining / 60)).padStart(2, '0')}:{String(timeRemaining % 60).padStart(2, '0')} seconds
              </p>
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

