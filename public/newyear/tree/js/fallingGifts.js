/**
 * 不定时从心愿树冠飘落的 3D 新年盲盒：
 * - 普通国潮配色盲盒 + 15% 概率出现的「星光金盒」
 * - 落地呼吸微动 + 扩大的隐形触控热区，手机端一指轻松点开
 * - 点击任意盒即触发开盖飞起 + 星尘爆散，进入盲盒抽卡界面
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { scene } from './scene.js';
import { playGiftChime } from './audio.js';
import { damp } from './utils.js';

const MAX_GIFTS = 5;
const STAY_DURATION = 30;
const GOLDEN_RATE = 0.15;

const PALETTES = [
    { name: '朱砂鎏金', box: 0xa92624, ribbon: 0xffd584, bow: 0xffe8b8, emissive: 0x2b0807, isGolden: false },
    { name: '午夜靛金', box: 0x182b62, ribbon: 0xffd584, bow: 0xfff0cc, emissive: 0x08112b, isGolden: false },
    { name: '翡翠流金', box: 0x124d38, ribbon: 0xffd584, bow: 0xffe8b8, emissive: 0x061b12, isGolden: false },
    { name: '紫微星银', box: 0x45226e, ribbon: 0xebd4ff, bow: 0xffffff, emissive: 0x170929, isGolden: false },
    { name: '象牙朱带', box: 0xf0e4cf, ribbon: 0xc22b2b, bow: 0xe04238, emissive: 0x1d160e, isGolden: false },
];

const GOLDEN_PALETTE = {
    name: '星光金盒',
    box: 0xffc94d,
    ribbon: 0xfff8e2,
    bow: 0xffffff,
    emissive: 0x6b4506,
    isGolden: true,
};

// 避开树底静态装饰礼盒（rings / snow-valley 布局下方）
const STATIC_GIFTS = [
    { x: 0, z: 4.4 },
    { x: -5.4, z: 3.0 },
    { x: 5.0, z: 2.2 },
    { x: 2.9, z: 5.4 },
];

const fallingGiftGroup = new THREE.Group();
const activeGifts = [];

let sharedGeo = null;
let sharedShadowTex = null;
let nextSpawnTimer = 1.8;

const SPARK_POOL = 240;
let sparkPoints = null;
const sparkPos = new Float32Array(SPARK_POOL * 3);
const sparkVel = new Float32Array(SPARK_POOL * 3);
const sparkCol = new Float32Array(SPARK_POOL * 3);
const sparkLife = new Float32Array(SPARK_POOL);
const sparkMaxLife = new Float32Array(SPARK_POOL);
const sparkSize = new Float32Array(SPARK_POOL);
let sparkCursor = 0;

function ensureSharedResources() {
    if (sharedGeo) return;
    sharedGeo = {
        box: new THREE.BoxGeometry(1.18, 0.92, 1.18),
        lid: new THREE.BoxGeometry(1.26, 0.16, 1.26),
        rib1: new THREE.BoxGeometry(1.21, 0.94, 0.16),
        rib2: new THREE.BoxGeometry(0.16, 0.94, 1.21),
        lidRib1: new THREE.BoxGeometry(1.28, 0.05, 0.16),
        lidRib2: new THREE.BoxGeometry(0.16, 0.05, 1.28),
        bow: new THREE.SphereGeometry(0.18, 8, 6),
        shadow: new THREE.PlaneGeometry(2.4, 1.9),
        halo: new THREE.RingGeometry(0.86, 1.16, 32),
        hitBox: new THREE.BoxGeometry(1.85, 1.65, 1.85),
    };

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    sharedShadowTex = new THREE.CanvasTexture(canvas);
}

function initSparkles() {
    for (let i = 0; i < SPARK_POOL; i++) {
        sparkPos[i * 3 + 1] = -999;
        sparkLife[i] = 0;
        sparkMaxLife[i] = 1;
        sparkSize[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(sparkCol, 3));
    geo.setAttribute('aLife', new THREE.BufferAttribute(sparkLife, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sparkSize, 1));

    const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            attribute vec3 aColor;
            attribute float aLife;
            attribute float aSize;
            varying vec3 vColor;
            varying float vLife;
            void main() {
                vColor = aColor;
                vLife = aLife;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * (240.0 / max(-mv.z, 1.0)) * (0.4 + 0.6 * aLife);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: /* glsl */ `
            varying vec3 vColor;
            varying float vLife;
            void main() {
                if (vLife <= 0.01) discard;
                vec2 uv = gl_PointCoord - 0.5;
                float d = length(uv);
                if (d > 0.5) discard;
                float a = pow(smoothstep(0.5, 0.0, d), 1.6);
                gl_FragColor = vec4(vColor, a * vLife);
            }
        `,
    });

    sparkPoints = new THREE.Points(geo, mat);
    sparkPoints.renderOrder = 3;
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);
}

