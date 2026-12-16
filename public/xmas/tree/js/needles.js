/**
 * GPU 变形粒子树引擎：支持四芒星(✦) + 柔光双核、单树⇄双树平滑变形、24 档光影实时过渡。
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { mainGroup } from './scene.js';
import { damp } from './utils.js';

const vertexShader = /* glsl */ `
    uniform float uTime;
    uniform float uScatter;
    uniform float uTwinMix;
    uniform float uAdditiveMode;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorAccent;

    attribute vec3 aTreeSingle;
    attribute vec3 aTreeTwin;
    attribute vec3 aScatter;
    attribute float aRole;
    attribute float aShade;
    attribute float aSize;
    attribute float aPhase;
    attribute float aStarWeight;

    varying vec3 vColor;
    varying float vFade;
    varying float vStar;

    void main() {
        float s = uScatter;
        vec3 treePos = mix(aTreeSingle, aTreeTwin, uTwinMix);
        vec3 p = mix(treePos, aScatter, s);

        // 轻微微风呼吸
        float wob = sin(uTime * 0.9 + aPhase * 6.2831);
        p.x += wob * 0.08 * (1.0 - s);
        p.z += cos(uTime * 0.7 + aPhase * 6.2831) * 0.08 * (1.0 - s);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float tw = 0.72 + 0.28 * sin(uTime * 2.1 + aPhase * 6.2831);
        float sizeScale = mix(1.0, 0.72, uAdditiveMode) * (0.85 + 0.25 * tw);
        gl_PointSize = aSize * (250.0 / max(-mv.z, 1.0)) * sizeScale * (1.0 + s * 0.45);
        gl_Position = projectionMatrix * mv;

        vec3 col;
        if (uTwinMix > 0.5) {
            // 双星幻境：aRole < 0.5 左树主色，0.5..1.5 右树副色，>=1.5 亮星点缀
            if (aRole < 0.5) col = mix(uColorA, vec3(1.0), aShade * 0.28);
            else if (aRole < 1.5) col = mix(uColorB, vec3(1.0), aShade * 0.28);
            else col = uColorAccent;
        } else {
            if (aRole > 1.5) {
                col = mix(uColorAccent, vec3(1.0), aShade * 0.35);
            } else {
                col = mix(uColorA, uColorB, clamp(aShade + aRole * 0.28, 0.0, 1.0));
            }
        }

        float gain = mix(0.95 + aShade * 0.22, 0.22 + aStarWeight * 0.42 + aShade * 0.12, uAdditiveMode);
        vColor = col * gain;
        vFade = mix(mix(0.88, 0.34, uAdditiveMode), 0.28, s) * (0.76 + 0.24 * tw);
        vStar = aStarWeight;
    }
`;

const fragmentShader = /* glsl */ `
    varying vec3 vColor;
    varying float vFade;
    varying float vStar;

    void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // 柔光圆核
        float orb = pow(smoothstep(0.5, 0.0, d), 2.35);

        // 锐利四芒星光芒 ✦
        float ray = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 5.8)
                  + exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 5.8);
        float star = clamp(ray * 0.78 + exp(-d * 12.0) * 0.55, 0.0, 1.0);

        float a = mix(orb, star, vStar);
        gl_FragColor = vec4(vColor, a * vFade);
    }
`;

let points = null;
let material = null;
let uniforms = null;
let time = 0;

let targetTwinMix = 0;
let targetAdditive = 1;
const targetColorA = new THREE.Color(0xe6a83c);
const targetColorB = new THREE.Color(0xfff0bd);
const targetColorAccent = new THREE.Color(0xffcf66);

