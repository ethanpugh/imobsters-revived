export type SfxKey =
  | 'tap'
  | 'cashregisteropen1'
  | 'cashregisterclose1'
  | 'gunfire1'
  | 'gunfire2'
  | 'gunfire3'
  | 'policesiren1';

const sfxCache = new Map<SfxKey, HTMLAudioElement>();
let musicAudio: HTMLAudioElement | null = null;
let currentTrackIndex: 1 | 2 | 3 | null = null;

export function playSfx(key: SfxKey, muted: boolean): void {
  if (muted || typeof Audio === 'undefined') return;
  let base = sfxCache.get(key);
  if (!base) {
    base = new Audio(`/assets/audio/${key}.mp3`);
    base.preload = 'auto';
    sfxCache.set(key, base);
  }
  const volume = key === 'tap' ? 0.45 : 0.65;
  if (base.paused || base.ended) {
    base.currentTime = 0;
    base.volume = volume;
    void base.play().catch(() => {});
    return;
  }
  // Clone only when overlapping rapid clicks so base instance stays warm
  const clone = base.cloneNode(true) as HTMLAudioElement;
  clone.volume = volume;
  void clone.play().catch(() => {});
}

export function setMusicState(
  enabled: boolean,
  muted: boolean,
  trackIndex: 1 | 2 | 3
): void {
  if (typeof Audio === 'undefined') return;

  if (!enabled) {
    if (musicAudio) {
      musicAudio.pause();
    }
    return;
  }

  if (!musicAudio || currentTrackIndex !== trackIndex) {
    if (musicAudio) {
      musicAudio.pause();
    }
    musicAudio = new Audio(`/assets/audio/music${trackIndex}.mp3`);
    musicAudio.loop = true;
    currentTrackIndex = trackIndex;
  }

  musicAudio.muted = muted;
  musicAudio.volume = 0.35;
  void musicAudio.play().catch(() => {});
}
