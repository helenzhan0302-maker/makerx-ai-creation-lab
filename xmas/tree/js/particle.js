/**
 * 单个粒子的行为：在「树形」「散开」「聚焦」三种目标位置之间插值。
 */
import * as THREE from 'three';
import { CONFIG, STATE } from './config.js';
import { camera, mainGroup, clock } from './scene.js';
import { damp } from './utils.js';

const _tmpScale = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();
const _invMatrix = new THREE.Matrix4();
const _out = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _tiltQ = new THREE.Quaternion();
const _parentQ = new THREE.Quaternion();
const _invParentQ = new THREE.Quaternion();
const _camQ = new THREE.Quaternion();
const _front = new THREE.Vector3(0, 0, 1);

/** FOCUS 模式下被选中照片飞到的位置（世界坐标）。 */
const FOCUS_WORLD_POS = new THREE.Vector3(0, 1.2, 35);

export const particleSystem = [];

/** 所有 InstancedMesh，每帧统一置一次 needsUpdate。 */
export const instancedMeshes = [];

export function registerInstancedMesh(mesh) {
    instancedMeshes.push(mesh);
    return mesh;
}

export class Particle {
    constructor(mesh, type, isDust = false, instanced = null) {
        this.mesh = mesh;
        this.type = type;
        this.isDust = isDust;
        this.instanced = instanced;

        this.posTree = new THREE.Vector3();
        this.anchorTree = new THREE.Vector3();
        this.posScatter = new THREE.Vector3();
        this.baseScale = mesh.scale.x;
        this.photoTilt = type === 'PHOTO' ? (Math.random() - 0.5) * 0.14 : 0;
        this.swayPhase = Math.random() * Math.PI * 2;

        const speedMult = type === 'PHOTO' ? 0.3 : 2.0;
        this.spinSpeed = new THREE.Vector3(
            (Math.random() - 0.5) * speedMult,
            (Math.random() - 0.5) * speedMult,
            (Math.random() - 0.5) * speedMult
        );

        this.calculatePositions();
    }

    calculatePositions() {
        this.randomizeScatterPosition(this.isDust ? 12 : 8, this.isDust ? 20 : 12);

        if (this.type === 'PHOTO') {
            this.posTree.set(0, 0, 0);
            return;
        }

        const h = CONFIG.particles.treeHeight;
        const t = Math.pow(Math.random(), 0.8);
        const y = t * h - h / 2;

        const rMax = Math.max(CONFIG.particles.treeRadius * (1.0 - t), 0.5);
        const angle = t * 50 * Math.PI + Math.random() * Math.PI;
        const r = rMax * (0.8 + Math.random() * 0.4);

        this.posTree.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }

    /** 在一个球壳里均匀取点，作为散开时的位置。 */
    randomizeScatterPosition(minR, spread) {
        const r = minR + Math.random() * spread;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        this.posScatter.set(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi)
        );
    }

    update(dt, mode, focusTargetMesh) {
        const isFocused = mode === 'FOCUS' && this.mesh === focusTargetMesh;

        let target;
        if (isFocused) {
            _invMatrix.copy(mainGroup.matrixWorld).invert();
            target = _tmpTarget.copy(FOCUS_WORLD_POS).applyMatrix4(_invMatrix);
        } else if (mode === 'SCATTER' || mode === 'FOCUS') {
            target = this.posScatter;
        } else {
            target = this.posTree;
        }

        this.mesh.position.lerp(target, damp(isFocused ? 5.0 : 2.0, dt));

        if (mode === 'SCATTER') {
            this.mesh.rotation.x += this.spinSpeed.x * dt;
            this.mesh.rotation.y += this.spinSpeed.y * dt;
            this.mesh.rotation.z += this.spinSpeed.z * dt;
        } else if (mode === 'TREE') {
            if (this.type === 'PHOTO') {
                // 30% 顺着树冠向外、70% 面向镜头，360° 旋转时都自然贴树又清晰可读
                const pos = this.mesh.position;
                this.mesh.parent.getWorldQuaternion(_parentQ);
                _invParentQ.copy(_parentQ).invert();

                _out.set(pos.x, 0, pos.z);
                if (_out.lengthSq() < 0.0001) _out.set(0, 0, 1);
                _out.normalize().applyQuaternion(_parentQ);

                this.mesh.getWorldPosition(_worldPos);
                _toCam.copy(camera.position).sub(_worldPos).normalize();

                _dir.copy(_out).multiplyScalar(0.30).add(_toCam.multiplyScalar(0.70)).normalize();
                _dir.applyQuaternion(_invParentQ);

                _q.setFromUnitVectors(_front, _dir);
                const sway = Math.sin(clock.elapsedTime * 0.65 + this.swayPhase) * 0.02;
                _tiltQ.setFromAxisAngle(_front, this.photoTilt + sway);
                _q.multiply(_tiltQ);
                this.mesh.quaternion.slerp(_q, damp(3.5, dt));
            } else {
                const k = damp(1.0, dt);
                this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, 0, k);
                this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, 0, k);
                this.mesh.rotation.y += 0.5 * dt;
            }
        }

        if (isFocused) {
            camera.getWorldQuaternion(_camQ);
            _dir.set(0, 0, 1).applyQuaternion(_camQ);
            this.mesh.parent.getWorldQuaternion(_parentQ);
            _invParentQ.copy(_parentQ).invert();
            _dir.applyQuaternion(_invParentQ);
            _q.setFromUnitVectors(_front, _dir);
            this.mesh.quaternion.slerp(_q, damp(8.0, dt));
        }

        if (this.type === 'PHOTO') {
            if (mode !== 'FOCUS') this.mesh.userData.flipTarget = 0;
            const content = this.mesh.userData.content;
            if (content) {
                const flipTarget = this.mesh.userData.flipTarget || 0;
                content.rotation.y += (flipTarget - content.rotation.y) * damp(6, dt);
            }
        }

        this.mesh.scale.lerp(_tmpScale.setScalar(this.targetScale(mode, isFocused)), damp(4, dt));

        if (this.instanced) {
            this.mesh.updateMatrix();
            this.instanced.mesh.setMatrixAt(this.instanced.index, this.mesh.matrix);
        }
    }

    targetScale(mode, isFocused) {
        if (this.isDust) {
            if (mode === 'TREE') return 0;
            return this.baseScale * (0.8 + 0.4 * Math.sin(clock.elapsedTime * 4 + this.mesh.id));
        }
        if (mode === 'SCATTER' && this.type === 'PHOTO') {
            return (CONFIG && STATE.photosVisible && STATE.themeAllowsPhotos) ? this.baseScale * 1.8 : 0.001;
        }
        if (this.type === 'PHOTO' && (!STATE.photosVisible || !STATE.themeAllowsPhotos) && !isFocused) {
            return 0.001;
        }
        if (mode === 'FOCUS') return isFocused ? 4.2 : 0.001;
        return this.baseScale;
    }
}

/** 每帧更新全部粒子，最后统一提交实例矩阵。 */
export function updateParticles(dt, mode, focusTarget) {
    for (const p of particleSystem) p.update(dt, mode, focusTarget);
    for (const m of instancedMeshes) m.instanceMatrix.needsUpdate = true;
}
