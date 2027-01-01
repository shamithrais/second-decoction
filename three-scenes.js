/* Second Decoction: Three.js scenes.
   Hero: a static upright steel tumbler with strong filter coffee and steam.
   Beans: a stand-up pouch whose label and paper colour follow the blend you point at.
   Every colour in the scenes is derived from the six CSS tokens. */
import * as THREE from './assets/vendor/three.module.min.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const EPS = 0.0002;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const damp = (dt, rate) => 1 - Math.exp(-dt * rate);

/* ---------- Tokens: OKLCH to linear sRGB ---------- */
const TOK = {
  decoction: [0.27, 0.045, 50],
  milk: [0.93, 0.025, 85],
  ink: [0.20, 0.03, 50],
  froth: [0.97, 0.012, 90],
  davara: [0.44, 0.12, 255]
};

function oklchToLinear(L, C, H) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, 0, 1),
    clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, 0, 1),
    clamp(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s, 0, 1)
  ];
}

const tok = (name) => oklchToLinear(TOK[name][0], TOK[name][1], TOK[name][2]);

function mixLin(a, b, t) {
  const A = typeof a === 'string' ? tok(a) : a;
  const B = typeof b === 'string' ? tok(b) : b;
  return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
}

function mixTok(a, b, t) {
  const A = typeof a === 'string' ? TOK[a] : a;
  const B = typeof b === 'string' ? TOK[b] : b;
  return oklchToLinear(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}

function col(linear, k = 1) {
  return new THREE.Color().setRGB(
    clamp(linear[0] * k, 0, 8),
    clamp(linear[1] * k, 0, 8),
    clamp(linear[2] * k, 0, 8)
  );
}

function linToSrgb(c) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function hex(linear) {
  return '#' + linear.map((v) => {
    const n = Math.round(clamp(linToSrgb(v), 0, 1) * 255);
    return n.toString(16).padStart(2, '0');
  }).join('');
}

/* ---------- Renderer ---------- */
function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  return renderer;
}

/* ---------- Studio environment: softboxes built from the tokens ---------- */
function makeEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = col(tok('decoction'), 0.25);

  const room = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.MeshBasicMaterial({ color: col(mixTok('decoction', 'ink', 0.4), 0.4), side: THREE.BackSide })
  );
  env.add(room);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(16, 48),
    new THREE.MeshBasicMaterial({ color: col(tok('decoction'), 0.5) })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.1;
  env.add(floor);

  const card = (w, h, linear, k, x, y, z) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: col(linear, k), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0.5, 0);
    env.add(m);
  };

  // Key: froth softbox, top left.
  card(3.6, 5.2, tok('froth'), 13, -3.6, 4.6, 4.4);
  // Tall front-left strip: the long clean highlight on the steel.
  card(1.5, 6.2, tok('froth'), 8, -1.9, 2.4, 5.6);
  // Cool davara strip low right, the blue streak on the steel.
  card(4.2, 0.2, mixTok('davara', 'froth', 0.35), 3.4, 3.6, 0.4, 2.6);
  // Warm milk fill, front right.
  card(3.0, 3.8, tok('milk'), 2.6, 3.8, 2.6, 4.2);
  // Back rim light.
  card(2.2, 5.8, tok('froth'), 5.5, 0.4, 3.2, -4.2);
  // Low warm bounce.
  card(5.0, 2.2, mixTok('decoction', 'milk', 0.55), 1.2, -2.6, 0.3, -3.2);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(env, 0.035, 0.05, 100);
  pmrem.dispose();
  env.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return target.texture;
}

/* ---------- Brushed steel ---------- */
function brushedMap() {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#4e4e4e';
  g.fillRect(0, 0, N, N);
  let seed = 987654321;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4200; i++) {
    const y = rnd() * N;
    const v = Math.floor(64 + rnd() * 92);
    g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.05 + rnd() * 0.22).toFixed(3) + ')';
    g.lineWidth = 0.5 + rnd() * 2;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(N, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 7);
  return t;
}

let sharedBrush = null;

function steelMaterial(env, intensity = 1) {
  if (!sharedBrush) sharedBrush = brushedMap();
  return new THREE.MeshPhysicalMaterial({
    color: col(mixTok('milk', 'froth', 0.55)),
    metalness: 1,
    roughness: 1,
    roughnessMap: sharedBrush,
    anisotropy: 0.55,
    anisotropyRotation: Math.PI / 2,
    envMap: env,
    envMapIntensity: intensity
  });
}

