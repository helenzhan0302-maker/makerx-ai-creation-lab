/**
 * 场景世界：24 档主题动态极夜星空 + 3 套切换地景（星河水波光环 / 3D雪山暖灯木屋山谷 / 双星粒子星原）+ 礼物盒。
 */
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { scene } from './scene.js';
import { damp } from './utils.js';

let skyDome = null;
let skyUniforms = null;

// 地景 A：星河水波光环（鎏金星河 / 冰蓝霜松 / 粉钻甜心）
let ringsGroup = null;
let ringMeshes = [];
let poolGlowMat = null;

// 地景 B：3D 雪山 + 暖灯小木屋 + 雪松林（经典雪夜 / 飘雪烟花）
let valleyGroup = null;
let smokePuffs = null;
let smokeData = [];

// 地景 C：双星粒子星原（双星幻境）
let starFieldPoints = null;
let starFieldUniforms = null;
const targetFieldA = new THREE.Color(0x70c2ff);
const targetFieldB = new THREE.Color(0xff78b4);

// 树底礼盒堆
let staticGiftsGroup = null;
let giftMaterials = [];

let activeGroundStyle = 'rings';
let time = 0;

const targetSkyBottom = new THREE.Color(0x060402);
const targetSkyTop = new THREE.Color(0x1a1106);
const targetStarTint = new THREE.Color(0xffd278);
const targetRingColor = new THREE.Color(0xffe6a6);

export function createEnvironment() {
    createNightSky();
    createRingsGround();
    createSnowValley();
    createStarFieldGround();
    createStaticGifts();
}

/* ---------------- 动态极夜星空 ---------------- */

function createNightSky() {
    const geometry = new THREE.PlaneGeometry(340, 220);
    skyUniforms = {
        uTime: { value: 0 },
        uSkyBottom: { value: targetSkyBottom.clone().convertLinearToSRGB() },
        uSkyTop: { value: targetSkyTop.clone().convertLinearToSRGB() },
        uStarTint: { value: targetStarTint.clone().convertLinearToSRGB() },
    };

    const material = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        transparent: false,
        depthWrite: false,
        fog: false,
        vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float uTime;
            uniform vec3 uSkyBottom;
            uniform vec3 uSkyTop;
            uniform vec3 uStarTint;
            varying vec2 vUv;

            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }

            void main() {
                vec2 uv = vUv;
                vec3 col = mix(uSkyBottom, uSkyTop, smoothstep(0.08, 0.92, uv.y));

                // 主星点层：圆润柔光星星
                vec2 grid = uv * vec2(132.0, 78.0);
                vec2 id = floor(grid);
                vec2 gv = fract(grid) - 0.5;
                float rnd = hash(id);
                if (rnd > 0.964) {
                    vec2 off = vec2(hash(id + 13.7), hash(id + 57.3)) - 0.5;
                    vec2 p = gv - off * 0.56;
                    float dist = length(p);
                    float rad = mix(0.08, 0.22, hash(id + 91.1));
                    float star = pow(smoothstep(rad, 0.0, dist), 1.6);
                    float twinkle = 0.62 + 0.38 * sin(uTime * (1.1 + rnd * 1.8) + rnd * 40.0);
                    float heightMask = smoothstep(0.10, 0.45, uv.y);
                    vec3 starCol = mix(vec3(0.84, 0.90, 1.0), uStarTint, hash(id + 3.1) * 0.55);
                    col += starCol * star * twinkle * heightMask * mix(0.30, 0.95, hash(id + 7.7));
                }

                // 稀疏四芒亮星层 ✦
                vec2 sGrid = uv * vec2(26.0, 15.0);
                vec2 sId = floor(sGrid);
                vec2 sGv = fract(sGrid) - 0.5;
                float sRnd = hash(sId + 211.0);
                if (sRnd > 0.962) {
                    vec2 off = (vec2(hash(sId + 5.1), hash(sId + 19.3)) - 0.5) * 0.42;
                    vec2 p = sGv - off;
                    float crossStar = exp(-abs(p.x) * 32.0) * exp(-abs(p.y) * 6.0)
                                    + exp(-abs(p.y) * 32.0) * exp(-abs(p.x) * 6.0);
                    float core = exp(-length(p) * 14.0);
                    float tw = 0.55 + 0.45 * sin(uTime * 1.8 + sRnd * 30.0);
                    float mask = smoothstep(0.22, 0.55, uv.y);
                    col += mix(vec3(1.0), uStarTint, 0.45) * (crossStar * 0.65 + core * 0.55) * tw * mask;
                }

                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });

    skyDome = new THREE.Mesh(geometry, material);
    skyDome.position.set(0, 12, -88);
    skyDome.frustumCulled = false;
    scene.add(skyDome);
}

