'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Hash, X, KeyRound, ArrowRight } from 'lucide-react';
import { useKioskStore } from '@/lib/store';
import TokenInput from './TokenInput';
import PrintingStatus from './PrintingStatus';
import ErrorMessage from './ErrorMessage';
import AdvertisementScreen from './AdvertisementScreen';

export default function MainKiosk() {
  const [mode, setMode] = useState<'token' | 'ads' | null>(null);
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

  // If mode is 'token', show input component
  if (mode === 'token') {
    return (
      <div className="kiosk-main bg-white relative h-screen">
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
        <div className="flex-1 flex items-center justify-center overflow-hidden p-4 relative z-10 h-full">
          <motion.div
            ref={componentRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <TokenInput />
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
      {/* Top Section - White Background (55%) */}
      <div className="flex-[0.55] bg-gradient-to-br from-white via-blue-50/30 to-white flex flex-col justify-start pt-8 md:pt-12 pl-6 md:pl-12 relative">
        {/* Logo Placeholder */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="absolute top-4 md:top-6 right-4 md:right-8"
        >
          <div className="w-20 h-20 md:w-28 md:h-28 bg-gray-100 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center">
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
          className="text-xs md:text-sm font-sans font-medium uppercase tracking-[0.15em] text-gray-600 mb-2 md:mb-3"
        >
          WELCOME TO
        </motion.p>

        {/* MIMO Logo with enhanced styling */}
        <motion.h1
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="text-6xl md:text-8xl font-black uppercase tracking-[0.12em] text-[#1e3a8a] mb-4 md:mb-6 leading-none"
          style={{ 
            letterSpacing: '0.12em',
            textShadow: '0 2px 20px rgba(30, 58, 138, 0.1)'
          }}
        >
          MIMO
        </motion.h1>
      </div>

      {/* Tagline - Overlapping boundary */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
        className="relative z-10 px-6 md:px-8 py-2 md:py-3 -mt-4 md:-mt-6"
        style={{ 
          background: 'linear-gradient(to bottom, rgba(30, 58, 138, 0) 0%, rgba(30, 58, 138, 0.3) 10%, rgba(30, 58, 138, 1) 30%, rgba(30, 58, 138, 1) 100%)'
        }}
      >
        <p className="text-white text-sm md:text-base font-sans font-semibold uppercase tracking-[0.05em] text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
          INSTANT, CASHLESS, RELIABLE PRINTING IN JUST 3 STEPS.
        </p>
      </motion.div>

      {/* Bottom Section - Dark Blue Background (45%) */}
      <div className="flex-[0.45] bg-gradient-to-b from-[#1e3a8a] to-[#1e40af] flex flex-col items-center justify-center px-6 md:px-8 pb-6 md:pb-10 pt-4 md:pt-6 relative">
        {/* Main Action Button - Centered and Prominent */}
        <motion.button
          initial={{ opacity: 0, scale: 0.85, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ 
            scale: 1.05,
            y: -4,
            transition: { duration: 0.2 }
          }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setMode('token')}
          className="w-full max-w-2xl md:max-w-3xl bg-white rounded-3xl md:rounded-[2rem] p-8 md:p-12 border-4 border-blue-100 hover:border-blue-300 transition-all duration-300 shadow-[0_8px_30px_rgba(0,0,0,0.12)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.18)] group cursor-pointer"
        >
          <div className="flex flex-col items-center gap-4 md:gap-6">
            {/* Icon Container */}
            <motion.div 
              className="relative w-24 h-24 md:w-32 md:h-32 flex items-center justify-center"
              animate={{ 
                scale: [1, 1.05, 1],
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl md:rounded-3xl transform rotate-3 group-hover:rotate-6 transition-transform duration-300" />
              <KeyRound className="w-16 h-16 md:w-20 md:h-20 text-[#1e3a8a] relative z-10 group-hover:text-[#2563eb] transition-colors" strokeWidth={2.5} />
            </motion.div>
            
            {/* Text Content */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 md:gap-3 mb-2">
                <h2 className="text-3xl md:text-4xl font-black text-[#1e3a8a] font-sans leading-tight group-hover:text-[#2563eb] transition-colors">
                  Enter Print Token
                </h2>
                <ArrowRight className="w-6 h-6 md:w-8 md:h-8 text-[#1e3a8a] group-hover:text-[#2563eb] group-hover:translate-x-1 transition-all" />
              </div>
              <p className="text-sm md:text-base font-semibold text-gray-600 uppercase tracking-wider">
                Use your 6-digit code to start printing
              </p>
            </div>
          </div>
        </motion.button>

        {/* Incubation Partner Placeholder */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6, ease: 'easeOut' }}
          className="absolute bottom-3 md:bottom-4 left-0 right-0 flex justify-center"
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