/* ---------- Lathe helper ---------- */
const V = (x, y) => new THREE.Vector2(x, y);

function arc(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push(V(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return out;
}

function lathe(points, segments = 96) {
  let total = 0;
  const acc = [0];
  for (let j = 1; j < points.length; j++) {
    total += points[j].distanceTo(points[j - 1]);
    acc.push(total);
  }
  const geo = new THREE.LatheGeometry(points, segments);
  const uv = geo.attributes.uv;
  const n = points.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, acc[i % n] / total);
  uv.needsUpdate = true;
  return geo;
}

function davaraPoints(R = 1.74, H = 0.36, rimR = 0.05, footR = 1.05, wellY = 0.055) {
  const cx = R - rimR;
  const cy = H - rimR;
  return [
    V(EPS, 0), V(footR, 0), V(footR + 0.07, 0.018),
    V(footR + (R - footR) * 0.55, H * 0.2),
    V(R - 0.14, H * 0.55),
    V(cx, cy - 0.001),
    ...arc(cx, cy, rimR, 0, Math.PI, 10),
    V(R - 0.14, H * 0.6),
    V(footR + (R - footR) * 0.55, wellY * 1.15),
    V(footR + 0.05, wellY),
    V(footR * 0.55, wellY * 0.94),
    V(EPS, wellY * 0.92)
  ];
}

/* ---------- Soft contact shadow ---------- */
let blobTex = null;

function addBlob(parent, radius, opacity, x, y, z, squashZ = 1) {
  if (!blobTex) {
    const N = 256;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.42)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, N, N);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: blobTex,
      color: col(tok('ink')),
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.scale.set(1, squashZ, 1);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

/* ---------- Coffee surface shader ---------- */
function coffeeMaterial(mix) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRipple: { value: 0 },
      uMix: { value: mix },
      uDec: { value: col(tok('decoction')) },
      uMilk: { value: col(tok('milk')) },
      uFroth: { value: col(tok('froth')) },
      uCrema: { value: col(mixTok('decoction', 'milk', 0.62)) }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec2 vPlane;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vPlane = position.xz;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uRipple, uMix;
      uniform vec3 uDec, uMilk, uFroth, uCrema;
      varying vec2 vUv;
      varying vec2 vPlane;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * noise(p);
          p = p * 2.03 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return s;
      }
      float bubbles(vec2 p) {
        p *= 13.0;
        vec2 i = floor(p);
        vec2 f = fract(p) - 0.5;
        vec2 o = vec2(hash21(i), hash21(i + vec2(7.1, 3.7))) - 0.5;
        float d = length(f - o * 0.55);
        return smoothstep(0.26, 0.10, d) * smoothstep(0.02, 0.09, d);
      }

      void main() {
        vec2 uv = vUv * 2.0 - 1.0;
        float r = length(uv);

        float n1 = fbm(vPlane * 3.4 + vec2(0.0, uTime * 0.025));
        float n2 = fbm(vPlane * 9.0 + vec2(1.7, -uTime * 0.02));

        // Liquid: milk at low strength, dark decoction at high.
        vec3 liquid = mix(uDec, uMilk, clamp(uMix * 1.1 - 0.06 + 0.2 * (n1 - 0.5), 0.0, 1.0));

        // Crema ring around the inside of the tumbler.
        float cremaMask = smoothstep(0.38, 0.70, fbm(vPlane * 5.6 + vec2(3.1, 1.7) + uTime * 0.012));
        cremaMask *= smoothstep(0.05, 0.9, r) * (0.35 + 0.65 * uMix);
        vec3 crema = mix(uCrema, uFroth, 0.25 + 0.5 * n2);
        liquid = mix(liquid, crema, clamp(cremaMask, 0.0, 1.0) * 0.85);

        // Pale foam for the milky stops.
        float foam = smoothstep(0.5, 0.88, fbm(vPlane * 4.2 + 9.0 + vec2(uTime * 0.01, 0.0)));
        foam *= uMix * (1.0 - 0.45 * r);
        liquid = mix(liquid, uFroth, clamp(foam, 0.0, 1.0) * 0.8);

        // Tiny bubbles.
        float bub = bubbles(vPlane * 1.05 + vec2(0.3, 0.7) + uTime * 0.006);
        liquid = mix(liquid, uFroth, bub * (0.2 + 0.35 * uMix) * smoothstep(0.15, 0.55, n2));

        // Ripple from a strength change.
        float k = 26.0;
        float amp = uRipple * exp(-r * 1.6);
        vec2 rad = uv / (r + 0.0001);
        vec2 grad = rad * amp * k * cos(r * k - uTime * 6.0) * 0.05;

        vec3 N = normalize(vec3(uv.x * 0.09 - grad.x, 1.0, uv.y * 0.09 - grad.y));
        vec3 Vd = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(-0.45, 0.88, 0.3));
        vec3 H = normalize(L + Vd);
        float spec = pow(max(dot(N, H), 0.0), 110.0);
        float fres = pow(1.0 - max(dot(N, Vd), 0.0), 3.0);

        vec3 c = liquid + uFroth * (spec * 1.25 + fres * 0.08);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

