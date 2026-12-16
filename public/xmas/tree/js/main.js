/**
 * 入口：搭建真 3D 圣诞幻境场景、主题联动、烟花与礼盒交互、手势识别与渲染循环。
 */
import * as THREE from 'three';
import { CONFIG, STATE, applyQuality } from './config.js';
import {
    initScene,
    scene,
    composer,
    controls,
    mainGroup,
    clock,
    camera,
    renderer,
    focusScrim,
    bloomPass,
    setCameraPreset,
    updateCameraFraming,
} from './scene.js';
import { createTree, setTreeTheme, updateTree } from './tree.js';
import { createEnvironment, setEnvironmentTheme, updateEnvironment } from './environment.js';
import { createSnow, setSnowTheme, updateSnow } from './snow.js';
import { initPhotos, loadInitialPhotos, toggleFocusFlip, debugLetterDataURL, updatePhotoThreads, setPhotosVisible } from './photos.js';
import { updateParticles, particleSystem } from './particle.js';
import { initGestures, processLandmarks } from './gestures.js';
import { initUI, hideLoader, setStatus, updateScatterButton, triggerSurprise } from './ui.js';
import { initDemo, isDemoMode, updateDemo } from './demo.js';
import { initPersonal } from './personal.js';
import { initAudio } from './audio.js';
import {
    initFallingGifts,
    updateFallingGifts,
    spawnFallingGift,
    getFallingGiftMeshes,
    bounceGift,
    activeFallingGiftCount,
} from './fallingGifts.js';
import {
    getTheme,
    getPalette,
    setTheme,
    cycleLightPalette,
    onThemeChange,
} from './themes.js';
import {
    initFireworks,
    launchFirework,
    setFireworkPalette,
    updateFireworks,
} from './fireworks.js';

function applyThemeToScene(theme, palette, immediate = false) {
    STATE.themeAllowsPhotos = theme.treeMode !== 'twin';
    setTreeTheme(theme, palette);
    setEnvironmentTheme(theme, palette);
    setSnowTheme(palette);
    setFireworkPalette(palette);
    setCameraPreset(theme.cameraPreset || 'standard', immediate);
}

function boot() {
    const params = new URLSearchParams(location.search);
    const promo = params.has('promo');
    const capture = params.has('capture');
    if (promo || capture) document.body.classList.add('ui-hidden-all');

    const tier = applyQuality();
    console.info(
        `[tree] 画质档位：${tier}（粒子 ${CONFIG.particles.count} / 装饰 ${CONFIG.particles.ornamentCount} / 雪花 ${CONFIG.particles.snowCount}）` +
        ' · 可用 ?quality=high|medium|low&theme=<id> 指定'
    );

    initDemo(pickRandomPhoto);

    initScene();
    createTree();
    createEnvironment();
    initFireworks(scene);
    createSnow();
    initPhotos();
    initFallingGifts();
    initUI();
    initPersonal();
    initAudio();
    setupPhotoPointer();

    onThemeChange((theme, palette) => applyThemeToScene(theme, palette, false));
    applyThemeToScene(getTheme(), getPalette(), true);

    if (!capture) {
        animate();
    } else {
        frame(0);
    }
    hideLoader();

    loadInitialPhotos().then(() => {
        if (window.__xmas) window.__xmas.ready = true;
    });

    if (isDemoMode() || promo) return;

    let gesturesStarted = false;
    const startGestures = () => {
        if (gesturesStarted) return;
        gesturesStarted = true;
        setStatus('正在加载手势模型…');
        initGestures().then((ok) => {
            if (ok) return;
            console.info('[tree] 手势不可用，可用鼠标拖拽旋转、滚轮缩放，T / S 切换形态');
        });
    };

    const gestureBtn = document.getElementById('gesture-btn');
    if (gestureBtn) {
        gestureBtn.addEventListener('click', () => {
            gestureBtn.classList.add('is-active');
            startGestures();
        });
    }

    setStatus('点右上角「手势」开启隔空控制');
}

