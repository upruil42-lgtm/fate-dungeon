import * as THREE from 'three';
import { tween, Ease, lerp } from '../util/tween.js';

const FACE_VALUE_ORDER = [3, 4, 1, 6, 2, 5]; // BoxGeometry 材质顺序 +X -X +Y -Y +Z -Z
const FACE_NORMALS = {
  1: new THREE.Vector3(0, 1, 0),
  2: new THREE.Vector3(0, 0, 1),
  3: new THREE.Vector3(1, 0, 0),
  4: new THREE.Vector3(-1, 0, 0),
  5: new THREE.Vector3(0, 0, -1),
  6: new THREE.Vector3(0, -1, 0)
};

const BODY = {
  red:    '#8f4038',
  blue:   '#3c5d80',
  green:  '#3f6a4b',
  purple: '#5b4778'
};
const PIP = '#f2e8d6';

const PIPS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
};

const texCache = new Map();

function pipTexture(value, color, upgraded = false) {
  const key = value + ':' + color + ':' + upgraded;
  if (texCache.has(key)) return texCache.get(key);
  // 像素风：8x8 像素网格画点数，最近邻采样
  const S = 64, PX = 8;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const body = upgraded ? '#a87b2a' : (BODY[color] || BODY.red);
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * PX, y * PX, w * PX, h * PX); };

  px(0, 0, 8, 8, body);
  // 像素明暗：左上一条高光、右下一条暗部
  px(0, 0, 8, 1, 'rgba(255,255,255,0.14)');
  px(0, 7, 8, 1, 'rgba(0,0,0,0.28)');
  px(0, 0, 1, 8, 'rgba(255,255,255,0.10)');
  px(7, 0, 1, 8, 'rgba(0,0,0,0.22)');
  // 边框
  px(0, 0, 8, 1, 'rgba(0,0,0,0.4)');
  px(0, 7, 8, 1, 'rgba(0,0,0,0.4)');
  px(0, 0, 1, 8, 'rgba(0,0,0,0.4)');
  px(7, 0, 1, 8, 'rgba(0,0,0,0.4)');

  const PIP_C = upgraded ? '#ffe9b3' : PIP;
  for (const [cx, cy] of PIPS[value]) {
    px(cx * 2 + 2, cy * 2 + 2, 2, 2, PIP_C);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  texCache.set(key, tex);
  return tex;
}

const UP = new THREE.Vector3(0, 1, 0);

function bounceH(t) {
  if (t < 0.5) return 1 - Ease.inQuad(t / 0.5);
  if (t < 0.65) return Math.sin(((t - 0.5) / 0.15) * Math.PI) * 0.16;
  if (t < 0.77) return Math.sin(((t - 0.65) / 0.12) * Math.PI) * 0.055;
  return 0;
}

