/**
 * MediaPipe 手势识别。
 *
 * 设计前提：这一整块都是「锦上添花」。没有摄像头、用户拒绝授权、CDN 连不上，
 * 都只会让手势失效，绝不能影响 3D 场景的渲染 —— 旧版本把 `await initMediaPipe()`
 * 放在 init() 里且没有兜底，模型下载一失败就永远停在 loading 界面。
 */
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CONFIG, STATE } from './config.js';
import { particleSystem } from './particle.js';
import { setStatus, setDebug } from './ui.js';

const WASM_PATH = './vendor/mediapipe/wasm';
const MODEL_PATH = './vendor/mediapipe/hand_landmarker.task';

const MODE_LABEL = {
    TREE: '握拳 · 聚成树',
    SCATTER: '张开 · 星云',
    FOCUS: '捏合 · 看照片',
};

// 连续出错多少帧才提示用户（偶发单帧失败不值得打扰）
const ERROR_LIMIT = 30;

let handLandmarker = null;
let video = null;
let lastVideoTime = -1;
let consecutiveErrors = 0;

// 手势状态机：候选模式 + 连续帧计数 + 手坐标平滑
let candidate = null;
let candidateFrames = 0;
const smooth = { x: 0, y: 0, init: false };
let focusPinchArmed = false;
let lastFlipAt = 0;

/** @returns {Promise<boolean>} 手势是否成功启用 */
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
        console.warn('[tree] 手势模型加载失败，仅鼠标模式可用', err);
        disableWebcamUI('手势模型加载失败 · 鼠标仍可操作');
        return false;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
        disableWebcamUI('此浏览器不支持摄像头 · 鼠标仍可操作');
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
        console.warn('[tree] 摄像头不可用', err);
        disableWebcamUI('摄像头不可用 · 鼠标仍可操作');
        return false;
    }
}

function disableWebcamUI(message) {
    const wrapper = document.getElementById('webcam-wrapper');
    if (wrapper) wrapper.style.display = 'none';
    setStatus(message);
}

function predictWebcam() {
    // rAF 必须排在最前：一旦 detectForVideo 抛错（video 尚未就绪、GPU 上下文
    // 丢失、ROI 异常），循环就再也排不上队，手势会在余下的整个会话里静默失效。
    requestAnimationFrame(predictWebcam);

    if (!handLandmarker || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    try {
        processGestures(handLandmarker.detectForVideo(video, performance.now()));
    } catch (err) {
        // 偶发一帧失败无所谓，下一帧再来；连续失败才值得提醒
        if (++consecutiveErrors === ERROR_LIMIT) {
            console.warn(`[tree] 手势识别连续 ${ERROR_LIMIT} 帧出错，已降级为鼠标操作`, err);
            setStatus('手势识别异常 · 鼠标仍可操作');
        }
        return;
    }

    consecutiveErrors = 0;
}

/**
 * 用「相对比例」而非绝对像素距离判定手势，
 * 这样手离摄像头远近不同也能稳定识别。
 */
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

/**
 * 手势判定主体。抽出来是为了能用合成关键点做回归测试，
 * 不用每次真手举到摄像头前才知道又改坏了。
 */
export function processLandmarks(lm) {
    const wrist = lm[0];
    const middleMCP = lm[9];   // 中指指根

    // 以「手腕→中指指根」为基准长度，抵消远近带来的尺度差异。
    const handSize = Math.hypot(middleMCP.x - wrist.x, middleMCP.y - wrist.y);
    if (handSize < CONFIG.gestures.minHandSize) {
        STATE.hand.detected = false;
        return;
    }

    STATE.hand.detected = true;

    const g = CONFIG.gestures;

    // 手坐标：镜像 + 死区 + EMA 平滑。
    // 原来的实现直接把原始坐标写进 STATE，手一抖树就跟着抖；
    // 这里先做死区再平滑，中间区域完全不动，边缘才跟手。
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

    // 迟滞 + 防抖：候选模式必须连续 switchFrames 帧都成立才真正切换。
    // 手停在半开状态、阈值附近抖动时，模式不会来回跳。
    const cur = STATE.mode;
    let next = cur;

    if (cur === 'TREE') {
        // 捏合优先于张手：很多人捏合时其它手指是半蜷的，不能用「张开」的阈值卡它
        if (pinchRatio < g.pinchEnter && extensionRatio > g.pinchMinExtension) next = 'FOCUS';
        else if (extensionRatio > g.openEnter) next = 'SCATTER';
    } else if (cur === 'SCATTER') {
        if (pinchRatio < g.pinchEnter && extensionRatio > g.pinchMinExtension) next = 'FOCUS';
        else if (extensionRatio < g.fistEnter) next = 'TREE';
    } else if (cur === 'FOCUS') {
        // 拿起照片后不因为「松手」立刻掉回去：只有明显张开或实心拳头才放下。
        // 捏合本身的 ext 也在 1.1 左右，所以不能拿普通 fistEnter 当退出条件，
        // 否则第二次捏合（翻面）会先把照片扔掉。
        if (extensionRatio > g.openEnter) next = 'SCATTER';
        else if (extensionRatio < g.fistHardExit) next = 'TREE';

        // 捏合第二次 = 翻面。必须先在 FOCUS 里松开一次，避免进入 FOCUS 的那一下
        // 立刻又被当成翻面。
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