/* ---------- Steam: instanced billboards with scrolling fbm ---------- */
function makeSteam(count, opacity) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const seeds = new Float32Array(count * 4);
  let seed = 20270101;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    seeds[i * 4 + 0] = (rnd() - 0.5) * 0.55;
    seeds[i * 4 + 1] = (rnd() - 0.5) * 0.35;
    seeds[i * 4 + 2] = rnd();
    seeds[i * 4 + 3] = rnd();
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uA: { value: col(mixTok('froth', 'milk', 0.45)) },
      uB: { value: col(tok('froth')) }
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    premultipliedAlpha: false,
    side: THREE.FrontSide,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;

      void main() {
        vUv = uv;
        float age = fract(aSeed.z + uTime * (0.065 + 0.035 * aSeed.w));
        vec3 base = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        base.x += aSeed.x * (0.35 + 0.9 * age) + sin(uTime * 0.55 + aSeed.z * 6.283) * 0.16 * age;
        base.z += aSeed.y;
        base.y += age * 1.75;

        vec2 size = vec2(0.5, 0.95) * (0.7 + 0.5 * aSeed.w);
        vec2 q = position.xy * size;
        float ca = cos(aSeed.x * 2.2), sa = sin(aSeed.x * 2.2);
        q = mat2(ca, -sa, sa, ca) * q;

        vec4 centerView = viewMatrix * vec4(base, 1.0);
        centerView.xy += q;
        gl_Position = projectionMatrix * centerView;
        vAge = age;
        vSeed = aSeed.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      uniform vec3 uA, uB;
      varying vec2 vUv;
      varying float vAge;
      varying float vSeed;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * noise(p);
          p = p * 2.03 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return s;
      }

      void main() {
        float edge =
          smoothstep(0.0, 0.28, vUv.x) * (1.0 - smoothstep(0.72, 1.0, vUv.x)) *
          smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.5, 1.0, vUv.y));
        float n = fbm(vec2(vUv.x * 2.2 + vSeed * 7.0, vUv.y * 1.8 - uTime * 0.085 + vSeed * 3.0));
        float wisp = smoothstep(0.4, 0.78, n);
        float fade = smoothstep(0.0, 0.16, vAge) * (1.0 - smoothstep(0.55, 1.0, vAge));
        float alpha = edge * wisp * fade * uOpacity;
        if (alpha < 0.008) discard;
        vec3 c = mix(uA, uB, clamp(n * 1.2, 0.0, 1.0));
        gl_FragColor = vec4(c, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const identity = new THREE.Matrix4();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, identity);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return mesh;
}

/* =====================================================================
   HERO: a single upright steel tumbler with coffee and steam
   ===================================================================== */
