import React, { useState } from 'react';
import { WorkoutLoggerScreen } from './components/WorkoutLoggerScreen';
import { SplashPreloader } from './components/SplashPreloader';

export function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);

  return (
    <div className="h-[100dvh] w-full bg-[#FAF9F5] sm:bg-[#F3F2ED] flex items-center justify-center sm:py-4 sm:px-4 overflow-hidden">
      {/* Container Mobile-First Real (100dvh full-bleed no iPhone/Android; moldura proporcional sem scroll no Desktop) */}
      <div className="w-full h-full sm:w-[390px] sm:h-[min(812px,calc(100dvh-32px))] sm:rounded-[50px] sm:border-[10px] sm:border-[#22201E] bg-[#FAF9F5] sm:shadow-[0_24px_56px_rgba(0,0,0,0.18)] overflow-hidden relative flex flex-col">
        {showSplash && <SplashPreloader onComplete={() => setShowSplash(false)} />}
        <WorkoutLoggerScreen />
      </div>
    </div>
  );
}

export default App;
