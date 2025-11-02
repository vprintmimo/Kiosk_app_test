'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';
import { useKioskStore } from '@/lib/store';

interface Props {
  message: string;
}

export default function ErrorMessage({ message }: Props) {
  const { setError } = useKioskStore();

  useEffect(() => {
    // Auto-dismiss after 5 seconds
    const timer = setTimeout(() => {
      setError(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [setError]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 max-w-md w-full mx-4"
    >
      <div className="bg-red-500 text-white rounded-2xl shadow-2xl p-6 flex items-start gap-4 animate-shake">
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 0.5, repeat: 3 }}
        >
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
        </motion.div>
        
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-1">Error</h3>
          <p className="text-sm opacity-90">{message}</p>
        </div>

        <button
          onClick={() => setError(null)}
          className="flex-shrink-0 hover:bg-red-600 p-1 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Progress bar */}
      <motion.div
        initial={{ width: '100%' }}
        animate={{ width: '0%' }}
        transition={{ duration: 5, ease: 'linear' }}
        className="h-1 bg-red-300 rounded-full mt-2"
      />
    </motion.div>
  );
}

