// 圣诞 · 车机版 —— 三个 3D 场景（圣诞树 / 跨年烟花 / 生日蛋糕），纯程序化几何，无外部素材
import * as THREE from '../vendor/three.module.min.js';

const debug = { frames: 0, errors: [], current: '', webgl2: false, alive: 0, particles: 0 };
window.__app = debug;
window.addEventListener('error', (e) => debug.errors.push(String(e.message)));

const fadeEl = document.getElementById('fade');
const noglEl = document.getElementById('nogl');

// ---- WebGL2 检查（三.js r160 需要 WebGL2）----
const probe = document.createElement('canvas');
debug.webgl2 = !!(probe.getContext('webgl2'));
if (!debug.webgl2) {
  noglEl.style.display = 'flex';
  throw new Error('WebGL2 不可用');
}

// ---- 渲染器 ----
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('app').appendChild(renderer.domElement);
const bufSize = new THREE.Vector2();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070f);
scene.fog = new THREE.FogExp2(0x070b18, 0.010);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 400);

// ---- 灯光 ----
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x0a0f1a, 1.1));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
dirLight.position.set(6, 14, 10);
scene.add(dirLight);
const warmLight = new THREE.PointLight(0xffb85c, 90, 45, 2);
warmLight.position.set(0, 6, 2);
scene.add(warmLight);
const coolLight = new THREE.PointLight(0x66aaff, 40, 35, 2);
coolLight.position.set(-7, 3, -5);
scene.add(coolLight);

// ---- 圆点精灵（雪/火花共用）----
function makeSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const spriteTex = makeSprite();

// ---- 星空 ----
(function addStars() {
  const N = 700;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    // 落在上半球球面上
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r = 90 + Math.random() * 60;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(th) * s * r;
    pos[i * 3 + 1] = Math.abs(u) * r * 0.8 + 20;
    pos[i * 3 + 2] = Math.sin(th) * s * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    size: 1.1, color: 0xdfe8ff, transparent: true, opacity: 0.9,
    sizeAttenuation: true, depthWrite: false
  });
  scene.add(new THREE.Points(g, m));
})();

// ---- 雪（三个场景共用）----
const SNOW_N = 1400;
const snowGeo = new THREE.BufferGeometry();
const snowPos = new Float32Array(SNOW_N * 3);
const snowSpeed = new Float32Array(SNOW_N);
const snowSeed = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 28;
  snowPos[i * 3 + 1] = Math.random() * 17;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
  snowSpeed[i] = 0.5 + Math.random() * 1.1;
  snowSeed[i] = Math.random() * Math.PI * 2;
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
  size: 0.24, map: spriteTex, transparent: true, opacity: 0.95,
  depthWrite: false, sizeAttenuation: true
}));
scene.add(snow);

// ---- 地面（雪地）----
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(45, 48),
  new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 1, metalness: 0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
scene.add(ground);

// ---- 圣诞树 ----
const tree = new THREE.Group();
scene.add(tree);

const matGreen = new THREE.MeshStandardMaterial({ color: 0x16603a, roughness: 0.9, metalness: 0 });
const matGreen2 = new THREE.MeshStandardMaterial({ color: 0x12502f, roughness: 0.95, metalness: 0 });
const matTrunk = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 1 });

const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 1.9, 18), matTrunk);
trunk.position.y = 0.95;
tree.add(trunk);

const tiers = [
  { rBot: 3.5, rTop: 2.35, h: 3.3, y: 1.9 + 1.65, mat: matGreen },
  { rBot: 2.6, rTop: 1.65, h: 2.9, y: 5.2 + 1.45, mat: matGreen2 },
  { rBot: 1.8, rTop: 1.05, h: 2.3, y: 8.1 + 1.15, mat: matGreen }
];
for (const t of tiers) {
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 30, 1), t.mat);
  cone.position.y = t.y;
  tree.add(cone);
}

