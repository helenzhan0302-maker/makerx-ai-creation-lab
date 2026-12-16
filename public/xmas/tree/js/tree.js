/**
 * 树体系统：动态主题内芯 + 材质彩球 + 4芒星暖灯串 + 宽幅多层体积螺旋光带/波浪花环 + 5 款 3D 顶饰 + 漂浮爱心。
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { mainGroup, camera } from './scene.js';
import { Particle, particleSystem, registerInstancedMesh } from './particle.js';
import { createNeedles, updateNeedles, setNeedlesTheme } from './needles.js';
import { damp } from './utils.js';

let bodyCone = null;
let sprigs = [];

// 3 组彩球材质（随主题切色）
let ornamentMeshes = [];
let ornamentMats = {};
let ornamentTargetColors = {
    a: new THREE.Color(0xffd584),
    b: new THREE.Color(0xf4f8ff),
    c: new THREE.Color(0x82dcff),
};

// 树身暖灯串
let fairyLights = null;
let fairyUniforms = null;
const targetFairyA = new THREE.Color(0xffaa44);
const targetFairyB = new THREE.Color(0xffeec8);

// 宽幅螺旋光带组 + 波浪粉爱心花环组
let spiralGroup = null;
let spiralCoreMat = null;
let spiralSheathMat = null;
let spiralSparkUniforms = null;

let waveGroup = null;
let waveCoreMat = null;
let waveSheathMat = null;
let waveBeadsMat = null;
let waveSparkUniforms = null;

// 5 款专属 3D 顶饰
let topperRoot = null;
const toppers = {};
let activeTopperKey = 'hollow-star';

// 粉钻甜心专属漂浮 3D 小爱心
let floatingHeartsMesh = null;
let floatingHeartsMat = null;
const floatingHeartData = [];
const _dummy = new THREE.Object3D();

let currentTheme = null;
let time = 0;

function branchLayer(t) {
    const tierPhase = (t * 7) % 1;
    return 0.78 + 0.28 * Math.pow(1 - tierPhase, 0.72);
}

export function createTree() {
    createBodyCone();
    createNeedles();
    createOrnaments();
    createFairyLights();
    createRibbons();
    createToppers();
    createFloatingHearts();
}

/* ---------------- 树身实心内芯（仅实松主题显现） ---------------- */

function createBodyCone() {
    const h = CONFIG.particles.treeHeight;
    const R = CONFIG.particles.treeRadius;

    const coneH = h * 0.95;
    const geo = new THREE.ConeGeometry(R * 0.78, coneH, 64, 40, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const t = THREE.MathUtils.clamp((y + coneH * 0.5) / coneH, 0, 1);
        const tierPhase = (t * 7) % 1;
        const layer = 0.78 + 0.26 * Math.pow(1 - tierPhase, 0.72);
        pos.setX(i, pos.getX(i) * layer);
        pos.setZ(i, pos.getZ(i) * layer);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
        map: createNeutralFoliageTexture(),
        color: 0x0d3621,
        roughness: 0.92,
        metalness: 0.04,
        emissive: 0x05180d,
        emissiveIntensity: 0.45,
        transparent: false,
        side: THREE.FrontSide,
        depthWrite: true,
    });
    bodyCone = new THREE.Mesh(geo, mat);
    bodyCone.position.y = 0;
    bodyCone.renderOrder = -1;
    bodyCone.scale.setScalar(0.001);
    bodyCone.visible = false;
    mainGroup.add(bodyCone);
}

