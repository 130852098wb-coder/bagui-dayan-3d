import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";

const isMobile = /iPhone|iPad|iPod|Android|Mobile|MicroMessenger/i.test(navigator.userAgent) || window.innerWidth < 768;
const isPortrait = () => window.innerHeight > window.innerWidth;

// Measured World Labs Atlas 3D landmarks (Y-up, right-handed RUB)
const STAGE = new THREE.Vector3(-0.024, 0.24, -11.966);
const CEIL_Y = 11.4;
const BRIDGE_L = new THREE.Vector3(-1.42, 4.66, -25.15);
const BRIDGE_R = new THREE.Vector3(4.32, 5.04, -20.65);
const BRIDGE_TAN = new THREE.Vector3().subVectors(BRIDGE_R, BRIDGE_L).setY(0).normalize();
const BRIDGE_FRONT = new THREE.Vector3(-BRIDGE_TAN.z, 0, BRIDGE_TAN.x).normalize();

// Centered on the visible inner-middle South mountain scrims flanking the limestone cleft
const SE_MID = new THREE.Vector3(6.42, 5.85, -1.92);
const SE_NORM = new THREE.Vector3(-0.745, 0, -0.667).normalize();
const SW_MID = new THREE.Vector3(-6.32, 5.85, -2.18);
const SW_NORM = new THREE.Vector3(0.782, 0, -0.624).normalize();
const CLEFT_POS = new THREE.Vector3(0.0, 5.35, 2.55);

function getPreset(name) {
  const p = isPortrait();
  const map = {
    front:  { pos: new THREE.Vector3(0.0, p ? 3.55 : 3.35, p ? 0.45 : -0.35), target: new THREE.Vector3(0.0, 3.35, -12.0) },
    south:  { pos: new THREE.Vector3(p ? -3.4 : 0.0, p ? 4.45 : 4.25, p ? -17.6 : -16.8), target: new THREE.Vector3(p ? 2.4 : 0.0, 5.5, p ? 0.6 : 2.5) },
    bridge: { pos: new THREE.Vector3(-3.1, 5.15, p ? -11.6 : -13.4), target: new THREE.Vector3(1.35, 5.05, -22.9) },
    seat:   { pos: new THREE.Vector3(-6.4, 2.65, -5.8), target: new THREE.Vector3(0.6, 3.45, -15.2) },
  };
  return map[name] || map.front;
}

const container = document.getElementById("stage-canvas");
const loaderEl = document.getElementById("loader");
const barFillEl = document.getElementById("bar-fill");
const loadPctEl = document.getElementById("load-pct");
const hintEl = document.getElementById("hint-toast");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04090c);

const camera = new THREE.PerspectiveCamera(
  isPortrait() ? 72 : 56,
  window.innerWidth / window.innerHeight,
  0.12,
  160
);
const initCam = getPreset("front");
camera.position.copy(initCam.pos);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
container.appendChild(renderer.domElement);

const spark = new SparkRenderer({
  renderer,
  lodSplatCount: isMobile ? 650000 : 1500000,
  maxStdDev: isMobile ? Math.sqrt(5) : Math.sqrt(7),
});
scene.add(spark);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = isMobile ? 0.62 : 0.72;
controls.zoomSpeed = 0.75;
controls.enablePan = false;
controls.minDistance = 2.6;
controls.maxDistance = 13.8;
controls.minPolarAngle = 0.28;
controls.maxPolarAngle = Math.PI * 0.62;
controls.target.copy(initCam.target);
controls.update();

// Ambient + directional lights for metallic robotic arms and rigging hardware
scene.add(new THREE.AmbientLight(0x88b4b0, 0.85));
const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.4);
keyLight.position.set(2, 12, -8);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x4fd4c6, 1.0);
fillLight.position.set(-4, 6, -18);
scene.add(fillLight);

