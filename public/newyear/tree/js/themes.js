/**
 * 六大 2027 元旦冬夜幻境主题 × 每款 4 档光影 = 24 种新年心愿树氛围配置。
 * 默认首屏：方向 A · 星穹朱砂（午夜靛蓝 × 鎏金朱砂 × 常驻 3D 烟花）。
 */

export const THEMES = [
    {
        id: 'cinnabar-galaxy',
        name: '星穹朱砂',
        tagline: '午夜靛蓝 · 朱砂鎏金烟火夜',
        accentHex: '#ffb84d',
        previewGradient: 'radial-gradient(circle at 50% 35%, #8f221d 0%, #26122c 55%, #060918 100%)',
        treeMode: 'particle',
        topperType: 'hollow-star',
        ribbonStyle: 'gold-wide',
        showBodyCone: false,
        showOrnaments: false,
        ornamentTheme: 'gold',
        showCabins: false,
        showFloatingHearts: false,
        ambientFireworks: true,
        groundStyle: 'rings',
        cameraPreset: 'standard',
        palettes: [
            { label: '朱砂星穹', skyBottom: '#060918', skyTop: '#161233', primary: '#e04238', secondary: '#ffe29c', accent: '#ffb84d', ribbon: '#ffd784', glow: '#ff8a5c', titleTop: '#fff8ea', titleBottom: '#ffbe62' },
            { label: '靛蓝灯会', skyBottom: '#040a1a', skyTop: '#13234a', primary: '#f2a840', secondary: '#fff1cc', accent: '#ffd478', ribbon: '#ffe29e', glow: '#ffb85c', titleTop: '#fff9ec', titleBottom: '#ffd076' },
            { label: '紫微星海', skyBottom: '#08051a', skyTop: '#221244', primary: '#9d6eff', secondary: '#ffe5a8', accent: '#e0b3ff', ribbon: '#ffe0a8', glow: '#cf9eff', titleTop: '#faf2ff', titleBottom: '#e5b8ff' },
            { label: '青瓷月光', skyBottom: '#041016', skyTop: '#0d2b36', primary: '#49cfa8', secondary: '#fff4db', accent: '#82f5ce', ribbon: '#ffe7b3', glow: '#78e8c4', titleTop: '#f2fff9', titleBottom: '#88ebd0' },
        ],
    },
    {
        id: 'aurora-cyber',
        name: '极光愿望塔',
        tagline: '青紫极光 · 赛博跨年幻境',
        accentHex: '#7ef0ff',
        previewGradient: 'radial-gradient(circle at 50% 35%, #12618a 0%, #1a1242 55%, #030714 100%)',
        treeMode: 'pine',
        topperType: 'crystal-star',
        ribbonStyle: 'ice-wide',
        showBodyCone: true,
        showOrnaments: true,
        ornamentTheme: 'ice',
        showCabins: false,
        showFloatingHearts: false,
        ambientFireworks: false,
        groundStyle: 'rings',
        cameraPreset: 'standard',
        palettes: [
            { label: '极光冰蓝', skyBottom: '#030816', skyTop: '#0e244d', primary: '#1e5888', secondary: '#78c6f0', accent: '#7ef0ff', ribbon: '#74d8ff', glow: '#84e0ff', titleTop: '#f2fcff', titleBottom: '#84d8ff' },
            { label: '电光紫金', skyBottom: '#070518', skyTop: '#1d1244', primary: '#33286e', secondary: '#7d6ed8', accent: '#ffd978', ribbon: '#d2b2ff', glow: '#cfa8ff', titleTop: '#fbf4ff', titleBottom: '#d6aeff' },
            { label: '薄荷霓虹', skyBottom: '#020d12', skyTop: '#0a2d33', primary: '#125448', secondary: '#34ad8e', accent: '#78ffd2', ribbon: '#78f0c8', glow: '#7ef5cf', titleTop: '#effffa', titleBottom: '#78e8c2' },
            { label: '琥珀极光', skyBottom: '#050814', skyTop: '#111e38', primary: '#17483c', secondary: '#3c8868', accent: '#ffd584', ribbon: '#ffe4a8', glow: '#ffd584', titleTop: '#fff9ea', titleBottom: '#e8c370' },
        ],
    },
    {
        id: 'lantern-snow',
        name: '雪夜灯海',
        tagline: '木屋暖灯 · 岁首初雪山谷',
        accentHex: '#ffd584',
        previewGradient: 'radial-gradient(circle at 50% 35%, #17492e 0%, #0e2138 55%, #040a1a 100%)',
        treeMode: 'pine',
        topperType: 'solid-star',
        ribbonStyle: 'warm-garland',
        showBodyCone: true,
        showOrnaments: true,
        ornamentTheme: 'classic',
        showCabins: true,
        showFloatingHearts: false,
        ambientFireworks: true,
        groundStyle: 'snow-valley',
        cameraPreset: 'standard',
        palettes: [
            { label: '暖灯守岁', skyBottom: '#040a1a', skyTop: '#102446', primary: '#0b2e1c', secondary: '#1f5e3b', accent: '#ffd584', ribbon: '#ffe09c', glow: '#ffcf78', titleTop: '#fff9ea', titleBottom: '#e7c270' },
            { label: '瑞雪缤纷', skyBottom: '#050a18', skyTop: '#122244', primary: '#0e3220', secondary: '#226641', accent: '#ff7466', ribbon: '#ffe28e', glow: '#ffa278', titleTop: '#fff7eb', titleBottom: '#f5b870' },
            { label: '霜月青松', skyBottom: '#030916', skyTop: '#0e2244', primary: '#113a34', secondary: '#2e786c', accent: '#9ae0ff', ribbon: '#bceaff', glow: '#9ae0ff', titleTop: '#f0f9ff', titleBottom: '#8ad2ff' },
            { label: '红梅暖雪', skyBottom: '#0c0716', skyTop: '#241438', primary: '#14342a', secondary: '#2c624e', accent: '#ffa8c8', ribbon: '#ffd2e2', glow: '#ffa8c8', titleTop: '#fff2f7', titleBottom: '#f5a3c4' },
        ],
    },
    {
        id: 'sakura-wish',
        name: '粉钻心愿',
        tagline: '心动许愿 · 樱粉流光环绕',
        accentHex: '#ff8ec2',
        previewGradient: 'radial-gradient(circle at 50% 35%, #75194c 0%, #300a22 55%, #140410 100%)',
        treeMode: 'particle',
        topperType: 'heart',
        ribbonStyle: 'pink-wave',
        showBodyCone: false,
        showOrnaments: false,
        ornamentTheme: 'pink',
        showCabins: false,
        showFloatingHearts: true,
        ambientFireworks: false,
        groundStyle: 'rings',
        cameraPreset: 'standard',
        palettes: [
            { label: '樱花粉', skyBottom: '#140410', skyTop: '#360d2a', primary: '#ef589a', secondary: '#ffd0e6', accent: '#ff94c4', ribbon: '#ffb8da', glow: '#ff7eb6', titleTop: '#fff0f7', titleBottom: '#ff8ebd' },
            { label: '香芋微甜', skyBottom: '#0d051a', skyTop: '#261144', primary: '#a870f5', secondary: '#edd8ff', accent: '#d6a0ff', ribbon: '#dfbaff', glow: '#c490ff', titleTop: '#f8f0ff', titleBottom: '#c99eff' },
            { label: '桃金元旦', skyBottom: '#120906', skyTop: '#2e1a10', primary: '#eb9d70', secondary: '#fff0dc', accent: '#ffd59e', ribbon: '#ffe2ba', glow: '#ffbe88', titleTop: '#fff8ed', titleBottom: '#f2ba7e' },
            { label: '星海淡蓝', skyBottom: '#040b18', skyTop: '#0e2444', primary: '#5eaef5', secondary: '#e8f6ff', accent: '#9ee0ff', ribbon: '#bae8ff', glow: '#8cd4ff', titleTop: '#f0f9ff', titleBottom: '#8cd4ff' },
        ],
    },
    {
        id: 'gold-fireworks',
        name: '鎏金跨年',
        tagline: '漫天烟花 · 2027 璀璨流金',
        accentHex: '#ffd478',
        previewGradient: 'radial-gradient(circle at 50% 35%, #664210 0%, #201406 55%, #060402 100%)',
        treeMode: 'particle',
        topperType: 'hollow-star',
        ribbonStyle: 'gold-wide',
        showBodyCone: false,
        showOrnaments: false,
        ornamentTheme: 'gold',
        showCabins: false,
        showFloatingHearts: false,
        ambientFireworks: true,
        groundStyle: 'rings',
        cameraPreset: 'standard',
        palettes: [
            { label: '鎏金盛宴', skyBottom: '#060402', skyTop: '#1c1207', primary: '#e8ab3e', secondary: '#fff2c2', accent: '#ffd36b', ribbon: '#ffe6a8', glow: '#ffd278', titleTop: '#fff9ea', titleBottom: '#e7b952' },
            { label: '蓝金倒数', skyBottom: '#020612', skyTop: '#0b1e3f', primary: '#4e9be6', secondary: '#dff2ff', accent: '#7cd2ff', ribbon: '#a8e0ff', glow: '#7ecbff', titleTop: '#f0f9ff', titleBottom: '#7ac4ff' },
            { label: '紫金星光', skyBottom: '#070414', skyTop: '#1c0f38', primary: '#9c68e6', secondary: '#f2e4ff', accent: '#d6a4ff', ribbon: '#e2c2ff', glow: '#c892ff', titleTop: '#faf2ff', titleBottom: '#c68eff' },
            { label: '暖玫焰火', skyBottom: '#12040a', skyTop: '#2e0d1e', primary: '#e66498', secondary: '#ffe6f1', accent: '#ff9ec4', ribbon: '#ffc4dc', glow: '#ff94bd', titleTop: '#fff0f6', titleBottom: '#f592ba' },
        ],
    },
    {
        id: 'twin-newyear',
        name: '双星逐梦',
        tagline: '同频并肩 · 新年一起发光',
        accentHex: '#c8b8ff',
        previewGradient: 'linear-gradient(120deg, #0d2b4e 0%, #120b28 50%, #4e1435 100%)',
        treeMode: 'twin',
        topperType: 'twin-moon-heart',
        ribbonStyle: 'none',
        showBodyCone: false,
        showOrnaments: false,
        ornamentTheme: 'gold',
        showCabins: false,
        showFloatingHearts: false,
        ambientFireworks: false,
        groundStyle: 'star-field',
        cameraPreset: 'wide',
        palettes: [
            { label: '星蓝与霓粉', skyBottom: '#050514', skyTop: '#140d2a', primary: '#70c2ff', secondary: '#ff78b4', accent: '#ffffff', ribbon: '#d6eaff', glow: '#c4dcff', titleTop: '#f4f8ff', titleBottom: '#d8c4ff' },
            { label: '翡翠与朱砂', skyBottom: '#030c12', skyTop: '#121828', primary: '#56dfc6', secondary: '#ff6e5a', accent: '#fff4d8', ribbon: '#b8f4e8', glow: '#9ae8dc', titleTop: '#f4fffc', titleBottom: '#ffb29e' },
            { label: '紫微与鎏金', skyBottom: '#080416', skyTop: '#1a0d30', primary: '#b48cff', secondary: '#ffd084', accent: '#fff5e0', ribbon: '#e0ccff', glow: '#d8c0ff', titleTop: '#faf4ff', titleBottom: '#ffd594' },
            { label: '极光与早樱', skyBottom: '#030916', skyTop: '#161028', primary: '#64b5ff', secondary: '#ffa8b8', accent: '#ffffff', ribbon: '#cfe8ff', glow: '#c4d8ff', titleTop: '#f2f8ff', titleBottom: '#ffb8c8' },
        ],
    },
];

