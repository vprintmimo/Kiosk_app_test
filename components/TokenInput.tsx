'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Hash, ArrowRight, CheckCircle2, X, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useKioskStore } from '@/lib/store';
import { PrintService } from '@/lib/printService';
import { validateToken, playSound } from '@/lib/utils';

export default function TokenInput() {
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const { setCurrentJob, setError, updateLastActivity } = useKioskStore();
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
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
        if (inputRef.current) {
          inputRef.current.focus();
        }
        return;
      }

      if (job.paymentStatus !== 'completed') {
        setError('Payment not completed for this token');
        playSound('error');
        toast.error('Payment pending', {
          description: 'Please complete payment before printing',
        });
        setToken(''); // Clear token on error
        if (inputRef.current) {
          inputRef.current.focus();
        }
        return;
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
      if (inputRef.current) {
        inputRef.current.focus();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && token.length === 6 && !isLoading) {
      handleSubmit();
    }
  };

  const handleClear = () => {
    setToken('');
    setError(null);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-2xl p-6 md:p-10 kiosk-card"
    >
      <div className="text-center mb-6 md:mb-8">
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="inline-block mb-4"
        >
          <div className="relative">
            <Hash className="w-16 h-16 md:w-20 md:h-20 text-[#1e3a8a]" strokeWidth={2} />
            {isValid && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1"
              >
                <CheckCircle2 className="w-6 h-6 md:w-7 md:h-7 text-green-500 bg-white rounded-full" />
              </motion.div>
            )}
          </div>
        </motion.div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
          Enter Your Print Token
        </h2>
        <p className="text-gray-600 text-sm md:text-base">
          Enter the 6-digit code from your receipt
        </p>
      </div>

      <div className="space-y-6">
        {/* Token Input */}
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            value={token}
            onChange={(e) => handleTokenChange(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="000000"
            maxLength={6}
            className="w-full text-center text-4xl md:text-5xl font-bold tracking-[0.5em] px-4 py-6 md:py-8 border-4 border-gray-200 rounded-2xl md:rounded-3xl focus:border-[#1e3a8a] focus:outline-none transition-all text-gray-900 placeholder-gray-400 focus:ring-4 focus:ring-blue-100"
            disabled={isLoading}
            autoFocus
          />
          {token.length > 0 && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleClear}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Clear token"
            >
              <X className="w-5 h-5 md:w-6 md:h-6" />
            </motion.button>
          )}
          {/* Progress indicator */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(token.length / 6) * 100}%` }}
              transition={{ duration: 0.2 }}
              className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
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
              className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 text-xl md:text-2xl font-bold rounded-xl md:rounded-2xl transition-all border-2 border-gray-200 hover:border-gray-300 kiosk-grid-btn shadow-sm hover:shadow-md"
            >
              {num}
            </motion.button>
          ))}
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleClear}
            disabled={isLoading || token.length === 0}
            className="bg-red-100 hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed text-red-600 font-bold rounded-xl md:rounded-2xl transition-all border-2 border-red-200 hover:border-red-300 kiosk-grid-btn shadow-sm hover:shadow-md flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            <span className="hidden md:inline">Clear</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTokenChange(token + '0')}
            disabled={token.length >= 6 || isLoading}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 text-xl md:text-2xl font-bold rounded-xl md:rounded-2xl transition-all border-2 border-gray-200 hover:border-gray-300 kiosk-grid-btn shadow-sm hover:shadow-md"
          >
            0
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTokenChange(token.slice(0, -1))}
            disabled={isLoading || token.length === 0}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 text-lg md:text-xl font-bold rounded-xl md:rounded-2xl transition-all border-2 border-gray-200 hover:border-gray-300 kiosk-grid-btn shadow-sm hover:shadow-md"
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
          className="w-full bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-[#2563eb] hover:to-[#3b82f6] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg md:text-xl py-5 md:py-6 rounded-2xl md:rounded-3xl shadow-lg hover:shadow-xl flex items-center justify-center gap-3 transition-all duration-300"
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
        <p className="text-center text-xs md:text-sm text-gray-500">
          {token.length === 0 && 'Start entering your 6-digit token'}
          {token.length > 0 && token.length < 6 && `${6 - token.length} more digit${6 - token.length > 1 ? 's' : ''} needed`}
          {token.length === 6 && !isLoading && 'Press Enter or click Continue to proceed'}
        </p>
      </div>
    </motion.div>
  );
}

