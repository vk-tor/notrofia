import React, { useState } from 'react';
import { WorkoutLoggerScreen } from './components/WorkoutLoggerScreen';
import { SplashPreloader } from './components/SplashPreloader';
import { useTheme } from './hooks/useTheme';

export function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  useTheme();

  return (
    <div className="h-[100dvh] w-full bg-[var(--nf-canvas)] sm:bg-[var(--nf-outer)] flex items-center justify-center sm:py-4 sm:px-4 overflow-hidden transition-colors duration-200">
      {/* Container Mobile-First Real (100dvh full-bleed no iPhone/Android; moldura proporcional sem scroll no Desktop) */}
      <div className="w-full h-full sm:w-[390px] sm:h-[min(812px,calc(100dvh-32px))] sm:rounded-[50px] sm:border-[10px] sm:border-[#22201E] dark:sm:border-[#242D42] bg-[var(--nf-canvas)] sm:shadow-[0_24px_56px_rgba(0,0,0,0.22)] overflow-hidden relative flex flex-col transition-colors duration-200">
        {showSplash && <SplashPreloader onComplete={() => setShowSplash(false)} />}
        <WorkoutLoggerScreen />
      </div>
    </div>
  );
}

export default App;