/* ---------------- 地景 A：星河水波光环 ---------------- */

function createRingsGround() {
    const h = CONFIG.particles.treeHeight;
    ringsGroup = new THREE.Group();
    ringsGroup.position.y = -h / 2 - 0.88;

    // 中心柔光倒影盘
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    poolGlowMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(c),
        color: 0xffe6a6,
        transparent: true,
        opacity: 0.40,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(15, 64), poolGlowMat);
    pool.rotation.x = -Math.PI / 2;
    ringsGroup.add(pool);

    // 3 圈同心星河涟漪环
    const radii = [7.6, 10.2, 13.0];
    ringMeshes = radii.map((r, idx) => {
        const mat = new THREE.MeshBasicMaterial({
            color: 0xffe6a6,
            transparent: true,
            opacity: 0.28 - idx * 0.07,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.08, 96), mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.02;
        ring.userData = { baseOpacity: 0.28 - idx * 0.07, phase: idx * 1.4 };
        ringsGroup.add(ring);
        return ring;
    });

    scene.add(ringsGroup);
}

/* ---------------- 地景 B：3D 雪山 + 暖灯小木屋 + 雪松林 ---------------- */

function makeSnowyPine(height, radius) {
    const g = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x071d18, roughness: 0.94, metalness: 0.0 });
    const frostMat = new THREE.MeshStandardMaterial({ color: 0x6e90b4, roughness: 0.88, emissive: 0x0a182b, emissiveIntensity: 0.3 });

    for (let i = 0; i < 4; i++) {
        const s = 1 - i * 0.20;
        const y = i * height * 0.21 + height * 0.16;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * s, height * 0.36, 10), darkMat);
        cone.position.y = y;
        g.add(cone);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * s * 0.92, height * 0.14, 10), frostMat);
        cap.position.y = y + height * 0.11;
        g.add(cap);
    }
    return g;
}

function makeCozyCabin(scale = 1) {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x2f1c11, roughness: 0.88, emissive: 0x100703, emissiveIntensity: 0.32 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xadc6e4, roughness: 0.82, emissive: 0x16263d, emissiveIntensity: 0.38 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x4c2d1a, roughness: 0.85 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffc668, toneMapped: false });

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 2.6), wallMat);
    body.position.y = 1.0;
    g.add(body);

    // 尖顶与屋檐雪顶
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.55, 4), roofMat);
    roof.position.y = 2.75;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 2.8), trimMat);
    beam.position.y = 1.98;
    g.add(beam);

    // 4 格暖黄发光木窗
    for (const wx of [-0.88, 0.88]) {
        for (const dx of [-0.14, 0.14]) {
            for (const dy of [-0.15, 0.15]) {
                const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.24), winMat);
                pane.position.set(wx + dx, 1.15 + dy, 1.32);
                g.add(pane);
            }
        }
    }

    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.94), new THREE.MeshBasicMaterial({ color: 0x4a2915 }));
    door.position.set(0, 0.48, 1.32);
    const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.28), winMat);
    doorGlow.position.set(0, 0.72, 1.33);
    g.add(door, doorGlow);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.42), new THREE.MeshStandardMaterial({ color: 0x443632, roughness: 0.9 }));
    chimney.position.set(0.88, 2.9, -0.35);
    g.add(chimney);

    const warmPool = new THREE.PointLight(0xffb558, 5.5, 16, 2);
    warmPool.position.set(0, 1.4, 2.2);
    g.add(warmPool);

    g.scale.setScalar(scale);
    return g;
}

