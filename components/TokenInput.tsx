'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Hash, ArrowRight, CheckCircle2, X, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useKioskStore } from '@/lib/store';
import { PrintService } from '@/lib/printService';
import { validateToken, playSound } from '@/lib/utils';
import { Capacitor } from '@capacitor/core';
import Keyboard from '@/src/plugins/KeyboardPlugin';
import { DocumentLoader } from '@/lib/documentLoader';

export default function TokenInput() {
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const { setCurrentJob, setError, updateLastActivity } = useKioskStore();
  const displayRef = useRef<HTMLDivElement>(null);

  // Prevent keyboard from appearing - aggressive prevention for Capacitor/Android
  useEffect(() => {
    // Hide keyboard immediately on mount (Capacitor only)
    if (Capacitor.isNativePlatform()) {
      Keyboard.hide().catch(() => {});
    }

    // Global handler to prevent keyboard on any input focus
    const preventKeyboard = async (e: Event) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        target.blur();
        // Force hide keyboard via native plugin
        if (Capacitor.isNativePlatform()) {
          Keyboard.hide().catch(() => {});
        }
      }
    };

    // Block all input focus events globally
    document.addEventListener('focusin', preventKeyboard, true);
    document.addEventListener('touchstart', async (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.getAttribute('contenteditable') === 'true')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        target.blur();
        // Hide keyboard via native plugin
        if (Capacitor.isNativePlatform()) {
          Keyboard.hide().catch(() => {});
        }
      }
    }, true);

    // Continuously monitor and hide keyboard (for Capacitor)
    let keyboardCheckInterval: NodeJS.Timeout | null = null;
    if (Capacitor.isNativePlatform()) {
      keyboardCheckInterval = setInterval(() => {
        Keyboard.hide().catch(() => {});
      }, 100); // Check every 100ms
    }

    // Also prevent on the display element specifically
    if (displayRef.current) {
      displayRef.current.addEventListener('focus', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        displayRef.current?.blur();
        if (Capacitor.isNativePlatform()) {
          Keyboard.hide().catch(() => {});
        }
      }, true);
    }

    return () => {
      document.removeEventListener('focusin', preventKeyboard, true);
      if (displayRef.current) {
        displayRef.current.removeEventListener('focus', preventKeyboard, true);
      }
      if (keyboardCheckInterval) {
        clearInterval(keyboardCheckInterval);
      }
    };
  }, []);

  // Validate token as user types
  useEffect(() => {
    setIsValid(validateToken(token));
  }, [token]);

  const handleTokenChange = (value: string) => {
    // Only allow numeric input
    const numericValue = value.replace(/\D/g, '').slice(0, 6);
    setToken(numericValue);
    updateLastActivity();
    setError(null); // Clear errors when user types
  };

  const handleSubmit = async () => {
    if (!validateToken(token)) {
      setError('Please enter a valid 6-digit token');
      playSound('error');
      toast.error('Invalid token', {
        description: 'Token must be exactly 6 digits',
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const job = await PrintService.fetchPrintJob(token);
      
      if (!job) {
        setError('Token not found or print job already completed');
        playSound('error');
        toast.error('Token not available', {
          description: 'This token may have already been used or does not exist',
        });
        setToken(''); // Clear token on error
        // Don't focus input to prevent keyboard popup
        return;
      }

      if (job.paymentStatus !== 'completed') {
        setError('Payment not completed for this token');
        playSound('error');
        toast.error('Payment pending', {
          description: 'Please complete payment before printing',
        });
        setToken(''); // Clear token on error
        // Don't focus input to prevent keyboard popup
        return;
      }

      // Preload all documents in background (non-blocking)
      const urls: string[] = [];
      if (job.documents && job.documents.length > 0) {
        urls.push(...job.documents.map(doc => doc.url));
      } else if (job.documentUrl) {
        urls.push(job.documentUrl);
      }
      
      // Preload in background - don't wait for it
      if (urls.length > 0) {
        DocumentLoader.preloadMultiple(urls).catch((error) => {
          // Silent fail - preload is optional
          console.warn('Failed to preload documents:', error);
        });
      }

      playSound('success');
      toast.success('Token verified!', {
        description: 'Preparing to print...',
      });
      setCurrentJob(job);
      setToken('');
    } catch (error: any) {
      console.error('Error fetching job:', error);
      const errorMessage = error?.message || 'Failed to fetch print job. Please try again.';
      setError(errorMessage);
      playSound('error');
      toast.error('System error', {
        description: 'Unable to process your request. Please try again.',
      });
      setToken(''); // Clear token on error
      // Don't focus input to prevent keyboard popup
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Enter key from physical keyboard (if connected) - attach to container
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && token.length === 6 && !isLoading) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleClear = () => {
    setToken('');
    setError(null);
    // Don't focus input to prevent keyboard popup
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="token-input-container bg-white/10 backdrop-blur-xl border-2 border-white/20 rounded-3xl p-6 md:p-10 kiosk-card shadow-2xl"
      onKeyPress={handleKeyPress}
    >
      <div className="text-center mb-6 md:mb-8">
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="inline-block mb-4"
        >
          <div className="relative">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-3 border-2 border-white/30 inline-block">
              <Hash className="token-header-icon w-16 h-16 md:w-20 md:h-20 text-white" strokeWidth={2} />
            </div>
            {isValid && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1"
              >
                <CheckCircle2 className="w-6 h-6 md:w-7 md:h-7 text-white bg-[#1e3a8a] rounded-full border-2 border-white shadow-lg" />
              </motion.div>
            )}
          </div>
        </motion.div>
        <h2 className="token-header-title text-2xl md:text-3xl font-bold text-white mb-2 drop-shadow-lg">
          Enter Your Print Token
        </h2>
        <p className="token-header-desc text-white/90 text-sm md:text-base">
          Enter the 6-digit code from your receipt
        </p>
      </div>

      <div className="space-y-6">
        {/* Token Input - Display only, no keyboard */}
        <div className="relative">
          {/* Visual display element - NOT an input, so keyboard cannot appear */}
          <div
            ref={displayRef}
            className="token-input-field w-full text-center text-4xl md:text-5xl font-bold tracking-[0.5em] px-4 py-6 md:py-8 bg-white/20 backdrop-blur-sm border-4 border-white/30 rounded-2xl md:rounded-3xl transition-all text-white cursor-default select-none min-h-[80px] flex items-center justify-center"
            aria-label={`Token: ${token || '000000'}`}
            tabIndex={-1}
            onFocus={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // stopImmediatePropagation is not available on FocusEvent
              if (displayRef.current) {
                displayRef.current.blur();
              }
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // stopImmediatePropagation is not available on TouchEvent
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // stopImmediatePropagation is not available on TouchEvent
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // stopImmediatePropagation is not available on React synthetic events
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // stopImmediatePropagation is not available on React synthetic events
            }}
            style={{ 
              WebkitUserSelect: 'none',
              userSelect: 'none',
              WebkitTouchCallout: 'none',
              touchAction: 'none',
              outline: 'none',
              WebkitTapHighlightColor: 'transparent',
              pointerEvents: 'none' as any
            }}
          >
            {token ? (
              <span className="text-white pointer-events-none">{token}</span>
            ) : (
              <span className="text-white/50 pointer-events-none">000000</span>
            )}
          </div>
          {token.length > 0 && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleClear}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-white/70 transition-colors"
              aria-label="Clear token"
            >
              <X className="w-5 h-5 md:w-6 md:h-6" />
            </motion.button>
          )}
          {/* Progress indicator */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(token.length / 6) * 100}%` }}
              transition={{ duration: 0.2 }}
              className="h-full bg-white rounded-full shadow-lg"
            />
          </div>
        </div>

        {/* Number Pad */}
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <motion.button
              key={num}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleTokenChange(token + num)}
              disabled={token.length >= 6 || isLoading}
              className="bg-white/10 backdrop-blur-sm hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xl md:text-2xl font-bold rounded-xl md:rounded-2xl transition-all border-2 border-white/30 hover:border-white/50 kiosk-grid-btn shadow-lg hover:shadow-xl"
            >
              {num}
            </motion.button>
          ))}
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleClear}
            disabled={isLoading || token.length === 0}
            className="bg-white/10 backdrop-blur-sm hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl md:rounded-2xl transition-all border-2 border-white/30 hover:border-white/50 kiosk-grid-btn flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
          >
            <RotateCcw className="w-5 h-5" />
            <span className="hidden md:inline">Clear</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTokenChange(token + '0')}
            disabled={token.length >= 6 || isLoading}
            className="bg-white/5 backdrop-blur-sm hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed text-white/80 text-xl md:text-2xl font-bold rounded-xl md:rounded-2xl transition-all border-2 border-white/20 hover:border-white/40 kiosk-grid-btn shadow-lg hover:shadow-xl"
          >
            0
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTokenChange(token.slice(0, -1))}
            disabled={isLoading || token.length === 0}
            className="bg-white/10 backdrop-blur-sm hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-white text-lg md:text-xl font-bold rounded-xl md:rounded-2xl transition-all border-2 border-white/30 hover:border-white/50 kiosk-grid-btn shadow-lg hover:shadow-xl"
          >
            ⌫
          </motion.button>
        </div>

        {/* Submit Button */}
        <motion.button
          whileHover={{ scale: token.length === 6 ? 1.02 : 1 }}
          whileTap={{ scale: token.length === 6 ? 0.98 : 1 }}
          onClick={handleSubmit}
          disabled={token.length !== 6 || isLoading}
          className="token-submit-btn w-full bg-white text-[#1e3a8a] hover:bg-white/95 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg md:text-xl py-5 md:py-6 rounded-2xl md:rounded-3xl flex items-center justify-center gap-3 transition-all duration-200 shadow-xl hover:shadow-2xl"
        >
          {isLoading ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-6 h-6 border-3 border-white border-t-transparent rounded-full"
              />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <span>Continue to Print</span>
              <ArrowRight className="w-6 h-6" />
            </>
          )}
        </motion.button>

        {/* Helper text */}
        <p className="text-center text-xs md:text-sm text-white/80">
          {token.length === 0 && 'Start entering your 6-digit token'}
          {token.length > 0 && token.length < 6 && `${6 - token.length} more digit${6 - token.length > 1 ? 's' : ''} needed`}
          {token.length === 6 && !isLoading && 'Press Enter or click Continue to proceed'}
        </p>
      </div>
    </motion.div>
  );
}