function burstSparkles(x, y, z, count = 28, isGolden = false) {
    for (let i = 0; i < count; i++) {
        const idx = sparkCursor;
        sparkCursor = (sparkCursor + 1) % SPARK_POOL;

        const angle = Math.random() * Math.PI * 2;
        const speed = (isGolden ? 2.2 : 1.7) + Math.random() * 3.8;
        sparkPos[idx * 3] = x + (Math.random() - 0.5) * 0.45;
        sparkPos[idx * 3 + 1] = y + Math.random() * 0.4;
        sparkPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.45;

        sparkVel[idx * 3] = Math.cos(angle) * speed;
        sparkVel[idx * 3 + 1] = (isGolden ? 3.2 : 2.5) + Math.random() * 4.2;
        sparkVel[idx * 3 + 2] = Math.sin(angle) * speed;

        if (isGolden) {
            sparkCol[idx * 3] = 1.0;
            sparkCol[idx * 3 + 1] = 0.88;
            sparkCol[idx * 3 + 2] = 0.42;
        } else {
            const c = i % 3;
            sparkCol[idx * 3] = c === 0 ? 1.0 : c === 1 ? 1.0 : 0.58;
            sparkCol[idx * 3 + 1] = c === 0 ? 0.84 : c === 1 ? 0.42 : 0.86;
            sparkCol[idx * 3 + 2] = c === 0 ? 0.50 : c === 1 ? 0.34 : 1.0;
        }

        const life = 0.72 + Math.random() * 0.6;
        sparkLife[idx] = 1.0;
        sparkMaxLife[idx] = life;
        sparkSize[idx] = (isGolden ? 1.0 : 0.75) + Math.random() * 1.15;
    }
    if (sparkPoints) {
        sparkPoints.geometry.attributes.position.needsUpdate = true;
        sparkPoints.geometry.attributes.aColor.needsUpdate = true;
        sparkPoints.geometry.attributes.aLife.needsUpdate = true;
        sparkPoints.geometry.attributes.aSize.needsUpdate = true;
    }
}

function pickLandingPosition() {
    for (let attempt = 0; attempt < 16; attempt++) {
        const theta = (Math.random() - 0.5) * (Math.PI * 146 / 180);
        const r = 5.4 + Math.random() * 3.8;
        const x = Math.sin(theta) * r;
        const z = Math.cos(theta) * r;

        let ok = true;
        for (const s of STATIC_GIFTS) {
            if (Math.hypot(x - s.x, z - s.z) < 2.0) {
                ok = false;
                break;
            }
        }
        if (ok) {
            for (const g of activeGifts) {
                if (Math.hypot(x - g.targetX, z - g.targetZ) < 1.9) {
                    ok = false;
                    break;
                }
            }
        }
        if (ok) return { x, z };
    }
    const sign = Math.random() < 0.5 ? -1 : 1;
    return { x: sign * (5.6 + Math.random() * 2.5), z: 4.5 + Math.random() * 2.8 };
}

