/**
 * 圣诞树祝福文案层 + 本地自定义祝福回显。
 */
const id = new URLSearchParams(location.search).get('id') || 'sample';
const validId = /^[a-z0-9-]{2,40}$/.test(id) ? id : null;
const WISH_KEY = 'xmas-10x:wish';

export async function initPersonal() {
    const messageEl = document.getElementById('personal-message');
    const layer = document.getElementById('personal');

    let savedWish = '';
    try {
        savedWish = localStorage.getItem(WISH_KEY) || '';
    } catch {
        savedWish = '';
    }

    if (savedWish && messageEl && layer) {
        messageEl.textContent = savedWish;
        layer.hidden = false;
    }

    if (!validId) {
        if (!savedWish && messageEl && layer) {
            messageEl.textContent = '愿你所愿，皆如所期。';
            layer.hidden = false;
        }
        return;
    }

    let order;
    try {
        const res = await fetch(`../data/${validId}/order.json`, { cache: 'no-cache' });
        if (!res.ok) return;
        order = await res.json();
    } catch {
        return;
    }

    const msgText = typeof order.message === 'string' ? order.message.trim() : '';
    if (!savedWish && msgText && messageEl && layer) {
        messageEl.textContent = msgText;
        layer.hidden = false;
    }

    if (order.pageTitle) {
        document.title = order.pageTitle;
        const og = document.querySelector('meta[property="og:title"]');
        if (og) og.setAttribute('content', order.pageTitle);
    }
}
