/**
 * Three.js 场景搭建：渲染器、自适应相机（支持双树广角）、灯光、环境贴图、Bloom 后期、鼠标轨道控制。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { CONFIG, STATE } from './config.js';
import { damp } from './utils.js';

export let scene;
export let camera;
export let renderer;
export let composer;
export let controls;
export let mainGroup;
export let focusScrim;
export let bloomPass;

export const clock = new THREE.Clock();

let lastPortrait = null;
let currentPreset = 'standard';
let targetDistance = 55;
let targetY = 0.2;

export function initScene() {
    const container = document.getElementById('canvas-container');

    scene = new THREE.Scene();
    scene.background = new THREE.Color(CONFIG.colors.bg);
    scene.fog = new THREE.FogExp2(CONFIG.colors.fog, 0.0055);

    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 1000);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: new URLSearchParams(location.search).has('capture'),
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.render.pixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    mainGroup = new THREE.Group();
    scene.add(mainGroup);

    focusScrim = new THREE.Mesh(
        new THREE.PlaneGeometry(320, 320),
        new THREE.MeshBasicMaterial({
            color: 0x02040a,
            transparent: false,
            depthWrite: true,
            toneMapped: false,
        })
    );
    focusScrim.position.set(0, 0, 34);
    focusScrim.visible = false;
    scene.add(focusScrim);

    setupEnvironment();
    setupLights();
    setupControls();
    applyCameraFraming(true);
    setupPostProcessing();

    window.addEventListener('resize', onResize);
}

function computeTargets(preset) {
    const portrait = window.innerWidth / window.innerHeight < 0.75;
    if (preset === 'wide') {
        return portrait
            ? { dist: 92, y: -1.4 }
            : { dist: 62, y: 0.2 };
    }
    return portrait
        ? { dist: 69, y: -1.5 }
        : { dist: 54, y: 0.2 };
}

function applyCameraFraming(immediate = false) {
    const portrait = window.innerWidth / window.innerHeight < 0.75;
    lastPortrait = portrait;
    const t = computeTargets(currentPreset);
    targetDistance = t.dist;
    targetY = t.y;

    if (immediate) {
        camera.position.set(0, t.y, t.dist);
        if (controls) {
            controls.target.set(0, t.y, 0);
            controls.update();
        } else {
            camera.lookAt(0, t.y, 0);
        }
    }
}

export function setCameraPreset(preset, immediate = false) {
    currentPreset = preset || 'standard';
    const t = computeTargets(currentPreset);
    targetDistance = t.dist;
    targetY = t.y;
    if (immediate && camera) {
        camera.position.set(0, t.y, t.dist);
        if (controls) {
            controls.target.set(0, t.y, 0);
            controls.update();
        }
    }
}

export function updateCameraFraming(dt) {
    if (!camera || !controls || STATE.userControllingCamera || STATE.mode === 'FOCUS') return;
    const dir = camera.position.clone().sub(controls.target);
    const curDist = dir.length();
    if (curDist < 0.001) return;
    const k = damp(4.5, dt);
    const nextDist = curDist + (targetDistance - curDist) * k;
    dir.normalize().multiplyScalar(nextDist);
    controls.target.y += (targetY - controls.target.y) * k;
    camera.position.copy(controls.target).add(dir);
}

function setupEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
}

function setupLights() {
    scene.add(new THREE.AmbientLight(0x88a0c4, 0.44));

    const innerLight = new THREE.PointLight(0xffb56b, 14, 30, 2);
    innerLight.position.set(0, 1, 0);
    mainGroup.add(innerLight);

    const key = new THREE.PointLight(0xffdca8, 28, 84, 2);
    key.position.set(8, 8, 24);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x9cb8f8, 0.85);
    rim.position.set(-24, 16, -26);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xffe6c8, 0.42);
    fill.position.set(14, 8, 18);
    scene.add(fill);

    const warmBack = new THREE.PointLight(0xffa860, 14, 68, 2);
    warmBack.position.set(-13, 3, -20);
    scene.add(warmBack);
}

function setupControls() {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = CONFIG.camera.minDistance;
    controls.maxDistance = CONFIG.camera.maxDistance;
    controls.target.set(0, 0.2, 0);

    controls.addEventListener('start', () => { STATE.userControllingCamera = true; });
    controls.addEventListener('end', () => { STATE.userControllingCamera = false; });

    controls.update();
}

function setupPostProcessing() {
    bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.38, 0.45, 0.62
    );
    bloomPass.threshold = 0.62;
    bloomPass.strength = 0.38;
    bloomPass.radius = 0.45;

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloomPass);
}

function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    const portrait = window.innerWidth / window.innerHeight < 0.75;
    applyCameraFraming(portrait !== lastPortrait);
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}
