/* LAVASOME v3 — 「현무암을 지나온 물」 3D 장면
   구멍 숭숭한 현무암을 코드로 깎아 만든다(사진·모델 파일 없음).
   스크롤하면 돌이 돌고, 아래쪽에 물방울이 맺혀 떨어지고, 물결이 퍼진다.
   WebGL 이나 GSAP 이 없거나 '동작 줄이기'면 아무것도 하지 않는다 —
   그러면 CSS 가 세 단계 글을 목록으로 펼쳐 보여 준다. */
import * as THREE from './vendor/three.module.min.js';

const sec = document.querySelector('[data-flow]');
const canvas = sec && sec.querySelector('[data-flow-gl]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}


/* ── 잡음 함수 ───────────────────────────── */
function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return l(l(l(c(0,0,0), c(1,0,0), u), l(c(0,1,0), c(1,1,0), u), v),
           l(l(c(0,0,1), c(1,0,1), u), l(c(0,1,1), c(1,1,1), u), v), w) * 2 - 1;
}
function fbm(x, y, z, oct) {
  let a = .5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2.03; a *= .5; }
  return s;
}
// 셀(워리) 잡음: 가장 가까운 점까지 거리 — 작을수록 구멍 한가운데
function worley(x, y, z, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let d1 = 9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k;
    const px = cx + hash3(cx, cy, cz + seed), py = cy + hash3(cx + 31, cy, cz + seed), pz = cz + hash3(cx, cy + 57, cz + seed);
    const dx = px - x, dy = py - y, dz = pz - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < d1) d1 = d;
  }
  return Math.sqrt(d1);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ── 현무암 만들기 ───────────────────────── */
function makeStone(mobile) {
  const geo = new THREE.SphereGeometry(1, mobile ? 170 : 260, mobile ? 130 : 200);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  // 깨진 면: 몇 개의 평면으로 덩어리를 잘라 낸다(현무암 조각의 각진 면)
  const cuts = [
    [new THREE.Vector3(.2, 1, .25).normalize(), .78],
    [new THREE.Vector3(-1, .15, .35).normalize(), .9],
    [new THREE.Vector3(.75, -.35, .9).normalize(), .86],
    [new THREE.Vector3(-.2, -1, -.3).normalize(), .74],
    [new THREE.Vector3(.95, .2, -.55).normalize(), .92]
  ];
  const c0 = new THREE.Color('#2e2c29'), c1 = new THREE.Color('#1b1a18'), cDeep = new THREE.Color('#070706'), cWarm = new THREE.Color('#3b2f28');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x, ny = v.y, nz = v.z;
    // 덩어리 모양(불규칙)
    let r = 1 + .3 * fbm(nx * .7 + 3.1, ny * .7, nz * .7, 4);
    let flat = 0;
    for (const [n, d] of cuts) {
      const k = nx * n.x + ny * n.y + nz * n.z;
      if (k > 0) { const lim = d / k; if (lim < r + .1) { flat = Math.max(flat, Math.min(1, (r - lim) * 6)); r = smin(r, lim, .14); } }
    }
    // 구멍: 큰 것, 중간, 아주 작은 것
    const w1 = worley(nx * 5.2, ny * 5.2, nz * 5.2, 11);
    const w2 = worley(nx * 11, ny * 11, nz * 11, 23);
    const w3 = worley(nx * 23, ny * 23, nz * 23, 37);
    const pit1 = 1 - smooth(.06, .36, w1);
    const pit2 = 1 - smooth(.05, .3, w2);
    const pit3 = 1 - smooth(.04, .26, w3);
    r -= pit1 * .075 + pit2 * .032 + pit3 * .012;
    r += .01 * fbm(nx * 30, ny * 30, nz * 30, 2);
    v.set(nx * r * 1.18, ny * r * .92, nz * r * 1.0);
    pos.setXYZ(i, v.x, v.y, v.z);
    const occ = Math.min(1, pit1 * 1.2 + pit2 * .8 + pit3 * .35);
    const mott = fbm(nx * 3 + 9, ny * 3, nz * 3, 3) * .5 + .5;
    c.copy(c1).lerp(c0, mott).lerp(cWarm, smooth(.62, .9, mott) * .35).lerp(cDeep, occ * .92);
    if (flat > 0) c.lerp(c0, flat * .25); // 깨진 면은 조금 밝게
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/* ── 물방울 모양 ─────────────────────────── */
function makeDrop() {
  const geo = new THREE.SphereGeometry(1, 64, 48);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = (v.y + 1) / 2;             // 0 아래 … 1 위
    const pinch = 1 - .78 * Math.pow(t, 2.2);
    v.x *= pinch; v.z *= pinch; v.y *= 1.18;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ── 반사용 환경: 어두운 방 + 위쪽 긴 빛 ─── */
function makeEnv(renderer) {
  const scene = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 64, 32);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: [
      'varying vec3 vP;',
      'void main(){',
      '  float top = smoothstep(.55,.95,vP.y);',
      '  float strip = smoothstep(.06,.0,abs(vP.x - .35)) * smoothstep(-.2,.6,vP.y);',
      '  float rim = smoothstep(.7,1.,-vP.z) * .25;',
      '  vec3 c = vec3(.035,.035,.034) + vec3(.82,.88,.88)*top*.9 + vec3(1.)*strip*1.4 + vec3(.55,.68,.7)*rim;',
      '  gl_FragColor = vec4(c,1.);',
      '}'
    ].join('\n')
  });
  scene.add(new THREE.Mesh(g, m));
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, .02);
  pm.dispose();
  return rt.texture;
}

