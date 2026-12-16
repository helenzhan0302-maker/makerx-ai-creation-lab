/**
 * 全局配置与运行时状态。
 * 想调效果基本只改这一个文件就够了。
 */

export const CONFIG = {
    colors: {
        bg: 0x040814,            // 午夜深蓝底
        fog: 0x040814,
        champagneGold: 0xffd584, // 烛光暖金
        warmWhite: 0xfff3dc,
        deepGreen: 0x071d14,     // 深墨松绿
        pineMid: 0x103a27,
        pineLight: 0x1f593c,
        accentRed: 0xa6262e,     // 深酒红
        paper: 0xf2eadc,         // 暖象牙白相纸
        paperShade: 0xe4d7c1,
        ink: 0x2a2118,
    },

    /**
     * 粒子数量按设备能力分档。
     * 主体「松针」是一个 Points 系统（一次 draw call），装饰球走 InstancedMesh。
     */
    quality: {
        high: { count: 36000, ornamentCount: 260, lightCount: 540, snowCount: 1100, pixelRatio: 2 },
        medium: { count: 22000, ornamentCount: 180, lightCount: 340, snowCount: 700, pixelRatio: 1.6 },
        low: { count: 12000, ornamentCount: 100, lightCount: 180, snowCount: 400, pixelRatio: 1.25 },
    },

    particles: {
        // count / ornamentCount / lightCount / snowCount 由 applyQuality() 在启动时按设备填入
        treeHeight: 24,
        treeRadius: 8.4,
    },

    render: {
        // pixelRatio 同样由 applyQuality() 填入
    },

    camera: {
        z: 55,
        minDistance: 20,
        maxDistance: 120,
    },

    photos: {
        maxCount: 40,            // 上限，防止选中一个上千张的文件夹后显存爆掉
        loops: 2,                // 照片沿树身螺旋绕几圈
        placeholderCount: 9,     // 一张照片都加载不到时挂几张占位图
        frameWidth: 1.8,         // 拍立得相纸宽度（世界单位）
        spiralTurns: 2.4,        // 照片绕树几圈
        minT: 0.16,              // 最低挂在树高的 16%
        maxT: 0.80,              // 最高挂在树高的 80%
    },

    preload: {
        /**
         * 把照片放进 ./images/，再建一个 images/manifest.json 列出文件名即可自动加载。
         * 参考 images/manifest.example.json。没有这个文件就静默跳过 —— 不会产生 404 刷屏。
         */
        manifest: './images/manifest.json',

        // 没有任何本地照片时的兜底示例图（来自 Unsplash）
        fallbackImages: [
            'https://images.unsplash.com/photo-1543589077-47d81606c1bf?q=80&w=600',
            'https://images.unsplash.com/photo-1576919228236-a097c32a5cd4?q=80&w=600',
            'https://images.unsplash.com/photo-1512389142860-9c449e58a543?q=80&w=600',
        ],
    },

    gestures: {
        // 迟滞阈值：进入和退出用不同值，中间留一条“死区”，
        // 手停在半开状态时模式就不会来回跳。
        fistEnter: 1.35,           // 低于此值 → 握拳
        fistExit: 1.55,            // 高于此值才允许离开树形
        openEnter: 1.82,           // 高于此值 → 张开
        openExit: 1.62,            // 低于此值才允许离开散落
        pinchEnter: 0.32,          // 低于此值 → 捏合
        pinchExit: 0.45,           // 高于此值才允许离开聚焦
        pinchMinExtension: 1.05,   // 捏合时至少要比握拳张开一点，避免把拳头误判成捏合
        fistHardExit: 0.95,        // 聚焦时只有「实心拳头」（比捏合更紧）才放回树
        switchFrames: 5,           // 连续多少帧满足条件才切换，防抖
        smoothing: 0.28,           // 手部坐标 EMA 平滑系数
        deadZone: 0.06,            // 手掌中心死区，避免微抖带树转
        minHandSize: 0.02,         // 手太小（太远）时忽略
    },
};

/** 运行时状态，模块之间共享读写。 */
export const STATE = {
    mode: 'TREE',                  // TREE | SCATTER | FOCUS
    focusTarget: null,
    hand: { detected: false, x: 0, y: 0 },
    rotation: { x: 0, y: 0 },
    userControllingCamera: false,  // 鼠标拖拽期间暂停自转
    autoRotate: true,
    photosVisible: true,
    themeAllowsPhotos: true,
};

/**
 * 按设备能力挑一档画质，并把结果写回 CONFIG.particles。
 *
 * 判断依据有意保守：手机上跑满高密度装饰与 Bloom 会掉帧，
 * 宁可克制一点也要保证顺滑。想强制某一档可加 URL 参数：?quality=high|medium|low
 */
export function applyQuality() {
    const forced = new URLSearchParams(location.search).get('quality');
    const valid = forced !== null && Object.prototype.hasOwnProperty.call(CONFIG.quality, forced);
    const tier = valid ? forced : detectTier();

    const { count, ornamentCount, lightCount, snowCount, pixelRatio } = CONFIG.quality[tier];
    Object.assign(CONFIG.particles, { count, ornamentCount, lightCount, snowCount });
    Object.assign(CONFIG.render, { pixelRatio });
    CONFIG.activeQuality = tier;

    return tier;
}

function detectTier() {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    const narrow = Math.min(window.innerWidth, window.innerHeight) < 500;

    if (isTouch && (narrow || cores <= 4)) return 'low';
    if (isTouch || cores <= 4) return 'medium';
    return 'high';
}
