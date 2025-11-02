'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Printer, FileText, CheckCircle, AlertCircle, Clock } from 'lucide-react';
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
  const [status, setStatus] = useState<'processing' | 'printing' | 'completed' | 'failed'>('processing');
  const [progress, setProgress] = useState(0);
  const { setCurrentJob, setPrinterStatus } = useKioskStore();

  useEffect(() => {
    const processPrint = async () => {
      try {
        // Update job to processing
        await PrintService.updateJobStatus(job.id, 'processing', KIOSK_ID);
        setPrinterStatus('printing');
        
        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        setProgress(30);
        
        // Update to printing
        setStatus('printing');
        await PrintService.updateJobStatus(job.id, 'printing', KIOSK_ID);
        setProgress(50);
        
        // Attempt to print
        const printSuccess = await PrintService.autoPrint(job);
        setProgress(80);
        
        if (printSuccess) {
          // Mark as completed
          setStatus('completed');
          setProgress(100);
          await PrintService.updateJobStatus(job.id, 'completed', KIOSK_ID);
          await KioskService.logActivity(KIOSK_ID, 'print_completed', { jobId: job.id });
          
          playSound('success');
          toast.success('Print job completed!');
          
          // Reset after delay
          setTimeout(() => {
            setCurrentJob(null);
            setPrinterStatus('ready');
          }, 5000);
        } else {
          throw new Error('Print failed');
        }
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

  const getStatusIcon = () => {
    switch (status) {
      case 'processing':
        return <Clock className="w-16 h-16 text-blue-500 animate-spin-slow" />;
      case 'printing':
        return <Printer className="w-16 h-16 text-purple-500 animate-pulse" />;
      case 'completed':
        return <CheckCircle className="w-16 h-16 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-16 h-16 text-red-500" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'processing':
        return 'Processing your document...';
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
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl p-8 md:p-12"
    >
      {/* Status Icon */}
      <div className="flex justify-center mb-6">
        <motion.div
          animate={status === 'printing' ? { rotate: [0, 5, -5, 0] } : {}}
          transition={{ duration: 0.5, repeat: Infinity }}
        >
          {getStatusIcon()}
        </motion.div>
      </div>

      {/* Status Text */}
      <h2 className="text-2xl md:text-3xl font-bold text-center text-gray-800 mb-4">
        {getStatusText()}
      </h2>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary-500 to-purple-600"
          />
        </div>
        <p className="text-center text-sm text-gray-600 mt-2">{progress}% Complete</p>
      </div>

      {/* Job Details */}
      <div className="bg-gray-50 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-gray-600" />
          <div className="flex-1">
            <p className="text-sm text-gray-600">Document</p>
            <p className="font-semibold text-gray-800">{job.documentName}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Copies</p>
            <p className="font-semibold text-gray-800">{job.printSettings.copies}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Color</p>
            <p className="font-semibold text-gray-800">
              {job.printSettings.color ? 'Color' : 'Black & White'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Paper Size</p>
            <p className="font-semibold text-gray-800">{job.printSettings.paperSize}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Duplex</p>
            <p className="font-semibold text-gray-800">
              {job.printSettings.duplex ? 'Two-sided' : 'One-sided'}
            </p>
          </div>
        </div>

        <div className="border-t pt-4">
          <p className="text-sm text-gray-600">Token</p>
          <p className="text-2xl font-bold text-primary-600 tracking-wider">{job.token}</p>
        </div>
      </div>

      {/* Instructions */}
      {status === 'printing' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 p-6 bg-blue-50 border-2 border-blue-400 rounded-xl"
        >
          <h3 className="text-xl font-bold text-blue-900 mb-4 text-center">
            🖨️ Document Opening in New Window...
          </h3>
          <div className="space-y-3 text-blue-800">
            <div className="flex items-center justify-center gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
              <p className="text-center text-lg font-medium">
                A new window will open with your document
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0.3s' }}></div>
              <p className="text-center text-lg font-medium">
                Print dialog will auto-trigger after 2 seconds
              </p>
            </div>
          </div>
          <div className="bg-yellow-100 border-2 border-yellow-400 rounded-lg p-4 mt-4">
            <p className="text-center text-yellow-900 font-bold text-lg mb-3">
              👆 When print dialog appears:
            </p>
            <ol className="text-left text-yellow-900 space-y-2 ml-6 text-base">
              <li className="font-semibold">1. Verify printer is <span className="text-yellow-950">Brother HL-L5210DN</span></li>
              <li className="font-semibold">2. Check print settings (copies, color, etc.)</li>
              <li className="font-semibold">3. Tap the <span className="text-yellow-950">PRINT</span> button</li>
              <li className="font-semibold">4. Close the popup window after printing</li>
              <li className="font-semibold">5. Collect your document from the printer tray</li>
            </ol>
          </div>
        </motion.div>
      )}

      {status === 'completed' && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl"
        >
          <p className="text-center text-green-800 font-medium">
            ✅ Thank you! Have a great day!
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}

