/**
 * 2027 新年心愿牌 & 本地照片：
 * 默认自动生成 6 枚午夜靛蓝 × 朱砂鎏金「琉璃许愿牌」挂上树冠；
 * 点左上角/右上角传入自家照片时，仅在当前设备本地替换挂树，绝不上传。
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup } from './scene.js';
import { Particle, particleSystem } from './particle.js';
import { createPlaceholderTexture, damp } from './utils.js';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const DEFAULT_WISH_CARDS = [
    {
        tag: 'NO.01 · 星愿',
        title: '灵感开挂',
        sub: 'MAKE COOL THINGS',
        caption: '01 · 灵感开挂',
        seal: '星穹',
        accent: '#ffd478',
        message: '2027 会做出一个连全班同学都想围观的酷作品。',
    },
    {
        tag: 'NO.02 · 上岸',
        title: '从容满分',
        sub: 'STAY SHARP · 2027',
        caption: '02 · 从容上岸',
        seal: '顺利',
        accent: '#ff8a6b',
        message: '压轴题卡壳 3 秒后突然看懂——这就是小升初的底气！',
    },
    {
        tag: 'NO.03 · 同频',
        title: '宝藏挚友',
        sub: 'BEST CREW EVER',
        caption: '03 · 同频好友',
        seal: '欢喜',
        accent: '#8be2ff',
        message: '新的一年，和有趣的人一起大笑、一起冒险。',
    },
    {
        tag: 'NO.04 · 满格',
        title: '顺风开跑',
        sub: 'LEVEL UP · 2027',
        caption: '04 · 活力满格',
        seal: '元气',
        accent: '#9cf5c8',
        message: '体育课顺风 buff 护体，每次起跳都比昨天更高一点。',
    },
    {
        tag: 'NO.05 · 家书',
        title: '自在成长',
        sub: 'GLOW YOUR WAY',
        caption: '05 · 自在发光',
        seal: '平安',
        accent: '#ffc4dc',
        message: '写完作业有风有光，被认真倾听，也敢大胆做梦。',
    },
    {
        tag: 'NO.06 · 锦鲤',
        title: '心愿必达',
        sub: 'HAPPY NEW YEAR',
        caption: '06 · 心愿必达',
        seal: '锦鲤',
        accent: '#ffe29c',
        message: '点一颗地面掉落的星光礼盒，看看你的 2027 开年盲盒！',
    },
];

const photoMeshGroup = new THREE.Group();
const threadGroup = new THREE.Group();
const textureLoader = new THREE.TextureLoader();

const PAPER_MAT = new THREE.MeshBasicMaterial({ color: 0xf4ead8, toneMapped: true });
const GOLD_MAT = new THREE.MeshBasicMaterial({ color: 0xe2bc78, toneMapped: false });
const CORD_GEO = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);

const _pinStart = new THREE.Vector3();
const _threadMid = new THREE.Vector3();
const _cordDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

const PHOTO_SHADOW = (() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.52, 'rgba(0,0,0,0.30)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
})();

const GLASS_REFLECTION = (() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.58, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
})();

let layoutQueued = false;
let userUploadedOnce = false;
const photoMeta = new Map();

export function initPhotos() {
    mainGroup.add(photoMeshGroup);
    mainGroup.add(threadGroup);
    window.addEventListener('resize', queueLayout);
}

export function photoCount() {
    return photoMeshGroup.children.length;
}

export function debugLetterDataURL(message, name) {
    return createLetterTexture(message, name).image.toDataURL('image/png');
}

function createWishFrontTexture(card) {
    const w = 512;
    const h = 640;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#141a3f');
    bg.addColorStop(0.55, '#0c1029');
    bg.addColorStop(1, '#26101e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 柔金径向光晕
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.44, 10, w * 0.5, h * 0.44, 240);
    rad.addColorStop(0, 'rgba(255, 200, 110, 0.28)');
    rad.addColorStop(0.55, 'rgba(224, 66, 56, 0.12)');
    rad.addColorStop(1, 'rgba(10, 14, 34, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // 细金线东方回纹外框
    ctx.strokeStyle = 'rgba(255, 212, 120, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(255, 212, 120, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    // 四角星点
    ctx.fillStyle = card.accent || '#ffd478';
    for (const [cx, cy] of [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // 顶部星穹微光点点
    for (let i = 0; i < 28; i++) {
        const sx = 54 + ((i * 89) % (w - 108));
        const sy = 64 + ((i * 137) % (h - 140));
        const sr = (i % 3) * 0.7 + 1.0;
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 226, 156, 0.68)' : 'rgba(255, 255, 255, 0.36)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
    }

    // 顶部角标
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 224, 168, 0.85)';
    ctx.font = '600 20px "Noto Sans CJK SC", system-ui, sans-serif';
    ctx.fillText(card.tag, w / 2, 92);

    // 四芒星徽记
    ctx.fillStyle = card.accent || '#ffd478';
    ctx.beginPath();
    const mx = w / 2;
    const my = 188;
    ctx.moveTo(mx, my - 34);
    ctx.lineTo(mx + 9, my - 9);
    ctx.lineTo(mx + 34, my);
    ctx.lineTo(mx + 9, my + 9);
    ctx.lineTo(mx, my + 34);
    ctx.lineTo(mx - 9, my + 9);
    ctx.lineTo(mx - 34, my);
    ctx.lineTo(mx - 9, my - 9);
    ctx.closePath();
    ctx.fill();

    // 中文主标题
    ctx.fillStyle = '#fff5e0';
    ctx.font = '700 66px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillText(card.title, w / 2, 342);

    // 英文副标题
    ctx.fillStyle = card.accent || '#ffd478';
    ctx.font = '600 20px "Cinzel", Georgia, serif';
    ctx.fillText(card.sub, w / 2, 404);

    // 朱砂方印
    ctx.fillStyle = '#cf3830';
    ctx.fillRect(w / 2 - 44, 466, 88, 88);
    ctx.strokeStyle = 'rgba(255, 228, 178, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w / 2 - 40, 470, 80, 80);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 26px "Noto Serif CJK SC", serif';
    ctx.fillText(card.seal, w / 2, 508);
    ctx.font = '700 18px "Cinzel", serif';
    ctx.fillText('2027', w / 2, 537);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

export async function loadInitialPhotos() {
    for (const card of DEFAULT_WISH_CARDS) {
        addPhotoToScene(createWishFrontTexture(card), {
            caption: card.caption,
            message: card.message,
            isUser: false,
        });
    }
    if (photoCount() === 0) {
        for (let i = 0; i < CONFIG.photos.placeholderCount; i++) {
            addPhotoToScene(createPlaceholderTexture(i), { caption: `2027 · 0${i + 1}`, isUser: false });
        }
    }
}

function createLetterTexture(message) {
    const w = 640;
    const h = 880;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#faf3e4');
    g.addColorStop(0.55, '#f5ebd8');
    g.addColorStop(1, '#efe3cb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 800; i++) {
        ctx.fillStyle = `rgba(120, 96, 60, ${Math.random() * 0.022})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
    }

    ctx.strokeStyle = 'rgba(182, 132, 54, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    ctx.strokeStyle = 'rgba(182, 132, 54, 0.24)';
    ctx.strokeRect(40, 40, w - 80, h - 80);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a87c38';
    ctx.font = '600 18px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
    ctx.fillText('2027 · NEW YEAR WISH', w / 2, 96);

    ctx.fillStyle = '#2b2116';
    ctx.font = '36px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';

    const text = (message || '2027 愿你心有所向，眼里有光。').trim();
    const perLine = 12;
    const lines = [];
    for (let i = 0; i < text.length; i += perLine) lines.push(text.slice(i, i + perLine));

    const lineHeight = 58;
    let y = 216;
    for (const line of lines.slice(0, 8)) {
        ctx.fillText(line, w / 2, y);
        y += lineHeight;
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4d3a22';
    ctx.font = '28px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
    ctx.fillText('—— 2027 元旦', w - 74, h - 150);

    ctx.fillStyle = 'rgba(202, 54, 48, 0.92)';
    ctx.fillRect(w - 158, h - 128, 84, 64);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5e4';
    ctx.font = '700 16px "Noto Serif CJK SC", serif';
    ctx.fillText('WISH', w - 116, h - 98);
    ctx.fillText('2027', w - 116, h - 78);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

function createCaptionTexture(caption) {
    const w = 512;
    const h = 96;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(58, 44, 26, 0.95)';
    ctx.font = '600 32px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
    ctx.fillText(caption || 'WISH · 2027', w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createPhotoThread() {
    const mat = new THREE.MeshBasicMaterial({
        color: 0xe6c384,
        transparent: true,
        opacity: 0.88,
        depthTest: true,
        toneMapped: false,
    });
    const cord = new THREE.Mesh(CORD_GEO, mat);
    cord.renderOrder = 2;
    cord.frustumCulled = false;
    threadGroup.add(cord);
    return cord;
}

export function addPhotoToScene(texture, meta = {}) {
    if (photoCount() >= CONFIG.photos.maxCount) {
        texture.dispose();
        return false;
    }

    let photoW = CONFIG.photos.frameWidth - 0.24;
    let photoH = photoW;
    if (texture.image && texture.image.width && texture.image.height) {
        const aspect = texture.image.width / texture.image.height;
        const safe = Math.min(1.35, Math.max(0.72, aspect));
        photoH = photoW / safe;
        if (photoH > photoW * 1.42) {
            photoH = photoW * 1.42;
            photoW = photoH * safe;
        }
    }

    const border = 0.11;
    const bottomBorder = 0.34;
    const paperW = photoW + border * 2;
    const paperH = photoH + border + bottomBorder;
    const photoY = (bottomBorder - border) / 2;

    const group = new THREE.Group();
    const content = new THREE.Group();
    group.add(content);

    const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(paperW * 1.38, paperH * 1.38),
        new THREE.MeshBasicMaterial({
            map: PHOTO_SHADOW,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            toneMapped: false,
        })
    );
    shadow.position.z = -0.04;
    shadow.name = 'shadow';
    shadow.renderOrder = 1;
    content.add(shadow);

    const gold = new THREE.Mesh(new THREE.PlaneGeometry(paperW + 0.03, paperH + 0.03), GOLD_MAT);
    gold.position.z = -0.012;
    gold.renderOrder = 2;
    content.add(gold);

    const paper = new THREE.Mesh(new THREE.PlaneGeometry(paperW, paperH), PAPER_MAT);
    paper.position.z = -0.008;
    paper.name = 'paper';
    paper.renderOrder = 2;
    content.add(paper);

    const photo = new THREE.Mesh(
        new THREE.PlaneGeometry(photoW, photoH),
        new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.FrontSide,
            toneMapped: true,
            color: 0xfbf6ee,
            depthWrite: true,
            depthTest: true,
        })
    );
    photo.position.set(0, photoY, 0.004);
    photo.name = 'photo';
    photo.renderOrder = 3;
    content.add(photo);

    const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(photoW, photoH),
        new THREE.MeshBasicMaterial({
            map: GLASS_REFLECTION,
            transparent: true,
            opacity: 0.18,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
        })
    );
    glass.position.set(0, photoY, 0.008);
    glass.renderOrder = 3;
    content.add(glass);

    const captionTex = createCaptionTexture(meta.caption);
    const caption = new THREE.Mesh(
        new THREE.PlaneGeometry(paperW - 0.12, 0.26),
        new THREE.MeshBasicMaterial({
            map: captionTex,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
        })
    );
    caption.position.set(0, -paperH / 2 + bottomBorder / 2, 0.009);
    caption.renderOrder = 4;
    content.add(caption);

    const letterTex = createLetterTexture(meta.message);
    const letter = new THREE.Mesh(
        new THREE.PlaneGeometry(paperW, paperH),
        new THREE.MeshBasicMaterial({
            map: letterTex,
            side: THREE.FrontSide,
            toneMapped: true,
            depthTest: false,
        })
    );
    letter.rotation.y = Math.PI;
    letter.position.z = -0.02;
    letter.name = 'letter';
    letter.renderOrder = 10;
    content.add(letter);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 8), GOLD_MAT);
    pin.position.set(0, paperH / 2 + 0.035, 0);
    pin.renderOrder = 3;
    group.add(pin);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.015, 8, 16), GOLD_MAT);
    ring.position.set(0, paperH / 2 + 0.11, 0);
    ring.renderOrder = 3;
    group.add(ring);

    const scale = 0.88 + Math.random() * 0.24;
    group.scale.setScalar(scale);
    group.userData.isPhoto = true;
    group.userData.isUser = !!meta.isUser;
    group.userData.content = content;
    group.userData.flip = 0;
    group.userData.flipTarget = 0;
    group.userData.clipLocalY = paperH / 2 + 0.11;
    group.userData.thread = createPhotoThread();

    photoMeta.set(group.uuid, meta);
    photoMeshGroup.add(group);
    particleSystem.push(new Particle(group, 'PHOTO'));

    queueLayout();
    return true;
}

function queueLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    queueMicrotask(() => {
        layoutQueued = false;
        updatePhotoLayout();
    });
}

function branchLayer(t) {
    const tierPhase = (t * 7) % 1;
    return 0.78 + 0.28 * Math.pow(1 - tierPhase, 0.72);
}

export function updatePhotoLayout() {
    const photos = particleSystem.filter((p) => p.type === 'PHOTO');
    const n = photos.length;
    if (!n) return;

    const h = CONFIG.particles.treeHeight;
    const R = CONFIG.particles.treeRadius;
    const minT = window.innerWidth < 600 ? 0.18 : 0.14;
    const maxT = 0.76;

    photos.forEach((p, i) => {
        const t = n === 1 ? 0.5 : minT + (i / (n - 1)) * (maxT - minT);
        const angle = i * GOLDEN_ANGLE + t * Math.PI * 2 * 0.6;
        const rTree = R * Math.pow(1 - t, 0.92) * branchLayer(t);
        const radius = rTree * 1.04 + 0.24;

        p.posTree.set(
            Math.cos(angle) * radius,
            -h / 2 + t * h,
            Math.sin(angle) * radius
        );

        const tAnchor = Math.min(0.92, t + 0.065);
        const rAnchor = R * Math.pow(1 - tAnchor, 0.92) * branchLayer(tAnchor) * 0.72;
        p.anchorTree.set(
            Math.cos(angle) * rAnchor,
            -h / 2 + tAnchor * h,
            Math.sin(angle) * rAnchor
        );
    });
}

export function updatePhotoThreads(dt, mode) {
    const wantThreads = mode === 'TREE' && STATE.photosVisible && STATE.themeAllowsPhotos;
    const targetOpacity = wantThreads ? 0.88 : 0;
    const k = damp(6, dt);

    for (const p of particleSystem) {
        if (p.type !== 'PHOTO') continue;
        const cord = p.mesh.userData.thread;
        if (!cord) continue;

        cord.material.opacity += (targetOpacity - cord.material.opacity) * k;
        cord.visible = cord.material.opacity > 0.01;
        if (!cord.visible) continue;

        const clipY = p.mesh.userData.clipLocalY || 1.1;
        _pinStart
            .set(0, clipY, 0)
            .multiplyScalar(p.mesh.scale.y)
            .applyQuaternion(p.mesh.quaternion)
            .add(p.mesh.position);

        const end = p.anchorTree;
        _cordDir.copy(end).sub(_pinStart);
        const len = _cordDir.length();
        if (len < 0.01) {
            cord.visible = false;
            continue;
        }
        _cordDir.divideScalar(len);
        _threadMid.copy(_pinStart).add(end).multiplyScalar(0.5);
        cord.position.copy(_threadMid);
        cord.quaternion.setFromUnitVectors(_upAxis, _cordDir);
        cord.scale.set(1, len, 1);
    }
}

export function toggleFocusFlip() {
    if (!STATE.focusTarget) return false;
    const target = STATE.focusTarget;
    const flipped = Math.abs((target.userData.flipTarget || 0)) > 0.5;
    target.userData.flipTarget = flipped ? 0 : Math.PI;
    return !flipped;
}

export function setPhotosVisible(flag) {
    STATE.photosVisible = !!flag;
    return STATE.photosVisible;
}

export function arePhotosVisible() {
    return STATE.photosVisible;
}

export function hasUserPhotos() {
    return userUploadedOnce;
}

function clearSamplePhotos() {
    const sampleGroups = photoMeshGroup.children.filter((g) => !g.userData.isUser);
    if (!sampleGroups.length) return;
    const groupSet = new Set(sampleGroups);

    for (const g of sampleGroups) {
        photoMeshGroup.remove(g);
        if (g.userData.thread) {
            threadGroup.remove(g.userData.thread);
            g.userData.thread.geometry.dispose();
            g.userData.thread.material.dispose();
        }
        photoMeta.delete(g.uuid);
    }

    for (let i = particleSystem.length - 1; i >= 0; i--) {
        if (particleSystem[i].type === 'PHOTO' && groupSet.has(particleSystem[i].mesh)) {
            particleSystem.splice(i, 1);
        }
    }
}

export function handleImageUpload(event, onLoaded = null) {
    const files = Array.from(event.target.files || []).filter((f) => f.type.startsWith('image/'));
    event.target.value = '';

    if (!files.length) return;

    if (!userUploadedOnce) {
        clearSamplePhotos();
        userUploadedOnce = true;
    }
    STATE.photosVisible = true;

    const room = CONFIG.photos.maxCount - photoCount();
    if (room <= 0) return;

    const batch = files.slice(0, room);
    let doneCount = 0;
    let okCount = 0;

    batch.forEach((file) => {
        const url = URL.createObjectURL(file);
        textureLoader.load(
            url,
            (texture) => {
                texture.colorSpace = THREE.SRGBColorSpace;
                addPhotoToScene(texture, { caption: '', isUser: true });
                URL.revokeObjectURL(url);
                okCount++;
                if (++doneCount === batch.length && onLoaded) onLoaded(okCount);
            },
            undefined,
            () => {
                URL.revokeObjectURL(url);
                if (++doneCount === batch.length && onLoaded) onLoaded(okCount);
            }
        );
    });
}
