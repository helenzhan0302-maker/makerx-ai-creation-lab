/**
 * 不定时从树冠飘落的 3D 圣诞礼盒：带自然旋转、落地弹性回弹、暖金星尘爆散及点击跳起互动。
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { scene } from './scene.js';
import { playGiftChime } from './audio.js';
import { damp } from './utils.js';

const MAX_GIFTS = 5;
const STAY_DURATION = 22;

const PALETTES = [
    { box: 0x7a1e2b, ribbon: 0xffd584, bow: 0xffe8b8, emissive: 0x1c0509 }, // 酒红金带
    { box: 0x13422b, ribbon: 0xffd584, bow: 0xffe8b8, emissive: 0x05140c }, // 深松绿金带
    { box: 0xeae0cd, ribbon: 0xa6262e, bow: 0xc23842, emissive: 0x1a150e }, // 象牙白红带
    { box: 0x14284b, ribbon: 0xffd584, bow: 0xffe8b8, emissive: 0x060d1c }, // 午夜蓝金带
    { box: 0xb8762e, ribbon: 0xfff0cc, bow: 0xfff6e0, emissive: 0x1e1104 }, // 暖琥珀金带
];

// 避开树底正前主大礼盒与 3 个固定小礼盒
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
let nextSpawnTimer = 2.8;

// 落地/点击星尘粒子池
const SPARK_POOL = 180;
let sparkPoints = null;
const sparkPos = new Float32Array(SPARK_POOL * 3);
const sparkVel = new Float32Array(SPARK_POOL * 3);
const sparkLife = new Float32Array(SPARK_POOL);
const sparkMaxLife = new Float32Array(SPARK_POOL);
const sparkSize = new Float32Array(SPARK_POOL);
let sparkCursor = 0;

function ensureSharedResources() {
    if (sharedGeo) return;
    sharedGeo = {
        box: new THREE.BoxGeometry(1.16, 0.90, 1.16),
        lid: new THREE.BoxGeometry(1.24, 0.14, 1.24),
        rib1: new THREE.BoxGeometry(1.19, 0.92, 0.15),
        rib2: new THREE.BoxGeometry(0.15, 0.92, 1.19),
        lidRib1: new THREE.BoxGeometry(1.26, 0.04, 0.15),
        lidRib2: new THREE.BoxGeometry(0.15, 0.04, 1.26),
        bow: new THREE.SphereGeometry(0.17, 8, 6),
        shadow: new THREE.PlaneGeometry(2.3, 1.8),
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
    geo.setAttribute('aLife', new THREE.BufferAttribute(sparkLife, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sparkSize, 1));

    const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            attribute float aLife;
            attribute float aSize;
            varying float vLife;
            void main() {
                vLife = aLife;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * (220.0 / max(-mv.z, 1.0)) * (0.4 + 0.6 * aLife);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: /* glsl */ `
            varying float vLife;
            void main() {
                if (vLife <= 0.01) discard;
                vec2 uv = gl_PointCoord - 0.5;
                float d = length(uv);
                if (d > 0.5) discard;
                float a = pow(smoothstep(0.5, 0.0, d), 1.7);
                gl_FragColor = vec4(1.0, 0.85, 0.54, a * vLife);
            }
        `,
    });

    sparkPoints = new THREE.Points(geo, mat);
    sparkPoints.renderOrder = 3;
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);
}

function burstSparkles(x, y, z, count = 28) {
    for (let i = 0; i < count; i++) {
        const idx = sparkCursor;
        sparkCursor = (sparkCursor + 1) % SPARK_POOL;

        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 3.4;
        sparkPos[idx * 3] = x + (Math.random() - 0.5) * 0.4;
        sparkPos[idx * 3 + 1] = y + Math.random() * 0.35;
        sparkPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.4;

        sparkVel[idx * 3] = Math.cos(angle) * speed;
        sparkVel[idx * 3 + 1] = 2.4 + Math.random() * 3.6;
        sparkVel[idx * 3 + 2] = Math.sin(angle) * speed;

        const life = 0.65 + Math.random() * 0.55;
        sparkLife[idx] = 1.0;
        sparkMaxLife[idx] = life;
        sparkSize[idx] = 0.7 + Math.random() * 1.1;
    }
    if (sparkPoints) {
        sparkPoints.geometry.attributes.position.needsUpdate = true;
        sparkPoints.geometry.attributes.aLife.needsUpdate = true;
        sparkPoints.geometry.attributes.aSize.needsUpdate = true;
    }
}

