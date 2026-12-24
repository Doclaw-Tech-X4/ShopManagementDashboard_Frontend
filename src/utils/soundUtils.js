const SOUND_MUTED_KEY = 'dukaglass_sound_muted_v1';

let audioContext = null;
let launchVoices = [];
let launchMaster = null;

function hasWindow() {
    return typeof window !== 'undefined';
}

function safeStorage() {
    try {
        if (!hasWindow() || !window.localStorage) return null;
        return window.localStorage;
    } catch {
        return null;
    }
}

export function getSoundMuted() {
    try {
        const storage = safeStorage();
        if (!storage) return false;
        const raw = storage.getItem(SOUND_MUTED_KEY);
        return raw === 'true' || raw === '1';
    } catch {
        return false;
    }
}

export function setSoundMuted(muted) {
    try {
        const storage = safeStorage();
        if (storage) {
            storage.setItem(SOUND_MUTED_KEY, muted ? 'true' : 'false');
        }
        if (muted) stopLaunchSound();
        return Boolean(muted);
    } catch {
        return Boolean(muted);
    }
}

export function getAudioContext() {
    try {
        if (!hasWindow()) return null;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;

        if (!audioContext || audioContext.state === 'closed') {
            audioContext = new AudioCtx();
        }
        if (audioContext.state === 'suspended' && typeof audioContext.resume === 'function') {
            const resumed = audioContext.resume();
            if (resumed && typeof resumed.catch === 'function') {
                resumed.catch(() => {});
            }
        }
        return audioContext;
    } catch {
        return null;
    }
}

function registerLaunchVoice(oscillator, stopAt) {
    launchVoices.push({ oscillator, stopAt });
    if (oscillator && typeof oscillator.addEventListener === 'function') {
        oscillator.addEventListener('ended', () => {
            launchVoices = launchVoices.filter((v) => v.oscillator !== oscillator);
            try {
                oscillator.disconnect();
            } catch {
                // Ignore disconnect failures.
            }
        });
    }
}

export function stopLaunchSound() {
    try {
        const ctx = audioContext;
        const now = ctx ? ctx.currentTime : 0;
        const voices = launchVoices;
        launchVoices = [];

        if (launchMaster) {
            try {
                launchMaster.gain.cancelScheduledValues(now);
                launchMaster.gain.setValueAtTime(Math.max(0.0001, launchMaster.gain.value), now);
                launchMaster.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
            } catch {
                // Ignore envelope errors.
            }
            const masterToDisconnect = launchMaster;
            launchMaster = null;
            if (typeof setTimeout === 'function') {
                setTimeout(() => {
                    try {
                        masterToDisconnect.disconnect();
                    } catch {
                        // Ignore disconnect failures.
                    }
                }, 220);
            }
        }

        for (const { oscillator } of voices) {
            try {
                oscillator.onended = null;
                oscillator.stop(now + 0.14);
            } catch {
                // Oscillator may already have stopped.
            }
        }
        return true;
    } catch {
        return false;
    }
}

/**
 * ~4.8s warm ambient startup progression: soft sine/triangle pad chords with a
 * gentle bell arpeggio, slow fade in/out, and modest peak volume (~0.12).
 * Returns false when muted or audio is unavailable; never throws.
 */
