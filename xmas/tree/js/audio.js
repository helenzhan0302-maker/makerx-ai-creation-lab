/**
 * 温馨圣诞配乐与礼盒落地风铃音效。
 * 遵循浏览器自动播放策略：开局先尝试直放；若被系统拦截，则在微信就绪或每次用户有效交互时重试，
 * 直到真正播放成功才移除解锁监听，按钮始终可直接开关控制。
 */

const BGM_SRC = './assets/bgm.mp3';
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
    const label = playing ? '关闭圣诞音乐' : '开启圣诞音乐';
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

    // 微信内置浏览器自动播放钩子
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
    // 尝试直放：允许自动播放的环境直接出声，被拦截时静默等待首次点击/触摸
    if (!userMuted) startBgm();
}

export function isMusicPlaying() {
    return playing;
}

/** 仅在音乐开启时轻轻拨出两声清晰温柔的八音盒风铃声。 */
export function playGiftChime() {
    if (!playing || userMuted) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!chimeCtx) chimeCtx = new AudioCtx();
        if (chimeCtx.state === 'suspended') {
            chimeCtx.resume().catch(() => {});
        }
        if (chimeCtx.state !== 'running') return;

        const now = chimeCtx.currentTime;
        const notes = [
            { freq: 1318.51, delay: 0.0, peak: 0.14 }, // E6
            { freq: 1975.53, delay: 0.09, peak: 0.12 }, // B6
        ];

        for (const n of notes) {
            const osc = chimeCtx.createOscillator();
            const gain = chimeCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n.freq, now + n.delay);

            gain.gain.setValueAtTime(0.0001, now + n.delay);
            gain.gain.linearRampToValueAtTime(n.peak, now + n.delay + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + 0.9);

            osc.connect(gain);
            gain.connect(chimeCtx.destination);
            osc.start(now + n.delay);
            osc.stop(now + n.delay + 0.95);
        }
    } catch {
        // 忽略音频上下文限制
    }
}

/** 烟花绽放时的轻脆星火微音效（仅音乐开启时播放）。 */
export function playFireworkSound() {
    if (!playing || userMuted) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!chimeCtx) chimeCtx = new AudioCtx();
        if (chimeCtx.state === 'suspended') chimeCtx.resume().catch(() => {});
        if (chimeCtx.state !== 'running') return;

        const now = chimeCtx.currentTime;
        const notes = [1046.5, 1318.51, 1567.98, 2093.0];
        notes.forEach((freq, idx) => {
            const osc = chimeCtx.createOscillator();
            const gain = chimeCtx.createGain();
            osc.type = 'triangle';
            const t = now + idx * 0.032;
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(0.045, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
            osc.connect(gain);
            gain.connect(chimeCtx.destination);
            osc.start(t);
            osc.stop(t + 0.52);
        });
    } catch {
        // 忽略音频上下文限制
    }
}
