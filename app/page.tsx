'use client';

import { useEffect } from 'react';
import { useKioskStore } from '@/lib/store';
import { KioskService } from '@/lib/kioskService';
import { AuthService } from '@/lib/authService';
import MainKiosk from '@/components/MainKiosk';
import AdminPanel from '@/components/AdminPanel';
import IdleScreen from '@/components/IdleScreen';
import SecretButton from '@/components/SecretButton';

const KIOSK_ID = process.env.NEXT_PUBLIC_KIOSK_ID || 'KIOSK_001';
const IDLE_TIMEOUT = parseInt(process.env.NEXT_PUBLIC_IDLE_TIMEOUT || '60000');

export default function Home() {
  const { 
    isAdminPanelOpen, 
    isIdle, 
    setIsIdle, 
    setKioskSettings,
    updateLastActivity,
    lastActivity 
  } = useKioskStore();

  // Initialize anonymous auth for kiosk operations
  useEffect(() => {
    const initAuth = async () => {
      try {
        await AuthService.ensureKioskAuth();
      } catch (error) {
        console.error('Failed to initialize auth:', error);
      }
    };

    initAuth();
  }, []);

  // Initialize kiosk settings
  useEffect(() => {
    const initKiosk = async () => {
      try {
        const settings = await KioskService.getKioskSettings(KIOSK_ID);
        if (settings) {
          setKioskSettings(settings);
        }
      } catch (error) {
        console.error('Failed to initialize kiosk:', error);
      }
    };

    initKiosk();

    // Subscribe to real-time updates
    const unsubscribe = KioskService.subscribeToKiosk(KIOSK_ID, (settings) => {
      if (settings) {
        setKioskSettings(settings);
      }
    });

    return () => unsubscribe();
  }, [setKioskSettings]);

  // Idle timeout handler
  useEffect(() => {
    const checkIdle = setInterval(() => {
      const now = Date.now();
      if (now - lastActivity > IDLE_TIMEOUT) {
        setIsIdle(true);
      }
    }, 1000);

    return () => clearInterval(checkIdle);
  }, [lastActivity, setIsIdle]);

  // Track user activity
  useEffect(() => {
    const handleActivity = () => {
      updateLastActivity();
    };

    window.addEventListener('click', handleActivity);
    window.addEventListener('touchstart', handleActivity);
    window.addEventListener('keypress', handleActivity);

    return () => {
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('keypress', handleActivity);
    };
  }, [updateLastActivity]);

  return (
    <main className="min-h-screen w-full overflow-y-auto relative">
      {isIdle ? (
        <IdleScreen />
      ) : (
        <>
          <MainKiosk />
          <SecretButton />
          {isAdminPanelOpen && <AdminPanel />}
        </>
      )}
    </main>
  );
}