function initHero(canvas) {
  const figure = canvas.closest('.hero__figure');
  const heroEl = canvas.closest('.hero');
  if (!figure || !heroEl) return false;

  let renderer;
  try {
    renderer = makeRenderer(canvas);
  } catch (err) {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));

  const scene = new THREE.Scene();
  // Camera positioned back and slightly elevated so the whole tumbler, davara,
  // frothy coffee surface, and steam sit cleanly inside the frame without clipping.
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 2.45, 7.2);
  camera.lookAt(0, 1.22, 0);

  const env = makeEnvironment(renderer);

  const can = new THREE.Group();
  can.position.set(0, 0, 0);
  scene.add(can);

  // Davara (saucer) underneath the steel tumbler.
  const davaraMat = steelMaterial(env, 1.15);
  const davara = new THREE.Mesh(lathe(davaraPoints(1.36, 0.32, 0.045, 0.86, 0.05), 96), davaraMat);
  davara.position.y = 0;
  can.add(davara);

  // Tumbler: thin steel shell, rolled rim, inner wall.
  const H = 2.35;
  const rBase = 0.62;
  const rTop = 0.80;
  const wall = 0.034;
  const rimR = 0.030;
  const cx = rTop - rimR;
  const cy = H - rimR;
  const tumblerPts = [
    V(EPS, 0), V(rBase - 0.06, 0), V(rBase - 0.02, 0.012), V(rBase, 0.05), V(rBase + 0.006, 0.1),
    V(0.70, 0.95), V(0.76, 1.75), V(cx, cy - 0.001),
    ...arc(cx, cy, rimR, 0, Math.PI, 12),
    V(0.732, 1.75), V(0.678, 0.95), V(rBase - wall, 0.12), V(rBase - wall - 0.01, 0.075), V(EPS, 0.07)
  ];
  const tumblerMat = steelMaterial(env, 1.22);
  const tumbler = new THREE.Mesh(lathe(tumblerPts, 128), tumblerMat);
  tumbler.position.y = 0.05;
  can.add(tumbler);

  // Coffee surface inside the tumbler.
  const coffeeMat = coffeeMaterial(0.47);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.715, 96).rotateX(-Math.PI / 2), coffeeMat);
  coffee.position.y = 0.05 + 2.08;
  can.add(coffee);

  // Steam from the coffee surface.
  const steamMesh = makeSteam(10, 0.50);
  const steamMat = steamMesh.material;
  steamMesh.position.set(0, 0.05 + 2.11, 0);
  can.add(steamMesh);

  // Contact shadow under the davara.
  addBlob(can, 1.65, 0.5, 0, -0.01, 0, 0.88);

  /* Static strong coffee: fixed dark decoction, no slider, no tilt. */
  const targetMix = 0.02;
  const ripple = 0;
  let still = reduceMotion.matches;

  /* Loop state */
  let last = performance.now();
  let t = 0;
  let steamTime = 0;
  let intro = still ? 1 : 0;
  let mixCur = targetMix;
  let visible = true;

  function resize() {
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 400;
    if (w < 2 || h < 2) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;

    if (!still) {
      t += dt;
      if (intro < 1) intro = Math.min(1, intro + dt / 1.4);
    }
    if (!still) steamTime += dt;

    mixCur = targetMix;

    const e = easeOut(intro);
    // Upright, still can: gentle rise without clipping the base.
    can.position.y = (1 - e) * -0.25;
    can.rotation.set(0, 0, 0);
    can.scale.setScalar(lerp(0.94, 1, e));

    coffeeMat.uniforms.uTime.value = still ? 0 : t;
    coffeeMat.uniforms.uMix.value = mixCur;
    coffeeMat.uniforms.uRipple.value = ripple;
    steamMat.uniforms.uTime.value = still ? 0 : steamTime;

    renderer.render(scene, camera);
  }

  resize();
  // Resize a few times after layout settles (fonts/images).
  window.setTimeout(resize, 50);
  window.setTimeout(resize, 250);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      last = performance.now();
    }, { rootMargin: '120px 0px' }).observe(canvas);
  }

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', () => {
      still = reduceMotion.matches;
      if (still) { intro = 1; steamTime = 0; }
    });
  }

  renderer.setAnimationLoop(frame);
  figure.classList.add('is-gl');
  return true;
}

/* =====================================================================
   BEANS: stand-up pouch
   ===================================================================== */
const blendCopy = [
  { name: 'House blend 80:20 chicory', price: '\u20B9240', tone: 0.3 },
  { name: 'Pure Arabica', price: '\u20B9380', tone: 0.45 },
  { name: 'Peaberry', price: '\u20B9420', tone: 0.38 }
];
const blendAccents = [
  mixTok('decoction', 'milk', 0.5),
  tok('davara'),
  mixTok('decoction', 'davara', 0.4)
];

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function roundedRectGeometry(w, h, r) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 14);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function pouchShape() {
  const wb = 0.74, wt = 0.64, yb = -1.5, yt = 1.36, r = 0.16;
  const s = new THREE.Shape();
  s.moveTo(-wb + r, yb);
  s.lineTo(wb - r, yb);
  s.quadraticCurveTo(wb, yb, wb, yb + r);
  s.lineTo(wt, yt - r);
  s.quadraticCurveTo(wt, yt, wt - r, yt);
  s.lineTo(-wt + r, yt);
  s.quadraticCurveTo(-wt, yt, -wt, yt - r);
  s.lineTo(-wb, yb + r);
  s.quadraticCurveTo(-wb, yb, -wb + r, yb);
  return s;
}

