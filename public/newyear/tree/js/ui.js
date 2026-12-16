/**
 * 2027 新年心愿树界面交互：6 样式抽屉、24 档光影、特效 Dock、掉盲盒按钮、心愿弹框与盲盒提示。
 */
import { STATE } from './config.js';
import {
    THEMES,
    getTheme,
    getPalette,
    setTheme,
    nextTheme,
    prevTheme,
    cycleLightPalette,
    onThemeChange,
} from './themes.js';
import { handleImageUpload, setPhotosVisible, arePhotosVisible } from './photos.js';
import { setSnowEnabled, isSnowEnabled } from './snow.js';
import { launchFirework } from './fireworks.js';
import { spawnFallingGift } from './fallingGifts.js';
import { saveImage } from './capture.js';
import { isDemoMode } from './demo.js';
import { closeBlindBoxModals } from './blindbox.js';

const SEEN_KEY = 'ny2027:onboarded';
const WISH_KEY = 'ny2027:wish';

let statusEl = null;
let debugEl = null;
let onboardingEl = null;
let toastEl = null;
let giftCueEl = null;
let toastTimer = 0;

let drawerEl = null;
let triggerEl = null;
let styleNameEl = null;
let scatterBtn = null;
let photosBtn = null;
let spinBtn = null;
let snowBtn = null;

function miniTreeSvg(theme) {
    const p = theme.palettes[0];
    if (theme.treeMode === 'twin') {
        return `<svg class="mini-tree" viewBox="0 0 60 64" aria-hidden="true">
            <path d="M18 14 L8 52 L28 52 Z" fill="${p.primary}" opacity="0.9"/>
            <circle cx="18" cy="11" r="3" fill="#fff"/>
            <path d="M42 14 L32 52 L52 52 Z" fill="${p.secondary}" opacity="0.9"/>
            <circle cx="42" cy="11" r="3" fill="${p.secondary}"/>
        </svg>`;
    }
    const topper = theme.topperType === 'heart'
        ? `<path d="M30 14 C26 9 21 12 24 16 L30 21 L36 16 C39 12 34 9 30 14 Z" fill="${p.accent}"/>`
        : `<polygon points="30,6 32,12 38,12 33,15 35,21 30,17 25,21 27,15 22,12 28,12" fill="${p.accent}"/>`;
    const body = theme.treeMode === 'pine'
        ? `<polygon points="30,15 12,52 48,52" fill="${p.primary}" stroke="${p.secondary}" stroke-width="1.2"/>
           <path d="M22 27 Q30 31 38 27 M18 37 Q30 42 42 37 M14 46 Q30 51 46 46" stroke="${p.ribbon}" stroke-width="1.5" fill="none" opacity="0.9"/>`
        : `<polygon points="30,15 14,52 46,52" fill="${p.primary}" opacity="0.32"/>
           <path d="M27 20 C38 22 21 29 36 32 C20 35 42 42 18 49" stroke="${p.ribbon}" stroke-width="2" fill="none" stroke-linecap="round"/>
           <circle cx="24" cy="30" r="1.5" fill="#fff"/><circle cx="35" cy="40" r="1.5" fill="#fff"/>`;
    return `<svg class="mini-tree" viewBox="0 0 60 64" aria-hidden="true">${topper}${body}</svg>`;
}

function buildStyleDrawer() {
    const grid = document.getElementById('style-grid');
    if (!grid) return;
    grid.innerHTML = '';

    THEMES.forEach((theme, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'style-card';
        card.dataset.themeId = theme.id;
        card.style.background = theme.previewGradient;
        card.innerHTML = `
            <span class="style-check">✓</span>
            ${miniTreeSvg(theme)}
            <span class="style-card-name">${theme.name}</span>
        `;
        card.addEventListener('click', () => {
            setTheme(idx);
            toggleDrawer(false);
            showToast(`${theme.name} · ${theme.tagline}`);
        });
        grid.appendChild(card);
    });
}

function toggleDrawer(force) {
    if (!drawerEl || !triggerEl) return;
    const next = typeof force === 'boolean' ? force : drawerEl.hidden;
    drawerEl.hidden = !next;
    triggerEl.setAttribute('aria-expanded', next ? 'true' : 'false');
}