function makeMountainRidge(width, maxHeight, points, color, emissive, zPos) {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    for (let i = 0; i <= points; i++) {
        const u = i / points;
        const x = -width / 2 + u * width;
        const wave = Math.sin(u * Math.PI * 3.2) * 0.35 + Math.cos(u * Math.PI * 7.5 + 1.2) * 0.22;
        const envelope = Math.sin(u * Math.PI);
        const y = Math.max(0.5, (0.42 + wave) * maxHeight * (0.45 + 0.55 * envelope));
        shape.lineTo(x, y);
    }
    shape.lineTo(width / 2, 0);
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.94,
        fog: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, -1.2, zPos);
    return mesh;
}

function createSnowValley() {
    const h = CONFIG.particles.treeHeight;
    valleyGroup = new THREE.Group();
    valleyGroup.position.y = -h / 2 - 0.9;

    // 无缝延展至天际的宽幅雪地（前亮后雾，彻底消除黑边断层）
    const snowC = document.createElement('canvas');
    snowC.width = 512;
    snowC.height = 512;
    const ctx = snowC.getContext('2d');
    const sg = ctx.createRadialGradient(256, 290, 0, 256, 256, 256);
    sg.addColorStop(0, 'rgba(180, 206, 238, 0.56)');
    sg.addColorStop(0.35, 'rgba(98, 132, 180, 0.34)');
    sg.addColorStop(0.75, 'rgba(32, 56, 98, 0.22)');
    sg.addColorStop(1, 'rgba(10, 22, 46, 0.08)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);

    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(130, 64),
        new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(snowC),
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            toneMapped: false,
        })
    );
    floor.rotation.x = -Math.PI / 2;
    valleyGroup.add(floor);

    // 远景双层绵延雪山山脊剪影（自然柔和山脉，取代生硬圆锥）
    valleyGroup.add(makeMountainRidge(190, 20, 28, 0x0a1832, 0x050e20, -68));
    valleyGroup.add(makeMountainRidge(170, 14, 24, 0x102446, 0x08152c, -52));

    // 远景雪松群
    const pineDefs = [
        [-25, -20, 6.2, 1.7], [-20, -26, 7.2, 1.9], [-30, -14, 6.8, 1.8],
        [-14, -32, 5.0, 1.4], [15, -30, 5.4, 1.5], [22, -22, 7.0, 1.8],
        [28, -15, 6.5, 1.7], [34, -24, 7.6, 2.0], [-35, -24, 7.8, 2.1],
    ];
    for (const [x, z, ph, pr] of pineDefs) {
        const pine = makeSnowyPine(ph, pr);
        pine.position.set(x, 0, z);
        valleyGroup.add(pine);
    }

    // 左右两座暖灯雪屋
    const leftCabin = makeCozyCabin(1.12);
    leftCabin.position.set(-14.5, 0, -12);
    leftCabin.rotation.y = 0.35;
    valleyGroup.add(leftCabin);

    const rightCabin = makeCozyCabin(0.74);
    rightCabin.position.set(16.4, 0, -19);
    rightCabin.rotation.y = -0.32;
    valleyGroup.add(rightCabin);

    // 左雪屋烟囱轻烟点
    const smokeCount = 16;
    const smokePos = new Float32Array(smokeCount * 3);
    smokeData = [];
    for (let i = 0; i < smokeCount; i++) {
        const phase = i / smokeCount;
        smokeData.push({ phase, drift: (Math.random() - 0.5) * 0.4 });
        smokePos[i * 3] = -13.6;
        smokePos[i * 3 + 1] = 3.7 + phase * 3.8;
        smokePos[i * 3 + 2] = -12.3;
    }
    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
    smokePuffs = new THREE.Points(
        smokeGeo,
        new THREE.PointsMaterial({
            color: 0xd8e4f4,
            size: 0.65,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
        })
    );
    valleyGroup.add(smokePuffs);

    valleyGroup.visible = false;
    scene.add(valleyGroup);
}

