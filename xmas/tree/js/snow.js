/**
 * 飘雪与前景虚化大光斑（Bokeh DoF），支持一键开关与主题染色。
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { scene, clock } from './scene.js';
import { createSnowflakeTexture, damp } from './utils.js';

const AREA = { x: 100, y: 60, z: 60 };
const RESET_BELOW = -30;
const RESET_TO = 30;

let snowSystem = null;
let bokehSystem = null;
let bokehSpeeds = null;
let fallSpeeds = null;
let swayAmounts = null;
let snowEnabled = true;

const targetSnowColor = new THREE.Color(0xf4f7ff);
const targetBokehColor = new THREE.Color(0xfff2d8);

export function createSnow() {
    const count = CONFIG.particles.snowCount;
    const positions = new Float32Array(count * 3);
    fallSpeeds = new Float32Array(count);
    swayAmounts = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        positions[i * 3] = THREE.MathUtils.randFloatSpread(AREA.x);
        positions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(AREA.y);
        positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(AREA.z);

        fallSpeeds[i] = 5 + Math.random() * 10;
        swayAmounts[i] = 0.12 + Math.random() * 0.45;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
        color: 0xf4f7ff,
        size: 0.26,
        map: createSnowflakeTexture(),
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    snowSystem = new THREE.Points(geometry, material);
    snowSystem.frustumCulled = false;
    scene.add(snowSystem);

    createBokeh();
}

function createBokeh() {
    const count = 38;
    const positions = new Float32Array(count * 3);
    bokehSpeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        positions[i * 3] = THREE.MathUtils.randFloatSpread(88);
        positions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(50);
        positions[i * 3 + 2] = 16 + Math.random() * 28;
        bokehSpeeds[i] = 0.45 + Math.random() * 1.1;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
        color: 0xfff2d8,
        size: 3.4,
        map: createSnowflakeTexture(),
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
    });

    bokehSystem = new THREE.Points(geometry, material);
    bokehSystem.frustumCulled = false;
    scene.add(bokehSystem);
}

export function setSnowEnabled(flag) {
    snowEnabled = !!flag;
    return snowEnabled;
}

export function isSnowEnabled() {
    return snowEnabled;
}

export function setSnowTheme(palette) {
    if (!palette) return;
    targetBokehColor.set(palette.glow);
    targetSnowColor.set(0xf4f8ff).lerp(targetBokehColor, 0.22);
}

export function updateSnow(dt, mode = 'TREE') {
    if (!snowSystem) return;

    const show = snowEnabled && mode !== 'FOCUS';
    const snowTarget = show ? 0.48 : 0;
    snowSystem.material.opacity += (snowTarget - snowSystem.material.opacity) * Math.min(1, dt * 5);
    snowSystem.visible = snowSystem.material.opacity > 0.005;
    snowSystem.material.color.lerp(targetSnowColor, damp(5, dt));

    if (bokehSystem) {
        const bokehTarget = show ? 0.13 : 0;
        bokehSystem.material.opacity += (bokehTarget - bokehSystem.material.opacity) * Math.min(1, dt * 5);
        bokehSystem.visible = bokehSystem.material.opacity > 0.002;
        bokehSystem.material.color.lerp(targetBokehColor, damp(5, dt));
    }

    if (!snowSystem.visible && (!bokehSystem || !bokehSystem.visible)) return;

    const positions = snowSystem.geometry.attributes.position.array;
    const t = clock.elapsedTime;

    for (let i = 0; i < CONFIG.particles.snowCount; i++) {
        positions[i * 3 + 1] -= fallSpeeds[i] * dt;
        positions[i * 3] += Math.sin(t * 2 + i) * swayAmounts[i] * dt;

        if (positions[i * 3 + 1] < RESET_BELOW) {
            positions[i * 3] = THREE.MathUtils.randFloatSpread(AREA.x);
            positions[i * 3 + 1] = RESET_TO;
            positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(AREA.z);
        }
    }

    snowSystem.geometry.attributes.position.needsUpdate = true;

    if (bokehSystem) {
        const bp = bokehSystem.geometry.attributes.position.array;
        for (let i = 0; i < bokehSpeeds.length; i++) {
            bp[i * 3 + 1] -= bokehSpeeds[i] * dt;
            bp[i * 3] += Math.sin(t * 0.6 + i) * 0.12 * dt;
            if (bp[i * 3 + 1] < -26) {
                bp[i * 3 + 1] = 26;
                bp[i * 3] = THREE.MathUtils.randFloatSpread(88);
            }
        }
        bokehSystem.geometry.attributes.position.needsUpdate = true;
    }
}