function pickLandingPosition() {
    for (let attempt = 0; attempt < 14; attempt++) {
        // 朝镜头前侧半圆 -75°..+75°，落点半径 5.4..9.2
        const theta = (Math.random() - 0.5) * (Math.PI * 150 / 180);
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
                if (Math.hypot(x - g.targetX, z - g.targetZ) < 1.8) {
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
        metalness: 0.22,
        roughness: 0.38,
        emissive: palette.emissive,
        emissiveIntensity: 0.42,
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

    const root = new THREE.Group();
    const visual = new THREE.Group();
    visual.scale.setScalar(scale);
    // 盒中心离盒底约 0.45 * scale
    visual.position.y = 0.45 * scale;
    root.add(visual);

    const box = new THREE.Mesh(sharedGeo.box, boxMat);
    visual.add(box);

    const rib1 = new THREE.Mesh(sharedGeo.rib1, ribMat);
    visual.add(rib1);
    const rib2 = new THREE.Mesh(sharedGeo.rib2, ribMat);
    visual.add(rib2);

    const lid = new THREE.Mesh(sharedGeo.lid, boxMat);
    lid.position.y = 0.48;
    visual.add(lid);

    const lr1 = new THREE.Mesh(sharedGeo.lidRib1, ribMat);
    lr1.position.y = 0.56;
    visual.add(lr1);
    const lr2 = new THREE.Mesh(sharedGeo.lidRib2, ribMat);
    lr2.position.y = 0.56;
    visual.add(lr2);

    const bowL = new THREE.Mesh(sharedGeo.bow, bowMat);
    bowL.scale.set(1.4, 0.55, 0.7);
    bowL.position.set(-0.22, 0.62, 0);
    bowL.rotation.z = 0.5;
    visual.add(bowL);

    const bowR = bowL.clone();
    bowR.position.x = 0.22;
    bowR.rotation.z = -0.5;
    visual.add(bowR);

    const shadow = new THREE.Mesh(sharedGeo.shadow, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.setScalar(scale);
    root.add(shadow);

    return { root, visual, shadow, shadowMat, materials };
}

export function initFallingGifts() {
    ensureSharedResources();
    scene.add(fallingGiftGroup);
    initSparkles();
    nextSpawnTimer = 2.8;
}

export function spawnFallingGift(options = {}) {
    if (activeGifts.length >= MAX_GIFTS) {
        const oldest = activeGifts.find((g) => !g.fading && g.bounces >= 1) || activeGifts[0];
        if (oldest) oldest.fading = true;
    }

    const h = CONFIG.particles.treeHeight;
    const groundY = -h / 2 - 0.9;
    const { x, z } = pickLandingPosition();
    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const scale = 0.76 + Math.random() * 0.28;

    const { root, visual, shadow, shadowMat, materials } = buildGiftVisual(palette, scale);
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
        shadow,
        shadowMat,
        materials,
        scale,
        groundY,
        targetX: x,
        targetZ: z,
        vy: -1.4,
        rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.2,
            (Math.random() - 0.5) * 2.6,
            (Math.random() - 0.5) * 2.2
        ),
        targetYaw: (Math.random() - 0.5) * 0.8,
        bounces: 0,
        landed: false,
        landedAge: 0,
        opacity: 0,
        fading: false,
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

export function bounceGift(entry) {
    if (!entry || entry.fading) return false;
    entry.vy = 6.2;
    entry.bounces = 1;
    entry.landed = false;
    entry.landedAge = 0;
    entry.rotVel.set(0, 5.2, 0);
    burstSparkles(entry.root.position.x, entry.groundY + 0.55 * entry.scale, entry.root.position.z, 28);
    playGiftChime();
    return true;
}

export function getFallingGiftMeshes() {
    return activeGifts.filter((g) => !g.fading).map((g) => g.visual);
}

export function activeFallingGiftCount() {
    return activeGifts.length;
}

export function updateFallingGifts(dt, mode, allowGifts = true) {
    // 更新星尘粒子池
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
            nextSpawnTimer = 5.5 + Math.random() * 5.0;
        }
    }

    for (let i = activeGifts.length - 1; i >= 0; i--) {
        const g = activeGifts[i];
        if (!inTree) g.fading = true;

        // 水平平滑移向雪地落点
        const kPos = damp(2.4, dt);
        g.root.position.x += (g.targetX - g.root.position.x) * kPos;
        g.root.position.z += (g.targetZ - g.root.position.z) * kPos;

        // 垂直下落 + 弹性回弹
        if (!g.landed) {
            g.vy -= 13.5 * dt;
            g.root.position.y += g.vy * dt;

            if (g.root.position.y <= g.groundY) {
                g.root.position.y = g.groundY;
                if (g.bounces === 0) {
                    g.bounces = 1;
                    g.vy = Math.min(4.8, Math.max(2.6, Math.abs(g.vy) * 0.34));
                    burstSparkles(g.root.position.x, g.groundY + 0.4 * g.scale, g.root.position.z, 28);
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

        // 旋转控制：空中自然翻滚，触地后迅速归正
        if (g.bounces === 0) {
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

        // 接地阴影随高度变实
        const heightAboveGround = Math.max(0, g.root.position.y - g.groundY);
        g.shadow.position.y = g.groundY - g.root.position.y + 0.02;
        const shadowFactor = Math.exp(-heightAboveGround * 0.18);
        g.shadow.scale.setScalar(g.scale * (0.7 + 0.35 * shadowFactor));

        // 淡入 / 淡出与资源释放
        const targetOpacity = g.fading ? 0 : 1;
        g.opacity += (targetOpacity - g.opacity) * damp(g.fading ? 3.2 : 6.0, dt);

        for (const m of g.materials) {
            if (m === g.shadowMat) {
                m.opacity = 0.72 * shadowFactor * g.opacity;
            } else {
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