/* ---------------- 地景 C：双星粒子星原 ---------------- */

function createStarFieldGround() {
    const count = 1500;
    const h = CONFIG.particles.treeHeight;

    const pos = new Float32Array(count * 3);
    const sides = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * 52;
        const z = (Math.random() - 0.5) * 26;
        pos[i * 3] = x;
        pos[i * 3 + 1] = -h / 2 - 0.8 + Math.sin(x * 0.25) * 0.16;
        pos[i * 3 + 2] = z;

        sides[i] = THREE.MathUtils.clamp((x + 12) / 24, 0, 1);
        sizes[i] = 0.45 + Math.pow(Math.random(), 1.8) * 1.1;
        phases[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSide', new THREE.BufferAttribute(sides, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    starFieldUniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorA: { value: targetFieldA.clone().convertLinearToSRGB() },
        uColorB: { value: targetFieldB.clone().convertLinearToSRGB() },
    };

    const mat = new THREE.ShaderMaterial({
        uniforms: starFieldUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            uniform float uTime;
            uniform vec3 uColorA;
            uniform vec3 uColorB;
            attribute float aSide;
            attribute float aSize;
            attribute float aPhase;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                vec3 p = position;
                p.y += sin(uTime * 1.2 + aPhase * 6.2831) * 0.12;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_PointSize = aSize * (220.0 / max(-mv.z, 1.0));
                gl_Position = projectionMatrix * mv;
                vColor = mix(uColorA, uColorB, aSide);
                vAlpha = 0.35 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.9 + aPhase * 6.2831));
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float uOpacity;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - 0.5);
                if (d > 0.5) discard;
                float a = pow(smoothstep(0.5, 0.0, d), 1.7);
                gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
            }
        `,
    });

    starFieldPoints = new THREE.Points(geo, mat);
    starFieldPoints.visible = false;
    starFieldPoints.frustumCulled = false;
    scene.add(starFieldPoints);
}

/* ---------------- 树底静态礼盒 ---------------- */

function buildStaticBox(w, h, d, boxCol, ribCol, bowCol) {
    const g = new THREE.Group();
    const track = (m) => {
        m.transparent = true;
        giftMaterials.push(m);
        return m;
    };
    const bMat = track(new THREE.MeshStandardMaterial({ color: boxCol, metalness: 0.2, roughness: 0.42, emissive: 0x100806, emissiveIntensity: 0.35 }));
    const rMat = track(new THREE.MeshBasicMaterial({ color: ribCol, toneMapped: false }));
    const wMat = track(new THREE.MeshBasicMaterial({ color: bowCol, toneMapped: false }));

    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    box.position.y = h / 2;
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.04, 0.22), rMat);
    r1.position.y = h / 2;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, h + 0.04, d + 0.05), rMat);
    r2.position.y = h / 2;
    const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), wMat);
    bowL.scale.set(1.4, 0.55, 0.7);
    bowL.position.set(-0.34, h + 0.12, 0);
    bowL.rotation.z = 0.5;
    const bowR = bowL.clone();
    bowR.position.x = 0.34;
    bowR.rotation.z = -0.5;
    g.add(box, r1, r2, bowL, bowR);
    return g;
}

function createStaticGifts() {
    const h = CONFIG.particles.treeHeight;
    staticGiftsGroup = new THREE.Group();
    staticGiftsGroup.position.y = -h / 2 - 0.9;

    const mainGift = buildStaticBox(2.4, 1.8, 2.4, 0x6b1f2a, 0xffd584, 0xffe8b8);
    mainGift.position.set(0, 0, 4.4);
    mainGift.rotation.y = 0.35;

    const g1 = buildStaticBox(1.1, 0.8, 1.1, 0xe6d8bd, 0xa6262e, 0xc23a42);
    g1.position.set(-5.4, 0, 3.0);
    g1.rotation.y = 0.5;

    const g2 = buildStaticBox(1.3, 0.95, 1.3, 0x16442d, 0xffd584, 0xffe8b8);
    g2.position.set(5.0, 0, 2.2);
    g2.rotation.y = -0.35;

    const g3 = buildStaticBox(0.85, 0.65, 0.85, 0x7c2430, 0xffe2a8, 0xfff0cc);
    g3.position.set(2.9, 0, 5.4);
    g3.rotation.y = 0.2;

    staticGiftsGroup.add(mainGift, g1, g2, g3);
    scene.add(staticGiftsGroup);
}

/* ---------------- 主题切换与帧更新 ---------------- */

export function setEnvironmentTheme(theme, palette) {
    if (!theme || !palette) return;
    activeGroundStyle = theme.groundStyle || 'rings';

    targetSkyBottom.set(palette.skyBottom).convertLinearToSRGB();
    targetSkyTop.set(palette.skyTop).convertLinearToSRGB();
    targetStarTint.set(palette.glow).convertLinearToSRGB();
    targetRingColor.set(palette.ribbon);

    targetFieldA.set(palette.primary).convertLinearToSRGB();
    targetFieldB.set(palette.secondary).convertLinearToSRGB();
}

export function updateEnvironment(dt, mode) {
    time += dt;

    const k = damp(5.5, dt);
    if (skyUniforms) {
        skyUniforms.uTime.value = time;
        skyUniforms.uSkyBottom.value.lerp(targetSkyBottom, k);
        skyUniforms.uSkyTop.value.lerp(targetSkyTop, k);
        skyUniforms.uStarTint.value.lerp(targetStarTint, k);
    }

    const inTree = mode === 'TREE';

    // 1. 光环地景
    if (ringsGroup) {
        const wantRings = inTree && activeGroundStyle === 'rings';
        ringsGroup.visible = wantRings;
        if (wantRings) {
            if (poolGlowMat) poolGlowMat.color.lerp(targetRingColor, k);
            for (const r of ringMeshes) {
                r.material.color.lerp(targetRingColor, k);
                const pulse = 1 + Math.sin(time * 1.1 + r.userData.phase) * 0.018;
                r.scale.setScalar(pulse);
                r.material.opacity = r.userData.baseOpacity * (0.78 + 0.22 * Math.sin(time * 1.4 + r.userData.phase));
            }
        }
    }

    // 2. 雪山木屋地景
    if (valleyGroup) {
        valleyGroup.visible = inTree && activeGroundStyle === 'snow-valley';
        if (valleyGroup.visible && smokePuffs) {
            const arr = smokePuffs.geometry.attributes.position.array;
            for (let i = 0; i < smokeData.length; i++) {
                const s = smokeData[i];
                s.phase = (s.phase + dt * 0.22) % 1;
                arr[i * 3] = -13.3 + s.phase * 0.9 + Math.sin(time * 1.5 + i) * 0.18;
                arr[i * 3 + 1] = 3.7 + s.phase * 4.2;
                arr[i * 3 + 2] = -11.3 + s.drift * s.phase;
            }
            smokePuffs.geometry.attributes.position.needsUpdate = true;
        }
    }

    // 3. 双星粒子星原
    if (starFieldPoints && starFieldUniforms) {
        starFieldUniforms.uTime.value = time;
        const wantField = inTree && activeGroundStyle === 'star-field';
        starFieldUniforms.uOpacity.value += ((wantField ? 0.95 : 0) - starFieldUniforms.uOpacity.value) * damp(4.5, dt);
        starFieldUniforms.uColorA.value.lerp(targetFieldA, k);
        starFieldUniforms.uColorB.value.lerp(targetFieldB, k);
        starFieldPoints.visible = starFieldUniforms.uOpacity.value > 0.01;
    }

    // 4. 树底静态礼盒（双星幻境时让位给双树）
    if (staticGiftsGroup) {
        const wantGifts = inTree && activeGroundStyle !== 'star-field' ? 1 : 0;
        let maxOp = 0;
        for (const m of giftMaterials) {
            m.opacity += (wantGifts - m.opacity) * damp(5.0, dt);
            if (m.opacity > maxOp) maxOp = m.opacity;
        }
        staticGiftsGroup.visible = maxOp > 0.02;
    }
}