function buildGiftVisual(palette, scale) {
    ensureSharedResources();
    const materials = [];
    const track = (m) => {
        m.transparent = true;
        materials.push(m);
        return m;
    };

    const boxMat = track(new THREE.MeshStandardMaterial({
        color: palette.box,
        metalness: palette.isGolden ? 0.58 : 0.25,
        roughness: palette.isGolden ? 0.24 : 0.36,
        emissive: palette.emissive,
        emissiveIntensity: palette.isGolden ? 0.92 : 0.45,
    }));
    const ribMat = track(new THREE.MeshBasicMaterial({ color: palette.ribbon, toneMapped: false }));
    const bowMat = track(new THREE.MeshBasicMaterial({ color: palette.bow, toneMapped: false }));
    const shadowMat = track(new THREE.MeshBasicMaterial({
        map: sharedShadowTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        toneMapped: false,
    }));
    const haloMat = track(new THREE.MeshBasicMaterial({
        color: palette.isGolden ? 0xffdf78 : palette.ribbon,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
    }));
    const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
    });
    materials.push(hitMat);

    const root = new THREE.Group();
    const visual = new THREE.Group();
    visual.scale.setScalar(scale);
    visual.position.y = 0.46 * scale;
    root.add(visual);

    const box = new THREE.Mesh(sharedGeo.box, boxMat);
    visual.add(box);

    const rib1 = new THREE.Mesh(sharedGeo.rib1, ribMat);
    visual.add(rib1);
    const rib2 = new THREE.Mesh(sharedGeo.rib2, ribMat);
    visual.add(rib2);

    // 独立盒盖分组：拆开瞬间向上掀飞
    const lidGroup = new THREE.Group();
    visual.add(lidGroup);

    const lid = new THREE.Mesh(sharedGeo.lid, boxMat);
    lid.position.y = 0.49;
    lidGroup.add(lid);

    const lr1 = new THREE.Mesh(sharedGeo.lidRib1, ribMat);
    lr1.position.y = 0.58;
    lidGroup.add(lr1);
    const lr2 = new THREE.Mesh(sharedGeo.lidRib2, ribMat);
    lr2.position.y = 0.58;
    lidGroup.add(lr2);

    const bowL = new THREE.Mesh(sharedGeo.bow, bowMat);
    bowL.scale.set(1.4, 0.55, 0.7);
    bowL.position.set(-0.22, 0.65, 0);
    bowL.rotation.z = 0.5;
    lidGroup.add(bowL);

    const bowR = bowL.clone();
    bowR.position.x = 0.22;
    bowR.rotation.z = -0.5;
    lidGroup.add(bowR);

    // 扩大的隐形触控热区，手机小屏幕点击也丝滑准确
    const hitMesh = new THREE.Mesh(sharedGeo.hitBox, hitMat);
    hitMesh.position.y = 0.2;
    visual.add(hitMesh);

    const shadow = new THREE.Mesh(sharedGeo.shadow, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.setScalar(scale);
    root.add(shadow);

    const halo = new THREE.Mesh(sharedGeo.halo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    halo.scale.setScalar(scale);
    root.add(halo);

    return { root, visual, lidGroup, shadow, shadowMat, halo, haloMat, materials };
}

export function initFallingGifts() {
    ensureSharedResources();
    scene.add(fallingGiftGroup);
    initSparkles();
    nextSpawnTimer = 1.8;
}

export function spawnFallingGift(options = {}) {
    if (activeGifts.length >= MAX_GIFTS) {
        const oldest = activeGifts.find((g) => !g.fading && !g.opened && g.bounces >= 1) || activeGifts[0];
        if (oldest) oldest.fading = true;
    }

    const h = CONFIG.particles.treeHeight;
    const groundY = -h / 2 - 0.9;
    const { x, z } = pickLandingPosition();
    const isGolden = typeof options.forceGolden === 'boolean'
        ? options.forceGolden
        : Math.random() < GOLDEN_RATE;
    const palette = isGolden
        ? GOLDEN_PALETTE
        : PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const scale = isGolden ? 0.94 : (0.78 + Math.random() * 0.26);

    const { root, visual, lidGroup, shadow, shadowMat, halo, haloMat, materials } = buildGiftVisual(palette, scale);
    const startY = options.startY ?? (6.5 + Math.random() * 5.0);

    root.position.set(x * 0.72, startY, z * 0.72);
    visual.rotation.set(
        (Math.random() - 0.5) * 0.8,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.8
    );

    const entry = {
        root,
        visual,
        lidGroup,
        shadow,
        shadowMat,
        halo,
        haloMat,
        materials,
        baseScale: scale,
        groundY,
        targetX: x,
        targetZ: z,
        vy: -1.4,
        rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.2,
            (Math.random() - 0.5) * 2.6,
            (Math.random() - 0.5) * 2.2
        ),
        lidVy: 0,
        lidSpin: 0,
        bounces: 0,
        landed: false,
        landedAge: 0,
        pulsePhase: Math.random() * Math.PI * 2,
        opacity: 0,
        fading: false,
        opened: false,
        isGolden: palette.isGolden,
        paletteName: palette.name,
    };

    visual.traverse((obj) => {
        if (obj.isMesh) {
            obj.userData.isFallingGift = true;
            obj.userData.giftEntry = entry;
        }
    });

    fallingGiftGroup.add(root);
    activeGifts.push(entry);
    return entry;
}

