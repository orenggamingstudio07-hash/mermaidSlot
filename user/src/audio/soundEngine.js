import bgMusicUrl from './bg.mp3';
import startSpinningUrl from './start_spinning.mp3';
import slotSpiningUrl from './slot_spining.mp3';
import slotStopColumnUrl from './slot_stop_one_by_one_column.mp3';
import winSoundUrl from './win_sound.mp3';

// Hybrid audio engine combining the custom MP3 tracks in user/src/audio/
// with ultra-low-latency Web Audio API micro-FX (Wild/Coin chimes, taps, ticks).

const BG_NORMAL_VOL = 0.28;
const BG_DUCK_VOL = 0.12;

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.spinInterval = null;
    this.stopBuffer = null;
    this.stopBufferLoading = false;
    this.bgStarted = false;

    this.bgAudio = typeof Audio !== 'undefined' ? new Audio(bgMusicUrl) : null;
    if (this.bgAudio) {
      this.bgAudio.preload = 'auto';
      this.bgAudio.loop = true;
      this.bgAudio.volume = BG_NORMAL_VOL;
    }

    this.startSpinAudio = typeof Audio !== 'undefined' ? new Audio(startSpinningUrl) : null;
    if (this.startSpinAudio) {
      this.startSpinAudio.preload = 'auto';
      this.startSpinAudio.loop = false;
      this.startSpinAudio.volume = 0.72;
    }

    this.wheelSpinAudio = typeof Audio !== 'undefined' ? new Audio(slotSpiningUrl) : null;
    if (this.wheelSpinAudio) {
      this.wheelSpinAudio.preload = 'auto';
      this.wheelSpinAudio.loop = true;
      this.wheelSpinAudio.volume = 0.68;
    }

    this.stopRawBuffer = null;
    this.stopBlobUrl = null;
    this.stopAudioPool = [];

    // Fetch stop-column SFX once with cache: 'no-store' to avoid Chrome ERR_CACHE_OPERATION_NOT_SUPPORTED
    // from 5 concurrent <audio> range requests on the same dev URL.
    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      this.stopBufferLoading = true;
      fetch(slotStopColumnUrl, { cache: 'no-store' })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.arrayBuffer();
        })
        .then((buf) => {
          this.stopRawBuffer = buf;
          if (typeof URL !== 'undefined' && typeof Blob !== 'undefined' && typeof Audio !== 'undefined') {
            this.stopBlobUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
            this.stopAudioPool = Array.from({ length: 5 }, () => {
              const a = new Audio(this.stopBlobUrl);
              a.preload = 'auto';
              a.loop = false;
              a.volume = 0.85;
              return a;
            });
          }
          if (this.ctx && !this.stopBuffer) {
            return this.ctx.decodeAudioData(buf.slice(0)).then((decoded) => {
              this.stopBuffer = decoded;
            });
          }
        })
        .catch(() => {
          this.stopBufferLoading = false;
        });
    }

    this.winAudio = typeof Audio !== 'undefined' ? new Audio(winSoundUrl) : null;
    if (this.winAudio) {
      this.winAudio.preload = 'auto';
      this.winAudio.loop = false;
      this.winAudio.volume = 0.85;
      this.winAudio.addEventListener('ended', () => {
        this.setBgDuck(false);
      });
    }
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.stopBuffer) {
      if (this.stopRawBuffer) {
        this.ctx
          .decodeAudioData(this.stopRawBuffer.slice(0))
          .then((decoded) => {
            this.stopBuffer = decoded;
          })
          .catch(() => {});
      } else if (!this.stopBufferLoading) {
        this.stopBufferLoading = true;
        fetch(slotStopColumnUrl, { cache: 'no-store' })
          .then((r) => r.arrayBuffer())
          .then((buf) => {
            this.stopRawBuffer = buf;
            return this.ctx.decodeAudioData(buf.slice(0));
          })
          .then((decoded) => {
            this.stopBuffer = decoded;
          })
          .catch(() => {
            this.stopBufferLoading = false;
          });
      }
    }
    return this.ctx;
  }

  startBgMusic() {
    if (this.muted || !this.bgAudio) return;
    this.ensureContext();
    if (this.bgAudio.paused) {
      this.bgAudio
        .play()
        .then(() => {
          this.bgStarted = true;
        })
        .catch(() => {});
    }
  }

  setBgDuck(ducked) {
    if (!this.bgAudio) return;
    this.bgAudio.volume = ducked ? BG_DUCK_VOL : BG_NORMAL_VOL;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopReelLoop();
      this.stopWinSound();
      if (this.bgAudio) {
        this.bgAudio.pause();
      }
      this.stopAudioPool.forEach((a) => {
        a.pause();
        a.currentTime = 0;
      });
    } else {
      this.setBgDuck(false);
      this.startBgMusic();
    }
  }

  isMuted() {
    return this.muted;
  }

  stopWinSound() {
    if (this.winAudio) {
      this.winAudio.pause();
      this.winAudio.currentTime = 0;
    }
    this.setBgDuck(false);
  }

  playButtonClick() {
    this.startBgMusic();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playBetChange(up = true) {
    this.startBgMusic();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(up ? 520 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(up ? 780 : 310, now + 0.07);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSpinStart(turbo = false) {
    if (this.muted) return;
    this.startBgMusic();
    this.ensureContext();
    this.stopWinSound();
    this.stopReelLoop();
    this.setBgDuck(true);

    if (this.startSpinAudio) {
      this.startSpinAudio.currentTime = 0;
      this.startSpinAudio.playbackRate = turbo ? 1.25 : 1.0;
      this.startSpinAudio.play().catch(() => {});
    }

    if (this.wheelSpinAudio) {
      this.wheelSpinAudio.currentTime = 0;
      this.wheelSpinAudio.playbackRate = turbo ? 1.3 : 1.0;
      this.wheelSpinAudio.volume = 0.68;
      this.wheelSpinAudio.play().catch(() => {});
    }
  }

  stopReelLoop() {
    if (this.spinInterval) {
      clearInterval(this.spinInterval);
      this.spinInterval = null;
    }
    if (this.startSpinAudio) {
      this.startSpinAudio.pause();
      this.startSpinAudio.currentTime = 0;
    }
    if (this.wheelSpinAudio) {
      this.wheelSpinAudio.pause();
      this.wheelSpinAudio.currentTime = 0;
    }
    this.setBgDuck(false);
  }

  playReelStop(colIndex, hasSpecial = false) {
    if (this.muted) return;
    const ctx = this.ensureContext();

    // Use decoded Web Audio AudioBuffer for sample-accurate playback on all 5 columns (0..4)
    if (ctx && this.stopBuffer) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = this.stopBuffer;
      gain.gain.value = 0.92;
      src.connect(gain).connect(ctx.destination);
      src.start(0);
    } else {
      const ch = this.stopAudioPool[colIndex % this.stopAudioPool.length];
      if (ch) {
        ch.pause();
        ch.currentTime = 0;
        ch.play().catch(() => {});
      }
    }

    // Subtle crystalline chime layered if Wild or Coin landed
    if (hasSpecial && ctx) {
      const now = ctx.currentTime;
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      const pitch = 880 + colIndex * 110;
      bell.frequency.setValueAtTime(pitch, now);
      bell.frequency.exponentialRampToValueAtTime(pitch * 1.5, now + 0.16);
      bellGain.gain.setValueAtTime(0.11, now);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      bell.connect(bellGain).connect(ctx.destination);
      bell.start(now);
      bell.stop(now + 0.29);
    }
  }

  playAnticipation() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playWin(tier = 'WIN') {
    if (this.muted) return;
    this.ensureContext();
    this.setBgDuck(true);

    if (this.winAudio) {
      this.winAudio.pause();
      this.winAudio.currentTime = 0;
      this.winAudio.volume =
        tier === 'GRAND_JACKPOT' || tier === 'MEGA_WIN'
          ? 1.0
          : tier === 'BIG_WIN'
            ? 0.9
            : 0.78;
      this.winAudio.play().catch(() => {});
    }
  }

  playCoinTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1550 + Math.random() * 250, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playPearlTap() {
    this.startBgMusic();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.085);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playSlamStop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playFeatureTrigger() {
    if (this.muted) return;
    this.playWin('MEGA_WIN');
  }
}

export const soundEngine = new SoundEngine();
