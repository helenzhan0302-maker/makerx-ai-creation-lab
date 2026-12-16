/**
 * 2027 新年配乐、礼盒落地风铃、烟花星火声与盲盒开箱音效。
 * 遵循浏览器自动播放策略：微信就绪与任意交互重试，保证移动端也能丝滑出声。
 */

const BGM_SRC = './assets/newyear-bgm.mp3';
const TARGET_VOLUME = 0.88;

let bgm = null;
let btn = null;
let playing = false;
let userMuted = false;
let fadeRaf = 0;
let chimeCtx = null;
let unlockBound = false;

function syncButton() {
    if (!btn) return;
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    const label = playing ? '关闭新年音乐' : '开启新年音乐';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.dataset.tip = playing ? '音乐：开' : '开启音乐';
}

function fadeVolumeTo(target, durationMs = 350) {
    if (!bgm) return;
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const startVol = bgm.volume;
    const startAt = performance.now();

    const tick = (now) => {
        const p = Math.min(1, (now - startAt) / durationMs);
        bgm.volume = startVol + (target - startVol) * p;
        if (p < 1) {
            fadeRaf = requestAnimationFrame(tick);
        } else {
            fadeRaf = 0;
        }
    };
    fadeRaf = requestAnimationFrame(tick);
}

function removeUnlockListeners() {
    if (!unlockBound) return;
    unlockBound = false;
    window.removeEventListener('click', onUserUnlock, true);
    window.removeEventListener('touchend', onUserUnlock, true);
    window.removeEventListener('keydown', onUserUnlock, true);
}

function onUserUnlock(e) {
    if (e?.target?.closest?.('#music-btn')) return;
    if (!userMuted && !playing) {
        startBgm();
    }
}

function startBgm() {
    if (!bgm) return;
    if (!bgm.paused) {
        playing = true;
        syncButton();
        removeUnlockListeners();
        return;
    }

    bgm.volume = 0.45;
    let playPromise;
    try {
        playPromise = bgm.play();
    } catch {
        playing = false;
        syncButton();
        return;
    }

    const onStarted = () => {
        playing = true;
        syncButton();
        fadeVolumeTo(TARGET_VOLUME, 350);
        removeUnlockListeners();
    };

    if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(onStarted).catch(() => {
            playing = false;
            syncButton();
        });
    } else {
        onStarted();
    }
}

function stopBgm() {
    if (!bgm) return;
    playing = false;
    syncButton();
    if (fadeRaf) {
        cancelAnimationFrame(fadeRaf);
        fadeRaf = 0;
    }
    bgm.pause();
}

export function initAudio() {
    btn = document.getElementById('music-btn');

    bgm = document.getElementById('bgm-audio');
    if (!bgm) {
        bgm = document.createElement('audio');
        bgm.id = 'bgm-audio';
        bgm.src = BGM_SRC;
        bgm.loop = true;
        bgm.preload = 'auto';
        bgm.setAttribute('playsinline', '');
        bgm.setAttribute('webkit-playsinline', '');
        bgm.hidden = true;
        document.body.appendChild(bgm);
    }
    bgm.volume = 0;

    bgm.addEventListener('play', () => {
        playing = true;
        syncButton();
    });
    bgm.addEventListener('pause', () => {
        playing = false;
        syncButton();
    });

    if (btn) {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (playing || !bgm.paused) {
                userMuted = true;
                stopBgm();
            } else {
                userMuted = false;
                startBgm();
            }
        });
    }

    unlockBound = true;
    window.addEventListener('click', onUserUnlock, { capture: true, passive: true });
    window.addEventListener('touchend', onUserUnlock, { capture: true, passive: true });
    window.addEventListener('keydown', onUserUnlock, { capture: true, passive: true });

    document.addEventListener('WeixinJSBridgeReady', () => {
        if (!userMuted && !playing) startBgm();
    }, false);

    const onboardingClose = document.getElementById('onboarding-close');
    if (onboardingClose) {
        onboardingClose.addEventListener('click', () => {
            if (!userMuted && !playing) startBgm();
        });
    }

    syncButton();
    if (!userMuted) startBgm();
}

export function isMusicPlaying() {
    return playing;
}

function getChimeCtx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!chimeCtx) chimeCtx = new AudioCtx();
    if (chimeCtx.state === 'suspended') {
        chimeCtx.resume().catch(() => {});
    }
    return chimeCtx;
}

export function playGiftChime() {
    if (!playing || userMuted) return;
    try {
        const ctx = getChimeCtx();
        if (!ctx || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const notes = [
            { freq: 1318.51, delay: 0.0, peak: 0.14 },
            { freq: 1975.53, delay: 0.09, peak: 0.12 },
        ];
        for (const n of notes) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n.freq, now + n.delay);
            gain.gain.setValueAtTime(0.0001, now + n.delay);
            gain.gain.linearRampToValueAtTime(n.peak, now + n.delay + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + 0.85);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + n.delay);
            osc.stop(now + n.delay + 0.9);
        }
    } catch {
        // ignore audio context failure
    }
}

export function playBlindBoxOpen(rarity = 'R') {
    if (userMuted) return;
    try {
        const ctx = getChimeCtx();
        if (!ctx) return;

        const playSequence = () => {
            if (ctx.state !== 'running') return;
            const now = ctx.currentTime;
            const seqs = {
                R: [523.25, 659.25, 783.99, 1046.5],
                SR: [587.33, 783.99, 987.77, 1318.51],
                SSR: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98],
                UR: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0],
            };
            const freqs = seqs[rarity] || seqs.R;
            const step = rarity === 'UR' ? 0.065 : 0.075;
            freqs.forEach((f, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = rarity === 'UR' || rarity === 'SSR' ? 'triangle' : 'sine';
                const t = now + idx * step;
                osc.frequency.setValueAtTime(f, t);
                gain.gain.setValueAtTime(0.0001, t);
                gain.gain.linearRampToValueAtTime(rarity === 'UR' ? 0.16 : 0.12, t + 0.018);
                gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.78);
            });
        };

        if (ctx.state === 'suspended') {
            ctx.resume().then(playSequence).catch(() => {});
        } else {
            playSequence();
        }
    } catch {
        // ignore audio context failure
    }
}

export function playFireworkSound() {
    if (!playing || userMuted) return;
    try {
        const ctx = getChimeCtx();
        if (!ctx || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const notes = [1046.5, 1318.51, 1567.98, 2093.0];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            const t = now + idx * 0.032;
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(0.045, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.52);
        });
    } catch {
        // ignore audio context failure
    }
}
