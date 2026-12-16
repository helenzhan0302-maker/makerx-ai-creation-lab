/**
 * 将当前 2027 新年心愿树导出成一张干净的无 HUD 壁纸图片。
 */
import { composer, renderer } from './scene.js';

const TITLE = 'Happy New Year · 2027';

export async function saveImage() {
    const gl = renderer.domElement;
    composer.render();

    const canvas = document.createElement('canvas');
    canvas.width = gl.width;
    canvas.height = gl.height;
    const ctx = canvas.getContext('2d');

    ctx.drawImage(gl, 0, 0);
    drawTitle(ctx, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return false;

    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const filename = `newyear-wish-tree-${stamp}.png`;

    const opened = isIOS() ? window.open(url, '_blank') : clickDownload(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return Boolean(opened);
}

function clickDownload(url, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    return true;
}

function isIOS() {
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function drawTitle(ctx, width, height) {
    const scale = width / 1600;

    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255, 204, 120, 0.5)';
    ctx.shadowBlur = 40 * scale;

    const size = Math.round(48 * scale);
    ctx.font = `400 ${size}px Cinzel, "Times New Roman", serif`;
    ctx.letterSpacing = `${Math.round(5 * scale)}px`;

    const gradient = ctx.createLinearGradient(0, 60 * scale, 0, 60 * scale + size);
    gradient.addColorStop(0, '#fff9eb');
    gradient.addColorStop(1, '#ffb84d');
    ctx.fillStyle = gradient;
    ctx.fillText(TITLE, width / 2, (60 + 52) * scale);

    ctx.shadowBlur = 0;
    ctx.letterSpacing = '0px';
    ctx.fillStyle = 'rgba(255, 224, 168, 0.55)';
    ctx.font = `400 ${Math.round(18 * scale)}px "Noto Serif CJK SC", serif`;
    ctx.fillText('2027 新年心愿树', width / 2, height - 38 * scale);
}
