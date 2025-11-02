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
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 relative kiosk-container">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Advertisement Space */}
        <div className="mb-8">
          <AdvertisementCarousel />
        </div>

        {/* Main Content */}
        <AnimatePresence mode="wait">
          {currentJob ? (
            <motion.div
              key="printing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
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
            >
              {/* Mode Selection */}
              <div className="flex flex-wrap justify-center gap-3 md:gap-4 mb-6 md:mb-8">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setMode('token')}
                  className={`px-5 py-3 md:px-8 md:py-4 rounded-2xl font-semibold text-base md:text-lg transition-all ${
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
                  className={`px-5 py-3 md:px-8 md:py-4 rounded-2xl font-semibold text-base md:text-lg transition-all ${
                    mode === 'qr'
                      ? 'bg-primary-600 text-white shadow-lg shadow-primary-300'
                      : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md'
                  }`}
                >
                  Scan QR Code
                </motion.button>
              </div>

              {/* Input Area */}
              <div className="w-full max-w-2xl mx-auto px-2 sm:px-0">
                {mode === 'token' ? <TokenInput /> : <QRScanner />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Messages */}
        <AnimatePresence>
          {error && <ErrorMessage message={error} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

