import { useState } from 'react';
import { Play, SkipForward } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export function SplashIntro() {
  const dismissSplash = useGameStore((s) => s.dismissSplash);
  const [playingVideo, setPlayingVideo] = useState(false);

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
        <div className="aspect-[2/3] max-h-[70vh] w-full bg-black flex items-center justify-center overflow-hidden">
          {playingVideo ? (
            <video
              src="/assets/video/mafia1.mp4"
              poster="/assets/bg/default_bg.png"
              autoPlay
              controls
              playsInline
              onEnded={dismissSplash}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <img
              src="/assets/bg/default_bg.png"
              alt="iMobsters 1.6.3"
              className="w-full h-full object-contain bg-black"
            />
          )}
        </div>

        <div className="border-t border-zinc-800 bg-zinc-950 p-4 space-y-3">
          <div className="text-center">
            <div className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
              <div>Unofficial 1.6.3 Fan Revival</div>
              <div>Offline Edition</div>
            </div>
            <h1 className="text-lg font-bold text-white">iMobsters: Revived</h1>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {!playingVideo && (
              <button
                type="button"
                onClick={() => setPlayingVideo(true)}
                className="charcoal-btn flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-bold text-zinc-100 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-amber-400" />
                Play Intro
              </button>
            )}
            <button
              type="button"
              onClick={dismissSplash}
              className={`crimson-btn flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-bold text-white cursor-pointer ${
                playingVideo ? 'col-span-2' : ''
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              Enter City
            </button>
          </div>
          <p className="text-[10px] leading-snug text-zinc-500 text-center pt-1">
            Unofficial, non-commercial fan project made for fun. iMobsters&reg; branding &amp; original assets belong solely to Storm8, Inc.
          </p>
        </div>
      </div>
    </div>
  );
}