// 挂饰（InstancedMesh）
{
  const N = 120;
  const inst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.15, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.25, metalness: 0.4,
      emissive: 0xffffff, emissiveIntensity: 0.55
    }), N
  );
  const palette = [0xff5252, 0xffd740, 0x40c4ff, 0x69f0ae, 0xe040fb, 0xffffff, 0xff8a65];
  const dummy = new THREE.Object3D();
  let i = 0;
  for (const t of tiers) {
    const n = Math.round(N / tiers.length * (t.rBot / 3.5));
    for (let k = 0; k < n; k++) {
      if (i >= N) break;
      const u = Math.random();                       // 0=底部, 1=顶部
      const y = t.y - t.h / 2 + u * t.h;
      const r = t.rBot + (t.rTop - t.rBot) * u + 0.08;
      const a = Math.random() * Math.PI * 2;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.scale.setScalar(0.8 + Math.random() * 0.7);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      const c = new THREE.Color(palette[(Math.random() * palette.length) | 0]);
      inst.setColorAt(i, c);
      i++;
    }
  }
  tree.add(inst);
}

// 彩灯环（树顶上方的拱形）
{
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-5.2, 8.4, 0),
    new THREE.Vector3(0, 11.2, 0),
    new THREE.Vector3(5.2, 8.4, 0)
  );
  const N = 46;
  const inst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfff3d6, emissive: 0xffc46b, emissiveIntensity: 2.0, roughness: 0.4
    }), N
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const p = curve.getPoint(i / (N - 1));
    dummy.position.copy(p);
    dummy.scale.setScalar(1.15 + Math.random() * 0.6);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  tree.add(inst);
}

// 星星
{
  const shape = new THREE.Shape();
  const pts = 10, R1 = 1, R2 = 0.42;
  for (let i = 0; i < pts; i++) {
    const r = i % 2 ? R2 : R1;
    const a = -Math.PI / 2 + (i * Math.PI) / pts;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? shape.lineTo(x, y) : shape.moveTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07,
    bevelSegments: 2, curveSegments: 4
  });
  const star = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xffe9a8, emissive: 0xffc94d, emissiveIntensity: 1.6, roughness: 0.35
  }));
  star.position.set(0, 10.15, 0);
  star.scale.setScalar(1.15);
  tree.add(star);
}

// ---- 跨年烟花（GPU 点粒子池 + CPU 模拟）----
const FW_N = 700;
const fireGeo = new THREE.BufferGeometry();
const fPos = new Float32Array(FW_N * 3);
const fCol = new Float32Array(FW_N * 3);
const fSize = new Float32Array(FW_N);
const fAlpha = new Float32Array(FW_N);
fireGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
fireGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
fireGeo.setAttribute('aSize', new THREE.BufferAttribute(fSize, 1));
fireGeo.setAttribute('aAlpha', new THREE.BufferAttribute(fAlpha, 1));