export function playLaunchSound() {
    try {
        if (getSoundMuted()) return false;
        const ctx = getAudioContext();
        if (!ctx) return false;

        stopLaunchSound();

        const now = ctx.currentTime + 0.02;
        const duration = 4.8;

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.12, now + 0.85);
        master.gain.setValueAtTime(0.12, now + 3.55);
        master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.linearRampToValueAtTime(2600, now + 2.4);
        filter.frequency.linearRampToValueAtTime(1500, now + duration);
        filter.Q.value = 0.5;

        filter.connect(master);
        master.connect(ctx.destination);
        launchMaster = master;

        // Three overlapping warm chords (Cmaj9 -> Fmaj7 -> G6/9).
        const chords = [
            { start: 0.0, end: 1.85, notes: [261.63, 329.63, 392.0, 493.88] },
            { start: 1.55, end: 3.35, notes: [174.61, 349.23, 440.0, 523.25] },
            { start: 3.05, end: duration, notes: [196.0, 392.0, 493.88, 587.33] },
        ];

        for (const chord of chords) {
            const start = now + chord.start;
            const end = now + chord.end;
            const attack = Math.min(0.55, (end - start) * 0.35);
            const release = Math.min(0.7, (end - start) * 0.45);

            chord.notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(freq, start);
                // Subtle detune for a soft, wide pad.
                osc.detune.setValueAtTime(idx % 2 === 0 ? -3 : 3, start);

                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.linearRampToValueAtTime(idx === 0 ? 0.3 : 0.2, start + attack);
                gain.gain.setValueAtTime(idx === 0 ? 0.3 : 0.2, Math.max(start + attack, end - release));
                gain.gain.exponentialRampToValueAtTime(0.0001, end);

                osc.connect(gain);
                gain.connect(filter);
                osc.start(start);
                osc.stop(end + 0.05);
                registerLaunchVoice(osc, end + 0.05);
            });
        }

        // Gentle bell arpeggio riding over the pad.
        const bells = [
            { at: 0.45, freq: 523.25 },
            { at: 0.78, freq: 659.25 },
            { at: 1.11, freq: 783.99 },
            { at: 1.44, freq: 987.77 },
            { at: 1.95, freq: 880.0 },
            { at: 2.28, freq: 698.46 },
            { at: 2.61, freq: 1046.5 },
            { at: 2.94, freq: 880.0 },
            { at: 3.42, freq: 783.99 },
            { at: 3.75, freq: 987.77 },
            { at: 4.08, freq: 1174.66 },
        ];

        for (const note of bells) {
            const start = now + note.at;
            const end = Math.min(now + duration, start + 0.72);

            const bell = ctx.createOscillator();
            const bellGain = ctx.createGain();
            bell.type = 'sine';
            bell.frequency.setValueAtTime(note.freq, start);
            bellGain.gain.setValueAtTime(0.0001, start);
            bellGain.gain.linearRampToValueAtTime(0.16, start + 0.012);
            bellGain.gain.exponentialRampToValueAtTime(0.0001, end);
            bell.connect(bellGain);
            bellGain.connect(filter);
            bell.start(start);
            bell.stop(end + 0.03);
            registerLaunchVoice(bell, end + 0.03);

            const shimmer = ctx.createOscillator();
            const shimmerGain = ctx.createGain();
            shimmer.type = 'sine';
            shimmer.frequency.setValueAtTime(note.freq * 2, start);
            shimmerGain.gain.setValueAtTime(0.0001, start);
            shimmerGain.gain.linearRampToValueAtTime(0.035, start + 0.008);
            shimmerGain.gain.exponentialRampToValueAtTime(0.0001, Math.min(end, start + 0.42));
            shimmer.connect(shimmerGain);
            shimmerGain.connect(filter);
            shimmer.start(start);
            shimmer.stop(Math.min(end, start + 0.42) + 0.03);
            registerLaunchVoice(shimmer, Math.min(end, start + 0.42) + 0.03);
        }

        return true;
    } catch {
        return false;
    }
}

/**
 * Short crisp two-tone chime (~180ms) for successful barcode scans / payments.
 * Returns false when muted or audio is unavailable; never throws.
 */
export function playScanSuccessSound() {
    try {
        if (getSoundMuted()) return false;
        const ctx = getAudioContext();
        if (!ctx) return false;

        const now = ctx.currentTime + 0.005;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.16, now);
        master.connect(ctx.destination);

        const tones = [
            { freq: 880.0, start: now, end: now + 0.095 },
            { freq: 1318.51, start: now + 0.072, end: now + 0.185 },
        ];

        for (const tone of tones) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(tone.freq, tone.start);
            gain.gain.setValueAtTime(0.0001, tone.start);
            gain.gain.linearRampToValueAtTime(1, tone.start + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.0001, tone.end);
            osc.connect(gain);
            gain.connect(master);
            osc.start(tone.start);
            osc.stop(tone.end + 0.01);
            osc.onended = () => {
                try {
                    osc.disconnect();
                    gain.disconnect();
                } catch {
                    // Ignore disconnect failures.
                }
            };
        }

        if (typeof setTimeout === 'function') {
            setTimeout(() => {
                try {
                    master.disconnect();
                } catch {
                    // Ignore disconnect failures.
                }
            }, 320);
        }

        return true;
    } catch {
        return false;
    }
}