function createNeutralFoliageTexture() {
    const w = 512;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c2d0ca');
    g.addColorStop(0.35, '#8a9b94');
    g.addColorStop(0.72, '#4a5c54');
    g.addColorStop(1, '#26332d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 1; i <= 6; i++) {
        const y = (i / 7) * h;
        const band = ctx.createLinearGradient(0, y - 28, 0, y + 24);
        band.addColorStop(0, 'rgba(0,0,0,0)');
        band.addColorStop(0.5, 'rgba(0,0,0,0.58)');
        band.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = band;
        ctx.fillRect(0, y - 28, w, 52);
    }

    for (let i = 0; i < 3600; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 0.6 + Math.random() * 1.4;
        ctx.fillStyle = Math.random() < 0.6
            ? `rgba(0,0,0,${0.08 + Math.random() * 0.14})`
            : `rgba(255,255,255,${0.04 + Math.random() * 0.08})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/* ---------------- 主题联动 3D 彩球 ---------------- */

function createOrnaments() {
    const total = CONFIG.particles.ornamentCount;
    if (!total) return;

    const h = CONFIG.particles.treeHeight;
    const R = CONFIG.particles.treeRadius;
    const sphereGeo = new THREE.SphereGeometry(0.5, 16, 14);

    ornamentMats = {
        a: new THREE.MeshStandardMaterial({
            color: 0xffd584,
            metalness: 0.92,
            roughness: 0.14,
            emissive: 0x3b2204,
            emissiveIntensity: 0.45,
            envMapIntensity: 1.9,
        }),
        b: new THREE.MeshPhysicalMaterial({
            color: 0xf4f8ff,
            metalness: 0.14,
            roughness: 0.24,
            clearcoat: 0.85,
            clearcoatRoughness: 0.12,
            emissive: 0x1a2028,
            emissiveIntensity: 0.25,
        }),
        c: new THREE.MeshPhysicalMaterial({
            color: 0xa6262e,
            metalness: 0.28,
            roughness: 0.16,
            clearcoat: 0.95,
            clearcoatRoughness: 0.10,
            emissive: 0x260609,
            emissiveIntensity: 0.38,
        }),
    };

    const kinds = [
        { type: 'ORN_A', mat: ornamentMats.a, weight: 0.44, size: [0.24, 0.44] },
        { type: 'ORN_B', mat: ornamentMats.b, weight: 0.30, size: [0.20, 0.36] },
        { type: 'ORN_C', mat: ornamentMats.c, weight: 0.26, size: [0.22, 0.40] },
    ];

    const counts = new Array(kinds.length).fill(0);
    for (let i = 0; i < total; i++) {
        let r = Math.random();
        let k = 0;
        while (k < kinds.length - 1 && (r -= kinds[k].weight) >= 0) k++;
        counts[k]++;
    }

    kinds.forEach((kind, k) => {
        const n = counts[k];
        if (!n) return;
        const instanced = new THREE.InstancedMesh(sphereGeo, kind.mat, n);
        instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        instanced.frustumCulled = false;
        mainGroup.add(instanced);
        registerInstancedMesh(instanced);
        ornamentMeshes.push(instanced);

        for (let i = 0; i < n; i++) {
            const holder = new THREE.Object3D();
            const s = THREE.MathUtils.lerp(kind.size[0], kind.size[1], Math.random());
            holder.scale.setScalar(s);
            const p = new Particle(holder, kind.type, false, { mesh: instanced, index: i });

            const t = 0.05 + (1 - Math.pow(Math.random(), 0.58)) * 0.87;
            const layer = branchLayer(t);
            const rMax = R * Math.pow(Math.max(0, 1 - t), 0.92) * layer;
            const angle = t * Math.PI * 2 * 5.5 + (Math.random() - 0.5) * 0.85;
            const r = rMax * (0.86 + Math.random() * 0.14);
            p.posTree.set(
                Math.cos(angle) * r,
                -h / 2 + t * h + (Math.random() - 0.5) * 0.35,
                Math.sin(angle) * r
            );
            p.mesh.position.copy(p.posTree);
            particleSystem.push(p);
        }
    });
}

/* ---------------- 暖灯串（带 4 芒星闪光） ---------------- */

function createFairyLights() {
    const count = CONFIG.particles.lightCount || 0;
    if (!count) return;

    const h = CONFIG.particles.treeHeight;
    const R = CONFIG.particles.treeRadius;

    const positions = new Float32Array(count * 3);
    const mixFactors = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const t = 0.04 + Math.random() * 0.92;
        const angle = t * Math.PI * 2 * 5.2 + (Math.random() - 0.5) * 0.65;
        const rMax = R * Math.pow(1 - t, 0.92) * branchLayer(t);
        const r = rMax * (0.94 + Math.random() * 0.08);
        positions[i * 3] = Math.cos(angle) * r;
        positions[i * 3 + 1] = -h / 2 + t * h + (Math.random() - 0.5) * 0.25;
        positions[i * 3 + 2] = Math.sin(angle) * r;

        mixFactors[i] = Math.random();
        sizes[i] = 0.95 + Math.pow(Math.random(), 1.45) * 1.65;
        phases[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aMix', new THREE.BufferAttribute(mixFactors, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    fairyUniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorA: { value: targetFairyA.clone().convertLinearToSRGB() },
        uColorB: { value: targetFairyB.clone().convertLinearToSRGB() },
    };

    const material = new THREE.ShaderMaterial({
        uniforms: fairyUniforms,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            uniform float uTime;
            uniform vec3 uColorA;
            uniform vec3 uColorB;
            attribute float aMix;
            attribute float aSize;
            attribute float aPhase;
            varying vec3 vColor;
            varying float vTwinkle;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                float tw = 0.5 + 0.5 * sin(uTime * 2.2 + aPhase * 6.2831);
                vTwinkle = 0.58 + 0.65 * tw;
                gl_PointSize = aSize * (240.0 / max(-mv.z, 1.0)) * (0.82 + 0.34 * tw);
                gl_Position = projectionMatrix * mv;
                vColor = mix(uColorA, uColorB, aMix);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float uOpacity;
            varying vec3 vColor;
            varying float vTwinkle;
            void main() {
                vec2 uv = gl_PointCoord - 0.5;
                float d = length(uv);
                if (d > 0.5) discard;
                float halo = pow(smoothstep(0.5, 0.0, d), 2.1);
                float core = exp(-d * 10.5);
                float star = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.0)
                           + exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.0);
                float alpha = clamp(halo * 0.65 + core * 0.8 + star * 0.45, 0.0, 1.0);
                gl_FragColor = vec4(vColor * vTwinkle * (0.78 + core * 0.5), alpha * uOpacity);
            }
        `,
    });

    fairyLights = new THREE.Points(geometry, material);
    fairyLights.renderOrder = 1;
    fairyLights.frustumCulled = false;
    mainGroup.add(fairyLights);
}