const fireMat = new THREE.ShaderMaterial({
  uniforms: { uTex: { value: spriteTex }, uScale: { value: window.innerHeight * 0.5 } },
  vertexShader: /* glsl */`
    uniform float uScale;
    attribute float aSize;
    attribute float aAlpha;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vColor = color;
      vAlpha = aAlpha;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * uScale / max(1.0, -mv.z) * aAlpha;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uTex;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec4 t = texture2D(uTex, gl_PointCoord);
      if (t.a < 0.01) discard;
      gl_FragColor = vec4(vColor, t.a * vAlpha);
    }`,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
renderer.getDrawingBufferSize(bufSize);
fireMat.uniforms.uScale.value = bufSize.y / 2;
const firePoints = new THREE.Points(fireGeo, fireMat);
firePoints.frustumCulled = false;
scene.add(firePoints);

const fw = {
  slots: new Array(FW_N),
  next: 0,
  alive: 0,
  palette: [
    new THREE.Color(0xffd54f), new THREE.Color(0xff5252), new THREE.Color(0x40c4ff),
    new THREE.Color(0x69f0ae), new THREE.Color(0xe040fb), new THREE.Color(0xffffff)
  ],
  nextBurst: 2.0
};

function burst() {
  const origin = new THREE.Vector3(
    (Math.random() - 0.5) * 7,
    6 + Math.random() * 4,
    (Math.random() - 0.5) * 4
  );
  const c1 = fw.palette[(Math.random() * fw.palette.length) | 0];
  const c2 = fw.palette[(Math.random() * fw.palette.length) | 0];
  const n = 160;
  for (let k = 0; k < n; k++) {
    const idx = fw.next;
    fw.next = (fw.next + 1) % FW_N;
    const s = fw.slots[idx];
    // 球面随机方向
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const sp = Math.sqrt(1 - u * u);
    const dir = new THREE.Vector3(Math.cos(th) * sp, u, Math.sin(th) * sp);
    const speed = 2.5 + Math.random() * 5.5;
    s.pos.copy(origin).add(dir.multiplyScalar(speed * 0.12));
    s.vel.copy(dir).multiplyScalar(speed);
    s.life = s.maxLife = 1.4 + Math.random() * 1.0;
    s.size = 0.5 + Math.random() * 0.6;
    const mix = Math.random();
    s.color.copy(c1).lerp(c2, mix);
    s.gravity = 1.2 + Math.random() * 1.0;
    fPos[idx * 3] = s.pos.x; fPos[idx * 3 + 1] = s.pos.y; fPos[idx * 3 + 2] = s.pos.z;
    fCol[idx * 3] = s.color.r; fCol[idx * 3 + 1] = s.color.g; fCol[idx * 3 + 2] = s.color.b;
    fSize[idx] = s.size;
    fAlpha[idx] = 1;
    fw.alive++;
  }
  debug.particles = FW_N;
}

for (let i = 0; i < FW_N; i++) fw.slots[i] = {
  pos: new THREE.Vector3(), vel: new THREE.Vector3(),
  life: 0, maxLife: 1, size: 0.5, color: new THREE.Color(), gravity: 2
};

function updateFire(dt) {
  for (let i = 0; i < FW_N; i++) {
    const s = fw.slots[i];
    if (s.life <= 0) { fAlpha[i] = 0; continue; }
    s.life -= dt;
    if (s.life <= 0) { fAlpha[i] = 0; continue; }
    s.vel.y -= s.gravity * dt;
    s.pos.addScaledVector(s.vel, dt);
    if (s.pos.y < 0.2) { s.life = 0; fAlpha[i] = 0; continue; }
    fPos[i * 3] = s.pos.x; fPos[i * 3 + 1] = s.pos.y; fPos[i * 3 + 2] = s.pos.z;
    fCol[i * 3] = s.color.r; fCol[i * 3 + 1] = s.color.g; fCol[i * 3 + 2] = s.color.b;
    fSize[i] = s.size;
    const k = s.life / s.maxLife;
    fAlpha[i] = k > 0.6 ? 1 : k / 0.6;
  }
  fireGeo.attributes.position.needsUpdate = true;
  fireGeo.attributes.color.needsUpdate = true;
  fireGeo.attributes.aSize.needsUpdate = true;
  fireGeo.attributes.aAlpha.needsUpdate = true;
}

// ---- 生日蛋糕 ----
const cake = new THREE.Group();
scene.add(cake);

{
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(2.7, 2.9, 0.14, 40),
    new THREE.MeshStandardMaterial({ color: 0xf0f0f2, roughness: 0.45 })
  );
  plate.position.y = 0.07;
  cake.add(plate);

  const frostMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.3
  });

  // 底层（圆润的层）
  const p1 = [];
  [[0, 0], [1.75, 0], [2.05, 0.3], [2.05, 1.0], [1.65, 1.3], [1.0, 1.45], [0, 1.45]]
    .forEach(([r, y]) => p1.push(new THREE.Vector2(r, y)));
  const tier1 = new THREE.Mesh(new THREE.LatheGeometry(p1, 48), frostMat);
  tier1.position.y = 0.14;
  cake.add(tier1);

  // 上层
  const p2 = [];
  [[0, 0], [1.15, 0], [1.35, 0.22], [1.35, 0.75], [1.0, 1.0], [0, 1.0]]
    .forEach(([r, y]) => p2.push(new THREE.Vector2(r, y)));
  const tier2 = new THREE.Mesh(new THREE.LatheGeometry(p2, 40), frostMat);
  tier2.position.y = 1.59;
  cake.add(tier2);

  // 蜡烛 + 火焰
  const flames = [];
  const candleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const r = 0.72;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 14), candleMat);
    candle.position.set(x, 2.66 + 0.31, z);
    cake.add(candle);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff7b1a, emissiveIntensity: 2.2, roughness: 0.4 })
    );
    flame.position.set(x, 3.42, z);
    cake.add(flame);
    flames.push(flame);
  }

  // 蛋糕顶的小星星
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.42 : 1;
    const a = -Math.PI / 2 + (i * Math.PI) / 10;
    i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, curveSegments: 4 }),
    new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc94d, emissiveIntensity: 1.4, roughness: 0.4 })
  );
  starMesh.position.set(0, 2.62, 0);
  starMesh.scale.setScalar(0.62);
  cake.add(starMesh);

  cake.userData.flames = flames;
}

