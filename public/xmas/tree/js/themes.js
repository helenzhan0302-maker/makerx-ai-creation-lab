/**
 * 六大冬日幻境主题 × 每款 4 档光影 = 24 种 3D 圣诞树氛围配置。
 */

export const THEMES = [
    {
        id: 'gold-galaxy',
        name: '鎏金星河',
        tagline: '星尘漫舞 · 璀璨流金',
        accentHex: '#ffd478',
        previewGradient: 'radial-gradient(circle at 50% 35%, #5c3c10 0%, #1c1205 55%, #060402 100%)',
        treeMode: 'particle',
        topperType: 'hollow-star',
        ribbonStyle: 'gold-wide',
        showBodyCone: false,
        showOrnaments: false,
        ornamentTheme: 'gold',
        showCabins: false,
        showFloatingHearts: false,
        ambientFireworks: false,
        groundStyle: 'rings',
        cameraPreset: 'standard',
        palettes: [
            { label: '鎏金星光', skyBottom: '#060402', skyTop: '#1a1106', primary: '#e6a83c', secondary: '#fff0bd', accent: '#ffcf66', ribbon: '#ffe6a6', glow: '#ffd278', titleTop: '#fff9ea', titleBottom: '#e7b952' },
            { label: '蓝色星河', skyBottom: '#020612', skyTop: '#0b1e3f', primary: '#4e9be6', secondary: '#dff2ff', accent: '#7cd2ff', ribbon: '#a8e0ff', glow: '#7ecbff', titleTop: '#f0f9ff', titleBottom: '#7ac4ff' },
            { label: '紫色星云', skyBottom: '#070414', skyTop: '#1c0f38', primary: '#9c68e6', secondary: '#f2e4ff', accent: '#d6a4ff', ribbon: '#e2c2ff', glow: '#c892ff', titleTop: '#faf2ff', titleBottom: '#c68eff' },
            { label: '玫瑰星光', skyBottom: '#12040a', skyTop: '#2e0d1e', primary: '#e66498', secondary: '#ffe6f1', accent: '#ff9ec4', ribbon: '#ffc4dc', glow: '#ff94bd', titleTop: '#fff0f6', titleBottom: '#f592ba' },
        ],
    },
    {
        id: 'ice-spiral',
        name: '冰蓝霜松',
        tagline: '冰雪霜枝 · 极光螺旋',
        accentHex: '#7ed8ff',
        previewGradient: 'radial-gradient(circle at 50% 35%, #164f85 0%, #092040 55%, #020814 100%)',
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
            { label: '冰蓝流光', skyBottom: '#020814', skyTop: '#0b2144', primary: '#1e5282', secondary: '#76bce8', accent: '#8ce0ff', ribbon: '#74d4ff', glow: '#88d8ff', titleTop: '#f4fbff', titleBottom: '#88d2ff' },
            { label: '暖金星光', skyBottom: '#040814', skyTop: '#0e1d36', primary: '#144435', secondary: '#358060', accent: '#ffd584', ribbon: '#ffe2a4', glow: '#ffd584', titleTop: '#fff9ea', titleBottom: '#e8c370' },
            { label: '紫晶流光', skyBottom: '#060516', skyTop: '#18123a', primary: '#2a2660', secondary: '#675cb5', accent: '#cdaeff', ribbon: '#c6a8ff', glow: '#bfa0ff', titleTop: '#f7f0ff', titleBottom: '#c49eff' },
            { label: '薄荷极光', skyBottom: '#020d10', skyTop: '#082c2e', primary: '#104e42', secondary: '#2ea082', accent: '#78f5ca', ribbon: '#70ebc0', glow: '#74f0c8', titleTop: '#edfff8', titleBottom: '#6ee0ba' },
        ],
    },
    {
        id: 'snow-cabin',
        name: '经典雪夜',
        tagline: '松林暖屋 · 橱窗冬夜',
        accentHex: '#ffd584',
        previewGradient: 'radial-gradient(circle at 50% 35%, #15452b 0%, #0b2236 55%, #040a1a 100%)',
        treeMode: 'pine',
        topperType: 'solid-star',
        ribbonStyle: 'warm-garland',
        showBodyCone: true,
        showOrnaments: true,
        ornamentTheme: 'classic',
        showCabins: true,
        showFloatingHearts: false,
        ambientFireworks: false,
        groundStyle: 'snow-valley',
        cameraPreset: 'standard',
        palettes: [
            { label: '暖金星光', skyBottom: '#040a1a', skyTop: '#0f2344', primary: '#0a2b1a', secondary: '#1b5837', accent: '#ffd584', ribbon: '#ffe09c', glow: '#ffcf78', titleTop: '#fff9ea', titleBottom: '#e7c270' },
            { label: '缤纷彩灯', skyBottom: '#050a18', skyTop: '#112242', primary: '#0c301e', secondary: '#1e623d', accent: '#ff7066', ribbon: '#ffe088', glow: '#ff9e78', titleTop: '#fff7eb', titleBottom: '#f5b870' },
            { label: '冰晶蓝', skyBottom: '#030916', skyTop: '#0e2244', primary: '#103932', secondary: '#2c7468', accent: '#9ae0ff', ribbon: '#bceaff', glow: '#9ae0ff', titleTop: '#f0f9ff', titleBottom: '#8ad2ff' },
            { label: '玫瑰粉', skyBottom: '#0b0716', skyTop: '#221436', primary: '#133329', secondary: '#295e4c', accent: '#ffa8c8', ribbon: '#ffd2e2', glow: '#ffa8c8', titleTop: '#fff2f7', titleBottom: '#f5a3c4' },
        ],
    },
    {
        id: 'pink-heart',
        name: '粉钻甜心',
        tagline: '心动星环 · 樱粉浪漫',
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
            { label: '薰衣草紫', skyBottom: '#0d051a', skyTop: '#261144', primary: '#a870f5', secondary: '#edd8ff', accent: '#d6a0ff', ribbon: '#dfbaff', glow: '#c490ff', titleTop: '#f8f0ff', titleBottom: '#c99eff' },
            { label: '香槟金', skyBottom: '#120906', skyTop: '#2e1a10', primary: '#eb9d70', secondary: '#fff0dc', accent: '#ffd59e', ribbon: '#ffe2ba', glow: '#ffbe88', titleTop: '#fff8ed', titleBottom: '#f2ba7e' },
            { label: '冰川蓝', skyBottom: '#040b18', skyTop: '#0e2444', primary: '#5eaef5', secondary: '#e8f6ff', accent: '#9ee0ff', ribbon: '#bae8ff', glow: '#8cd4ff', titleTop: '#f0f9ff', titleBottom: '#8cd4ff' },
        ],
    },
    {
        id: 'snow-fireworks',
        name: '飘雪烟花',
        tagline: '雪岭银松 · 夜空绽放',
        accentHex: '#ffcf6e',
        previewGradient: 'radial-gradient(circle at 50% 35%, #3d5266 0%, #101d30 55%, #030712 100%)',
        treeMode: 'pine',
        topperType: 'crystal-star',
        ribbonStyle: 'warm-garland',
        showBodyCone: true,
        showOrnaments: true,
        ornamentTheme: 'frost',
        showCabins: true,
        showFloatingHearts: false,
        ambientFireworks: true,
        groundStyle: 'snow-valley',
        cameraPreset: 'standard',
        palettes: [
            { label: '暖金烟火', skyBottom: '#030712', skyTop: '#0b1933', primary: '#2b536b', secondary: '#8cb8d0', accent: '#ffcf6e', ribbon: '#ffdd90', glow: '#ffb05e', titleTop: '#fff9ea', titleBottom: '#f0c164' },
            { label: '冰蓝灯火', skyBottom: '#020714', skyTop: '#0a1e40', primary: '#2d5c7a', secondary: '#9cd0eb', accent: '#82dcff', ribbon: '#aae8ff', glow: '#7ad4ff', titleTop: '#f2faff', titleBottom: '#88d6ff' },
            { label: '淡紫灯火', skyBottom: '#070516', skyTop: '#1a123a', primary: '#365072', secondary: '#96b6dc', accent: '#dda6ff', ribbon: '#ffe09e', glow: '#d094ff', titleTop: '#fbf2ff', titleBottom: '#d8a2ff' },
            { label: '薄荷灯火', skyBottom: '#020b10', skyTop: '#08262e', primary: '#275c55', secondary: '#7eccbc', accent: '#76f5cc', ribbon: '#9efad8', glow: '#70efc4', titleTop: '#eefff9', titleBottom: '#7ae8c4' },
        ],
    },
    {
        id: 'twin-stars',
        name: '双星幻境',
        tagline: '弯月与爱心 · 并肩守望',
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
            { label: '冰蓝与樱粉', skyBottom: '#050514', skyTop: '#140d2a', primary: '#70c2ff', secondary: '#ff78b4', accent: '#ffffff', ribbon: '#d6eaff', glow: '#c4dcff', titleTop: '#f4f8ff', titleBottom: '#d8c4ff' },
            { label: '青绿与珊瑚', skyBottom: '#030c12', skyTop: '#121828', primary: '#56dfc6', secondary: '#ff8a72', accent: '#fff4d8', ribbon: '#b8f4e8', glow: '#9ae8dc', titleTop: '#f4fffc', titleBottom: '#ffb29e' },
            { label: '紫罗兰与香槟', skyBottom: '#080416', skyTop: '#1a0d30', primary: '#b48cff', secondary: '#ffd084', accent: '#fff5e0', ribbon: '#e0ccff', glow: '#d8c0ff', titleTop: '#faf4ff', titleBottom: '#ffd594' },
            { label: '极光与玫瑰', skyBottom: '#030916', skyTop: '#161028', primary: '#64b5ff', secondary: '#ffa8b8', accent: '#ffffff', ribbon: '#cfe8ff', glow: '#c4d8ff', titleTop: '#f2f8ff', titleBottom: '#ffb8c8' },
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
