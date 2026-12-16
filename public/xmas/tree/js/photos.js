/**
 * 照片：加载、做成「真实垂挂在松枝上的拍立得」、沿树身螺旋排布。
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { mainGroup } from './scene.js';
import { Particle, particleSystem } from './particle.js';
import { createPlaceholderTexture, damp } from './utils.js';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const photoMeshGroup = new THREE.Group();
const threadGroup = new THREE.Group();
const textureLoader = new THREE.TextureLoader();

const PAPER_MAT = new THREE.MeshBasicMaterial({ color: 0xede3d2, toneMapped: true });
const GOLD_MAT = new THREE.MeshBasicMaterial({ color: 0xdcb878, toneMapped: false });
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
    g.addColorStop(0, 'rgba(0,0,0,0.65)');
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

export async function loadInitialPhotos() {
    const { list, captions, messages, orderMessage, orderName } = await readManifest();

    if (list.length) {
        const curated = list.slice(0, 6);
        await Promise.all(curated.map((src, i) => loadPhoto(src, {
            caption: captions[i],
            message: messages[i] || orderMessage,
            name: orderName,
            isUser: false,
        })));
    } else {
        await Promise.all(CONFIG.preload.fallbackImages.map((url, i) => loadPhoto(url, { caption: `NO. 0${i + 1}`, isUser: false })));
    }

    if (photoCount() === 0) {
        console.info('[tree] 未加载到任何照片，已挂上占位图。把照片放进 ./images/ 并列进 manifest.json 即可替换。');
        for (let i = 0; i < CONFIG.photos.placeholderCount; i++) {
            addPhotoToScene(createPlaceholderTexture(i), { caption: `NO. 0${i + 1}`, isUser: false });
        }
    }
}

function orderId() {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) return 'sample';
    return /^[a-z0-9-]{2,40}$/.test(id) ? id : null;
}

async function readManifest() {
    const id = orderId();

    if (id) {
        try {
            const res = await fetch(`../data/${id}/order.json`, { cache: 'no-cache' });
            if (!res.ok) return { list: [], captions: [], messages: [], orderMessage: undefined };
            const data = await res.json();
            const list = Array.isArray(data.photos) ? data.photos : [];
            return {
                list: list.filter((n) => typeof n === 'string').map((n) => (/^https?:\/\//.test(n) ? n : `../data/${id}/photos/${n}`)),
                captions: Array.isArray(data.captions) ? data.captions : [],
                messages: Array.isArray(data.messages) ? data.messages : [],
                orderMessage: typeof data.message === 'string' ? data.message : undefined,
                orderName: typeof data.name === 'string' ? data.name : undefined,
            };
        } catch {
            return { list: [], captions: [], messages: [], orderMessage: undefined, orderName: undefined };
        }
    }

    try {
        const res = await fetch(CONFIG.preload.manifest, { cache: 'no-cache' });
        if (!res.ok) return { list: [], captions: [], messages: [], orderMessage: undefined, orderName: undefined };
        const list = await res.json();
        return {
            list: Array.isArray(list) ? list.filter((n) => typeof n === 'string').map((n) => `./images/${n}`) : [],
            captions: [],
            messages: [],
            orderMessage: undefined,
            orderName: undefined,
        };
    } catch {
        return { list: [], captions: [], messages: [], orderMessage: undefined, orderName: undefined };
    }
}

function loadPhoto(url, meta = {}) {
    return new Promise((resolve) => {
        textureLoader.load(
            url,
            (texture) => {
                texture.colorSpace = THREE.SRGBColorSpace;
                addPhotoToScene(texture, meta);
                resolve(true);
            },
            undefined,
            () => {
                console.warn(`[tree] 照片加载失败：${url}`);
                resolve(false);
            }
        );
    });
}

function createLetterTexture(message, name) {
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

    for (let i = 0; i < 900; i++) {
        ctx.fillStyle = `rgba(120, 96, 60, ${Math.random() * 0.022})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
    }

    ctx.strokeStyle = 'rgba(176, 138, 74, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    ctx.strokeStyle = 'rgba(176, 138, 74, 0.22)';
    ctx.strokeRect(40, 40, w - 80, h - 80);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a8844e';
    ctx.font = '600 18px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
    ctx.letterSpacing = '6px';
    ctx.fillText('A NOTE FOR YOU', w / 2, 96);

    ctx.fillStyle = '#2b2116';
    ctx.font = '38px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
    ctx.letterSpacing = '1px';

    const text = (message || '愿你所愿，皆如所期。').trim();
    const perLine = 12;
    const lines = [];
    for (let i = 0; i < text.length; i += perLine) lines.push(text.slice(i, i + perLine));

    const lineHeight = 60;
    let y = 210;
    for (const line of lines.slice(0, 8)) {
        ctx.fillText(line, w / 2, y);
        y += lineHeight;
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4d3a22';
    ctx.font = '28px "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
    ctx.fillText('—— 2026 圣诞', w - 74, h - 150);

    ctx.strokeStyle = 'rgba(130, 90, 38, 1)';
    ctx.lineWidth = 3;
    ctx.strokeRect(w - 158, h - 128, 84, 64);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6a4a20';
    ctx.font = '700 15px "Noto Serif CJK SC", serif';
    ctx.fillText('XMAS', w - 116, h - 98);
    ctx.fillText('2026', w - 116, h - 80);

    ctx.strokeStyle = 'rgba(110, 90, 60, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(w - 250, h - 100, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - 250, h - 100, 28, 0, Math.PI * 2);
    ctx.stroke();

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
    ctx.letterSpacing = '2px';
    ctx.fillText(caption || 'MEMORY · 2026', w / 2, h / 2 + 2);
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

    // 背后的柔影：贴进枝叶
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

    // 金色细边
    const gold = new THREE.Mesh(new THREE.PlaneGeometry(paperW + 0.03, paperH + 0.03), GOLD_MAT);
    gold.position.z = -0.012;
    gold.renderOrder = 2;
    content.add(gold);

    // 暖象牙白相纸（renderOrder=2 确保盖住松针与灯串，0 穿模）
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(paperW, paperH), PAPER_MAT);
    paper.position.z = -0.008;
    paper.name = 'paper';
    paper.renderOrder = 2;
    content.add(paper);

    // 照片正面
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

    // 玻璃反光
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

    // 底边小字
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

    // 背面：一封信（聚焦后单独展示）
    const letterTex = createLetterTexture(meta.message, meta.name);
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

    // 顶部金色小夹子 + 精致小金环（挂绳从这个圆环短促斜向上扎入上方松枝内部）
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

        // 挂绳终点深扎在照片正上方那一蓬松枝内部，绝不露在空白夜空里
        const tAnchor = Math.min(0.92, t + 0.065);
        const rAnchor = R * Math.pow(1 - tAnchor, 0.92) * branchLayer(tAnchor) * 0.72;
        p.anchorTree.set(
            Math.cos(angle) * rAnchor,
            -h / 2 + tAnchor * h,
            Math.sin(angle) * rAnchor
        );
    });
}

/** 每帧把每张照片的金环实时连向它对应的树冠内锚点，散开 / 聚焦时淡出。 */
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
    if (room <= 0) {
        console.warn(`[tree] 已达到 ${CONFIG.photos.maxCount} 张上限，忽略本次选择`);
        return;
    }
    if (files.length > room) {
        console.warn(`[tree] 选中 ${files.length} 张，只加载前 ${room} 张（上限 ${CONFIG.photos.maxCount}）`);
    }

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
                console.warn(`[tree] 无法读取 ${file.name}`);
                URL.revokeObjectURL(url);
                if (++doneCount === batch.length && onLoaded) onLoaded(okCount);
            }
        );
    });
}
