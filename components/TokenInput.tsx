'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Hash, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useKioskStore } from '@/lib/store';
import { PrintService } from '@/lib/printService';
import { validateToken, playSound } from '@/lib/utils';

export default function TokenInput() {
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { setCurrentJob, setError, updateLastActivity } = useKioskStore();

  const handleTokenChange = (value: string) => {
    // Only allow numeric input
    const numericValue = value.replace(/\D/g, '').slice(0, 6);
    setToken(numericValue);
    updateLastActivity();
  };

  const handleSubmit = async () => {
    if (!validateToken(token)) {
      setError('Please enter a valid 6-digit token');
      playSound('error');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const job = await PrintService.fetchPrintJob(token);
      
      if (!job) {
        setError('Token not found or print job already completed');
        playSound('error');
        toast.error('Token not available - job may already be completed');
        return;
      }

      if (job.paymentStatus !== 'completed') {
        setError('Payment not completed for this token');
        playSound('error');
        toast.error('Payment pending');
        return;
      }

      playSound('success');
      toast.success('Token verified! Preparing to print...');
      setCurrentJob(job);
      setToken('');
    } catch (error) {
      console.error('Error fetching job:', error);
      setError('Failed to fetch print job. Please try again.');
      playSound('error');
      toast.error('System error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && token.length === 6) {
      handleSubmit();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-2xl p-6 md:p-10 kiosk-card"
    >
      <div className="text-center mb-8">
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="inline-block mb-4"
        >
          <Hash className="w-16 h-16 text-[#1e3a8a]" />
        </motion.div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
          Enter Your Print Token
        </h2>
        <p className="text-gray-600">
          Enter the 6-digit code from your receipt
        </p>
      </div>

      <div className="space-y-6">
        {/* Token Input */}
        <div className="relative">
          <input
            type="text"
            value={token}
            onChange={(e) => handleTokenChange(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="000000"
            maxLength={6}
            className="w-full text-center text-4xl md:text-5xl font-bold tracking-[0.5em] px-4 py-6 border-4 border-gray-200 rounded-2xl focus:border-[#1e3a8a] focus:outline-none transition-all text-gray-900 placeholder-gray-400"
            disabled={isLoading}
          />
          <motion.div
            initial={false}
            animate={{ scale: token.length === 6 ? [1, 1.2, 1] : 1 }}
            className="absolute right-6 top-1/2 transform -translate-y-1/2"
          >
            {token.length === 6 && (
              <div className="w-4 h-4 bg-green-500 rounded-full" />
            )}
          </motion.div>
        </div>

        {/* Number Pad */}
        <div className="grid grid-cols-3 gap-3 md:gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <motion.button
              key={num}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleTokenChange(token + num)}
              disabled={token.length >= 6 || isLoading}
              className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 text-xl md:text-2xl font-bold rounded-xl transition-colors border border-gray-200 kiosk-grid-btn"
            >
              {num}
            </motion.button>
          ))}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setToken('')}
            disabled={isLoading}
            className="bg-red-100 hover:bg-red-200 disabled:opacity-50 text-red-600 font-bold rounded-xl transition-colors kiosk-grid-btn"
          >
            Clear
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTokenChange(token + '0')}
            disabled={token.length >= 6 || isLoading}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 text-xl md:text-2xl font-bold rounded-xl transition-colors border border-gray-200 kiosk-grid-btn"
          >
            0
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleTokenChange(token.slice(0, -1))}
            disabled={isLoading}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-800 text-lg md:text-xl font-bold rounded-xl transition-colors border border-gray-200 kiosk-grid-btn"
          >
            ⌫
          </motion.button>
        </div>

        {/* Submit Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSubmit}
          disabled={token.length !== 6 || isLoading}
          className="w-full bg-[#1e3a8a] hover:bg-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xl py-6 rounded-2xl shadow-lg hover:shadow-xl flex items-center justify-center gap-3 transition-all duration-300"
        >
          {isLoading ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-6 h-6 border-3 border-white border-t-transparent rounded-full"
              />
              Processing...
            </>
          ) : (
            <>
              Continue
              <ArrowRight className="w-6 h-6" />
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}

