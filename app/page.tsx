'use client';

import { useEffect } from 'react';
import { useKioskStore } from '@/lib/store';
import { KioskService } from '@/lib/kioskService';
import { AuthService } from '@/lib/authService';
import MainKiosk from '@/components/MainKiosk';
import AdminPanel from '@/components/AdminPanel';
import IdleScreen from '@/components/IdleScreen';
import AdvertisementScreen from '@/components/AdvertisementScreen';
import SecretButton from '@/components/SecretButton';
import Watermark from '@/components/Watermark';

const KIOSK_ID = process.env.NEXT_PUBLIC_KIOSK_ID || 'KIOSK_001';
const IDLE_TIMEOUT = parseInt(process.env.NEXT_PUBLIC_IDLE_TIMEOUT || '60000');

export default function Home() {
  const { 
    isAdminPanelOpen, 
    isIdle, 
    setIsIdle, 
    setKioskSettings,
    setPrinterStatus,
    updateLastActivity,
    lastActivity,
    kioskSettings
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
          setPrinterStatus(settings.printerStatus);
        }
      } catch (error) {
        console.error('Failed to initialize kiosk:', error);
      }
    };

    initKiosk();

    // Subscribe to real-time updates with debouncing to prevent flicker
    let updateTimeout: NodeJS.Timeout;
    const unsubscribe = KioskService.subscribeToKiosk(KIOSK_ID, (settings) => {
      if (settings) {
        // Debounce updates to prevent rapid re-renders
        if (updateTimeout) clearTimeout(updateTimeout);
        updateTimeout = setTimeout(() => {
          setKioskSettings(settings);
          setPrinterStatus(settings.printerStatus);
        }, 300);
      }
    });

    return () => {
      unsubscribe();
      if (updateTimeout) clearTimeout(updateTimeout);
    };
  }, [setKioskSettings]);

  // Optimized idle timeout handler with debouncing
  useEffect(() => {
    const checkIdle = () => {
      const now = Date.now();
      if (now - lastActivity > IDLE_TIMEOUT) {
        setIsIdle(true);
      }
    };

    // Check immediately
    checkIdle();
    
    // Then check every 5 seconds (more efficient than every second)
    const interval = setInterval(checkIdle, 5000);

    return () => {
      clearInterval(interval);
    };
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

  // Check if there are active advertisements
  const hasActiveAds = (kioskSettings?.advertisements?.filter(ad => ad.isActive) || []).length > 0;

  return (
    <main className="kiosk-container">
      {isIdle ? (
        // Show advertisements during idle time if available, otherwise show idle screen
        hasActiveAds ? (
          <AdvertisementScreen 
            onClose={() => setIsIdle(false)}
            autoRotate={true}
            showControls={true}
          />
        ) : (
          <IdleScreen />
        )
      ) : (
        <>
          <MainKiosk />
          <SecretButton />
          {isAdminPanelOpen && <AdminPanel />}
        </>
      )}
      <Watermark />
    </main>
  );
}

