import * as THREE from 'three';

function dotTexture() {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv);
  return t;
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.map = dotTexture();
    this.items = [];
  }

  burst(pos, color = 0xffb27a, count = 18, power = 1) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI / 2;
      const sp = (1.4 + Math.random() * 3.4) * power;
      vel.push(new THREE.Vector3(
        Math.cos(a) * Math.cos(b) * sp,
        Math.sin(b) * sp + 1.6,
        Math.sin(a) * Math.cos(b) * sp
      ));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.26, map: this.map, color,
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 1
    });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.items.push({ obj: pts, vel, life: 0, max: 0.75, kind: 'burst' });
  }

  ring(pos, color = 0xd4a24c) {
    const geo = new THREE.RingGeometry(0.25, 0.42, 40);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.9,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.position.y = 0.06;
    mesh.rotation.x = -Math.PI / 2;
    this.scene.add(mesh);
    this.items.push({ obj: mesh, life: 0, max: 0.55, kind: 'ring' });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life += dt;
      const k = it.life / it.max;
      if (k >= 1) {
        this.scene.remove(it.obj);
        it.obj.geometry.dispose();
        it.obj.material.dispose();
        this.items.splice(i, 1);
        continue;
      }
      if (it.kind === 'burst') {
        const p = it.obj.geometry.attributes.position;
        for (let j = 0; j < it.vel.length; j++) {
          const v = it.vel[j];
          v.y -= 9 * dt;
          p.array[j * 3] += v.x * dt;
          p.array[j * 3 + 1] += v.y * dt;
          p.array[j * 3 + 2] += v.z * dt;
        }
        p.needsUpdate = true;
        it.obj.material.opacity = 1 - k * k;
        it.obj.material.size = 0.26 * (1 - k * 0.5);
      } else {
        const s = 1 + k * 5;
        it.obj.scale.setScalar(s);
        it.obj.material.opacity = 0.9 * (1 - k);
      }
    }
  }
}