let activeThemeIdx = 0;
let activePaletteIdx = 0;
const listeners = new Set();

function resolveInitialTheme() {
    const param = new URLSearchParams(location.search).get('theme');
    if (!param) return;
    const idx = THEMES.findIndex((t) => t.id === param || String(THEMES.indexOf(t) + 1) === param);
    if (idx >= 0) activeThemeIdx = idx;
}

resolveInitialTheme();

export function getTheme() {
    return THEMES[activeThemeIdx];
}

export function getThemeIndex() {
    return activeThemeIdx;
}

export function getPalette() {
    const theme = getTheme();
    return theme.palettes[activePaletteIdx % theme.palettes.length];
}

export function getPaletteIndex() {
    return activePaletteIdx;
}

function notify() {
    const theme = getTheme();
    const palette = getPalette();
    for (const cb of listeners) cb(theme, palette, activeThemeIdx, activePaletteIdx);
}

export function setTheme(indexOrId) {
    let idx = typeof indexOrId === 'number'
        ? indexOrId
        : THEMES.findIndex((t) => t.id === indexOrId);
    if (idx < 0) return getTheme();
    activeThemeIdx = ((idx % THEMES.length) + THEMES.length) % THEMES.length;
    activePaletteIdx = 0;
    notify();
    return getTheme();
}

export function nextTheme() {
    return setTheme(activeThemeIdx + 1);
}

export function prevTheme() {
    return setTheme(activeThemeIdx - 1);
}

export function cycleLightPalette() {
    const theme = getTheme();
    activePaletteIdx = (activePaletteIdx + 1) % theme.palettes.length;
    notify();
    return getPalette();
}

export function onThemeChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
}