function syncThemeUI(theme, palette) {
    document.documentElement.style.setProperty('--accent', palette.accent);
    document.documentElement.style.setProperty('--title-top', palette.titleTop);
    document.documentElement.style.setProperty('--title-bottom', palette.titleBottom);

    if (styleNameEl) styleNameEl.textContent = theme.name;
    document.querySelectorAll('.style-card').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.themeId === theme.id);
    });

    if (photosBtn) {
        const active = STATE.photosVisible && STATE.themeAllowsPhotos;
        photosBtn.classList.toggle('is-active', active);
        photosBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
}

export function dismissGiftCue() {
    if (giftCueEl) giftCueEl.hidden = true;
}

export function showToast(text, duration = 2600) {
    if (!toastEl || !text) return;
    if (toastTimer) clearTimeout(toastTimer);
    if (giftCueEl) giftCueEl.classList.add('is-masked');
    toastEl.textContent = text;
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
        toastEl.hidden = true;
        if (giftCueEl) giftCueEl.classList.remove('is-masked');
    }, duration);
}

export function updateScatterButton() {
    if (!scatterBtn) return;
    const isScatter = STATE.mode === 'SCATTER';
    scatterBtn.classList.toggle('is-active', isScatter);
    scatterBtn.setAttribute('aria-pressed', isScatter ? 'true' : 'false');
    const span = scatterBtn.querySelector('span');
    if (span) span.textContent = isScatter ? '聚树' : '星云';
}

export function triggerSurprise() {
    if (STATE.mode !== 'TREE') {
        STATE.mode = 'TREE';
        STATE.focusTarget = null;
        updateScatterButton();
    }
    launchFirework();
    setTimeout(() => launchFirework(), 260);
    const gift = spawnFallingGift({ startY: 7.5 });
    showToast(gift?.isGolden ? '✨ 星光金盒掉落啦！快点它拆盲盒' : '🎁 新盲盒掉落啦！点地面礼盒马上拆开', 3000);
}

export function initUI() {
    statusEl = document.getElementById('status-info');
    debugEl = document.getElementById('debug-info');
    onboardingEl = document.getElementById('onboarding');
    toastEl = document.getElementById('toast');
    giftCueEl = document.getElementById('gift-cue');
    drawerEl = document.getElementById('style-drawer');
    triggerEl = document.getElementById('style-trigger');
    styleNameEl = document.getElementById('style-name');

    spinBtn = document.getElementById('spin-btn');
    snowBtn = document.getElementById('snow-btn');
    photosBtn = document.getElementById('photos-btn');
    scatterBtn = document.getElementById('scatter-btn');

    buildStyleDrawer();
    onThemeChange(syncThemeUI);
    syncThemeUI(getTheme(), getPalette());

    triggerEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDrawer();
    });
    document.addEventListener('click', (e) => {
        if (drawerEl && !drawerEl.hidden && !e.target.closest('.switcher-wrap')) {
            toggleDrawer(false);
        }
    });
    document.getElementById('prev-theme')?.addEventListener('click', () => {
        const t = prevTheme();
        showToast(`${t.name} · ${t.tagline}`);
    });
    document.getElementById('next-theme')?.addEventListener('click', () => {
        const t = nextTheme();
        showToast(`${t.name} · ${t.tagline}`);
    });

    document.getElementById('file-input')?.addEventListener('change', (e) => {
        handleImageUpload(e, (count) => {
            if (count > 0) {
                syncThemeUI(getTheme(), getPalette());
                showToast(`已挂上 ${count} 张本地照片`);
            }
        });
    });
    document.getElementById('save-btn')?.addEventListener('click', onSave);
    document.getElementById('help-btn')?.addEventListener('click', () => toggleOnboarding(true));
    document.getElementById('onboarding-close')?.addEventListener('click', () => toggleOnboarding(false));

    const fsBtn = document.getElementById('fullscreen-btn');
    fsBtn?.addEventListener('click', async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch {
            showToast('当前环境暂不支持全屏');
        }
    });
    document.addEventListener('fullscreenchange', () => {
        const active = !!document.fullscreenElement;
        fsBtn?.classList.toggle('is-active', active);
        fsBtn?.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    spinBtn?.addEventListener('click', () => {
        STATE.autoRotate = !STATE.autoRotate;
        spinBtn.classList.toggle('is-active', STATE.autoRotate);
        spinBtn.setAttribute('aria-pressed', STATE.autoRotate ? 'true' : 'false');
        showToast(STATE.autoRotate ? '已开启自动旋转' : '已暂停旋转');
    });

    document.getElementById('lights-btn')?.addEventListener('click', () => {
        const p = cycleLightPalette();
        showToast(`光影 · ${p.label}`);
    });

    snowBtn?.addEventListener('click', () => {
        const next = setSnowEnabled(!isSnowEnabled());
        snowBtn.classList.toggle('is-active', next);
        snowBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
        showToast(next ? '星雪已开启' : '星雪已关闭');
    });

    photosBtn?.addEventListener('click', () => {
        if (!STATE.themeAllowsPhotos) {
            showToast('双星逐梦建议纯享双树，切回单树即可挂心愿牌');
            return;
        }
        const next = setPhotosVisible(!arePhotosVisible());
        photosBtn.classList.toggle('is-active', next);
        photosBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
        showToast(next ? '已显示树上心愿牌' : '已切换为纯享心愿树');
    });

    scatterBtn?.addEventListener('click', () => {
        if (STATE.mode === 'SCATTER') {
            STATE.mode = 'TREE';
            STATE.focusTarget = null;
        } else {
            STATE.mode = 'SCATTER';
            STATE.focusTarget = null;
        }
        updateScatterButton();
    });

    document.getElementById('surprise-btn')?.addEventListener('click', triggerSurprise);

    const personalBtn = document.getElementById('personal');
    const wishModal = document.getElementById('wish-modal');
    const wishInput = document.getElementById('wish-input');
    const wishForm = document.getElementById('wish-form');
    const wishCancel = document.getElementById('wish-cancel');
    const msgEl = document.getElementById('personal-message');

    personalBtn?.addEventListener('click', () => {
        if (!wishModal || !wishInput) return;
        wishInput.value = msgEl?.textContent?.trim() || '';
        wishModal.hidden = false;
        setTimeout(() => wishInput.focus(), 50);
    });
    wishCancel?.addEventListener('click', () => {
        if (wishModal) wishModal.hidden = true;
    });
    wishModal?.addEventListener('click', (e) => {
        if (e.target === wishModal) wishModal.hidden = true;
    });
    wishForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = (wishInput?.value || '').trim();
        if (val && msgEl) {
            msgEl.textContent = val;
            try { localStorage.setItem(WISH_KEY, val); } catch { /* ignore */ }
            showToast('已更新 2027 树底心愿');
        }
        if (wishModal) wishModal.hidden = true;
    });

    window.addEventListener('keydown', onKeyDown);

    if (!isDemoMode() && !hasSeenOnboarding()) toggleOnboarding(true);
}

