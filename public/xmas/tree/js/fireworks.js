/**
 * 真 3D 物理烟花系统：支持升空尾迹、3D 球面/柳叶炸裂星火、重力阻尼及点击夜空随手放烟花。
 */
import * as THREE from 'three';
import { playFireworkSound } from './audio.js';

const SPARK_COUNT = 1500;
const ROCKET_COUNT = 12;

let sparkPoints = null;
let rocketPoints = null;

const sparkPos = new Float32Array(SPARK_COUNT * 3);
const sparkVel = new Float32Array(SPARK_COUNT * 3);
const sparkCol = new Float32Array(SPARK_COUNT * 3);
const sparkLife = new Float32Array(SPARK_COUNT);
const sparkMaxLife = new Float32Array(SPARK_COUNT);
const sparkSize = new Float32Array(SPARK_COUNT);
let sparkCursor = 0;

const rocketPos = new Float32Array(ROCKET_COUNT * 3);
const rocketCol = new Float32Array(ROCKET_COUNT * 3);
const rocketLife = new Float32Array(ROCKET_COUNT);
const rocketMeta = Array.from({ length: ROCKET_COUNT }, () => ({
    active: false,
    start: new THREE.Vector3(),
    target: new THREE.Vector3(),
    elapsed: 0,
    duration: 0.42,
    colors: null,
}));

const activeColors = [
    new THREE.Color(0xffd584),
    new THREE.Color(0xff7866),
    new THREE.Color(0x88dcff),
];

let ambientTimer = 1.6;

