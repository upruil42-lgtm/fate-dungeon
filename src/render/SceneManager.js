import * as THREE from 'three';
import { updateTweens, lerp } from '../util/tween.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    // 像素风：关闭抗锯齿 + 低分辨率渲染，CSS 放大后得到粗颗粒像素感
    this.pixelScale = 0.42;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090807);
    this.scene.fog = new THREE.Fog(0x0a0806, 10, 26);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    this.camBase = new THREE.Vector3(0, 6.5, 9.7);
    this.camLook = new THREE.Vector3(0, 1.05, -0.95);
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(this.camLook);

    this.shakeAmt = 0;
    this.clock = new THREE.Clock();
    this.time = 0;
    this.updaters = [];

    this._buildLights();
    this._buildTable();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _buildLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.34));
    this.scene.add(new THREE.HemisphereLight(0x8a7a62, 0x140f0b, 0.55));

    const key = new THREE.DirectionalLight(0xffe2b6, 2.5);
    key.position.set(5, 10.5, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 30;
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 9;
    key.shadow.camera.bottom = -9;
    key.shadow.bias = -0.0012;
    this.scene.add(key);

    const warm = new THREE.PointLight(0xff8642, 26, 18, 2);
    warm.position.set(-4.6, 2.6, 3.2);
    this.scene.add(warm);
    this.warmLight = warm;

    const cool = new THREE.PointLight(0x5b7fc7, 20, 20, 2);
    cool.position.set(5.2, 3.2, -5.2);
    this.scene.add(cool);
    this.coolLight = cool;
  }

  _buildTable() {
    const stone = new THREE.MeshStandardMaterial({
      color: 0x241e18, roughness: 0.95, metalness: 0.05
    });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.3, 0.5, 72), stone);
    top.position.y = -0.26;
    top.receiveShadow = true;
    this.scene.add(top);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x0b0a08, roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ringGeo = new THREE.RingGeometry(3.9, 3.96, 96);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xd4a24c, transparent: true, opacity: 0.13, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    this.scene.add(ring);

    const runeGeo = new THREE.RingGeometry(4.85, 4.88, 6);
    const rune = new THREE.Mesh(
      runeGeo,
      new THREE.MeshBasicMaterial({ color: 0xd4a24c, transparent: true, opacity: 0.07, side: THREE.DoubleSide })
    );
    rune.rotation.x = -Math.PI / 2;
    rune.rotation.z = 0.3;
    rune.position.y = 0.002;
    this.scene.add(rune);

    this._buildBackdrop();
  }

  _buildBackdrop() {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(13, 13, 16, 40, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x191410, roughness: 1, side: THREE.BackSide })
    );
    shell.position.y = 6;
    this.scene.add(shell);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1b1611, roughness: 0.95 });
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.18 + (i / 5) * 0.64);
      const r = 10.5;
      const x = Math.sin(a) * r * (i % 2 === 0 ? 1 : 1);
      const z = -Math.cos(a) * r;
      const h = 6 + (i % 3) * 1.4;
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), pillarMat);
      p.position.set(x, h / 2 - 0.4, z);
      p.rotation.y = a;
      this.scene.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 1.9), pillarMat);
      cap.position.set(x, h - 0.4, z);
      cap.rotation.y = a;
      this.scene.add(cap);
    }
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const aspect = w / h;
    // 低分辨率渲染：缓冲区小于窗口，CSS 拉伸 + pixelated 出像素颗粒
    this.renderer.setSize(Math.round(w * this.pixelScale), Math.round(h * this.pixelScale), false);
    this.camera.aspect = aspect;

    // 三种构图：竖屏手机 / 近方形（平板、折叠屏）/ 桌面横屏
    let fov, cam, look, dice;
    if (aspect < 0.85) {
      // 竖屏：横向视野极窄，必须拉远并把骰子排紧，否则两侧骰子会出画
      fov = 50;
      cam = [0, 7.1, 12.6];
      look = [0, 1.0, -0.5];
      dice = { spacing: 1.24, scale: 0.84, tagOffset: 50 };
    } else if (aspect < 1.3) {
      fov = 46;
      cam = [0, 6.8, 10.9];
      look = [0, 1.0, -0.8];
      dice = { spacing: 1.48, scale: 0.94, tagOffset: 66 };
    } else if (h < 560) {
      // 手机横屏：底部手牌占掉约 1/3 高度，把视野中心上移，让怪物和骰子落在上半屏
      fov = 54;
      cam = [0, 7.6, 10.2];
      look = [0, 2.0, -0.6];
      dice = { spacing: 1.5, scale: 0.8, tagOffset: 58 };
    } else {
      fov = h < 700 ? 52 : 42;
      cam = [0, 6.5, 9.7];
      look = [0, 1.05, -0.95];
      dice = { spacing: 1.72, scale: 1, tagOffset: 84 };
    }

    this.camBase.set(cam[0], cam[1], cam[2]);
    this.camLook.set(look[0], look[1], look[2]);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camBase);

    this.w = w; this.h = h;
    this.diceLayout = dice;
    this.tagOffset = dice.tagOffset;
    if (this.onLayout) this.onLayout(dice);
  }

  shake(amount = 0.2) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  addUpdater(fn) { this.updaters.push(fn); }

  project(worldPos) {
    const v = worldPos.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.w,
      y: (-v.y * 0.5 + 0.5) * this.h,
      visible: v.z < 1
    };
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05) * 1000;
      this.time += dt / 1000;

      updateTweens(dt);
      for (const fn of this.updaters) fn(dt / 1000, this.time);

      // 火光呼吸
      if (this.warmLight) {
        this.warmLight.intensity = 26 + Math.sin(this.time * 5.3) * 4 + Math.sin(this.time * 11.7) * 2;
      }

      // 屏幕震动
      if (this.shakeAmt > 0.001) {
        const s = this.shakeAmt;
        this.camera.position.set(
          this.camBase.x + (Math.random() - 0.5) * s,
          this.camBase.y + (Math.random() - 0.5) * s,
          this.camBase.z + (Math.random() - 0.5) * s * 0.5
        );
        this.shakeAmt *= 0.86;
      } else {
        this.camera.position.copy(this.camBase);
        this.shakeAmt = 0;
      }
      this.camera.lookAt(this.camLook);

      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }
}