function init() {
  const mobile = innerWidth < 961;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
  camera.position.set(0, 0, 9);

  const hemi = new THREE.HemisphereLight(0xcfd8d8, 0x141210, .35);
  const key = new THREE.DirectionalLight(0xfff4ea, 3.2); key.position.set(4, 3.5, 3);
  const rim = new THREE.DirectionalLight(0xa9c2c4, 6); rim.position.set(-5, 2.5, -4);
  const rim2 = new THREE.DirectionalLight(0xa9c2c4, 2.5); rim2.position.set(5, -1, -4);
  const under = new THREE.DirectionalLight(0x6f8a8d, .8); under.position.set(0, -4, 2);
  scene.add(hemi, key, rim, rim2, under);

  const stone = new THREE.Mesh(makeStone(mobile), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, envMapIntensity: .55 }));
  const holder = new THREE.Group();
  holder.add(stone);
  scene.add(holder);

  // 돌의 가장 아래 지점(물방울이 맺히는 곳)
  stone.geometry.computeBoundingBox();
  const bottomY = stone.geometry.boundingBox.min.y;

  // 물방울: 투명 굴절 대신 가장자리 반사(프레넬)와 하이라이트로 그린다 — 어두운 바탕에서 더 물답다
  const drop = new THREE.Mesh(makeDrop(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: [
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vec3 n = normalize(vN); vec3 v = normalize(vV);',
      '  float f = pow(1. - max(dot(n, v), 0.), 2.4);',
      '  vec3 l = normalize(vec3(.5, .8, .6));',
      '  float spec = pow(max(dot(reflect(-l, n), v), 0.), 90.) * 1.6;',
      '  float spec2 = pow(max(dot(reflect(-normalize(vec3(-.6,.2,.5)), n), v), 0.), 30.) * .35;',
      '  float caust = smoothstep(.2, .9, -n.y) * .25;',
      '  vec3 body = vec3(.62, .74, .75);',
      '  vec3 c = body * (.18 + caust) + vec3(.86, .95, .96) * f + vec3(1.) * (spec + spec2);',
      '  float a = clamp(.16 + f * .85 + spec + caust * .6, 0., 1.);',
      '  gl_FragColor = vec4(c, a);',
      '}'
    ].join('\n')
  }));
  drop.scale.setScalar(0);
  scene.add(drop);

  const ripple = sec.querySelector('.flow__ripple');
  const steps = [].slice.call(sec.querySelectorAll('.flow__steps li'));
  const bar = sec.querySelector('[data-flow-bar]');

  sec.classList.add('has-gl'); // 먼저 붙여야 캔버스가 보이고 크기를 잴 수 있다
  let W = 0, H = 0, base = 1;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    base = innerWidth < 961 ? .82 : Math.min(1.3, Math.max(.9, H / 800));
    holder.scale.setScalar(base);
  }
  resize();
  addEventListener('resize', resize);


  // 스크롤 진행도
  let prog = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
  const st = ScrollTrigger.create({
    trigger: sec.querySelector('.flow__pin'),
    start: 'top top', end: () => '+=' + Math.round(innerHeight * 2.4),
    pin: true, scrub: true, anticipatePin: 1, refreshPriority: 1,
    onUpdate: (s) => { prog = s.progress; }
  });
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  sec.addEventListener('pointermove', (e) => {
    tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5;
  });

  let visible = false, raf = 0, last = performance.now(), t = 0, stepIdx = -1, dropped = false;
  const tmp = new THREE.Vector3();

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    const p = prog;

    // 돌: 천천히 돌고, 마우스 쪽으로 살짝 기운다
    holder.rotation.y = p * Math.PI * 1.6 + t * .06 + mx * .35;
    holder.rotation.x = .18 + my * .25 + Math.sin(t * .4) * .02;
    holder.rotation.z = -.06 + mx * .05;
    holder.position.y = .25 + Math.sin(t * .6) * .03 - p * .15;

    // 물방울: 맺힘(0.18~0.55) → 떨어짐(0.55~0.72)
    const sY = holder.position.y + bottomY * base * .86;
    const grow = smooth(.18, .55, p);
    const fall = smooth(.55, .72, p);
    const dropY = sY - .12 * base - grow * .1 - fall * fall * 3.1;
    drop.position.set(0, dropY, .1);
    const sc = .16 * base * grow;
    drop.scale.set(sc * (1 - fall * .15), sc * (1 + fall * .45), sc * (1 - fall * .15));
    drop.visible = grow > .01 && p < .74;

    // 물결: 떨어진 자리(화면 좌표)에
    if (p >= .71 && !dropped) {
      dropped = true;
      tmp.set(0, sY - .22 * base - 3.1, .1).project(camera);
      ripple.style.top = ((-tmp.y * .5 + .5) * 100) + '%';
      sec.classList.remove('is-drop'); void sec.offsetWidth; sec.classList.add('is-drop');
    } else if (p < .66 && dropped) { dropped = false; sec.classList.remove('is-drop'); }

    // 세 단계 글
    const idx = p < .34 ? 0 : p < .68 ? 1 : 2;
    if (idx !== stepIdx) { stepIdx = idx; steps.forEach((li, i) => li.classList.toggle('is-on', i === idx)); }
    if (bar) bar.style.transform = 'scaleX(' + p + ')';

    renderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }, { rootMargin: '100px' }).observe(sec.querySelector('.flow__pin'));
}

if (sec && canvas && !reduced && window.gsap && window.ScrollTrigger && webglOK()) init();
