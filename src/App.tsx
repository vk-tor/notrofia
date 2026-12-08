import React, { useCallback, useEffect, useState } from 'react';
import { WorkoutLoggerScreen } from './components/WorkoutLoggerScreen';
import { SplashPreloader } from './components/SplashPreloader';
import { useTheme } from './hooks/useTheme';

const SPLASH_SESSION_KEY = 'notrofia-splash-shown';
const LAST_ACTIVE_TS_KEY = 'notrofia-last-active-ts';
const RESUME_WINDOW_MS = 3 * 60 * 60 * 1000; // 3 horas

function shouldShowColdSplash(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
      return false;
    }
    const rawTs = window.localStorage.getItem(LAST_ACTIVE_TS_KEY);
    if (rawTs) {
      const lastTs = Number(rawTs);
      if (!Number.isNaN(lastTs) && Date.now() - lastTs < RESUME_WINDOW_MS) {
        return false;
      }
    }
  } catch {
    return true;
  }
  return true;
}

function recordActiveTimestamp(): void {
  try {
    window.localStorage.setItem(LAST_ACTIVE_TS_KEY, String(Date.now()));
  } catch {
    // ignore storage quota errors
  }
}

export function App() {
  const [showSplash, setShowSplash] = useState<boolean>(shouldShowColdSplash);
  useTheme();

  useEffect(() => {
    recordActiveTimestamp();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' || document.visibilityState === 'hidden') {
        recordActiveTimestamp();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const handleSplashComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    recordActiveTimestamp();
    setShowSplash(false);
  }, []);

  return (
    <div className="h-[100dvh] w-full bg-[var(--nf-canvas)] sm:bg-[var(--nf-outer)] flex items-center justify-center sm:py-4 sm:px-4 overflow-hidden transition-colors duration-200">
      {/* Container Mobile-First Real (100dvh full-bleed no iPhone/Android; moldura proporcional sem scroll no Desktop) */}
      <div className="w-full h-full sm:w-[390px] sm:h-[min(812px,calc(100dvh-32px))] sm:rounded-[50px] sm:border-[10px] sm:border-[#22201E] dark:sm:border-[#242D42] bg-[var(--nf-canvas)] sm:shadow-[0_24px_56px_rgba(0,0,0,0.22)] overflow-hidden relative flex flex-col transition-colors duration-200">
        {showSplash && <SplashPreloader onComplete={handleSplashComplete} />}
        <WorkoutLoggerScreen isSplashVisible={showSplash} />
      </div>
    </div>
  );
}

export default App;