export function initFireworks(scene) {
    for (let i = 0; i < SPARK_COUNT; i++) {
        sparkPos[i * 3 + 1] = -999;
        sparkLife[i] = 0;
        sparkMaxLife[i] = 1;
        sparkSize[i] = 0;
    }
    for (let i = 0; i < ROCKET_COUNT; i++) {
        rocketPos[i * 3 + 1] = -999;
        rocketLife[i] = 0;
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('aColor', new THREE.BufferAttribute(sparkCol, 3));
    sparkGeo.setAttribute('aLife', new THREE.BufferAttribute(sparkLife, 1));
    sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(sparkSize, 1));

    const sparkMat = new THREE.ShaderMaterial({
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
                gl_PointSize = aSize * (340.0 / max(-mv.z, 1.0)) * (0.55 + 0.65 * aLife);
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
                // 璀璨四芒星芒 + 亮核光晕
                float crossRay = exp(-abs(uv.x) * 20.0) * exp(-abs(uv.y) * 4.2)
                               + exp(-abs(uv.y) * 20.0) * exp(-abs(uv.x) * 4.2);
                float halo = pow(smoothstep(0.5, 0.0, d), 1.65);
                float core = exp(-d * 9.0);
                float a = clamp(halo * 0.85 + core * 0.85 + crossRay * 0.72, 0.0, 1.0);
                float flicker = 0.80 + 0.20 * sin(vLife * 38.0);
                gl_FragColor = vec4(vColor * (1.05 + core * 0.45), a * vLife * flicker);
            }
        `,
    });

    sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.renderOrder = 4;
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);

    const rocketGeo = new THREE.BufferGeometry();
    rocketGeo.setAttribute('position', new THREE.BufferAttribute(rocketPos, 3));
    rocketGeo.setAttribute('aColor', new THREE.BufferAttribute(rocketCol, 3));
    rocketGeo.setAttribute('aLife', new THREE.BufferAttribute(rocketLife, 1));

    const rocketMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            attribute vec3 aColor;
            attribute float aLife;
            varying vec3 vColor;
            varying float vLife;
            void main() {
                vColor = aColor;
                vLife = aLife;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = 3.2 * (240.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: /* glsl */ `
            varying vec3 vColor;
            varying float vLife;
            void main() {
                if (vLife <= 0.01) discard;
                float d = length(gl_PointCoord - 0.5);
                if (d > 0.5) discard;
                float a = pow(smoothstep(0.5, 0.0, d), 1.6);
                gl_FragColor = vec4(vColor, a * vLife);
            }
        `,
    });

    rocketPoints = new THREE.Points(rocketGeo, rocketMat);
    rocketPoints.renderOrder = 4;
    rocketPoints.frustumCulled = false;
    scene.add(rocketPoints);
}

export function setFireworkPalette(palette) {
    if (!palette) return;
    activeColors[0].set(palette.accent).convertLinearToSRGB();
    activeColors[1].set(palette.secondary).convertLinearToSRGB();
    activeColors[2].set(palette.glow).convertLinearToSRGB();
}

function burstAt(pos, colors = activeColors) {
    const count = 125 + Math.floor(Math.random() * 25);
    const speedBase = 6.8 + Math.random() * 3.6;

    for (let i = 0; i < count; i++) {
        const idx = sparkCursor;
        sparkCursor = (sparkCursor + 1) % SPARK_COUNT;

        // 球壳均匀分布 + 少许随机扰动
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = speedBase * (0.42 + 0.68 * Math.pow(Math.random(), 0.45));

        sparkPos[idx * 3] = pos.x;
        sparkPos[idx * 3 + 1] = pos.y;
        sparkPos[idx * 3 + 2] = pos.z;

        sparkVel[idx * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        sparkVel[idx * 3 + 1] = Math.cos(phi) * speed + 1.4;
        sparkVel[idx * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

        const c = colors[i % colors.length];
        const hot = Math.random() < 0.35 ? 0.35 : 0.0;
        sparkCol[idx * 3] = Math.min(1, c.r + hot);
        sparkCol[idx * 3 + 1] = Math.min(1, c.g + hot);
        sparkCol[idx * 3 + 2] = Math.min(1, c.b + hot);

        sparkLife[idx] = 1.0;
        sparkMaxLife[idx] = 1.35 + Math.random() * 0.85;
        sparkSize[idx] = 1.55 + Math.random() * 1.95;
    }

    if (sparkPoints) {
        sparkPoints.geometry.attributes.position.needsUpdate = true;
        sparkPoints.geometry.attributes.aColor.needsUpdate = true;
        sparkPoints.geometry.attributes.aLife.needsUpdate = true;
        sparkPoints.geometry.attributes.aSize.needsUpdate = true;
    }
    playFireworkSound();
}

export function launchFirework(options = {}) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const target = options.target
        ? options.target.clone()
        : new THREE.Vector3(
            side * (9 + Math.random() * 11),
            7.5 + Math.random() * 7.5,
            -8 - Math.random() * 10
        );

    const colors = options.colors || [
        activeColors[0],
        activeColors[1],
        new THREE.Color().setHSL(Math.random(), 0.85, 0.68).convertLinearToSRGB(),
    ];

    if (options.instant) {
        burstAt(target, colors);
        return;
    }

    const slot = rocketMeta.findIndex((r) => !r.active);
    if (slot < 0) {
        burstAt(target, colors);
        return;
    }

    const r = rocketMeta[slot];
    r.active = true;
    r.start.set(target.x + (Math.random() - 0.5) * 2.5, -12, target.z);
    r.target.copy(target);
    r.elapsed = 0;
    r.duration = 0.36 + Math.random() * 0.16;
    r.colors = colors;

    const c = colors[0];
    rocketCol[slot * 3] = c.r;
    rocketCol[slot * 3 + 1] = c.g;
    rocketCol[slot * 3 + 2] = c.b;
    rocketLife[slot] = 1.0;
}

export function updateFireworks(dt, mode, ambientEnabled) {
    if (!sparkPoints) return;

    if (ambientEnabled && mode === 'TREE') {
        ambientTimer -= dt;
        if (ambientTimer <= 0) {
            launchFirework();
            ambientTimer = 2.0 + Math.random() * 1.8;
        }
    }

    // 更新升空火球与尾迹
    let rocketDirty = false;
    for (let i = 0; i < ROCKET_COUNT; i++) {
        const r = rocketMeta[i];
        if (!r.active) continue;
        rocketDirty = true;
        r.elapsed += dt;
        const u = Math.min(1, r.elapsed / r.duration);
        const ease = 1 - Math.pow(1 - u, 2.2);

        const rx = THREE.MathUtils.lerp(r.start.x, r.target.x, ease);
        const ry = THREE.MathUtils.lerp(r.start.y, r.target.y, ease);
        const rz = THREE.MathUtils.lerp(r.start.z, r.target.z, ease);

        rocketPos[i * 3] = rx;
        rocketPos[i * 3 + 1] = ry;
        rocketPos[i * 3 + 2] = rz;
        rocketLife[i] = 1.0 - u * 0.3;

        // 留下一粒尾迹星火
        if (Math.random() < 0.8) {
            const idx = sparkCursor;
            sparkCursor = (sparkCursor + 1) % SPARK_COUNT;
            sparkPos[idx * 3] = rx + (Math.random() - 0.5) * 0.2;
            sparkPos[idx * 3 + 1] = ry;
            sparkPos[idx * 3 + 2] = rz;
            sparkVel[idx * 3] = (Math.random() - 0.5) * 0.6;
            sparkVel[idx * 3 + 1] = -1.5;
            sparkVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.6;
            sparkCol[idx * 3] = r.colors[0].r;
            sparkCol[idx * 3 + 1] = r.colors[0].g;
            sparkCol[idx * 3 + 2] = r.colors[0].b;
            sparkLife[idx] = 0.7;
            sparkMaxLife[idx] = 0.35;
            sparkSize[idx] = 0.8;
        }

        if (u >= 1) {
            r.active = false;
            rocketLife[i] = 0;
            rocketPos[i * 3 + 1] = -999;
            burstAt(r.target, r.colors);
        }
    }
    if (rocketDirty && rocketPoints) {
        rocketPoints.geometry.attributes.position.needsUpdate = true;
        rocketPoints.geometry.attributes.aColor.needsUpdate = true;
        rocketPoints.geometry.attributes.aLife.needsUpdate = true;
    }

    // 更新炸裂星火物理
    let sparkDirty = false;
    const drag = Math.exp(-1.65 * dt);
    for (let i = 0; i < SPARK_COUNT; i++) {
        if (sparkLife[i] <= 0) continue;
        sparkDirty = true;
        sparkLife[i] = Math.max(0, sparkLife[i] - dt / sparkMaxLife[i]);
        sparkVel[i * 3] *= drag;
        sparkVel[i * 3 + 1] = sparkVel[i * 3 + 1] * drag - 3.8 * dt;
        sparkVel[i * 3 + 2] *= drag;

        sparkPos[i * 3] += sparkVel[i * 3] * dt;
        sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
        sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
    }
    if (sparkDirty) {
        sparkPoints.geometry.attributes.position.needsUpdate = true;
        sparkPoints.geometry.attributes.aLife.needsUpdate = true;
        sparkPoints.geometry.attributes.aColor.needsUpdate = true;
        sparkPoints.geometry.attributes.aSize.needsUpdate = true;
    }
}
