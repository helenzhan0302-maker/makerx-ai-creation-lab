/**
 * MediaPipe 手势识别（复用公共 WASM / 模型资源，零额外体积，离线失败静默降级为鼠标/触屏）。
 */
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CONFIG, STATE } from './config.js';
import { particleSystem } from './particle.js';
import { setStatus, setDebug } from './ui.js';

const WASM_PATH = '../../xmas/tree/vendor/mediapipe/wasm';
const MODEL_PATH = '../../xmas/tree/vendor/mediapipe/hand_landmarker.task';

const MODE_LABEL = {
    TREE: '握拳 · 聚成树',
    SCATTER: '张开 · 星云',
    FOCUS: '捏合 · 看心愿牌',
};

const ERROR_LIMIT = 30;

let handLandmarker = null;
let video = null;
let lastVideoTime = -1;
let consecutiveErrors = 0;

let candidate = null;
let candidateFrames = 0;
const smooth = { x: 0, y: 0, init: false };
let focusPinchArmed = false;
let lastFlipAt = 0;

export async function initGestures() {
    video = document.getElementById('webcam');

    try {
        const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: 1,
        });
    } catch (err) {
        console.warn('[newyear] 手势模型加载失败，仅鼠标/触屏可用', err);
        disableWebcamUI('手势模型加载失败 · 触屏仍可操作');
        return false;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
        disableWebcamUI('此浏览器不支持摄像头 · 触屏仍可操作');
        return false;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
        });
        video.srcObject = stream;
        video.addEventListener('loadeddata', predictWebcam, { once: true });
        const wrapper = document.getElementById('webcam-wrapper');
        if (wrapper) wrapper.style.display = 'block';
        setStatus('摄像头已开启，伸手试试');
        return true;
    } catch (err) {
        console.warn('[newyear] 摄像头不可用', err);
        disableWebcamUI('摄像头不可用 · 触屏仍可操作');
        return false;
    }
}

function disableWebcamUI(message) {
    const wrapper = document.getElementById('webcam-wrapper');
    if (wrapper) wrapper.style.display = 'none';
    setStatus(message);
}

function predictWebcam() {
    requestAnimationFrame(predictWebcam);
    if (!handLandmarker || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    try {
        processGestures(handLandmarker.detectForVideo(video, performance.now()));
    } catch (err) {
        if (++consecutiveErrors === ERROR_LIMIT) {
            console.warn(`[newyear] 手势识别连续 ${ERROR_LIMIT} 帧出错，已降级为触屏操作`, err);
            setStatus('手势识别异常 · 触屏仍可操作');
        }
        return;
    }

    consecutiveErrors = 0;
}

function processGestures(result) {
    if (!result.landmarks?.length) {
        STATE.hand.detected = false;
        smooth.init = false;
        candidate = null;
        candidateFrames = 0;
        setStatus('未检测到手');
        setDebug('—');
        return;
    }
    processLandmarks(result.landmarks[0]);
}

export function processLandmarks(lm) {
    const wrist = lm[0];
    const middleMCP = lm[9];

    const handSize = Math.hypot(middleMCP.x - wrist.x, middleMCP.y - wrist.y);
    if (handSize < CONFIG.gestures.minHandSize) {
        STATE.hand.detected = false;
        return;
    }

    STATE.hand.detected = true;
    const g = CONFIG.gestures;

    const rawX = -(middleMCP.x - 0.5) * 2;
    const rawY = (middleMCP.y - 0.5) * 2;
    const dead = (v) => {
        const a = Math.abs(v);
        if (a < g.deadZone) return 0;
        return Math.sign(v) * (a - g.deadZone) / (1 - g.deadZone);
    };
    const tx = dead(rawX);
    const ty = dead(rawY);
    if (!smooth.init) {
        smooth.x = tx;
        smooth.y = ty;
        smooth.init = true;
    } else {
        smooth.x += (tx - smooth.x) * g.smoothing;
        smooth.y += (ty - smooth.y) * g.smoothing;
    }
    STATE.hand.x = smooth.x;
    STATE.hand.y = smooth.y;

    const tips = [lm[8], lm[12], lm[16], lm[20]];
    const avgTipDist =
        tips.reduce((sum, t) => sum + Math.hypot(t.x - wrist.x, t.y - wrist.y), 0) / tips.length;

    const extensionRatio = avgTipDist / handSize;
    const pinchRatio = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y) / handSize;

    setDebug(
        `size ${handSize.toFixed(3)} · ext ${extensionRatio.toFixed(2)} · pinch ${pinchRatio.toFixed(2)} · ${STATE.mode}`
    );

    const cur = STATE.mode;
    let next = cur;

    if (cur === 'TREE') {
        if (pinchRatio < g.pinchEnter && extensionRatio > g.pinchMinExtension) next = 'FOCUS';
        else if (extensionRatio > g.openEnter) next = 'SCATTER';
    } else if (cur === 'SCATTER') {
        if (pinchRatio < g.pinchEnter && extensionRatio > g.pinchMinExtension) next = 'FOCUS';
        else if (extensionRatio < g.fistEnter) next = 'TREE';
    } else if (cur === 'FOCUS') {
        if (extensionRatio > g.openEnter) next = 'SCATTER';
        else if (extensionRatio < g.fistHardExit) next = 'TREE';

        const now = performance.now();
        if (pinchRatio > g.pinchExit) focusPinchArmed = true;
        if (focusPinchArmed && pinchRatio < g.pinchEnter && now - lastFlipAt > 900) {
            const target = STATE.focusTarget;
            if (target) {
                target.userData.flipTarget = target.userData.flipTarget > 0 ? 0 : Math.PI;
                lastFlipAt = now;
                focusPinchArmed = false;
            }
        }
    }

    if (next !== cur) {
        if (next === candidate) candidateFrames++;
        else {
            candidate = next;
            candidateFrames = 1;
        }
        if (candidateFrames >= g.switchFrames) {
            applyMode(next);
            candidate = null;
            candidateFrames = 0;
        }
    } else {
        candidate = null;
        candidateFrames = 0;
    }

    setStatus(MODE_LABEL[STATE.mode] ?? STATE.mode);
}

function applyMode(next) {
    if (next === 'FOCUS') {
        const photos = particleSystem.filter((p) => p.type === 'PHOTO');
        STATE.mode = 'FOCUS';
        STATE.focusTarget = photos.length ? photos[Math.floor(Math.random() * photos.length)].mesh : null;
        if (STATE.focusTarget) STATE.focusTarget.userData.flipTarget = 0;
        focusPinchArmed = false;
        return;
    }

    STATE.mode = next;
    STATE.focusTarget = null;
}