function hasSeenOnboarding() {
    try {
        return localStorage.getItem(SEEN_KEY) === '1';
    } catch {
        return false;
    }
}

function toggleOnboarding(show) {
    if (!onboardingEl) return;
    onboardingEl.hidden = !show;
    if (show) return;
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
}

async function onSave(e) {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.classList.add('is-active');
    try {
        const ok = await saveImage();
        showToast(ok ? '已保存 2027 心愿树壁纸' : '保存被浏览器拦截，请重试');
    } catch (err) {
        console.error('[newyear] 保存图片失败', err);
        showToast('保存图片失败');
    } finally {
        btn.disabled = false;
        setTimeout(() => btn.classList.remove('is-active'), 600);
    }
}

function onKeyDown(e) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isDemoMode()) return;

    if (e.key === 'Escape') {
        toggleOnboarding(false);
        toggleDrawer(false);
        closeBlindBoxModals();
        const wm = document.getElementById('wish-modal');
        if (wm) wm.hidden = true;
        return;
    }

    switch (e.key) {
        case 'ArrowLeft': {
            const t = prevTheme();
            showToast(`${t.name} · ${t.tagline}`);
            return;
        }
        case 'ArrowRight': {
            const t = nextTheme();
            showToast(`${t.name} · ${t.tagline}`);
            return;
        }
    }

    switch (e.key.toLowerCase()) {
        case 'h':
            document.body.classList.toggle('ui-hidden-all');
            break;
        case 'd':
            document.body.classList.toggle('debug-visible');
            break;
        case 't':
            STATE.mode = 'TREE';
            STATE.focusTarget = null;
            updateScatterButton();
            break;
        case 's':
            STATE.mode = 'SCATTER';
            STATE.focusTarget = null;
            updateScatterButton();
            break;
    }
}

export function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
}

export function setDebug(text) {
    if (debugEl) debugEl.textContent = text;
}

export function hideLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 700);
}