export function createNeedles() {
    const count = CONFIG.particles.count;
    const h = CONFIG.particles.treeHeight;
    const R = CONFIG.particles.treeRadius;

    const single = new Float32Array(count * 3);
    const twin = new Float32Array(count * 3);
    const scatter = new Float32Array(count * 3);
    const roles = new Float32Array(count);
    const shades = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const stars = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        // 1. 单树坐标（含 7 层蓬松枝裙 + 螺旋星环集中度）
        let t = 1 - Math.sqrt(Math.random());
        const tierPhase = (t * 7) % 1;
        const layer = 0.78 + 0.28 * Math.pow(1 - tierPhase, 0.72);
        let rMax = R * Math.pow(Math.max(0, 1 - t), 0.92) * layer;
        const onSpiral = Math.random() < 0.36;
        let r = onSpiral
            ? rMax * (0.86 + Math.random() * 0.14)
            : rMax * (0.50 + 0.44 * Math.sqrt(Math.random()));

        let droop = 0;
        if (!onSpiral && Math.random() < 0.14) {
            r = Math.min(r * (1.0 + Math.random() * 0.03), rMax * 0.96);
            droop = 0.12 + Math.random() * 0.34;
        }

        const base = Math.random() < 0.08;
        if (base) {
            t = 0.015 + Math.random() * 0.055;
            rMax = R * Math.pow(1 - t, 0.92) * 1.01;
            r = rMax * (0.72 + Math.random() * 0.23);
        }

        const angle = onSpiral
            ? t * Math.PI * 2 * 5.0 + (Math.random() - 0.5) * 0.55
            : Math.random() * Math.PI * 2;
        const jitterY = base ? Math.random() * 0.65 : (Math.random() - 0.5) * 0.28;

        single[i * 3] = Math.cos(angle) * r;
        single[i * 3 + 1] = -h / 2 + t * h + jitterY - droop;
        single[i * 3 + 2] = Math.sin(angle) * r;

        // 2. 双星幻境坐标：左树 (-8.6) 与右树 (+8.6)
        const isLeft = i % 2 === 0;
        const centerX = isLeft ? -8.6 : 8.6;
        const twinScale = 0.86;
        const t2 = 1 - Math.sqrt(Math.random());
        const tier2 = 0.80 + 0.24 * Math.pow(1 - ((t2 * 7) % 1), 0.72);
        const rMax2 = R * twinScale * Math.pow(Math.max(0, 1 - t2), 0.92) * tier2;
        const r2 = rMax2 * (0.48 + 0.52 * Math.sqrt(Math.random()));
        const a2 = Math.random() * Math.PI * 2;
        twin[i * 3] = centerX + Math.cos(a2) * r2;
        twin[i * 3 + 1] = (-h / 2 + t2 * h) * twinScale - 0.4 + (Math.random() - 0.5) * 0.25;
        twin[i * 3 + 2] = Math.sin(a2) * r2;

        // 3. 散开星云
        const sr = 12 + Math.random() * 17;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        scatter[i * 3] = sr * Math.sin(phi) * Math.cos(theta);
        scatter[i * 3 + 1] = sr * Math.sin(phi) * Math.sin(theta) * 0.8 + 1.4;
        scatter[i * 3 + 2] = sr * Math.cos(phi);

        // 角色与星芒权重：~22% 为四芒星闪耀，双树按左右分工
        const isStar = Math.random() < 0.22 ? 1.0 : 0.0;
        stars[i] = isStar;
        if (Math.random() < 0.14) {
            roles[i] = 2.0; // 点缀高亮粒子
        } else {
            roles[i] = isLeft ? 0.0 : 1.0;
        }

        const edge = Math.min(1, r / Math.max(rMax, 0.001));
        shades[i] = THREE.MathUtils.clamp(edge * 0.65 + (1 - tierPhase) * 0.2 + Math.random() * 0.2, 0, 1);
        sizes[i] = isStar > 0.5
            ? (1.15 + Math.pow(Math.random(), 1.5) * 1.45)
            : (0.62 + Math.pow(Math.random(), 1.8) * 1.05);
        phases[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(single, 3));
    geometry.setAttribute('aTreeSingle', new THREE.BufferAttribute(single, 3));
    geometry.setAttribute('aTreeTwin', new THREE.BufferAttribute(twin, 3));
    geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
    geometry.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));
    geometry.setAttribute('aShade', new THREE.BufferAttribute(shades, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aStarWeight', new THREE.BufferAttribute(stars, 1));

    uniforms = {
        uTime: { value: 0 },
        uScatter: { value: 0 },
        uTwinMix: { value: 0 },
        uAdditiveMode: { value: 1 },
        uColorA: { value: targetColorA.clone() },
        uColorB: { value: targetColorB.clone() },
        uColorAccent: { value: targetColorAccent.clone() },
    };

    material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
    });

    points = new THREE.Points(geometry, material);
    points.renderOrder = 0;
    points.frustumCulled = false;
    mainGroup.add(points);

    return points;
}

export function setNeedlesTheme(theme, palette) {
    if (!material || !uniforms || !theme || !palette) return;

    const isParticle = theme.treeMode === 'particle' || theme.treeMode === 'twin';
    targetTwinMix = theme.treeMode === 'twin' ? 1 : 0;
    targetAdditive = isParticle ? 1 : 0;

    const desiredBlending = isParticle ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (material.blending !== desiredBlending) {
        material.blending = desiredBlending;
        material.needsUpdate = true;
    }

    targetColorA.set(palette.primary);
    targetColorB.set(palette.secondary);
    targetColorAccent.set(palette.accent);

    if (isParticle) {
        targetColorA.convertLinearToSRGB();
        targetColorB.convertLinearToSRGB();
        targetColorAccent.convertLinearToSRGB();
    } else {
        targetColorAccent.convertLinearToSRGB();
    }
}

export function updateNeedles(dt, mode) {
    if (!uniforms) return;
    time += dt;
    uniforms.uTime.value = time;

    const scatterTarget = mode === 'TREE' ? 0 : 1;
    uniforms.uScatter.value += (scatterTarget - uniforms.uScatter.value) * damp(3.4, dt);
    uniforms.uTwinMix.value += (targetTwinMix - uniforms.uTwinMix.value) * damp(4.2, dt);
    uniforms.uAdditiveMode.value += (targetAdditive - uniforms.uAdditiveMode.value) * damp(5.0, dt);

    const kCol = damp(5.5, dt);
    uniforms.uColorA.value.lerp(targetColorA, kCol);
    uniforms.uColorB.value.lerp(targetColorB, kCol);
    uniforms.uColorAccent.value.lerp(targetColorAccent, kCol);
}
