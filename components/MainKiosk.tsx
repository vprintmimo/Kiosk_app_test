'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Hash, X, KeyRound, ArrowRight, Home, HelpCircle, Sparkles, Bell } from 'lucide-react';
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
      <div className="kiosk-main bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#1e40af] relative h-screen overflow-hidden">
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
      <div className="kiosk-main bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#1e40af] relative h-screen">
        {/* Backdrop overlay - clickable to go back */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm z-0"
          onClick={() => setMode(null)}
        />
        
        {/* Close button */}
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={() => setMode(null)}
          className="absolute top-4 right-4 md:top-6 md:right-6 z-20 bg-white/10 backdrop-blur-lg border-2 border-white/20 hover:bg-white/20 text-white rounded-full p-3 transition-all duration-200 hover:scale-110 shadow-xl"
          aria-label="Close and return to main screen"
        >
          <X className="w-6 h-6" />
        </motion.button>
        
        {/* Content container - click inside won't close */}
        <div className="flex-1 flex items-center justify-center overflow-hidden p-2 md:p-4 relative z-10 h-full">
          <motion.div
            ref={componentRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-4xl h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-h-full overflow-y-auto">
              <TokenInput />
            </div>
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

  // Modern gradient design
  return (
    <div className="kiosk-main relative h-screen overflow-hidden bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#1e40af]">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 rounded-full blur-3xl" />
      </div>

      {/* Split Layout Container - Grid with 25% left, 75% right */}
      <div className="relative grid grid-cols-1 md:grid-cols-[1fr_3fr] h-full p-8 md:p-12 lg:p-16 gap-8 md:gap-12 lg:gap-16">
        
        {/* Left Column - Branding (25% of screen) */}
        <div className="flex flex-col justify-center items-start">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="w-full"
          >
            {/* WELCOME TO Label */}
            <p className="text-xs md:text-sm font-semibold uppercase tracking-[0.2em] mb-3 md:mb-4 text-white/80">
              WELCOME TO
            </p>

            {/* MIMO Logo - Main Brand Title/Header */}
            <h1
              className="mimo-logo text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-black uppercase leading-none mb-4 md:mb-6 text-white tracking-tighter drop-shadow-2xl"
              style={{ lineHeight: '0.9', textShadow: '0 0 40px rgba(255,255,255,0.3)' }}
            >
              MIMO
            </h1>

            {/* Sub-Header - Bigger */}
            <h2 className="mimo-subheader text-3xl md:text-5xl lg:text-6xl xl:text-7xl font-serif leading-tight mb-4 md:mb-6 text-white drop-shadow-lg">
              Self-Service<br />Printing Kiosk
            </h2>

            {/* Subtitle */}
            <p className="text-sm md:text-base lg:text-lg text-white/90">
              Fast, secure document printing via web token.
            </p>
          </motion.div>
        </div>

        {/* Right Column - Interactive Elements */}
        <div className="flex flex-col h-full">
          {/* Navigation - Top Right - Properly aligned */}
          <motion.nav
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="w-full flex justify-end mb-8 md:mb-10"
          >
            <div className="bg-white/10 backdrop-blur-lg border-2 border-white/20 rounded-full px-5 md:px-6 py-2.5 md:py-3 flex items-center gap-3 md:gap-4 shadow-xl">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-4 py-2 bg-white text-[#1e3a8a] rounded-full transition-all shadow-lg hover:shadow-xl"
              >
                <Home className="w-4 h-4 md:w-5 md:h-5" />
                <span className="text-sm md:text-base font-medium font-semibold">Home</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-4 py-2 text-white rounded-full transition-all hover:bg-white/20"
              >
                <HelpCircle className="w-4 h-4 md:w-5 md:h-5" />
                <span className="text-sm md:text-base font-medium">Help & Support</span>
              </motion.button>
            </div>
          </motion.nav>

          {/* Action Card - Token Entry - Centered below navigation */}
          <div className="flex-1 flex items-center justify-end">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="w-full max-w-[480px] bg-white/10 backdrop-blur-xl border-2 border-white/20 rounded-3xl p-6 md:p-8 lg:p-12 shadow-2xl"
            >
              {/* Card Heading */}
              <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-4 text-center drop-shadow-lg">
                I have a Token
              </h3>

              {/* Description */}
              <p className="text-sm md:text-base lg:text-lg text-white/90 mb-6 md:mb-8 leading-relaxed text-center">
                Enter the 6-digit code generated from our website to print immediately.
              </p>

              {/* Key Icon */}
              <motion.div
                animate={{ 
                  y: [0, -8, 0],
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
                className="flex justify-center mb-6 md:mb-8"
              >
                <div className="bg-white/20 backdrop-blur-sm rounded-full p-4 border-2 border-white/30">
                  <KeyRound 
                    className="w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 text-white" 
                    strokeWidth={2} 
                  />
                </div>
              </motion.div>

              {/* Enter Token Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setMode('token')}
                className="w-full bg-white text-[#1e3a8a] font-bold text-base md:text-lg lg:text-xl py-3 md:py-4 lg:py-5 rounded-full uppercase transition-all duration-200 shadow-xl hover:shadow-2xl hover:bg-white/95"
              >
                ENTER TOKEN
              </motion.button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Footer - Bottom Center */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.6 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 text-center"
      >
        <p className="text-xs md:text-sm text-white/80 font-light">
          Software designed and developed by Sudobox
        </p>
        <p className="text-xs md:text-sm text-white/80 font-light mt-1">
          © {new Date().getFullYear()} VisionPrint. All rights reserved.
        </p>
      </motion.div>

      {/* Error Messages - Fixed position */}
      <AnimatePresence>
        {error && (
          <div className="absolute bottom-4 left-4 right-4 z-30">
            <ErrorMessage message={error} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