function pickRandomPhoto() {
    const photos = particleSystem.filter((p) => p.type === 'PHOTO');
    return photos.length ? photos[Math.floor(Math.random() * photos.length)].mesh : null;
}

function setupPhotoPointer() {
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 8);
    const skyHit = new THREE.Vector3();
    let downX = 0;
    let downY = 0;

    const photos = () => {
        if (!STATE.photosVisible || !STATE.themeAllowsPhotos) return [];
        return particleSystem.filter((p) => p.type === 'PHOTO').map((p) => p.mesh);
    };

    const hitPhoto = (event) => {
        const list = photos();
        if (!list.length) return null;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(list, true);
        for (const hit of hits) {
            let node = hit.object;
            while (node && !node.userData.isPhoto) node = node.parent;
            if (node) return node;
        }
        return null;
    };

    const hitGift = (event) => {
        const meshes = getFallingGiftMeshes();
        if (!meshes.length) return null;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(meshes, true);
        for (const hit of hits) {
            if (hit.object?.userData?.giftEntry) return hit.object.userData.giftEntry;
        }
        return null;
    };

    renderer.domElement.addEventListener('pointerdown', (event) => {
        downX = event.clientX;
        downY = event.clientY;
    });

    renderer.domElement.addEventListener('pointerup', (event) => {
        if (Math.hypot(event.clientX - downX, event.clientY - downY) > 8) return;

        const target = hitPhoto(event);

        if (STATE.mode === 'FOCUS') {
            if (target && target === STATE.focusTarget) {
                const flipped = toggleFocusFlip();
                setStatus(flipped ? '背面 · 写给你的话，再点一下翻回正面' : '点击照片翻到背面');
            } else if (!target) {
                STATE.mode = 'TREE';
                STATE.focusTarget = null;
                updateScatterButton();
                setStatus('握拳 · 聚成树');
            }
            return;
        }

        if (target) {
            STATE.mode = 'FOCUS';
            STATE.focusTarget = target;
            target.userData.flipTarget = 0;
            updateScatterButton();
            setStatus('点击照片翻到背面');
            return;
        }

        if (STATE.mode === 'TREE') {
            const gift = hitGift(event);
            if (gift) {
                bounceGift(gift);
                return;
            }
            // 点击空白夜空：随手在点击位置放一朵 3D 烟花
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointer, camera);
            if (raycaster.ray.intersectPlane(skyPlane, skyHit)) {
                skyHit.y = Math.max(-4, Math.min(18, skyHit.y));
                skyHit.x = Math.max(-28, Math.min(28, skyHit.x));
                launchFirework({ target: skyHit.clone() });
            }
        }
    });
}

function animate() {
    requestAnimationFrame(animate);
    frame(Math.min(clock.getDelta(), 0.1));
}

function frame(dt) {
    updateDemo(dt, pickRandomPhoto);
    updateRotation(dt);
    updateFocusUI();
    updateCameraFraming(dt);

    mainGroup.updateMatrixWorld(true);

    const curTheme = getTheme();
    updateTree(dt, STATE.mode);
    updateEnvironment(dt, STATE.mode);
    updateParticles(dt, STATE.mode, STATE.focusTarget);
    updatePhotoThreads(dt, STATE.mode);
    updateFallingGifts(dt, STATE.mode, curTheme.groundStyle !== 'star-field');
    updateFireworks(dt, STATE.mode, curTheme.ambientFireworks);
    updateSnow(dt, STATE.mode);

    controls.update();
    composer.render();
}

let lastUiMode = null;
let lastFlip = false;

function updateFocusUI() {
    if (focusScrim) focusScrim.visible = STATE.mode === 'FOCUS';
    if (bloomPass) bloomPass.enabled = STATE.mode !== 'FOCUS';

    const flipped = !!(STATE.focusTarget && STATE.focusTarget.userData.flipTarget > 0);
    if (STATE.mode === lastUiMode && flipped === lastFlip) return;
    lastUiMode = STATE.mode;
    lastFlip = flipped;

    const focus = STATE.mode === 'FOCUS';
    document.body.classList.toggle('focus-mode', focus);
    const hint = document.getElementById('focus-hint');
    if (hint) {
        hint.textContent = focus
            ? (flipped ? '再看一眼正面 · 点空白返回' : '点照片翻到背面 · 点空白返回')
            : '';
    }
    updateScatterButton();
}

