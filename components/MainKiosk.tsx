'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Hash, X } from 'lucide-react';
import { useKioskStore } from '@/lib/store';
import TokenInput from './TokenInput';
import QRScanner from './QRScanner';
import PrintingStatus from './PrintingStatus';
import ErrorMessage from './ErrorMessage';
import AdvertisementScreen from './AdvertisementScreen';

export default function MainKiosk() {
  const [mode, setMode] = useState<'token' | 'qr' | 'ads' | null>(null);
  const { currentJob, error } = useKioskStore();
  const componentRef = useRef<HTMLDivElement>(null);

  // Handle click outside to return to main screen
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (mode && componentRef.current && !componentRef.current.contains(event.target as Node)) {
        setMode(null);
      }
    };

    if (mode) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [mode]);

  // If a job is active, show printing status
  if (currentJob) {
    return (
      <div className="kiosk-main bg-white relative h-screen overflow-hidden">
        <div className="h-full w-full">
          <PrintingStatus job={currentJob} />
        </div>
        <AnimatePresence>
          {error && (
            <div className="absolute bottom-4 left-4 right-4 z-50">
              <ErrorMessage message={error} />
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // If mode is 'ads', show full-screen advertisement screen
  if (mode === 'ads') {
    return (
      <AdvertisementScreen 
        onClose={() => setMode(null)}
        autoRotate={true}
        showControls={true}
      />
    );
  }

  // If mode is selected, show input component
  if (mode) {
    return (
      <div className="kiosk-main bg-white relative">
        {/* Backdrop overlay - clickable to go back */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/30 backdrop-blur-sm z-0"
          onClick={() => setMode(null)}
        />
        
        {/* Close button */}
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={() => setMode(null)}
          className="absolute top-4 right-4 md:top-6 md:right-6 z-20 bg-white hover:bg-gray-100 text-gray-700 rounded-full p-3 shadow-lg transition-all duration-200 hover:scale-110"
          aria-label="Close and return to main screen"
        >
          <X className="w-6 h-6" />
        </motion.button>
        
        {/* Content container - click inside won't close */}
        <div className="flex-1 flex items-center justify-center overflow-hidden p-4 relative z-10">
          <motion.div
            ref={componentRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {mode === 'token' ? <TokenInput /> : <QRScanner />}
          </motion.div>
        </div>
        <AnimatePresence>
          {error && (
            <div className="absolute bottom-4 left-4 right-4 z-20">
              <ErrorMessage message={error} />
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Welcome screen with optimized MIMO-style design
  return (
    <div className="kiosk-main relative h-screen flex flex-col overflow-hidden bg-white">
      {/* Top Section - White Background (60%) */}
      <div className="flex-[0.6] bg-gradient-to-br from-white via-blue-50/30 to-white flex flex-col justify-start pt-12 md:pt-16 lg:pt-20 pl-8 md:pl-12 lg:pl-16 relative">
        {/* Logo Placeholder */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="absolute top-6 md:top-8 lg:top-10 right-6 md:right-8 lg:right-12"
        >
          <div className="w-24 h-24 md:w-32 md:h-32 lg:w-40 lg:h-40 bg-gray-100 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center">
            <div className="text-center">
              <div className="text-xs md:text-sm text-gray-400 font-medium mb-1">LOGO</div>
              <div className="text-[10px] md:text-xs text-gray-400">Placeholder</div>
            </div>
          </div>
        </motion.div>

        {/* WELCOME TO text */}
        <motion.p
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-xs md:text-sm lg:text-base font-sans font-medium uppercase tracking-[0.15em] text-gray-600 mb-3 md:mb-4"
        >
          WELCOME TO
        </motion.p>

        {/* MIMO Logo with enhanced styling */}
        <motion.h1
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="text-8xl md:text-9xl lg:text-[12rem] xl:text-[14rem] 2xl:text-[16rem] font-black uppercase tracking-[0.12em] text-[#1e3a8a] mb-6 leading-none"
          style={{ 
            letterSpacing: '0.12em',
            textShadow: '0 2px 20px rgba(30, 58, 138, 0.1)'
          }}
        >
          MIMO
        </motion.h1>
      </div>

      {/* Tagline - Overlapping boundary with enhanced styling */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
        className="relative z-10 px-6 md:px-8 lg:px-12 py-3 md:py-4 -mt-6 md:-mt-8"
        style={{ 
          background: 'linear-gradient(to bottom, rgba(30, 58, 138, 0) 0%, rgba(30, 58, 138, 0.3) 10%, rgba(30, 58, 138, 1) 30%, rgba(30, 58, 138, 1) 100%)'
        }}
      >
        <p className="text-white text-sm md:text-base lg:text-lg xl:text-xl font-sans font-semibold uppercase tracking-[0.05em] text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
          INSTANT, CASHLESS, RELIABLE PRINTING IN JUST 3 STEPS.
        </p>
      </motion.div>

      {/* Bottom Section - Dark Blue Background (40%) */}
      <div className="flex-[0.4] bg-gradient-to-b from-[#1e3a8a] to-[#1e40af] flex flex-col items-center justify-center px-6 md:px-8 lg:px-12 pb-10 md:pb-12 lg:pb-16 pt-6 md:pt-8 relative">
        {/* Main Action Buttons */}
        <div className="w-full max-w-5xl flex justify-center gap-4 md:gap-6 lg:gap-8 mb-6 md:mb-8">
          {/* QR Scanner Option */}
          <motion.button
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ 
              scale: 1.03,
              y: -4,
              transition: { duration: 0.2 }
            }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setMode('qr')}
            className="flex-1 max-w-[300px] bg-white rounded-2xl p-8 md:p-10 lg:p-12 border-2 border-gray-100 hover:border-blue-200 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.12)] group cursor-pointer"
          >
            <div className="flex flex-col items-center gap-5 md:gap-6">
              <div className="w-20 h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 flex items-center justify-center relative">
                {/* Scanner Icon - Enhanced with animation */}
                <motion.div 
                  className="relative w-full h-full"
                  animate={{ 
                    scale: [1, 1.05, 1],
                  }}
                  transition={{ 
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                >
                  {/* Top Left L */}
                  <div className="absolute top-0 left-0 w-7 h-7 md:w-8 md:h-8 border-t-[3px] md:border-t-4 border-l-[3px] md:border-l-4 border-[#1e3a8a] rounded-tl-xl group-hover:border-[#2563eb] transition-colors" />
                  {/* Top Right L */}
                  <div className="absolute top-0 right-0 w-7 h-7 md:w-8 md:h-8 border-t-[3px] md:border-t-4 border-r-[3px] md:border-r-4 border-[#1e3a8a] rounded-tr-xl group-hover:border-[#2563eb] transition-colors" />
                  {/* Bottom Left L */}
                  <div className="absolute bottom-0 left-0 w-7 h-7 md:w-8 md:h-8 border-b-[3px] md:border-b-4 border-l-[3px] md:border-l-4 border-[#1e3a8a] rounded-bl-xl group-hover:border-[#2563eb] transition-colors" />
                  {/* Bottom Right L */}
                  <div className="absolute bottom-0 right-0 w-7 h-7 md:w-8 md:h-8 border-b-[3px] md:border-b-4 border-r-[3px] md:border-r-4 border-[#1e3a8a] rounded-br-xl group-hover:border-[#2563eb] transition-colors" />
                  {/* Horizontal scanning line */}
                  <motion.div 
                    className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-10 md:w-12 h-0.5 md:h-1 bg-[#1e3a8a] group-hover:bg-[#2563eb] transition-colors rounded-full"
                    animate={{ 
                      opacity: [0.5, 1, 0.5],
                    }}
                    transition={{ 
                      duration: 1.5,
                      repeat: Infinity,
                      ease: 'easeInOut'
                    }}
                  />
                </motion.div>
              </div>
              <p className="text-xs md:text-sm font-semibold text-gray-500 uppercase tracking-wider mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                Scan QR Code
              </p>
            </div>
          </motion.button>

          {/* JobID Option */}
          <motion.button
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ 
              scale: 1.03,
              y: -4,
              transition: { duration: 0.2 }
            }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setMode('token')}
            className="flex-1 max-w-[300px] bg-white rounded-2xl p-8 md:p-10 lg:p-12 border-2 border-gray-100 hover:border-blue-200 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.12)] group cursor-pointer"
          >
            <div className="flex flex-col items-center gap-5 md:gap-6">
              <div className="text-3xl md:text-4xl lg:text-5xl font-black text-[#1e3a8a] font-sans leading-tight group-hover:text-[#2563eb] transition-colors">
                Job
                <span className="inline-block ml-2 md:ml-3 px-3 md:px-4 py-1.5 md:py-2 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg md:rounded-xl text-2xl md:text-3xl lg:text-4xl shadow-sm group-hover:shadow-md transition-shadow">
                  ID
                </span>
              </div>
              <p className="text-xs md:text-sm font-semibold text-gray-500 uppercase tracking-wider mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                Enter Token
              </p>
            </div>
          </motion.button>
        </div>

        {/* Incubation Partner Placeholder */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6, ease: 'easeOut' }}
          className="absolute bottom-4 md:bottom-6 left-0 right-0 flex justify-center"
        >
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg px-4 md:px-6 py-2 md:py-3">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="text-white/80 text-xs md:text-sm font-medium uppercase tracking-wider">
                Incubation Partner
              </div>
              <div className="w-16 h-8 md:w-20 md:h-10 bg-white/20 border border-white/30 rounded flex items-center justify-center">
                <span className="text-[10px] md:text-xs text-white/60">Logo</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Error Messages - Fixed position */}
      <AnimatePresence>
        {error && (
          <div className="absolute bottom-4 left-4 right-4 z-20">
            <ErrorMessage message={error} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

