/**
 * 2027 新年树底心愿条 + 盲盒许愿一键挂树更新。
 */
const WISH_KEY = 'ny2027:wish';
const DEFAULT_WISH = '2027 愿你心有所向，眼里有光。';

export function initPersonal() {
    const messageEl = document.getElementById('personal-message');
    const layer = document.getElementById('personal');

    let savedWish = '';
    try {
        savedWish = localStorage.getItem(WISH_KEY) || '';
    } catch {
        savedWish = '';
    }

    if (messageEl && layer) {
        messageEl.textContent = savedWish || DEFAULT_WISH;
        layer.hidden = false;
    }

    document.title = '2027 新年心愿树 · 六年级盲盒版';
}

export function setPersonalWish(text) {
    const clean = String(text || '').trim().slice(0, 32);
    if (!clean) return false;
    const messageEl = document.getElementById('personal-message');
    const layer = document.getElementById('personal');
    if (messageEl && layer) {
        messageEl.textContent = clean;
        layer.hidden = false;
    }
    try {
        localStorage.setItem(WISH_KEY, clean);
    } catch {
        /* ignore */
    }
    return true;
}