/* ---------------- 宽幅多层体积螺旋光带 + 波浪爱心花环 ---------------- */

function createRibbonParticles(curve, count, uniformObj) {
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const stars = new Float32Array(count);
    const tmp = new THREE.Vector3();

    for (let i = 0; i < count; i++) {
        const u = Math.random();
        curve.getPointAt(u, tmp);
        const spread = 0.42 * (1 - u * 0.35);
        pos[i * 3] = tmp.x + (Math.random() - 0.5) * spread;
        pos[i * 3 + 1] = tmp.y + (Math.random() - 0.5) * spread * 0.85;
        pos[i * 3 + 2] = tmp.z + (Math.random() - 0.5) * spread;
        const isStar = Math.random() < 0.28 ? 1.0 : 0.0;
        stars[i] = isStar;
        sizes[i] = isStar ? (1.35 + Math.random() * 1.4) : (0.55 + Math.random() * 1.15);
        phases[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aStar', new THREE.BufferAttribute(stars, 1));

    const mat = new THREE.ShaderMaterial({
        uniforms: uniformObj,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            uniform float uTime;
            attribute float aSize;
            attribute float aPhase;
            attribute float aStar;
            varying float vAlpha;
            varying float vStar;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                float pulse = 0.52 + 0.48 * sin(uTime * 2.2 + aPhase * 6.2831);
                vAlpha = pulse;
                vStar = aStar;
                gl_PointSize = aSize * (225.0 / max(-mv.z, 1.0)) * (0.8 + 0.3 * pulse);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float uOpacity;
            uniform vec3 uColor;
            varying float vAlpha;
            varying float vStar;
            void main() {
                vec2 uv = gl_PointCoord - 0.5;
                float d = length(uv);
                if (d > 0.5) discard;
                float orb = pow(smoothstep(0.5, 0.0, d), 1.8);
                float ray = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 5.0)
                          + exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 5.0);
                float a = mix(orb, clamp(ray * 0.75 + exp(-d * 10.0) * 0.65, 0.0, 1.0), vStar);
                vec3 col = mix(uColor, vec3(1.0), vStar * 0.4);
                gl_FragColor = vec4(col, a * vAlpha * uOpacity);
            }
        `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = 2;
    pts.frustumCulled = false;
    return pts;
}

function createRibbons() {
    const h = CONFIG.particles.treeHeight;
    const R = CONFIG.particles.treeRadius;

    // 1. 宽幅螺旋星带（鎏金星河 / 冰蓝霜松 / 经典雪夜 / 飘雪烟花）
    spiralGroup = new THREE.Group();
    const sPts = [];
    const sSteps = 220;
    const turns = 4.6;
    for (let i = 0; i <= sSteps; i++) {
        const t = i / sSteps;
        const r = R * Math.pow(1 - t, 0.92) * branchLayer(t) * 1.045;
        const angle = t * Math.PI * 2 * turns;
        sPts.push(new THREE.Vector3(Math.cos(angle) * r, -h / 2 + t * h, Math.sin(angle) * r));
    }
    const sCurve = new THREE.CatmullRomCurve3(sPts);

    spiralCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfff8e8,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    const coreMesh = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 260, 0.045, 8, false), spiralCoreMat);
    coreMesh.renderOrder = 2;
    spiralGroup.add(coreMesh);

    spiralSheathMat = new THREE.MeshBasicMaterial({
        color: 0xffe5a3,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    const sheathMesh = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 260, 0.19, 8, false), spiralSheathMat);
    sheathMesh.renderOrder = 1;
    spiralGroup.add(sheathMesh);

    spiralSparkUniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 0.92 },
        uColor: { value: new THREE.Color(0xffe5a3).convertLinearToSRGB() },
    };
    spiralGroup.add(createRibbonParticles(sCurve, 1300, spiralSparkUniforms));
    mainGroup.add(spiralGroup);

    // 2. 波浪花环（粉钻甜心专属）
    waveGroup = new THREE.Group();
    const wPts = [];
    const wSteps = 260;
    const wTurns = 5.0;
    for (let i = 0; i <= wSteps; i++) {
        const t = i / wSteps;
        const angle = t * Math.PI * 2 * wTurns;
        const r = R * Math.pow(1 - t, 0.92) * branchLayer(t) * 1.04;
        const wave = Math.sin(angle * 3.5) * 0.48 * (1 - t * 0.55);
        wPts.push(new THREE.Vector3(Math.cos(angle) * r, -h / 2 + t * h + wave, Math.sin(angle) * r));
    }
    const wCurve = new THREE.CatmullRomCurve3(wPts);

    waveCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfff0f6,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    waveGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 260, 0.036, 8, false), waveCoreMat));

    waveSheathMat = new THREE.MeshBasicMaterial({
        color: 0xffb4d8,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    waveGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 260, 0.14, 8, false), waveSheathMat));

    // 花环上的发光粉珠节点
    const beadCount = 58;
    const beadGeo = new THREE.SphereGeometry(0.11, 10, 10);
    waveBeadsMat = new THREE.MeshBasicMaterial({
        color: 0xffd0e6,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
    });
    const beads = new THREE.InstancedMesh(beadGeo, waveBeadsMat, beadCount);
    const tmp = new THREE.Vector3();
    for (let i = 0; i < beadCount; i++) {
        wCurve.getPointAt(i / beadCount, tmp);
        _dummy.position.copy(tmp);
        _dummy.scale.setScalar(0.8 + Math.sin(i * 1.7) * 0.3);
        _dummy.updateMatrix();
        beads.setMatrixAt(i, _dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    waveGroup.add(beads);

    waveSparkUniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0xffb4d8).convertLinearToSRGB() },
    };
    waveGroup.add(createRibbonParticles(wCurve, 800, waveSparkUniforms));
    waveGroup.visible = false;
    mainGroup.add(waveGroup);
}

/* ---------------- 5 款专属 3D 顶饰 ---------------- */

function makeStarShape(outer, inner, points = 5) {
    const shape = new THREE.Shape();
    for (let i = 0; i < points * 2; i++) {
        const angle = (i * Math.PI) / points + Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
}

function makeHeartShape(scale = 1) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.95 * scale);
    s.bezierCurveTo(1.25 * scale, -0.15 * scale, 1.35 * scale, 0.95 * scale, 0.58 * scale, 1.05 * scale);
    s.bezierCurveTo(0.20 * scale, 1.10 * scale, 0.02 * scale, 0.80 * scale, 0, 0.62 * scale);
    s.bezierCurveTo(-0.02 * scale, 0.80 * scale, -0.20 * scale, 1.10 * scale, -0.58 * scale, 1.05 * scale);
    s.bezierCurveTo(-1.35 * scale, 0.95 * scale, -1.25 * scale, -0.15 * scale, 0, -0.95 * scale);
    return s;
}

function makeCrescentGeometry() {
    const shape = new THREE.Shape();
    const R = 1.08;
    const r = 0.90;
    const offset = 0.44;
    // 用解析两圆交点精确绘制厚实弯月
    const a1 = Math.acos((offset * offset + R * R - r * r) / (2 * offset * R));
    const a2 = Math.acos((offset * offset + r * r - R * R) / (2 * offset * r));
    shape.absarc(0, 0, R, a1, Math.PI * 2 - a1, false);
    shape.absarc(offset, 0, r, Math.PI + a2, Math.PI - a2, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.08,
        bevelSegments: 4,
    });
    geo.center();
    return geo;
}

function createFlareTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;

    const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
    glow.addColorStop(0, 'rgba(255,252,242,0.92)');
    glow.addColorStop(0.24, 'rgba(255,230,180,0.45)');
    glow.addColorStop(0.58, 'rgba(255,210,140,0.12)');
    glow.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function createToppers() {
    const h = CONFIG.particles.treeHeight;
    const flareTex = createFlareTexture();
    topperRoot = new THREE.Group();
    mainGroup.add(topperRoot);

    const buildGlow = (scale = 4.0) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
            map: flareTex,
            color: 0xffe2a8,
            transparent: true,
            opacity: 0.46,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: false,
            toneMapped: false,
        }));
        sp.scale.set(scale, scale, 1);
        return sp;
    };

    // 1. 立体镂空发光金星（鎏金星河）
    {
        const g = new THREE.Group();
        g.position.set(0, h / 2 + 0.78, 0);
        const outer = makeStarShape(1.48, 0.60, 5);
        const hole = new THREE.Path();
        for (let i = 0; i < 10; i++) {
            const angle = (i * Math.PI) / 5 + Math.PI / 2;
            const r = i % 2 === 0 ? 0.92 : 0.38;
            const x = Math.cos(angle) * r;
            const y = Math.sin(angle) * r;
            if (i === 0) hole.moveTo(x, y);
            else hole.lineTo(x, y);
        }
        hole.closePath();
        outer.holes.push(hole);

        const geo = new THREE.ExtrudeGeometry(outer, {
            depth: 0.20,
            bevelEnabled: true,
            bevelThickness: 0.10,
            bevelSize: 0.06,
            bevelSegments: 3,
        });
        geo.center();
        const mat = new THREE.MeshStandardMaterial({
            color: 0xffdf94,
            metalness: 0.85,
            roughness: 0.14,
            emissive: 0xd49630,
            emissiveIntensity: 0.85,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const glow = buildGlow(4.6);
        g.add(mesh, glow);
        topperRoot.add(g);
        toppers['hollow-star'] = { group: g, spinNodes: [mesh], mats: [mat], glow, scale: 1 };
    }

    // 2. 多芒水晶星顶星（冰蓝霜松 & 飘雪烟花）
    {
        const g = new THREE.Group();
        g.position.set(0, h / 2 + 0.82, 0);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xdcf4ff,
            metalness: 0.82,
            roughness: 0.12,
            emissive: 0x5ab8eb,
            emissiveIntensity: 0.85,
        });
        const mainStar = new THREE.Mesh(
            new THREE.ExtrudeGeometry(makeStarShape(1.52, 0.34, 4), {
                depth: 0.20, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 3,
            }).center(),
            mat
        );
        const subStar = new THREE.Mesh(
            new THREE.ExtrudeGeometry(makeStarShape(0.95, 0.24, 4), {
                depth: 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.04, bevelSegments: 2,
            }).center(),
            mat
        );
        subStar.rotation.z = Math.PI / 4;
        const spinWrap = new THREE.Group();
        spinWrap.add(mainStar, subStar);
        const glow = buildGlow(5.0);
        g.add(spinWrap, glow);
        g.visible = false;
        g.scale.setScalar(0.001);
        topperRoot.add(g);
        toppers['crystal-star'] = { group: g, spinNodes: [spinWrap], mats: [mat], glow, scale: 0.001 };
    }

    // 3. 立体实心倒角金星 + 古铜底座（经典雪夜）
    {
        const g = new THREE.Group();
        g.position.set(0, h / 2 + 0.78, 0);
        const collarMat = new THREE.MeshStandardMaterial({
            color: 0xd9af5b, metalness: 0.85, roughness: 0.25, emissive: 0x4a2c08, emissiveIntensity: 0.5,
        });
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.24, 0.82, 16), collarMat);
        collar.position.set(0, -0.62, 0);

        const starMat = new THREE.MeshStandardMaterial({
            color: 0xffe4a0, metalness: 0.88, roughness: 0.16, emissive: 0x7c4c12, emissiveIntensity: 0.85,
        });
        const mesh = new THREE.Mesh(
            new THREE.ExtrudeGeometry(makeStarShape(1.35, 0.54, 5), {
                depth: 0.26, bevelEnabled: true, bevelThickness: 0.20, bevelSize: 0.11, bevelSegments: 4,
            }).center(),
            starMat
        );
        const glow = buildGlow(4.0);
        g.add(collar, mesh, glow);
        g.visible = false;
        g.scale.setScalar(0.001);
        topperRoot.add(g);
        toppers['solid-star'] = { group: g, spinNodes: [mesh], mats: [starMat], glow, scale: 0.001 };
    }

    // 4. 3D 立体发光爱心（粉钻甜心）
    {
        const g = new THREE.Group();
        g.position.set(0, h / 2 + 0.80, 0);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xffb8d9,
            metalness: 0.45,
            roughness: 0.18,
            emissive: 0xee3b86,
            emissiveIntensity: 0.90,
        });
        const mesh = new THREE.Mesh(
            new THREE.ExtrudeGeometry(makeHeartShape(1.06), {
                depth: 0.26, bevelEnabled: true, bevelThickness: 0.20, bevelSize: 0.12, bevelSegments: 5,
            }).center(),
            mat
        );
        const glow = buildGlow(4.6);
        g.add(mesh, glow);
        g.visible = false;
        g.scale.setScalar(0.001);
        topperRoot.add(g);
        toppers['heart'] = { group: g, spinNodes: [mesh], mats: [mat], glow, scale: 0.001 };
    }

    // 5. 双星幻境：左 3D 弯月 + 右 3D 爱心
    {
        const g = new THREE.Group();
        const moonMat = new THREE.MeshStandardMaterial({
            color: 0xdcf4ff, metalness: 0.55, roughness: 0.18, emissive: 0x4ca8f5, emissiveIntensity: 0.92,
        });
        const moon = new THREE.Mesh(makeCrescentGeometry(), moonMat);
        moon.position.set(-8.6, 10.7, 0);
        moon.rotation.z = -0.25;
        const moonGlow = buildGlow(4.2);
        moonGlow.position.copy(moon.position);

        const heartMat = new THREE.MeshStandardMaterial({
            color: 0xffc6e0, metalness: 0.45, roughness: 0.18, emissive: 0xf04892, emissiveIntensity: 0.92,
        });
        const heart = new THREE.Mesh(
            new THREE.ExtrudeGeometry(makeHeartShape(0.92), {
                depth: 0.22, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.10, bevelSegments: 5,
            }).center(),
            heartMat
        );
        heart.position.set(8.6, 10.7, 0);
        const heartGlow = buildGlow(4.2);
        heartGlow.position.copy(heart.position);

        g.add(moon, moonGlow, heart, heartGlow);
        g.visible = false;
        g.scale.setScalar(0.001);
        topperRoot.add(g);
        toppers['twin-moon-heart'] = {
            group: g,
            spinNodes: [moon, heart],
            mats: [moonMat, heartMat],
            twinGlows: [moonGlow, heartGlow],
            scale: 0.001,
        };
    }
}

/* ---------------- 粉钻甜心专属漂浮 3D 爱心 ---------------- */

function createFloatingHearts() {
    const count = 24;
    const geo = new THREE.ExtrudeGeometry(makeHeartShape(0.24), {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.025,
        bevelSegments: 2,
    });
    geo.center();

    floatingHeartsMat = new THREE.MeshBasicMaterial({
        color: 0xff94c4,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });

    floatingHeartsMesh = new THREE.InstancedMesh(geo, floatingHeartsMat, count);
    floatingHeartsMesh.frustumCulled = false;
    floatingHeartsMesh.visible = false;
    mainGroup.add(floatingHeartsMesh);

    for (let i = 0; i < count; i++) {
        floatingHeartData.push({
            angle: Math.random() * Math.PI * 2,
            radius: 6.5 + Math.random() * 11,
            y: -11 + Math.random() * 23,
            speed: 0.65 + Math.random() * 0.9,
            rotSpeed: (Math.random() - 0.5) * 1.4,
            scale: 0.65 + Math.random() * 0.85,
            phase: Math.random() * Math.PI * 2,
        });
    }
}

/* ---------------- 主题切换入口 ---------------- */

export function setTreeTheme(theme, palette) {
    currentTheme = theme;
    activeTopperKey = theme.topperType || 'hollow-star';

    setNeedlesTheme(theme, palette);

    // 同步实松内芯色
    if (bodyCone) {
        bodyCone.material.color.set(palette.primary).lerp(new THREE.Color(0xffffff), 0.14);
        bodyCone.material.emissive.set(palette.primary).multiplyScalar(0.55);
    }

    // 同步 3D 彩球配色
    if (theme.ornamentTheme === 'ice') {
        ornamentTargetColors.a.set(0xffd584);
        ornamentTargetColors.b.set(0xf4f8ff);
        ornamentTargetColors.c.set(palette.accent);
    } else if (theme.ornamentTheme === 'frost') {
        ornamentTargetColors.a.set(palette.accent);
        ornamentTargetColors.b.set(0xeef5fc);
        ornamentTargetColors.c.set(0xffb454);
    } else {
        ornamentTargetColors.a.set(0xffd584);
        ornamentTargetColors.b.set(0xf4ead8);
        ornamentTargetColors.c.set(0xb8242e);
    }

    // 同步暖灯串
    targetFairyA.set(palette.accent);
    targetFairyB.set(palette.secondary);

    // 同步螺旋光带 & 波浪花环色彩
    if (spiralSheathMat) spiralSheathMat.color.set(palette.ribbon);
    if (spiralSparkUniforms) spiralSparkUniforms.uColor.value.set(palette.ribbon).convertLinearToSRGB();
    if (waveSheathMat) waveSheathMat.color.set(palette.ribbon);
    if (waveBeadsMat) waveBeadsMat.color.set(palette.secondary);
    if (waveSparkUniforms) waveSparkUniforms.uColor.value.set(palette.ribbon).convertLinearToSRGB();

    // 同步漂浮爱心色彩
    if (floatingHeartsMat) floatingHeartsMat.color.set(palette.accent);

    // 同步顶饰色光
    for (const [key, item] of Object.entries(toppers)) {
        if (key === 'twin-moon-heart') {
            item.mats[0].color.set(palette.primary).lerp(new THREE.Color(0xffffff), 0.35);
            item.mats[0].emissive.set(palette.primary);
            item.mats[1].color.set(palette.secondary).lerp(new THREE.Color(0xffffff), 0.35);
            item.mats[1].emissive.set(palette.secondary);
            item.twinGlows[0].material.color.set(palette.primary);
            item.twinGlows[1].material.color.set(palette.secondary);
        } else {
            item.mats[0].color.set(palette.accent).lerp(new THREE.Color(0xffffff), 0.32);
            item.mats[0].emissive.set(palette.accent);
            if (item.glow) item.glow.material.color.set(palette.glow);
        }
    }
}

/* ---------------- 每帧更新 ---------------- */

export function updateTree(dt, mode) {
    time += dt;
    updateNeedles(dt, mode);

    const isTree = mode === 'TREE';
    const treeAmount = isTree ? 1 : 0;

    // 1. 实心内芯
    if (bodyCone) {
        const showCone = isTree && currentTheme?.showBodyCone;
        const targetS = showCone ? 1 : 0.001;
        const s = bodyCone.scale.x + (targetS - bodyCone.scale.x) * damp(5.0, dt);
        bodyCone.scale.setScalar(s);
        bodyCone.visible = s > 0.02;
    }

    // 2. 彩球显示与变色
    const showOrnaments = isTree && currentTheme?.showOrnaments;
    if (ornamentMeshes.length) {
        for (const m of ornamentMeshes) m.visible = !!showOrnaments;
    }
    if (ornamentMats.a) {
        const k = damp(5.5, dt);
        ornamentMats.a.color.lerp(ornamentTargetColors.a, k);
        ornamentMats.b.color.lerp(ornamentTargetColors.b, k);
        ornamentMats.c.color.lerp(ornamentTargetColors.c, k);
    }

    // 3. 树身暖灯串
    if (fairyUniforms) {
        fairyUniforms.uTime.value = time;
        const wantFairy = isTree && currentTheme?.treeMode !== 'twin' ? 0.92 : 0;
        fairyUniforms.uOpacity.value += (wantFairy - fairyUniforms.uOpacity.value) * damp(4.5, dt);
        fairyUniforms.uColorA.value.lerp(targetFairyA.clone().convertLinearToSRGB(), damp(5.5, dt));
        fairyUniforms.uColorB.value.lerp(targetFairyB.clone().convertLinearToSRGB(), damp(5.5, dt));
        if (fairyLights) fairyLights.visible = fairyUniforms.uOpacity.value > 0.01;
    }

    // 4. 宽幅螺旋光带 vs 波浪花环
    const rStyle = currentTheme?.ribbonStyle || 'gold-wide';
    const wantSpiral = isTree && (rStyle === 'gold-wide' || rStyle === 'ice-wide' || rStyle === 'warm-garland');
    const wantWave = isTree && rStyle === 'pink-wave';

    if (spiralGroup) {
        const sTarget = wantSpiral ? 1 : 0;
        spiralCoreMat.opacity += (sTarget * 0.72 - spiralCoreMat.opacity) * damp(5.0, dt);
        spiralSheathMat.opacity += (sTarget * 0.28 - spiralSheathMat.opacity) * damp(5.0, dt);
        spiralSparkUniforms.uTime.value = time;
        spiralSparkUniforms.uOpacity.value += (sTarget * 0.92 - spiralSparkUniforms.uOpacity.value) * damp(5.0, dt);
        spiralGroup.visible = spiralCoreMat.opacity > 0.01;
    }

    if (waveGroup) {
        const wTarget = wantWave ? 1 : 0;
        waveCoreMat.opacity += (wTarget * 0.65 - waveCoreMat.opacity) * damp(5.0, dt);
        waveSheathMat.opacity += (wTarget * 0.24 - waveSheathMat.opacity) * damp(5.0, dt);
        waveBeadsMat.opacity += (wTarget * 0.90 - waveBeadsMat.opacity) * damp(5.0, dt);
        waveSparkUniforms.uTime.value = time;
        waveSparkUniforms.uOpacity.value += (wTarget * 0.90 - waveSparkUniforms.uOpacity.value) * damp(5.0, dt);
        waveGroup.visible = waveCoreMat.opacity > 0.01;
    }

    // 5. 5 款专属 3D 顶饰交叉缩放与旋转
    for (const [key, item] of Object.entries(toppers)) {
        const active = isTree && key === activeTopperKey;
        const targetScale = active ? (1 + Math.sin(time * 2.1) * 0.035) : 0.001;
        item.scale += (targetScale - item.scale) * damp(6.5, dt);
        item.group.scale.setScalar(item.scale);
        item.group.visible = item.scale > 0.02;

        if (item.group.visible) {
            // 让顶饰永远微带 3D 摆动面向镜头，绝不转到薄片侧边
            const camLocalX = camera.position.x;
            const camLocalZ = camera.position.z;
            const camYaw = Math.atan2(camLocalX, camLocalZ) - mainGroup.rotation.y;
            const gentleSway = Math.sin(time * 1.15) * 0.24;
            for (let si = 0; si < item.spinNodes.length; si++) {
                item.spinNodes[si].rotation.y = camYaw + gentleSway * (si % 2 === 0 ? 1 : -1);
            }
            const pulse = 1 + Math.sin(time * 1.8) * 0.07;
            if (item.glow) {
                item.glow.scale.setScalar(4.4 * pulse);
                item.glow.material.opacity = 0.42 * Math.min(1, item.scale);
            }
            if (item.twinGlows) {
                for (const tg of item.twinGlows) tg.scale.setScalar(4.0 * pulse);
            }
        }
    }

    // 6. 粉钻甜心漂浮 3D 爱心
    if (floatingHeartsMesh && floatingHeartsMat) {
        const wantHearts = isTree && currentTheme?.showFloatingHearts;
        floatingHeartsMat.opacity += ((wantHearts ? 0.56 : 0) - floatingHeartsMat.opacity) * damp(4.0, dt);
        floatingHeartsMesh.visible = floatingHeartsMat.opacity > 0.01;
        if (floatingHeartsMesh.visible) {
            for (let i = 0; i < floatingHeartData.length; i++) {
                const d = floatingHeartData[i];
                d.y += d.speed * dt;
                if (d.y > 13.5) d.y = -11.5;
                const a = d.angle + Math.sin(time * 0.4 + d.phase) * 0.15;
                _dummy.position.set(Math.cos(a) * d.radius, d.y, Math.sin(a) * d.radius);
                _dummy.rotation.set(0, time * d.rotSpeed + d.phase, Math.sin(time + d.phase) * 0.12);
                _dummy.scale.setScalar(d.scale);
                _dummy.updateMatrix();
                floatingHeartsMesh.setMatrixAt(i, _dummy.matrix);
            }
            floatingHeartsMesh.instanceMatrix.needsUpdate = true;
        }
    }
}