function wrapLabel(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  words.forEach((word) => {
    const test = cur ? cur + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = test;
    }
  });
  if (cur) lines.push(cur);
  return lines;
}

function drawLabel(ctx, W, H, index) {
  const froth = hex(tok('froth'));
  const ink = hex(tok('ink'));
  const dec = hex(tok('decoction'));
  const accent = hex(blendAccents[index]);
  const copy = blendCopy[index];

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = froth;
  ctx.fillRect(0, 0, W, H);

  // Top band with the brand.
  ctx.fillStyle = dec;
  ctx.fillRect(0, 0, W, 196);
  ctx.fillStyle = froth;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 50px Besley, Georgia, serif';
  ctx.fillText('Second Decoction', W / 2, 122);

  // Accent strip.
  ctx.fillStyle = accent;
  ctx.fillRect(0, 196, W, 14);

  // Blend name, wrapped.
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.font = '800 86px Besley, Georgia, serif';
  const lines = wrapLabel(ctx, copy.name, W - 128);
  let y = 380;
  lines.forEach((line) => {
    ctx.fillText(line, 64, y);
    y += 88;
  });

  // Price and weight.
  const priceY = Math.min(y + 46, H - 240);
  ctx.font = '800 78px Besley, Georgia, serif';
  ctx.fillText(copy.price, 64, priceY);
  ctx.textAlign = 'right';
  ctx.font = '600 42px Figtree, system-ui, sans-serif';
  ctx.fillText('250 g.', W - 64, priceY);

  // Footer rule, dial mark and valve.
  ctx.fillStyle = dec;
  ctx.fillRect(64, H - 158, W - 128, 3);

  ctx.beginPath();
  ctx.arc(100, H - 90, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = froth;
  ctx.beginPath();
  ctx.arc(100, H - 90, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = dec;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(W - 100, H - 90, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = dec;
  ctx.beginPath();
  ctx.arc(W - 100, H - 90, 11, 0, Math.PI * 2);
  ctx.fill();
}

function initBag(canvas) {
  const stage = canvas.closest('.bag-stage');
  const section = canvas.closest('.beans');
  if (!stage || !section) return false;

  let renderer;
  try {
    renderer = makeRenderer(canvas);
  } catch (err) {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1.1, 0.1, 60);
  camera.position.set(0, 0.35, 8.35);
  camera.lookAt(0, -0.04, 0);

  const env = makeEnvironment(renderer);

  // Warm studio light on top of the environment map.
  const key = new THREE.DirectionalLight(col(tok('froth')), 1.9);
  key.position.set(-2.6, 4.2, 5.5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(col(mixTok('milk', 'davara', 0.1)), 0.9);
  fill.position.set(3.5, 1.2, 4.0);
  scene.add(fill);
  const hemi = new THREE.HemisphereLight(col(tok('froth')), col(tok('decoction')), 0.8);
  scene.add(hemi);

  const bag = new THREE.Group();
  bag.position.x = 0.12;
  bag.scale.setScalar(1.12);
  scene.add(bag);

  // Pouch.
  const bagMat = new THREE.MeshPhysicalMaterial({
    color: col(mixLin('milk', 'decoction', blendCopy[0].tone)),
    roughness: 0.52,
    metalness: 0,
    clearcoat: 0.32,
    clearcoatRoughness: 0.45,
    sheen: 0.4,
    sheenColor: col(tok('froth')),
    sheenRoughness: 0.6,
    envMap: env,
    envMapIntensity: 0.75
  });
  const pouchGeo = new THREE.ExtrudeGeometry(pouchShape(), {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.12,
    bevelSegments: 6,
    curveSegments: 12,
    steps: 1
  });
  pouchGeo.translate(0, 0, -0.18);
  const pouch = new THREE.Mesh(pouchGeo, bagMat);
  bag.add(pouch);

  // Heat seal band and metal clip.
  const sealMat = new THREE.MeshPhysicalMaterial({
    color: col(mixTok('decoction', 'ink', 0.35)),
    roughness: 0.58,
    metalness: 0.15,
    clearcoat: 0.2,
    clearcoatRoughness: 0.6,
    envMap: env,
    envMapIntensity: 0.7
  });
  const seal = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.2, 0.74), sealMat);
  seal.position.set(0, 1.4, 0);
  bag.add(seal);

  const clipMat = steelMaterial(env, 0.95);
  const clip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.56, 20), clipMat);
  clip.rotation.z = Math.PI / 2;
  clip.position.set(0, 1.37, 0.17);
  bag.add(clip);

  // Printed label.
  const lw = 720, lh = 1136;
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = lw;
  labelCanvas.height = lh;
  const ctx = labelCanvas.getContext('2d');
  drawLabel(ctx, lw, lh, 0);
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false });
  const label = new THREE.Mesh(roundedRectGeometry(1.04, 1.6, 0.06), labelMat);
  label.position.set(0, 0.0, 0.346);
  bag.add(label);

  if (document.fonts && document.fonts.ready) {
    const redraw = () => {
      drawLabel(ctx, lw, lh, blendIndex);
      labelTex.needsUpdate = true;
    };
    Promise.all([
      document.fonts.load('800 86px Besley'),
      document.fonts.load('600 42px Figtree')
    ]).then(redraw).catch(() => {});
    document.fonts.ready.then(redraw);
  }

  // Ground shadow stays put while the bag moves.
  addBlob(scene, 1.4, 0.55, 0.14, -1.87, 0.02, 0.82);

  /* State */
  let blendIndex = 0;
  let targetColor = new THREE.Color().setRGB(blendColorsFor(0)[0], blendColorsFor(0)[1], blendColorsFor(0)[2]);
  let kick = 0;
  let paused = false;
  let still = reduceMotion.matches;

  function blendColorsFor(i) {
    return mixLin('milk', 'decoction', blendCopy[i].tone);
  }

  function setBlend(index) {
    if (index < 0 || index > 2 || index === blendIndex) return;
    blendIndex = index;
    const c = blendColorsFor(index);
    targetColor.setRGB(c[0], c[1], c[2]);
    drawLabel(ctx, lw, lh, index);
    labelTex.needsUpdate = true;
    kick = still ? 0 : 1;
  }

  window.addEventListener('decoction:blend', (event) => {
    if (event.detail && typeof event.detail.index === 'number') setBlend(event.detail.index);
  });

  /* Pointer tilt across the section */
  let px = 0, py = 0, tx = 0, ty = 0;
  if (finePointer.matches) {
    section.addEventListener('pointermove', (event) => {
      const r = section.getBoundingClientRect();
      tx = clamp(((event.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      ty = clamp(((event.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    });
    section.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  }

  let last = performance.now();
  let t = 0;
  let intro = still ? 1 : 0;
  let visible = false;
  let seen = false;

  function resize() {
    const w = canvas.clientWidth || 420;
    const h = canvas.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;

    if (!still) {
      t += dt;
      if (intro < 1) intro = Math.min(1, intro + dt / 1.1);
    }
    kick = still ? 0 : Math.max(0, kick - dt * 2.4);
    px = still ? 0 : lerp(px, tx, damp(dt, 4));
    py = still ? 0 : lerp(py, ty, damp(dt, 4));

    bagMat.color.lerp(targetColor, still ? 1 : damp(dt, 6));

    const e = easeOut(intro);
    const k = kick * Math.cos((1 - kick) * 16);
    bag.position.y = (1 - e) * -1.1 + (still ? 0 : Math.sin(t * 1.1) * 0.035);
    bag.rotation.y = still ? -0.24 : -0.26 + Math.sin(t * 0.5) * 0.07 + px * 0.42;
    bag.rotation.x = still ? 0.03 : 0.04 + py * 0.1 - Math.sin(t * 0.8) * 0.012;
    bag.rotation.z = still ? 0 : Math.sin(t * 0.42) * 0.015;
    bag.scale.set(1.12 * (1 - 0.035 * k), 1.12 * (1 + 0.06 * k), 1.12 * (1 - 0.035 * k));

    renderer.render(scene, camera);
  }

  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !seen) { seen = true; last = performance.now(); }
    }, { rootMargin: '160px 0px' }).observe(canvas);
  } else {
    visible = true;
  }

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', () => {
      still = reduceMotion.matches;
      if (still) intro = 1;
    });
  }

  renderer.setAnimationLoop(frame);
  stage.classList.add('has-three');
  return true;
}

/* =====================================================================
   Boot
   ===================================================================== */
function boot() {
  if (!window.WebGLRenderingContext) return;
  const heroCanvas = document.querySelector('.gl--hero');
  const bagCanvas = document.querySelector('.gl--bag');
  if (heroCanvas) {
    try { initHero(heroCanvas); } catch (err) { /* photo stays as the hero */ }
  }
  if (bagCanvas) {
    try { initBag(bagCanvas); } catch (err) { /* basket stands alone */ }
  }
}

boot();
