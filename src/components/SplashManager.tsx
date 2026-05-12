
'use client';

import * as React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import placeholderData from '@/app/lib/placeholder-images.json';

export function SplashManager({ children }: { children: React.ReactNode }) {
  const [showSplash, setShowSplash] = React.useState(true);
  const [fadeOut, setFadeOut] = React.useState(false);

  React.useEffect(() => {
    // Total duration of 2.5 seconds before starting the fade out
    const timer = setTimeout(() => {
      setFadeOut(true);
      // Remove from DOM after fade animation completes (1 second)
      const removeTimer = setTimeout(() => setShowSplash(false), 1000);
      return () => clearTimeout(removeTimer);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const splash = placeholderData.splash_image;

  return (
    <>
      {showSplash && (
        <div 
          className={cn(
            "fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-[#1b1d32] transition-opacity duration-1000 ease-in-out",
            fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
          )}
        >
          <div className="flex flex-col items-center animate-in fade-in duration-1000 ease-out zoom-in-95">
            {/* Circular Image with soft edge */}
            <div className="relative w-[60vw] max-w-[320px] aspect-square mb-8 rounded-full overflow-hidden border border-white/5 shadow-[0_0_40px_rgba(0,0,0,0.3)]">
              <Image
                src={splash.url}
                alt={splash.alt}
                fill
                className="object-cover object-center"
                priority
                data-ai-hint={splash.hint}
              />
            </div>
            
            {/* Elegant Text Overlay */}
            <div className="text-center space-y-3 px-6">
              <p className="text-white/80 text-sm sm:text-base italic font-serif tracking-wide animate-in fade-in slide-in-from-bottom-2 duration-1000 delay-300">
                Humbly Dedicated to
              </p>
              <h1 className="text-white text-xl sm:text-2xl md:text-3xl font-serif tracking-widest leading-tight animate-in fade-in slide-in-from-bottom-2 duration-1000 delay-500">
                Vishwa Guru Srila Prabhupada
              </h1>
            </div>
          </div>
        </div>
      )}
      <div className={cn("flex flex-col min-h-screen", !fadeOut && showSplash ? "invisible" : "visible")}>
        {children}
      </div>
    </>
  );
}
