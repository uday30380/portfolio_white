/**
 * Procedural Web Audio synthesizer for the UK Planet Express 3D experience.
 * Zero external sound files required; safely unlocks on user gesture.
 */

class WorldAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.chugAccum = 0;
    }

    getContext() {
        if (typeof window === 'undefined') return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    unlock() {
        if (this.muted) return;
        this.getContext();
    }

    setMuted(mute) {
        this.muted = Boolean(mute);
    }

    playHorn() {
        if (this.muted) return;
        const ctx = this.getContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const freqs = [311.13, 392.0, 466.16]; // Warm Eb major triad locomotive horn

        freqs.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            osc.type = idx === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(f * 0.985, now);
            osc.frequency.exponentialRampToValueAtTime(f, now + 0.08);
            osc.frequency.setValueAtTime(f, now + 0.42);
            osc.frequency.exponentialRampToValueAtTime(f * 0.97, now + 0.65);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1100, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.04, now + 0.06);
            gain.gain.setValueAtTime(idx === 0 ? 0.05 : 0.035, now + 0.38);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + 0.75);
        });
    }

    playCoin() {
        if (this.muted) return;
        const ctx = this.getContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const notes = [880, 1174.66, 1567.98]; // A5 -> D6 -> G6 sparkle

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.055);

            gain.gain.setValueAtTime(0.0001, now + i * 0.055);
            gain.gain.linearRampToValueAtTime(0.08, now + i * 0.055 + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.28);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + i * 0.055);
            osc.stop(now + i * 0.055 + 0.3);
        });
    }

    playStationBell() {
        if (this.muted) return;
        const ctx = this.getContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const notes = [659.25, 783.99, 987.77]; // E5 -> G5 -> B5 gentle station chime

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            const t = now + i * 0.11;
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(0.075, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(t);
            osc.stop(t + 0.58);
        });
    }

    playVictory() {
        if (this.muted) return;
        const ctx = this.getContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            const t = now + i * 0.09;
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(0.085, t + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(t);
            osc.stop(t + 0.75);
        });
    }

    playChugPulse(intensity = 0.5) {
        if (this.muted) return;
        const ctx = this.getContext();
        if (!ctx || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const bufferSize = Math.floor(ctx.sampleRate * 0.065);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            // Soft deterministic pseudo-noise envelope
            data[i] = Math.sin(i * 1.9 + i * i * 0.01) * Math.exp(-i / (bufferSize * 0.35));
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320 + intensity * 240, now);
        filter.Q.setValueAtTime(1.8, now);

        const gain = ctx.createGain();
        const vol = 0.02 + intensity * 0.025;
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        source.start(now);
    }

    updateChug(absSpeedRatio, dt) {
        if (this.muted || absSpeedRatio < 0.06) {
            this.chugAccum = 0;
            return;
        }
        const interval = Math.max(0.11, 0.34 - absSpeedRatio * 0.22);
        this.chugAccum += dt;
        if (this.chugAccum >= interval) {
            this.chugAccum = 0;
            this.playChugPulse(absSpeedRatio);
        }
    }
}

export const worldAudio = new WorldAudioEngine();