// Load World Labs Atlas 3D Gaussian Splat (.spz)
let splatLoaded = false;
const splats = new SplatMesh({
  url: "./assets/scene.spz",
  lod: true,
  onProgress: (ev) => {
    if (!ev) return;
    if (typeof ev === "number") {
      const pct = Math.min(98, Math.round(ev * 100));
      barFillEl.style.width = `${pct}%`;
      loadPctEl.textContent = `正在加载三维实景 ${pct}%`;
    } else if (ev.total && ev.total > 0) {
      const pct = Math.min(98, Math.round((ev.loaded / ev.total) * 100));
      barFillEl.style.width = `${pct}%`;
      loadPctEl.textContent = `正在加载三维实景 ${pct}%`;
    } else if (ev.loaded) {
      const mb = (ev.loaded / 1048576).toFixed(1);
      barFillEl.style.width = `${Math.min(92, 10 + ev.loaded / 350000)}%`;
      loadPctEl.textContent = `正在下载实景数据 ${mb} MB`;
    }
  },
  onLoad: () => {
    splatLoaded = true;
    barFillEl.style.width = "100%";
    loadPctEl.textContent = "实景加载完成 100%";
    setTimeout(() => loaderEl.classList.add("hidden"), 260);
    setTimeout(() => { if (hintEl) hintEl.style.opacity = "0"; }, 5500);
    window.__BAGUI_V5_READY__ = true;
  },
});
scene.add(splats);

// === 1. Circular Projection Gauze (圆形纱幕平滑下降 / 收束) ===
function createGauzeSystem() {
  const group = new THREE.Group();
  const radius = 2.12;
  const maxDrop = CEIL_Y - (STAGE.y + 0.08);

  const trackMat = new THREE.MeshStandardMaterial({
    color: 0x1e2524, metalness: 0.78, roughness: 0.32,
  });
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.06, 0.065, 12, 72), trackMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.set(STAGE.x, CEIL_Y, STAGE.z);
  group.add(topRing);

  const botRingMat = new THREE.MeshBasicMaterial({
    color: 0xf6cf80, transparent: true, opacity: 0.0, depthWrite: false,
  });
  const botRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.042, 12, 72), botRingMat);
  botRing.rotation.x = Math.PI / 2;
  botRing.position.set(STAGE.x, CEIL_Y - 0.12, STAGE.z);
  botRing.renderOrder = 21;
  group.add(botRing);

  const gauzeUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
  };
  const gauzeMat = new THREE.ShaderMaterial({
    uniforms: gauzeUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      uniform float uTime;
      uniform float uProgress;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uv.x * 18.8495 + uTime * 1.35) * 0.038 * (1.0 - uv.y) * uProgress;
        p.x += normal.x * sway;
        p.z += normal.z * sway;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      uniform float uTime;
      uniform float uProgress;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
                   mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec3 V = normalize(cameraPosition - vPosW);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), V)), 1.35);
        float weave = 0.88 + 0.12 * sin(vUv.x * 360.0);
        float n1 = noise(vec2(vUv.x * 10.0 + uTime * 0.09, vUv.y * 5.0 - uTime * 0.14));
        float n2 = noise(vec2(vUv.x * 22.0 - uTime * 0.06, vUv.y * 12.0));
        float peak1 = 0.22 + 0.14 * sin(vUv.x * 12.566 + 0.7) + 0.06 * sin(vUv.x * 25.13);
        float peak2 = 0.44 + 0.12 * sin(vUv.x * 18.849 - 1.1) + 0.05 * n1;
        float ridge1 = smoothstep(peak1 + 0.05, peak1 - 0.02, vUv.y) * smoothstep(0.0, 0.08, vUv.y);
        float ridgeLine1 = exp(-abs(vUv.y - peak1) * 34.0);
        float ridgeLine2 = exp(-abs(vUv.y - peak2) * 28.0);
        float shimmer = pow(max(0.0, n2), 3.2) * (0.45 + 0.55 * sin(uTime * 2.4 + vUv.x * 24.0));
        vec3 colBase = vec3(0.07, 0.23, 0.26);
        vec3 colJade = vec3(0.28, 0.85, 0.78);
        vec3 colGold = vec3(0.98, 0.80, 0.42);
        vec3 color = mix(colBase, colJade * 0.86, ridge1 * 0.65 + n1 * 0.35);
        color += colJade * (fresnel * 0.92 + ridgeLine2 * 0.72);
        color += colGold * (ridgeLine1 * 0.95 + shimmer * 0.85);
        float edgeFade = smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float alpha = (0.16 + 0.42 * fresnel + 0.18 * ridge1 + 0.24 * ridgeLine1 + 0.14 * ridgeLine2 + 0.10 * n1) * weave * edgeFade * uProgress;
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.72));
      }
    `,
  });

  // Pivot top at Y=0 so scaling Y extends strictly downward from CEIL_Y
  const cylGeo = new THREE.CylinderGeometry(radius, radius, 1.0, 72, 24, true);
  cylGeo.translate(0, -0.5, 0);
  const curtain = new THREE.Mesh(cylGeo, gauzeMat);
  curtain.position.set(STAGE.x, CEIL_Y, STAGE.z);
  curtain.visible = false;
  curtain.renderOrder = 20;
  group.add(curtain);

  const haloUniforms = { uOpacity: { value: 0 } };
  const haloMat = new THREE.ShaderMaterial({
    uniforms: haloUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        float ring = exp(-pow((d - 0.78) * 7.5, 2.0));
        vec3 col = mix(vec3(0.32, 0.88, 0.80), vec3(0.98, 0.80, 0.44), ring * 0.45);
        gl_FragColor = vec4(col, ring * uOpacity * 0.48);
      }
    `,
  });
  const stageHalo = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.75, radius * 2.75), haloMat);
  stageHalo.rotation.x = -Math.PI / 2;
  stageHalo.position.set(STAGE.x, STAGE.y + 0.08, STAGE.z);
  stageHalo.renderOrder = 19;
  group.add(stageHalo);

  scene.add(group);
  return {
    update(p, t) {
      gauzeUniforms.uTime.value = t;
      gauzeUniforms.uProgress.value = p;
      const vis = p > 0.01;
      topRing.visible = vis;
      curtain.visible = vis;
      botRing.visible = vis;
      stageHalo.visible = vis;
      const dropH = Math.max(0.15, maxDrop * p);
      curtain.scale.set(1, dropH, 1);
      botRing.position.y = CEIL_Y - dropH;
      botRingMat.opacity = p * 0.90;
      haloUniforms.uOpacity.value = Math.max(0, (p - 0.40) / 0.60);
    },
  };
}

