'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKioskStore } from '@/lib/store';
import Header from './Header';
import TokenInput from './TokenInput';
import QRScanner from './QRScanner';
import PrintingStatus from './PrintingStatus';
import AdvertisementCarousel from './AdvertisementCarousel';
import ErrorMessage from './ErrorMessage';

export default function MainKiosk() {
  const [mode, setMode] = useState<'token' | 'qr'>('token');
  const { currentJob, error } = useKioskStore();

  return (
    <div className="kiosk-main bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 relative">
      <Header />
      
      <div className="flex-1 flex flex-col px-4 py-4 overflow-hidden">
        {/* Advertisement Space - Fixed height */}
        <div className="mb-4" style={{ height: '180px' }}>
          <AdvertisementCarousel />
        </div>

        {/* Main Content - Fills remaining space */}
        <div className="flex-1 flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            {currentJob ? (
              <motion.div
                key="printing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-2xl"
              >
                <PrintingStatus job={currentJob} />
              </motion.div>
            ) : (
              <motion.div
                key="input"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-2xl"
              >
                {/* Mode Selection */}
                <div className="flex justify-center gap-4 mb-6">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setMode('token')}
                    className={`px-8 py-3 rounded-2xl font-semibold text-lg transition-all ${
                      mode === 'token'
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-300'
                        : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md'
                    }`}
                  >
                    Enter Token
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setMode('qr')}
                    className={`px-8 py-3 rounded-2xl font-semibold text-lg transition-all ${
                      mode === 'qr'
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-300'
                        : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md'
                    }`}
                  >
                    Scan QR Code
                  </motion.button>
                </div>

                {/* Input Area */}
                <div className="w-full">
                  {mode === 'token' ? <TokenInput /> : <QRScanner />}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error Messages - Fixed position */}
        <AnimatePresence>
          {error && (
            <div className="absolute bottom-4 left-4 right-4">
              <ErrorMessage message={error} />
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

