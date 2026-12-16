/**
 * 2027 新年心愿树主入口：东方星穹 3D 场景 + 六年级随机掉落礼盒盲盒 + 烟花 + 手势识别。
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
import { initUI, hideLoader, setStatus, updateScatterButton, triggerSurprise, showToast, dismissGiftCue } from './ui.js';
import { initDemo, isDemoMode, updateDemo } from './demo.js';
import { initPersonal } from './personal.js';
import { initAudio, playBlindBoxOpen } from './audio.js';
import {
    initFallingGifts,
    updateFallingGifts,
    spawnFallingGift,
    openGift,
    getNextUnopenedGift,
    getFallingGiftMeshes,
    activeFallingGiftCount,
} from './fallingGifts.js';
import {
    initBlindBox,
    openAlbumModal,
    renderBlindBoxCardDataURL,
} from './blindbox.js';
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

let blindBoxCtrl = null;

function applyThemeToScene(theme, palette, immediate = false) {
    STATE.themeAllowsPhotos = theme.treeMode !== 'twin';
    setTreeTheme(theme, palette);
    setEnvironmentTheme(theme, palette);
    setSnowTheme(palette);
    setFireworkPalette(palette);
    setCameraPreset(theme.cameraPreset || 'standard', immediate);
}

function triggerUrFireworkShow() {
    const goldColors = [
        new THREE.Color(0xffe588).convertLinearToSRGB(),
        new THREE.Color(0xffb84d).convertLinearToSRGB(),
        new THREE.Color(0xff5e4d).convertLinearToSRGB(),
    ];
    const offsets = [
        [-14, 12, -10],
        [14, 11, -10],
        [-7, 15, -12],
        [8, 14, -11],
        [0, 16, -9],
    ];
    offsets.forEach(([x, y, z], idx) => {
        setTimeout(() => {
            launchFirework({ target: new THREE.Vector3(x, y, z), colors: goldColors });
        }, idx * 210);
    });
}

function handleOpenGiftEntry(gift) {
    const info = openGift(gift);
    if (!info || !blindBoxCtrl) return null;
    dismissGiftCue();
    const res = blindBoxCtrl.openFromGift(info);
    playBlindBoxOpen(res.card.rarity);
    return res;
}

function boot() {
    const params = new URLSearchParams(location.search);
    const promo = params.has('promo');
    const capture = params.has('capture');
    if (promo || capture) document.body.classList.add('ui-hidden-all');

    const tier = applyQuality();
    console.info(
        `[newyear] 画质档位：${tier}（粒子 ${CONFIG.particles.count} / 装饰 ${CONFIG.particles.ornamentCount} / 星雪 ${CONFIG.particles.snowCount}）`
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

    blindBoxCtrl = initBlindBox({
        showToast,
        onUrJackpot: triggerUrFireworkShow,
        onDrawMore: () => {
            if (activeFallingGiftCount() < 2) {
                spawnFallingGift({ startY: 7.5 });
            }
            showToast('🎁 挑一个地面礼盒点开拆盲盒！', 2200);
        },
    });

    setupPointerInteractions();

    onThemeChange((theme, palette) => applyThemeToScene(theme, palette, false));
    applyThemeToScene(getTheme(), getPalette(), true);

    if (!capture) {
        animate();
    } else {
        frame(0);
    }
    hideLoader();

    loadInitialPhotos().then(() => {
        if (window.__newyear) window.__newyear.ready = true;
    });

    if (isDemoMode() || promo) return;

    let gesturesStarted = false;
    const startGestures = () => {
        if (gesturesStarted) return;
        gesturesStarted = true;
        setStatus('正在加载手势模型…');
        initGestures().then((ok) => {
            if (ok) return;
            console.info('[newyear] 手势不可用，可用拖拽/触屏与盲盒互动');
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

function setupPointerInteractions() {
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
        if (Math.hypot(event.clientX - downX, event.clientY - downY) > 10) return;

        const target = hitPhoto(event);

        if (STATE.mode === 'FOCUS') {
            if (target && target === STATE.focusTarget) {
                const flipped = toggleFocusFlip();
                setStatus(flipped ? '背面 · 2027 寄语，再点一下翻回正面' : '点击心愿牌翻到背面');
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
            setStatus('点击心愿牌翻到背面');
            return;
        }

        if (STATE.mode === 'TREE') {
            const gift = hitGift(event);
            if (gift) {
                handleOpenGiftEntry(gift);
                return;
            }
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
    updateFallingGifts(dt, STATE.mode, true);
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
            ? (flipped ? '再点一次看正面 · 点空白返回' : '点心愿牌翻到背面 · 点空白返回')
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

window.__newyear = {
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
    dropGift(options = {}) {
        spawnFallingGift({ startY: 5.5, ...options });
        return activeFallingGiftCount();
    },
    openNextGift() {
        let g = getNextUnopenedGift();
        if (!g) {
            spawnFallingGift({ startY: 5.5 });
            g = getNextUnopenedGift();
        }
        return handleOpenGiftEntry(g);
    },
    openAlbum() {
        openAlbumModal();
    },
    getBlindBoxState() {
        return blindBoxCtrl ? blindBoxCtrl.getState() : null;
    },
    renderCardDataURL() {
        return renderBlindBoxCardDataURL();
    },
};

boot();