// === 2. Under-Bridge 5 Articulated Robotic Arms + 5 Ice-LED Screens (机械臂冰屏) ===
function createRoboticBridgeSystem() {
  const root = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1c2326, metalness: 0.82, roughness: 0.28 });
  const jointMat = new THREE.MeshStandardMaterial({
    color: 0xd4a454, metalness: 0.75, roughness: 0.25, emissive: 0x3a2608, emissiveIntensity: 0.45,
  });
  const baseYaw = Math.atan2(BRIDGE_FRONT.x, BRIDGE_FRONT.z);
  const units = [];

  for (let i = 0; i < 5; i++) {
    const frac = 0.08 + i * 0.21;
    const anchorPos = new THREE.Vector3().lerpVectors(BRIDGE_L, BRIDGE_R, frac);
    anchorPos.y -= 0.14;

    const unitGroup = new THREE.Group();
    unitGroup.position.copy(anchorPos);
    unitGroup.rotation.y = baseYaw;

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.20, 14), metalMat);
    unitGroup.add(mount);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 1.0), metalMat);
    upperArm.geometry.translate(0, 0, 0.5);
    unitGroup.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), jointMat);
    unitGroup.add(elbow);

    const foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.0), metalMat);
    foreArm.geometry.translate(0, 0, 0.5);
    unitGroup.add(foreArm);

    const panelHolder = new THREE.Group();
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.08), jointMat);
    clamp.position.z = -0.06;
    panelHolder.add(clamp);

    const iceUniforms = {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uIndex: { value: i / 4.0 },
    };
    const iceMat = new THREE.ShaderMaterial({
      uniforms: iceUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uActive;
        uniform float uIndex;
        void main() {
          float gx = uIndex * 0.78 + vUv.x * 0.22;
          float scan = 0.84 + 0.16 * sin(vUv.y * 180.0);
          float bx = min(vUv.x, 1.0 - vUv.x);
          float by = min(vUv.y, 1.0 - vUv.y);
          float border = smoothstep(0.032, 0.0, min(bx, by));
          float wave1 = 0.34 + 0.18 * sin(gx * 8.5 + uTime * 0.9) + 0.07 * cos(gx * 16.0 - uTime * 0.6);
          float wave2 = 0.60 + 0.14 * sin(gx * 11.0 - uTime * 0.75);
          float m1 = smoothstep(wave1 + 0.06, wave1 - 0.02, vUv.y);
          float ridge = exp(-abs(vUv.y - wave1) * 32.0);
          float ribbon = exp(-abs(vUv.y - wave2) * 20.0);
          float sweep = exp(-abs(vUv.y - fract(uTime * 0.26 + uIndex * 0.19)) * 28.0);
          vec3 deepGlass = vec3(0.03, 0.19, 0.26);
          vec3 jadeInk = vec3(0.09, 0.56, 0.58);
          vec3 brightCyan = vec3(0.42, 0.95, 0.98);
          vec3 goldLine = vec3(0.98, 0.82, 0.44);
          vec3 col = mix(deepGlass, jadeInk, m1 * 0.85);
          col += brightCyan * (ridge * 0.95 + border * 1.1 + sweep * 0.55);
          col += goldLine * ribbon * 1.05;
          float alpha = (0.42 + 0.24 * m1 + 0.35 * border + 0.28 * ribbon + 0.22 * ridge) * scan * uActive;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
        }
      `,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 2.32), iceMat);
    screen.renderOrder = 15;
    panelHolder.add(screen);
    unitGroup.add(panelHolder);
    root.add(unitGroup);

    units.push({ i, upperArm, elbow, foreArm, panelHolder, iceUniforms });
  }

  root.visible = false;
  scene.add(root);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const segDir = new THREE.Vector3();
  return {
    update(p, t) {
      root.visible = p > 0.015;
      if (!root.visible) return;
      const origin = new THREE.Vector3(0, 0, 0);
      for (const u of units) {
        u.iceUniforms.uTime.value = t;
        u.iceUniforms.uActive.value = p;
        const centerDist = Math.abs(u.i - 2);
        const waveY = Math.sin(t * 1.0 + u.i * 1.15) * 0.48 * p;
        const waveZ = Math.cos(t * 0.78 + u.i * 0.95) * 0.42 * p;

        // Smooth choreography: stowed flat against bridge -> fanned sculptural arc forward
        const targetZ = 0.25 + p * (2.35 + centerDist * 0.32) + waveZ;
        const targetY = 1.10 + p * (0.55 - centerDist * 0.24) + waveY;
        const elbowPos = new THREE.Vector3(0, targetY * 0.36 - 0.42 * p, targetZ * 0.46);
        const wristPos = new THREE.Vector3(0, targetY, targetZ);

        u.upperArm.position.copy(origin);
        segDir.subVectors(elbowPos, origin);
        const len1 = Math.max(0.15, segDir.length());
        u.upperArm.quaternion.setFromUnitVectors(zAxis, segDir.normalize());
        u.upperArm.scale.set(1, 1, len1);

        u.elbow.position.copy(elbowPos);

        u.foreArm.position.copy(elbowPos);
        segDir.subVectors(wristPos, elbowPos);
        const len2 = Math.max(0.15, segDir.length());
        u.foreArm.quaternion.setFromUnitVectors(zAxis, segDir.normalize());
        u.foreArm.scale.set(1, 1, len2);

        u.panelHolder.position.copy(wristPos);
        u.panelHolder.rotation.y = (u.i - 2) * -0.11 * p;
        u.panelHolder.rotation.x = Math.sin(t * 0.75 + u.i) * 0.06 * p - 0.05 * p;
      }
    },
  };
}

// === 3. South 180° Direction-A Show Activation (南侧演艺激活：题诗＋百寿图＋山隙透光＋光束) ===
function createSouthShowSystem() {
  const group = new THREE.Group();
  const texLoader = new THREE.TextureLoader();
  const uniformsList = [];

  function makeScrimProjection(texUrl, centerPos, normalDir, w, h) {
    const tex = texLoader.load(texUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    const u = { uTex: { value: tex }, uTime: { value: 0 }, uProgress: { value: 0 } };
    uniformsList.push(u);
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uProgress;
        void main() {
          vec4 c = texture2D(uTex, vUv);
          float sweep = 0.90 + 0.18 * sin(vUv.x * 5.0 - uTime * 1.1 + vUv.y * 2.0);
          float vx = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
          float vy = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y);
          float alpha = c.a * vx * vy * uProgress * 0.98;
          gl_FragColor = vec4(c.rgb * sweep * 1.15, alpha);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.copy(centerPos).addScaledVector(normalDir, 0.45);
    mesh.lookAt(mesh.position.clone().add(normalDir));
    mesh.visible = false;
    mesh.renderOrder = 16;
    group.add(mesh);
    return mesh;
  }

  const seScrim = makeScrimProjection("./assets/tex_south_scrim_left_poem.png", SE_MID, SE_NORM, 6.75, 4.95);
  const swScrim = makeScrimProjection("./assets/tex_south_scrim_right_baishou.png", SW_MID, SW_NORM, 6.75, 4.95);

  // Back-lit warm-jade haze shaft inside the South vertical limestone cleft ("一线山隙")
  const cleftUniforms = { uTime: { value: 0 }, uProgress: { value: 0 } };
  const cleftMat = new THREE.ShaderMaterial({
    uniforms: cleftUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uProgress;
      void main() {
        float beam = exp(-pow((vUv.x - 0.5) * 4.2, 2.0));
        float vert = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
        float mist = 0.80 + 0.20 * sin(vUv.y * 9.0 - uTime * 1.2);
        vec3 col = mix(vec3(0.32, 0.84, 0.78), vec3(1.0, 0.80, 0.44), 1.0 - vUv.y * 0.65);
        gl_FragColor = vec4(col, beam * vert * mist * uProgress * 0.72);
      }
    `,
  });
  const cleftBeam = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8.8), cleftMat);
  cleftBeam.position.copy(CLEFT_POS);
  cleftBeam.lookAt(0, 5.2, -12.0);
  cleftBeam.visible = false;
  cleftBeam.renderOrder = 15;
  group.add(cleftBeam);

  // 6 soft-edge volumetric spotlight cones sweeping from overhead lighting ring
  const beams = [];
  const beamGeo = new THREE.ConeGeometry(1.85, 11.5, 32, 1, true);
  beamGeo.translate(0, -5.75, 0);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      uniform float uOpacity;
      void main() {
        vec3 V = normalize(cameraPosition - vPosW);
        float softEdge = pow(abs(dot(normalize(vNormalW), V)), 2.5);
        float fade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        vec3 col = mix(vec3(0.40, 0.86, 0.82), vec3(0.98, 0.82, 0.52), vUv.y);
        gl_FragColor = vec4(col, fade * softEdge * uOpacity * 0.16);
      }
    `,
  });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.35;
    const b = new THREE.Mesh(beamGeo, beamMat);
    b.position.set(STAGE.x + Math.cos(ang) * 4.2, CEIL_Y - 0.1, STAGE.z + Math.sin(ang) * 4.2);
    b.userData = { ang };
    b.visible = false;
    b.renderOrder = 14;
    group.add(b);
    beams.push(b);
  }

  scene.add(group);
  return {
    update(p, t, extraGlow) {
      const showVis = p > 0.008;
      seScrim.visible = showVis;
      swScrim.visible = showVis;
      cleftBeam.visible = showVis;
      for (const u of uniformsList) { u.uTime.value = t; u.uProgress.value = p; }
      cleftUniforms.uTime.value = t;
      cleftUniforms.uProgress.value = p;

      const beamLvl = Math.max(p, extraGlow);
      beamMat.uniforms.uOpacity.value = beamLvl;
      for (const b of beams) {
        b.visible = beamLvl > 0.01;
        const sway = Math.sin(t * 0.65 + b.userData.ang * 2.0) * 0.16;
        b.rotation.z = Math.cos(b.userData.ang) * 0.32 + sway;
        b.rotation.x = Math.sin(b.userData.ang) * 0.32 + sway * 0.7;
      }
    },
  };
}

// === Instantiate all 3 stage machinery systems ===
const gauzeSys = createGauzeSystem();
const armsSys = createRoboticBridgeSystem();
const southSys = createSouthShowSystem();

const state = {
  gauze: false, arms: false, south: false, autoOrbit: false,
  gauzeP: 0, armsP: 0, southP: 0,
};

let camTween = null;
function flyToPreset(name, durationMs = 1100) {
  const p = getPreset(name);
  if (!p) return;
  camTween = {
    startPos: camera.position.clone(),
    endPos: p.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: p.target.clone(),
    t0: performance.now(),
    dur: durationMs,
  };
  document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cam === name);
  });
}

function syncUI() {
  const bG = document.getElementById("btn-gauze");
  const bA = document.getElementById("btn-arms");
  const bS = document.getElementById("btn-south");
  const bAll = document.getElementById("btn-all");
  bG.classList.toggle("active", state.gauze);
  document.getElementById("sub-gauze").textContent = state.gauze ? "已降落透影" : "顶部收束";
  bA.classList.toggle("active", state.arms);
  document.getElementById("sub-arms").textContent = state.arms ? "展阵动态中" : "贴桥常规";
  bS.classList.toggle("active", state.south);
  document.getElementById("sub-south").textContent = state.south ? "题诗百寿激活" : "静场远山";
  const allOn = state.gauze && state.arms && state.south;
  bAll.classList.toggle("active", allOn);
  document.getElementById("sub-all").textContent = allOn ? "全开演示中" : "三机联动";
  const bOrb = document.getElementById("btn-orbit");
  bOrb.classList.toggle("active", state.autoOrbit);
  bOrb.textContent = state.autoOrbit ? "环绕:开" : "环绕:关";
}

document.getElementById("btn-gauze").addEventListener("click", () => { state.gauze = !state.gauze; syncUI(); });
document.getElementById("btn-arms").addEventListener("click", () => { state.arms = !state.arms; syncUI(); });
document.getElementById("btn-south").addEventListener("click", () => {
  state.south = !state.south;
  syncUI();
  // Auto-turn toward South scrim wall if user activates South show while facing North
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  if (state.south && lookDir.z < 0.25) flyToPreset("south", 1200);
});
document.getElementById("btn-all").addEventListener("click", () => {
  const next = !(state.gauze && state.arms && state.south);
  state.gauze = next;
  state.arms = next;
  state.south = next;
  state.autoOrbit = next;
  syncUI();
});
document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => { state.autoOrbit = false; syncUI(); flyToPreset(btn.dataset.cam); });
});
document.getElementById("btn-orbit").addEventListener("click", () => {
  state.autoOrbit = !state.autoOrbit;
  if (state.autoOrbit) {
    controls.target.set(STAGE.x, 3.0, STAGE.z);
  }
  syncUI();
});
document.getElementById("btn-clean").addEventListener("click", () => {
  const on = document.body.classList.toggle("clean-mode");
  document.getElementById("btn-clean").textContent = on ? "显示操控" : "纯净观演";
});
controls.addEventListener("start", () => { camTween = null; });

window.addEventListener("resize", () => {
  camera.fov = isPortrait() ? 72 : 56;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.08);
  const elapsed = clock.elapsedTime;

  const rate = 1 - Math.exp(-2.8 * dt);
  state.gauzeP += ((state.gauze ? 1 : 0) - state.gauzeP) * rate;
  state.armsP += ((state.arms ? 1 : 0) - state.armsP) * rate;
  state.southP += ((state.south ? 1 : 0) - state.southP) * rate;

  if (camTween) {
    const k = Math.min(1, (performance.now() - camTween.t0) / camTween.dur);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, e);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, e);
    if (k >= 1) camTween = null;
  }

  controls.autoRotate = state.autoOrbit && !camTween;
  controls.autoRotateSpeed = 0.72;
  controls.update();

  // Keep camera strictly inside safe 360° theater bowl so mobile drags never clip outside
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.8, 8.8);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.15, 9.8);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -21.2, 1.15);

  gauzeSys.update(state.gauzeP, elapsed);
  armsSys.update(state.armsP, elapsed);
  southSys.update(state.southP, elapsed, Math.max(state.gauzeP, state.armsP) * 0.55);

  renderer.render(scene, camera);
}
animate();

// Automation hook for Playwright multi-viewport visual inspection & MP4 capture
window.__baguiV5 = {
  isReady: () => splatLoaded,
  setState: (opts) => {
    if ("gauze" in opts) { state.gauze = !!opts.gauze; state.gauzeP = state.gauze ? 1 : 0; }
    if ("arms" in opts)  { state.arms  = !!opts.arms;  state.armsP  = state.arms  ? 1 : 0; }
    if ("south" in opts) { state.south = !!opts.south; state.southP = state.south ? 1 : 0; }
    if ("orbit" in opts) { state.autoOrbit = !!opts.orbit; }
    syncUI();
  },
  setCam: (name) => {
    const p = getPreset(name);
    if (!p) return;
    camTween = null;
    camera.position.copy(p.pos);
    controls.target.copy(p.target);
    controls.update();
    document.querySelectorAll(".cam-btn[data-cam]").forEach((b) => b.classList.toggle("active", b.dataset.cam === name));
  },
  setPose: (pos, target) => {
    camTween = null;
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
  },
  setClean: (on) => {
    document.body.classList.toggle("clean-mode", !!on);
    document.getElementById("btn-clean").textContent = on ? "显示操控" : "纯净观演";
  },
  stepFrame: (pos, target, gP, aP, sP, t) => {
    camTween = null;
    state.autoOrbit = false;
    state.gauze = gP > 0.5; state.gauzeP = gP;
    state.arms  = aP > 0.5; state.armsP  = aP;
    state.south = sP > 0.5; state.southP = sP;
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
    gauzeSys.update(gP, t);
    armsSys.update(aP, t);
    southSys.update(sP, t, Math.max(gP, aP) * 0.55);
    renderer.render(scene, camera);
  },
  flipSplatsIfNeeded: (qx, qy, qz, qw) => { splats.quaternion.set(qx, qy, qz, qw); },
  camera, controls, splats, state,
};
