import * as THREE from 'three';
import { tween, Ease } from '../util/tween.js';
import { assetUrl } from '../util/asset.js';

// 怪物展示：2D 像素立绘贴片（assets/enemies/{id}.webp），保留入场/受击/死亡动画。
const TEX_LOADER = new THREE.TextureLoader();

export class EnemyView {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, -3.15);
    scene.add(this.group);
    this.inner = new THREE.Group();
    this.group.add(this.inner);
    this.mats = [];
    this.texs = [];
    this.flash = 0;
    this.alive = false;
    this.spin = 0;
  }

  clear() {
    this.inner.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
    this.inner.clear();
    this.mats = [];
    this.texs = [];
    this.sprite = null;
    this.glow = null;
  }

  spawn(def) {
    this.clear();
    this.group.position.set(0, 0, -3.15);
    this.group.scale.setScalar(1);
    this.alive = true;
    this.flash = 0;
    this.inner.rotation.set(0, 0, 0);

    const c = def.color;
    const size = def.tier === 'boss' ? 1.5 : def.tier === 'elite' ? 1.28 : 1.05;

    const glow = new THREE.PointLight(c, def.tier === 'boss' ? 26 : 14, 9, 2);
    glow.position.set(0, 1.2, 0);
    this.inner.add(glow);
    this.glow = glow;
    this.glowBase = def.tier === 'boss' ? 26 : 14;

    // 2D 立绘贴片
    const mat = new THREE.MeshBasicMaterial({ transparent: true });
    this.mats.push(mat);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), mat);
    plane.position.y = 1.32;
    this.inner.add(plane);
    this.sprite = plane;

    TEX_LOADER.load(
      `assets/enemies/${def.id}.webp`,
      tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        mat.map = tex;
        mat.needsUpdate = true;
      },
      undefined,
      () => { /* 加载失败：可能是文本托管环境，改走 base64 再试一次 */
        assetUrl(`assets/enemies/${def.id}.webp`).then(url => {
          if (url === `assets/enemies/${def.id}.webp`) { mat.color.set(c); mat.opacity = 0.85; return; }
          TEX_LOADER.load(url, tex2 => {
            tex2.colorSpace = THREE.SRGBColorSpace;
            tex2.magFilter = THREE.NearestFilter;
            tex2.minFilter = THREE.NearestFilter;
            tex2.generateMipmaps = false;
            this.texs.push(tex2);
            mat.map = tex2;
            mat.needsUpdate = true;
          });
        });
      }
    );

    this.inner.scale.setScalar(0.01);
    this.inner.position.y = -0.4;
    this.baseScale = size;
    this.spawnK = 0;
    tween({
      dur: 520, ease: Ease.outBack,
      onUpdate: k => { this.spawnK = k; }
    });
  }

  update(dt, time) {
    if (!this.alive) return;
    const bob = Math.sin(time * 1.6) * 0.09;
    this.inner.position.y = bob - Math.max(0, 1 - (this.spawnK || 0)) * 0.5;
    this.inner.scale.setScalar((this.baseScale || 1) * Math.max(0.01, this.spawnK || 1));
    if (this.glow) this.glow.position.y = 1.2 + bob * 0.6;

    this.flash *= 0.9;
    for (const m of this.mats) {
      // 受击闪白：颜色分量 > 1 提亮
      const f = this.flash * 1.8;
      m.color.setRGB(1 + f, 1 + f * 0.9, 1 + f * 0.8);
    }
    if (this.glow) this.glow.intensity = (this.glowBase || 14) + this.flash * 30;
  }

  hit() { this.flash = 1; }

  async die() {
    this.alive = false;
    await new Promise(res => {
      tween({
        dur: 460, ease: Ease.inCubic,
        onUpdate: k => {
          this.inner.scale.setScalar(1 - k);
          this.inner.position.y = -k * 0.8;
        },
        onComplete: res
      });
    });
    this.clear();
  }

  worldPos() {
    return new THREE.Vector3(0, 1.5, -3.15);
  }
}