function updateRotation(dt) {
    if (STATE.mode === 'SCATTER' && STATE.hand.detected) {
        const targetY = STATE.hand.x * Math.PI * 0.9;
        const targetX = STATE.hand.y * Math.PI * 0.25;
        STATE.rotation.y += (targetY - STATE.rotation.y) * 3.0 * dt;
        STATE.rotation.x += (targetX - STATE.rotation.x) * 3.0 * dt;
    } else if (STATE.autoRotate && !STATE.userControllingCamera) {
        const spin = STATE.mode === 'TREE' ? 0.065 : 0.035;
        STATE.rotation.y += spin * dt;
        if (STATE.mode === 'TREE') {
            STATE.rotation.x += (0 - STATE.rotation.x) * 2.0 * dt;
        }
    }

    mainGroup.rotation.y = STATE.rotation.y;
    mainGroup.rotation.x = STATE.rotation.x;
}

window.__xmas = {
    ready: false,
    setTheme(idOrIdx) {
        return setTheme(idOrIdx);
    },
    cycleLight() {
        return cycleLightPalette();
    },
    triggerSurprise() {
        triggerSurprise();
        return activeFallingGiftCount();
    },
    launchFireworkInstant(x = 12, y = 10, z = -10) {
        launchFirework({ target: new THREE.Vector3(x, y, z), instant: true });
    },
    setPhotosVisible(flag) {
        return setPhotosVisible(flag);
    },
    setMode(mode) {
        if (!['TREE', 'SCATTER', 'FOCUS'].includes(mode)) return false;
        STATE.mode = mode;
        STATE.focusTarget = mode === 'FOCUS' ? pickRandomPhoto() : null;
        if (STATE.focusTarget) STATE.focusTarget.userData.flipTarget = 0;
        updateScatterButton();
        return true;
    },
    photoCount() {
        return particleSystem.filter((p) => p.type === 'PHOTO').length;
    },
    step(dt) {
        frame(Math.max(0.001, Math.min(dt || 1 / 30, 0.1)));
    },
    setRotation(y) {
        STATE.rotation.y = y;
        STATE.rotation.x = 0;
    },
    flip() {
        return toggleFocusFlip();
    },
    settle(steps = 90) {
        const n = Math.max(1, Math.min(600, steps | 0));
        for (let i = 0; i < n; i++) frame(1 / 30);
    },
    debugFocus() {
        const g = STATE.focusTarget;
        if (!g) return null;
        const p = new THREE.Vector3();
        const q = new THREE.Quaternion();
        g.getWorldPosition(p);
        g.getWorldQuaternion(q);
        const d = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
        const toCam = camera.position.clone().sub(p).normalize();
        const kids = (g.userData.content ? g.userData.content.children : []).map((c) => ({
            name: c.name,
            z: +c.position.z.toFixed(4),
            map: c.material && c.material.map && c.material.map.image ? [c.material.map.image.width, c.material.map.image.height] : null,
            side: c.material ? c.material.side : null,
            opacity: c.material ? c.material.opacity : null,
            visible: c.visible,
        }));
        return { pos: p.toArray(), dir: d.toArray(), toCam: toCam.toArray(), dot: d.dot(toCam), flip: g.userData.content.rotation.y, kids };
    },
    letterDataURL(message, name) {
        return debugLetterDataURL(message, name);
    },
    gesture(lm) {
        for (let i = 0; i < 8; i++) processLandmarks(lm);
        return STATE.mode;
    },
    mode() {
        return STATE.mode;
    },
    dropGift() {
        spawnFallingGift({ startY: 5.5 });
        return activeFallingGiftCount();
    },
};

boot();