export class DiceView {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.views = new Map();
    this.baseY = 0.58;
    this.rowZ = 1.35;
    this.spacing = 1.72;
    this.dieScale = 1;
    this.lastDice = null;
  }

  _create(die) {
    const upgraded = (die.maxFace || 6) > 6;
    const mats = FACE_VALUE_ORDER.map(v => new THREE.MeshStandardMaterial({
      map: pipTexture(v, die.color, upgraded),
      roughness: 0.55,
      metalness: 0.08
    }));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.12), mats);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh);
    if (upgraded) group.scale.setScalar((this.dieScale || 1) * 1.12);
    else group.scale.setScalar(this.dieScale || 1);
    group.position.set(0, this.baseY, this.rowZ);
    this.root.add(group);
    const view = { group, mesh, mats, ready: false, upgraded };
    this.views.set(die.uid, view);
    return view;
  }

  _dispose(uid) {
    const v = this.views.get(uid);
    if (!v) return;
    this.root.remove(v.group);
    v.mesh.geometry.dispose();
    v.mats.forEach(m => m.dispose());
    this.views.delete(uid);
  }

  faceQuat(value, extraYaw = 0) {
    const n = FACE_NORMALS[value] || FACE_NORMALS[1];
    const align = new THREE.Quaternion().setFromUnitVectors(n, UP);
    const yaw = new THREE.Quaternion().setFromAxisAngle(UP, extraYaw);
    return yaw.multiply(align);
  }

  setLayout({ spacing, scale } = {}) {
    if (spacing) this.spacing = spacing;
    this.dieScale = scale || 1;
    for (const [, v] of this.views) {
      v.group.scale.setScalar(this.dieScale * (v.upgraded ? 1.12 : 1));
      v.group.position.y = this.baseY;
    }
    if (this.lastDice) this.layout(this.lastDice, 0);
  }

  sync(dice) {
    this.lastDice = dice;
    const live = new Set(dice.map(d => d.uid));
    for (const uid of [...this.views.keys()]) {
      if (!live.has(uid)) this._dispose(uid);
    }
    for (const d of dice) {
      if (!this.views.has(d.uid)) this._create(d);
    }
    this.layout(dice, 160);
  }

  layout(dice, dur = 260) {
    this.lastDice = dice;
    const n = dice.length;
    dice.forEach((d, i) => {
      const v = this.views.get(d.uid);
      if (!v) return;
      const x = (i - (n - 1) / 2) * this.spacing;
      const z = this.rowZ + Math.abs(i - (n - 1) / 2) * 0.08;
      v.tx = x; v.tz = z;
      const from = { x: v.group.position.x, z: v.group.position.z };
      tween({
        dur, ease: Ease.outCubic,
        onUpdate: k => {
          v.group.position.x = lerp(from.x, x, k);
          v.group.position.z = lerp(from.z, z, k);
        }
      });
    });
  }

  async roll(dice, { first = false } = {}) {
    const jobs = [];
    dice.forEach((d, i) => {
      const v = this.views.get(d.uid);
      if (!v) return;
      jobs.push(this._rollOne(d, v, i * (first ? 95 : 60)));
    });
    await Promise.all(jobs);
    return true;
  }

  _rollOne(die, v, delay) {
    const target = this.faceQuat(die.value, Math.random() * Math.PI * 2);
    const startQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    ));
    const axis = new THREE.Vector3(
      Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5
    ).normalize();
    const spin = Math.PI * (3.5 + Math.random() * 3);
    const dur = 640;
    const endX = v.tx != null ? v.tx : v.group.position.x;
    const endZ = v.tz != null ? v.tz : v.group.position.z;
    const startX = endX + (Math.random() - 0.5) * 0.4;
    const startZ = endZ + (Math.random() - 0.5) * 0.3;
    const startY = this.baseY + 3.2;
    const cacheQ = startQ.clone().multiply(
      new THREE.Quaternion().setFromAxisAngle(axis, spin * Ease.inQuad(0.62))
    );
    const tmp = new THREE.Quaternion();

    return new Promise(resolve => {
      tween({
        dur, delay, ease: Ease.linear,
        onUpdate: (k, raw) => {
          const t = raw;
          v.group.position.y = this.baseY + bounceH(t) * 3.0;
          v.group.position.x = lerp(startX, endX, Ease.outCubic(t));
          v.group.position.z = lerp(startZ, endZ, Ease.outCubic(t));
          if (t < 0.62) {
            const a = spin * Ease.inQuad(t / 0.62);
            tmp.copy(startQ).multiply(new THREE.Quaternion().setFromAxisAngle(axis, a));
            v.group.quaternion.copy(tmp);
          } else {
            const s = Ease.outCubic((t - 0.62) / 0.38);
            tmp.copy(cacheQ).slerp(target, s);
            v.group.quaternion.copy(tmp);
          }
        },
        onComplete: () => {
          v.group.position.set(endX, this.baseY, endZ);
          v.group.quaternion.copy(target);
          v.ready = true;
          resolve();
        }
      });
    });
  }

  settle(dice) {
    for (const d of dice) {
      const v = this.views.get(d.uid);
      if (!v) continue;
      const target = this.faceQuat(d.value);
      const from = v.group.quaternion.clone();
      tween({
        dur: 300, ease: Ease.outCubic,
        onUpdate: k => v.group.quaternion.copy(from).slerp(target, k)
      });
      v.group.position.y = this.baseY;
    }
  }

  async addAndRoll(allDice, added) {
    this.sync(allDice);
    for (const d of added) {
      const v = this.views.get(d.uid);
      if (v) v.group.position.y = this.baseY + 3.5;
    }
    return this.roll(added, { first: false });
  }

  setSealed(die, sealed) {
    const v = this.views.get(die.uid);
    if (!v) return;
    if (v.sealed === sealed) return;
    v.sealed = sealed;
    const base = v.upgraded ? 0xffd27a : 0xffffff;
    const c = sealed ? 0x4a4a4a : base;
    v.mats.forEach(m => m.color.setHex(c));
  }

  worldPos(uid) {
    const v = this.views.get(uid);
    if (!v) return null;
    return v.group.position.clone().add(new THREE.Vector3(0, 0.95, 0));
  }

  clear() {
    for (const uid of [...this.views.keys()]) this._dispose(uid);
  }
}
