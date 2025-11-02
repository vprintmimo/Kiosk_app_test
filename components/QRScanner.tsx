'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { QrCode, Camera } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { toast } from 'sonner';
import { useKioskStore } from '@/lib/store';
import { PrintService } from '@/lib/printService';
import { playSound } from '@/lib/utils';

export default function QRScanner() {
  const [isScanning, setIsScanning] = useState(false);
  const [scanner, setScanner] = useState<Html5Qrcode | null>(null);
  const { setCurrentJob, setError, updateLastActivity } = useKioskStore();
  const scannerRef = useRef<HTMLDivElement>(null);

  const startScanning = async () => {
    try {
      // Ensure the scan container is present in the DOM before constructing Html5Qrcode
      setIsScanning(true);
      await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

      const html5QrCode = new Html5Qrcode('qr-reader');
      setScanner(html5QrCode);

      // Dynamic qrbox size based on viewport (fits 9" screens well)
      const size = Math.min(Math.floor((window.innerWidth || 320) * 0.6), Math.floor((window.innerHeight || 480) * 0.5));

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: Math.max(180, size), height: Math.max(180, size) },
        },
        async (decodedText) => {
          playSound('scan');
          updateLastActivity();
          
          // Stop scanning
          await html5QrCode.stop();
          setIsScanning(false);
          
          // Process the QR code
          await handleQRCode(decodedText);
        },
        (errorMessage) => {
          // Silent error handling for continuous scanning
        }
      );

      setIsScanning(true);
    } catch (error) {
      console.error('Error starting scanner:', error);
      toast.error('Failed to access camera');
      setError('Camera access denied. Please check permissions.');
    }
  };

  const stopScanning = async () => {
    if (scanner) {
      try {
        await scanner.stop();
        setIsScanning(false);
      } catch (error) {
        console.error('Error stopping scanner:', error);
      }
    }
  };

  const handleQRCode = async (qrData: string) => {
    try {
      const job = await PrintService.fetchPrintJob(qrData);
      
      if (!job) {
        setError('QR code not found or already used');
        playSound('error');
        toast.error('Invalid QR code');
        return;
      }

      if (job.paymentStatus !== 'completed') {
        setError('Payment not completed for this job');
        playSound('error');
        toast.error('Payment pending');
        return;
      }

      playSound('success');
      toast.success('QR code verified! Preparing to print...');
      setCurrentJob(job);
    } catch (error) {
      console.error('Error processing QR code:', error);
      setError('Failed to process QR code. Please try again.');
      playSound('error');
      toast.error('System error');
    }
  };

  useEffect(() => {
    return () => {
      if (scanner) {
        scanner.stop().catch(console.error);
      }
    };
  }, [scanner]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-2xl p-8 md:p-12"
    >
      <div className="text-center mb-8">
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="inline-block mb-4"
        >
          <QrCode className="w-16 h-16 text-primary-500" />
        </motion.div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
          Scan Your QR Code
        </h2>
        <p className="text-gray-600">
          Position the QR code within the frame
        </p>
      </div>

      {/* Scanner Area */}
      <div className="relative">
        {!isScanning ? (
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="aspect-square max-w-md mx-auto bg-gray-100 rounded-2xl flex items-center justify-center"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startScanning}
              className="flex flex-col items-center gap-4 p-8"
            >
              <div className="bg-primary-500 p-6 rounded-full">
                <Camera className="w-12 h-12 text-white" />
              </div>
              <span className="text-xl font-semibold text-gray-700">
                Start Camera
              </span>
            </motion.button>
          </motion.div>
        ) : (
          <div className="relative">
            <div
              id="qr-reader"
              ref={scannerRef}
              className="rounded-2xl overflow-hidden max-w-full mx-auto"
            />
            
            {/* Scanning Animation Overlay */}
            <motion.div
              animate={{ y: [0, 200, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="absolute left-0 right-0 h-0.5 bg-primary-500 shadow-lg shadow-primary-500"
              style={{ top: 0 }}
            />

            {/* Corner Brackets */}
            <div className="absolute inset-0 pointer-events-none">
              {/* Top Left */}
              <div className="absolute top-4 left-4 w-12 h-12 border-t-4 border-l-4 border-primary-500 rounded-tl-xl" />
              {/* Top Right */}
              <div className="absolute top-4 right-4 w-12 h-12 border-t-4 border-r-4 border-primary-500 rounded-tr-xl" />
              {/* Bottom Left */}
              <div className="absolute bottom-4 left-4 w-12 h-12 border-b-4 border-l-4 border-primary-500 rounded-bl-xl" />
              {/* Bottom Right */}
              <div className="absolute bottom-4 right-4 w-12 h-12 border-b-4 border-r-4 border-primary-500 rounded-br-xl" />
            </div>

            {/* Stop Button */}
            <div className="absolute bottom-4 left-0 right-0 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={stopScanning}
                className="bg-red-500 hover:bg-red-600 text-white font-bold px-8 py-3 rounded-full shadow-lg"
              >
                Stop Scanning
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-8 space-y-2">
        <p className="text-center text-sm text-gray-600">
          📱 Hold your phone steady with the QR code in view
        </p>
        <p className="text-center text-sm text-gray-600">
          ✨ The code will be scanned automatically
        </p>
      </div>
    </motion.div>
  );
}