/** 拆开指定礼盒：盒盖掀飞 + 星尘爆散 + 淡出回收，返回是否金盒供盲盒概率加权。 */
export function openGift(entry) {
    if (!entry || entry.fading || entry.opened) return null;
    entry.opened = true;
    entry.fading = true;
    entry.landed = true;
    entry.lidVy = 8.4;
    entry.lidSpin = 7.2;
    entry.rotVel.set(0, 4.5, 0);
    burstSparkles(
        entry.root.position.x,
        entry.groundY + 0.75 * entry.baseScale,
        entry.root.position.z,
        entry.isGolden ? 56 : 44,
        entry.isGolden
    );
    return { isGolden: entry.isGolden, paletteName: entry.paletteName };
}

export function bounceGift(entry) {
    return openGift(entry);
}

export function getNextUnopenedGift() {
    return activeGifts.find((g) => !g.fading && !g.opened) || null;
}

export function getFallingGiftMeshes() {
    return activeGifts.filter((g) => !g.fading && !g.opened).map((g) => g.visual);
}

export function activeFallingGiftCount() {
    return activeGifts.filter((g) => !g.fading && !g.opened).length;
}

export function updateFallingGifts(dt, mode, allowGifts = true) {
    if (sparkPoints) {
        let anyActive = false;
        for (let i = 0; i < SPARK_POOL; i++) {
            if (sparkLife[i] <= 0) continue;
            anyActive = true;
            sparkLife[i] = Math.max(0, sparkLife[i] - dt / sparkMaxLife[i]);
            sparkVel[i * 3 + 1] -= 7.8 * dt;
            sparkPos[i * 3] += sparkVel[i * 3] * dt;
            sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
            sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
            if (sparkPos[i * 3 + 1] < -CONFIG.particles.treeHeight / 2 - 0.88) {
                sparkPos[i * 3 + 1] = -CONFIG.particles.treeHeight / 2 - 0.88;
                sparkVel[i * 3] *= 0.65;
                sparkVel[i * 3 + 2] *= 0.65;
                sparkVel[i * 3 + 1] = Math.abs(sparkVel[i * 3 + 1]) * 0.3;
            }
        }
        if (anyActive) {
            sparkPoints.geometry.attributes.position.needsUpdate = true;
            sparkPoints.geometry.attributes.aLife.needsUpdate = true;
        }
    }

    const inTree = mode === 'TREE' && allowGifts;
    if (inTree) {
        nextSpawnTimer -= dt;
        if (nextSpawnTimer <= 0) {
            spawnFallingGift();
            nextSpawnTimer = 4.5 + Math.random() * 3.5;
        }
    }

    for (let i = activeGifts.length - 1; i >= 0; i--) {
        const g = activeGifts[i];
        if (!inTree) g.fading = true;

        const kPos = damp(2.4, dt);
        g.root.position.x += (g.targetX - g.root.position.x) * kPos;
        g.root.position.z += (g.targetZ - g.root.position.z) * kPos;

        if (!g.landed) {
            g.vy -= 13.5 * dt;
            g.root.position.y += g.vy * dt;

            if (g.root.position.y <= g.groundY) {
                g.root.position.y = g.groundY;
                if (g.bounces === 0) {
                    g.bounces = 1;
                    g.vy = Math.min(4.8, Math.max(2.6, Math.abs(g.vy) * 0.34));
                    burstSparkles(g.root.position.x, g.groundY + 0.4 * g.baseScale, g.root.position.z, g.isGolden ? 34 : 24, g.isGolden);
                    playGiftChime();
                } else if (g.bounces === 1 && Math.abs(g.vy) > 1.2) {
                    g.bounces = 2;
                    g.vy = Math.abs(g.vy) * 0.36;
                } else {
                    g.vy = 0;
                    g.landed = true;
                }
            }
        } else {
            g.landedAge += dt;
            if (g.landedAge >= STAY_DURATION) g.fading = true;
        }

        // 已拆开的盒盖向上掀飞旋转
        if (g.opened && g.lidGroup) {
            g.lidVy -= 11.0 * dt;
            g.lidGroup.position.y += g.lidVy * dt;
            g.lidGroup.rotation.x += 4.6 * dt;
            g.lidGroup.rotation.y += g.lidSpin * dt;
        }

        // 落地待拆呼吸感提示
        if (g.landed && !g.opened) {
            const breathe = 1 + Math.sin(g.landedAge * 3.4 + g.pulsePhase) * 0.048;
            g.visual.scale.setScalar(g.baseScale * breathe);
            g.visual.position.y = 0.46 * g.baseScale + Math.max(0, Math.sin(g.landedAge * 3.4 + g.pulsePhase)) * 0.08;
        }

        if (g.bounces === 0 && !g.opened) {
            g.visual.rotation.x += g.rotVel.x * dt;
            g.visual.rotation.y += g.rotVel.y * dt;
            g.visual.rotation.z += g.rotVel.z * dt;
        } else {
            const kRot = damp(8.5, dt);
            g.visual.rotation.x += (0 - g.visual.rotation.x) * kRot;
            g.visual.rotation.z += (0 - g.visual.rotation.z) * kRot;
            g.visual.rotation.y += g.rotVel.y * dt;
            g.rotVel.y *= Math.exp(-3.5 * dt);
        }

        const heightAboveGround = Math.max(0, g.root.position.y - g.groundY);
        g.shadow.position.y = g.groundY - g.root.position.y + 0.02;
        const shadowFactor = Math.exp(-heightAboveGround * 0.18);
        g.shadow.scale.setScalar(g.baseScale * (0.7 + 0.35 * shadowFactor));

        // 地面微光指示环（星光金盒尤其明显）
        const haloPulse = 0.88 + 0.22 * Math.sin((g.landedAge || 0) * 3.6 + g.pulsePhase);
        g.halo.position.y = g.shadow.position.y + 0.01;
        g.halo.scale.setScalar(g.baseScale * haloPulse);

        const targetOpacity = g.fading ? 0 : 1;
        g.opacity += (targetOpacity - g.opacity) * damp(g.opened ? 3.8 : g.fading ? 3.0 : 6.0, dt);

        for (const m of g.materials) {
            if (m === g.shadowMat) {
                m.opacity = 0.72 * shadowFactor * g.opacity;
            } else if (m === g.haloMat) {
                m.opacity = (g.isGolden ? 0.65 : 0.28) * shadowFactor * g.opacity;
            } else if (m.opacity !== undefined && m.depthWrite !== false) {
                m.opacity = g.opacity;
            }
        }

        if (g.fading && g.opacity < 0.015) {
            fallingGiftGroup.remove(g.root);
            for (const m of g.materials) m.dispose();
            activeGifts.splice(i, 1);
        }
    }
}