// ---- 场景切换 ----
const groups = { tree, fireworks: firePoints, cake };
const presets = {
  tree: { pos: new THREE.Vector3(0, 4.8, 14.5), look: new THREE.Vector3(0, 4.6, 0) },
  fireworks: { pos: new THREE.Vector3(0, 6.5, 15), look: new THREE.Vector3(0, 7.5, 0) },
  cake: { pos: new THREE.Vector3(0, 3.4, 10.5), look: new THREE.Vector3(0, 2.4, 0) }
};
const camPos = presets.tree.pos.clone();
const camLook = presets.tree.look.clone();
let current = 'tree';
debug.current = current;

const btns = [...document.querySelectorAll('.btn[data-scene]')];
function setScene(name) {
  if (!groups[name] || name === current) return;
  current = name;
  debug.current = name;
  btns.forEach(b => b.classList.toggle('active', b.dataset.scene === name));
  for (const k in groups) groups[k].visible = (k === name);
  if (name === 'fireworks') fw.nextBurst = 1.2;
  fadeEl.style.opacity = '1';
  setTimeout(() => { fadeEl.style.opacity = '0'; }, 260);
}
btns.forEach(b => b.addEventListener('click', () => setScene(b.dataset.scene)));
document.getElementById('full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
});
window.addEventListener('keydown', (e) => {
  if (e.key === '1') setScene('tree');
  if (e.key === '2') setScene('fireworks');
  if (e.key === '3') setScene('cake');
  if (e.key === 'f' || e.key === 'F') document.getElementById('full').click();
});

// ---- 相机视差 + 缓动 ----
const pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.getDrawingBufferSize(bufSize);
  fireMat.uniforms.uScale.value = bufSize.y / 2;
});

// ---- 主循环 ----
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // 相机：预设 + 视差 + 缓动
  const preset = presets[current];
  const swayX = Math.sin(elapsed * 0.25) * 0.35;
  const swayY = Math.sin(elapsed * 0.19) * 0.22;
  const tx = preset.pos.x + pointer.x * 0.9 + swayX;
  const ty = preset.pos.y + pointer.y * 0.6 + swayY;
  const tlX = preset.look.x - pointer.x * 0.5;
  const tlY = preset.look.y - pointer.y * 0.35;
  camPos.lerp(new THREE.Vector3(tx, ty, preset.pos.z), 0.07);
  camLook.lerp(new THREE.Vector3(tlX, tlY, preset.look.z), 0.07);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // 雪
  const arr = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW_N; i++) {
    arr[i * 3 + 1] -= snowSpeed[i] * dt;
    arr[i * 3] += Math.sin(elapsed * 1.4 + snowSeed[i]) * 0.0016;
    if (arr[i * 3 + 1] < 0) {
      arr[i * 3 + 1] = 16 + Math.random() * 2;
      arr[i * 3] = (Math.random() - 0.5) * 28;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  // 烟花
  if (current === 'fireworks') {
    fw.nextBurst -= dt;
    if (fw.nextBurst <= 0) { burst(); fw.nextBurst = 1.9 + Math.random() * 0.9; }
    updateFire(dt);
  } else {
    // 场景切回时清化
    for (let i = 0; i < FW_N; i++) { fw.slots[i].life = 0; fAlpha[i] = 0; }
    fireGeo.attributes.aAlpha.needsUpdate = true;
  }

  // 蜡烛火焰闪烁
  if (current === 'cake') {
    for (const f of cake.userData.flames) {
      const s = 1 + Math.sin(elapsed * 18 + f.position.x * 12) * 0.18 + Math.random() * 0.12;
      f.scale.setScalar(s);
      f.material.emissiveIntensity = 1.8 + Math.random() * 1.4;
    }
  }

  // 星星微微闪烁
  // （静态点，省略逐帧更新）

  renderer.render(scene, camera);
  debug.frames++;
}

animate();

// ---- 调试接口（供测试/自动化使用）----
debug.setScene = setScene;
debug.info = () => ({
  frames: debug.frames,
  current: debug.current,
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  alive: fw.slots.filter(s => s.life > 0).length
});
