import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";

const isMobile = /iPhone|iPad|iPod|Android|Mobile|MicroMessenger/i.test(navigator.userAgent) || window.innerWidth < 768;
const isPortrait = () => window.innerHeight > window.innerWidth;

// Top-down SPZ-calibrated millimeter-exact 3D landmarks (Y-up, right-handed RUB)
const STAGE = new THREE.Vector3(-0.04, 0.24, -12.73);
const STAGE_R = 2.145;
const CEIL_Y = 11.35;

// Clean bare oblique bridge girder endpoints (ZERO baked glass on bridge)
const BRIDGE_L = new THREE.Vector3(-2.10, 5.04, -26.05);
const BRIDGE_R = new THREE.Vector3(4.52, 5.12, -20.52);
const BRIDGE_TAN = new THREE.Vector3().subVectors(BRIDGE_R, BRIDGE_L).setY(0).normalize();
const BRIDGE_FRONT = new THREE.Vector3(-BRIDGE_TAN.z, 0, BRIDGE_TAN.x).normalize();

// Option 1 Right Cliff Pavilion 2nd-floor panoramic amber mulberry-paper shadow window
const PAV_WIN_POS = new THREE.Vector3(8.695, 10.364, -20.476);
const PAV_WIN_NORM = new THREE.Vector3(-0.694, 0, 0.720).normalize();
const PAV_WIN_W = 2.48;
const PAV_WIN_H = 1.16;

// 8 SPZ-excavated & point-cloud-calibrated mechanical lift pits (6 pool/terrace-rim + 2 mid-audience dining rows)
const LIFT_PITS = [
  { id: "FL_Pool",    pos: [-3.72, 0.79,  -8.08], r: 0.90, rise: 0.92, phase: 0.0, kind: "pool" },
  { id: "FR_Pool",    pos: [ 3.04, 0.76,  -8.02], r: 0.88, rise: 0.94, phase: 0.6, kind: "pool" },
  { id: "ML_Terrace", pos: [-7.02, 1.20, -10.88], r: 0.88, rise: 0.98, phase: 1.2, kind: "pool" },
  { id: "MR_Terrace", pos: [ 6.75, 1.14, -10.80], r: 0.86, rise: 0.96, phase: 1.8, kind: "pool" },
  { id: "BL_Steps",   pos: [-5.75, 1.19, -15.32], r: 0.92, rise: 1.02, phase: 2.4, kind: "pool" },
  { id: "BR_Cliff",   pos: [ 6.68, 1.24, -14.72], r: 0.90, rise: 1.00, phase: 3.0, kind: "pool" },
  { id: "AUD_SW",     pos: [-4.88, 1.00,  -5.35], r: 0.82, rise: 1.06, phase: 3.6, kind: "audience" },
  { id: "AUD_SE",     pos: [ 4.84, 0.87,  -5.30], r: 0.82, rise: 1.06, phase: 4.2, kind: "audience" },
];

// South Direction-A 3-layer celadon mountain scrims & central limestone cleft
const SE_MID = new THREE.Vector3(6.42, 5.85, -1.92);
const SE_NORM = new THREE.Vector3(-0.745, 0, -0.667).normalize();
const SW_MID = new THREE.Vector3(-6.32, 5.85, -2.18);
const SW_NORM = new THREE.Vector3(0.782, 0, -0.624).normalize();
const CLEFT_POS = new THREE.Vector3(0.0, 5.35, 2.55);

function getPreset(name) {
  const p = isPortrait();
  const map = {
    front:    { pos: new THREE.Vector3(0.0, p ? 3.55 : 3.35, p ? 0.45 : -0.35), target: new THREE.Vector3(-0.04, 3.65, -12.73) },
    bridge:   { pos: new THREE.Vector3(-3.2, 4.95, p ? -11.2 : -12.8), target: new THREE.Vector3(1.25, 4.65, -23.1) },
    pavilion: { pos: new THREE.Vector3(1.6, 7.6, p ? -11.0 : -12.4),   target: new THREE.Vector3(8.5, 9.2, -20.4) },
    south:    { pos: new THREE.Vector3(p ? -3.4 : 0.0, p ? 4.45 : 4.25, p ? -17.6 : -16.8), target: new THREE.Vector3(p ? 2.4 : 0.0, 5.5, p ? 0.6 : 2.5) },
    seat:     { pos: new THREE.Vector3(-6.4, 2.75, -5.8), target: new THREE.Vector3(0.4, 3.8, -14.5) },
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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
container.appendChild(renderer.domElement);

const spark = new SparkRenderer({
  renderer,
  maxStdDev: isMobile ? Math.sqrt(5) : Math.sqrt(6),
});
scene.add(spark);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = isMobile ? 0.62 : 0.72;
controls.zoomSpeed = 0.75;
controls.enablePan = false;
controls.minDistance = 2.6;
controls.maxDistance = 14.2;
controls.minPolarAngle = 0.12;
controls.maxPolarAngle = Math.PI * 0.62;
controls.target.copy(initCam.target);
controls.update();

scene.add(new THREE.AmbientLight(0xd4dae0, 1.05));
scene.add(new THREE.HemisphereLight(0xd8e0e8, 0x22262c, 0.85));
const keyLight = new THREE.DirectionalLight(0xffe6c0, 1.55);
keyLight.position.set(3, 14, -6);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xa4c4d6, 0.78);
fillLight.position.set(-6, 7, -14);
scene.add(fillLight);

const qualTagEl = document.getElementById("qual-tag");
let splatLoaded = false;
let activeSplats = null;
const lazyTexCallbacks = [];
let showTexTriggered = false;
function triggerShowTextures() {
  if (showTexTriggered) return;
  showTexTriggered = true;
  for (const fn of lazyTexCallbacks) fn();
}

// Two-stage progressive streaming fed by parallel multi-CDN race prefetcher (lod: false kills 7-35s CPU LOD stall!)
async function initProgressiveSplats() {
  try {
    const fastBytes = await (
      window.__FAST_SPZ_PROMISE__ ||
      window.__raceBytes("assets/scene_fast_v52.spz")
    );
    const fastSplats = new SplatMesh({
      fileBytes: fastBytes,
      fileName: "scene_fast_v52.spz",
      lod: false,
      onLoad: () => {
        splatLoaded = true;
        barFillEl.style.width = "100%";
        loadPctEl.textContent = "实景已就绪 100%";
        setTimeout(() => loaderEl.classList.add("hidden"), 150);
        setTimeout(() => { if (hintEl) hintEl.style.opacity = "0"; }, 5500);
        window.__BAGUI_V5_READY__ = true;
        if (qualTagEl) qualTagEl.textContent = "玉碧罗青 · 后台升清中";

        // Load show textures + HD 850K splat upgrade quietly AFTER Stage 1 is interactive
        setTimeout(() => {
          triggerShowTextures();
          window.__raceBytes("assets/scene_hd_v52.spz").then((hdBytes) => {
            const hdSplats = new SplatMesh({
              fileBytes: hdBytes,
              fileName: "scene_hd_v52.spz",
              lod: false,
              onLoad: () => {
                hdSplats.visible = true;
                scene.remove(fastSplats);
                if (typeof fastSplats.dispose === "function") fastSplats.dispose();
                activeSplats = hdSplats;
                if (qualTagEl) qualTagEl.textContent = "玉碧罗青 · 480座";
                window.__BAGUI_V5_HD_READY__ = true;
              },
            });
            hdSplats.visible = false;
            scene.add(hdSplats);
          }).catch(() => {
            if (qualTagEl) qualTagEl.textContent = "玉碧罗青 · 480座";
          });
        }, 350);
      },
    });
    activeSplats = fastSplats;
    scene.add(fastSplats);
  } catch (err) {
    loadPctEl.textContent = "网络波动，请刷新重试";
    console.error("SPZ load failed:", err);
  }
}
initProgressiveSplats();

// === 1. Exact 0-Offset Circular Projection Gauze (圆形纱幕：正顶标定 0 偏心贴合主圆台金边) ===
function createGauzeSystem() {
  const group = new THREE.Group();
  const radius = STAGE_R;
  const maxDrop = CEIL_Y - (STAGE.y + 0.08);

  const trackMat = new THREE.MeshStandardMaterial({ color: 0x263032, metalness: 0.42, roughness: 0.36 });
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.05, 0.055, 12, 72), trackMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.set(STAGE.x, CEIL_Y, STAGE.z);
  group.add(topRing);

  const botRingMat = new THREE.MeshBasicMaterial({ color: 0xf6cf80, transparent: true, opacity: 0.0, depthWrite: false });
  const botRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.036, 12, 72), botRingMat);
  botRing.rotation.x = Math.PI / 2;
  botRing.position.set(STAGE.x, CEIL_Y - 0.12, STAGE.z);
  botRing.renderOrder = 21;
  group.add(botRing);

  const gauzeUniforms = { uTime: { value: 0 }, uProgress: { value: 0 } };
  const gauzeMat = new THREE.ShaderMaterial({
    uniforms: gauzeUniforms,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    vertexShader: `
      varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
      uniform float uTime; uniform float uProgress;
      void main() {
        vUv = uv; vec3 p = position;
        float sway = sin(uv.x * 18.8495 + uTime * 1.35) * 0.032 * (1.0 - uv.y) * uProgress;
        p.x += normal.x * sway; p.z += normal.z * sway;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vPosW = wp.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
      uniform float uTime; uniform float uProgress;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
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
        vec3 color = mix(vec3(0.07, 0.23, 0.26), vec3(0.28, 0.85, 0.78) * 0.86, ridge1 * 0.65 + n1 * 0.35);
        color += vec3(0.28, 0.85, 0.78) * (fresnel * 0.92 + ridgeLine2 * 0.72);
        color += vec3(0.98, 0.80, 0.42) * (ridgeLine1 * 0.95 + shimmer * 0.85);
        float edgeFade = smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float alpha = (0.16 + 0.42 * fresnel + 0.18 * ridge1 + 0.24 * ridgeLine1 + 0.14 * ridgeLine2 + 0.10 * n1) * weave * edgeFade * uProgress;
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.72));
      }
    `,
  });
  const cylGeo = new THREE.CylinderGeometry(radius, radius, 1.0, 72, 24, true);
  cylGeo.translate(0, -0.5, 0);
  const curtain = new THREE.Mesh(cylGeo, gauzeMat);
  curtain.position.set(STAGE.x, CEIL_Y, STAGE.z);
  curtain.visible = false;
  curtain.renderOrder = 20;
  group.add(curtain);

  const haloUniforms = { uOpacity: { value: 0 } };
  const haloMat = new THREE.ShaderMaterial({
    uniforms: haloUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uOpacity;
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
      topRing.visible = vis; curtain.visible = vis; botRing.visible = vis; stageHalo.visible = vis;
      const dropH = Math.max(0.15, maxDrop * p);
      curtain.scale.set(1, dropH, 1);
      botRing.position.y = CEIL_Y - dropH;
      botRingMat.opacity = p * 0.90;
      haloUniforms.uOpacity.value = Math.max(0, (p - 0.40) / 0.60);
    },
  };
}

// === 2. Central Circular CNC Aerial Wire Rig (中央环形威亚：1:1 对标《泉城欧乐堡-大河上下》8 点螺旋威亚结构) ===
function createCircularWireSystem() {
  const root = new THREE.Group();
  root.position.set(STAGE.x, 0, STAGE.z);
  const ringY = CEIL_Y - 0.22;
  const rIn = 2.65;
  const rTrack = 2.90;
  const rOut = 3.16;

  const trussMat = new THREE.MeshStandardMaterial({ color: 0x2c363b, metalness: 0.48, roughness: 0.36 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0x526064, metalness: 0.32, roughness: 0.45 });
  const trolleyMat = new THREE.MeshStandardMaterial({
    color: 0x38464c, metalness: 0.45, roughness: 0.32, emissive: 0x0b2224, emissiveIntensity: 0.4,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b556, metalness: 0.48, roughness: 0.26, emissive: 0x624008, emissiveIntensity: 0.7,
  });
  const cableMat = new THREE.MeshBasicMaterial({
    color: 0xdcf4ff, transparent: true, opacity: 0.72, depthWrite: false,
  });

  // Concentric circular open-lattice box truss ring + 16 radial bracing spokes (cleanly outside R=2.145 gauze!)
  const ringGroup = new THREE.Group();
  ringGroup.position.y = ringY;
  for (const r of [rIn, rTrack, rOut]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, r === rTrack ? 0.052 : 0.036, 10, 72), r === rOut ? fasciaMat : trussMat);
    t.rotation.x = Math.PI / 2;
    ringGroup.add(t);
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(rOut - rIn, 0.045, 0.045), trussMat);
    spoke.position.set(Math.cos(a) * rTrack, 0, Math.sin(a) * rTrack);
    spoke.rotation.y = -a;
    ringGroup.add(spoke);
    // Radial hoist motor housing bay
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.16), trussMat);
    bay.position.set(Math.cos(a) * (rOut + 0.06), 0.04, Math.sin(a) * (rOut + 0.06));
    bay.rotation.y = -a;
    ringGroup.add(bay);
  }
  root.add(ringGroup);

  // 8 synchronized orbiting CNC hoist trolleys + 8 vertical parallel steel wires + gold swivel shrouds + aerial harnesses
  const flyers = [];
  const wireGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.0, 6);
  wireGeo.translate(0, -0.5, 0);
  const shroudGeo = new THREE.ConeGeometry(0.045, 0.24, 10);
  const harnessGeo = new THREE.TorusGeometry(0.18, 0.032, 10, 24);

  for (let i = 0; i < 8; i++) {
    const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), trolleyMat);
    trolley.position.y = ringY - 0.08;
    root.add(trolley);

    const wire = new THREE.Mesh(wireGeo, cableMat);
    wire.position.y = ringY - 0.12;
    wire.renderOrder = 18;
    wire.visible = false;
    root.add(wire);

    const rigPoint = new THREE.Group();
    const shroud = new THREE.Mesh(shroudGeo, goldMat);
    shroud.position.y = 0.14;
    rigPoint.add(shroud);
    const harness = new THREE.Mesh(harnessGeo, goldMat);
    harness.rotation.x = Math.PI * 0.35;
    rigPoint.add(harness);
    // Subtle warm aerial pin-spot glow + short flowing silk-ribbon indicator on each flying point (1:1《大河上下》clean 8-wire helix, ZERO sci-fi wire loop!)
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.renderOrder = 19;
    rigPoint.add(halo);
    rigPoint.visible = false;
    root.add(rigPoint);

    flyers.push({ i, trolley, wire, rigPoint });
  }

  scene.add(root);
  return {
    update(p, t) {
      const active = p > 0.01;
      cableMat.opacity = p * 0.82;
      const spin = t * 0.42;

      for (const f of flyers) {
        const frac = f.i / 8.0;
        const ang = spin + frac * Math.PI * 2;
        const x = Math.cos(ang) * rTrack;
        const z = Math.sin(ang) * rTrack;
        f.trolley.position.set(x, ringY - 0.08, z);
        f.trolley.rotation.y = -ang;

        f.wire.visible = active;
        f.rigPoint.visible = active;
        if (!active) continue;

        // Rotating descending-to-ascending 3D helix matching《大河上下》: 8 flyers spaced smoothly from Y=1.9 to Y=8.6
        const helixWave = 0.5 + 0.5 * Math.sin(frac * Math.PI * 2 - t * 0.55);
        const dropLen = p * (1.8 + helixWave * 7.2);
        const yPoint = Math.max(1.65, ringY - 0.12 - dropLen);
        const actualLen = Math.max(0.15, (ringY - 0.12) - yPoint);

        f.wire.position.set(x, ringY - 0.12, z);
        f.wire.scale.set(1, actualLen, 1);

        f.rigPoint.position.set(x, yPoint, z);
        f.rigPoint.rotation.y = -ang + Math.PI * 0.5;
        f.rigPoint.rotation.z = Math.sin(t * 1.1 + f.i * 0.9) * 0.32;
      }
    },
  };
}

// === 3. Authentic Stage Transparent LED Ice-Screens + 5 Under-Bridge Robotic Arms (桥上＋桥下双空间展阵) ===
function createTrueIceScreenSystem() {
  const root = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c393e, metalness: 0.35, roughness: 0.42 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x344349, metalness: 0.38, roughness: 0.38 });
  const servoMat = new THREE.MeshStandardMaterial({
    color: 0xdca854, metalness: 0.45, roughness: 0.28, emissive: 0x452d0a, emissiveIntensity: 0.55,
  });
  const baseYaw = Math.atan2(BRIDGE_FRONT.x, BRIDGE_FRONT.z);
  const screenW = 1.44;
  const screenH = 2.26;
  const units = [];

  for (let i = 0; i < 5; i++) {
    const frac = 0.09 + i * 0.205;
    const anchorPos = new THREE.Vector3().lerpVectors(BRIDGE_L, BRIDGE_R, frac);
    anchorPos.y -= 0.44; // Mounted strictly UNDER the bare bridge steel girder

    const unitGroup = new THREE.Group();
    unitGroup.position.copy(anchorPos);
    unitGroup.rotation.y = baseYaw;

    const baseMount = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), armMat);
    unitGroup.add(baseMount);
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.20, 14), servoMat);
    shoulder.rotation.z = Math.PI / 2;
    shoulder.position.y = -0.09;
    unitGroup.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 1.0), armMat);
    upperArm.geometry.translate(0, 0, 0.5);
    unitGroup.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 14), servoMat);
    elbow.rotation.z = Math.PI / 2;
    unitGroup.add(elbow);

    const foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 1.0), armMat);
    foreArm.geometry.translate(0, 0, 0.5);
    unitGroup.add(foreArm);

    // Pivot panelHolder at the MID-BACK or BOTTOM power bar so screens can reach BOTH high above AND cleanly below bridge!
    const panelHolder = new THREE.Group();
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12), servoMat);
    panelHolder.add(wrist);

    const powerBar = new THREE.Mesh(new THREE.BoxGeometry(screenW, 0.085, 0.060), frameMat);
    powerBar.position.y = 0.065;
    panelHolder.add(powerBar);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(screenW, 0.022, 0.032), frameMat);
    topBar.position.y = 0.11 + screenH;
    panelHolder.add(topBar);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, screenH, 0.032), frameMat);
    leftBar.position.set(-screenW * 0.5 + 0.011, 0.11 + screenH * 0.5, 0);
    panelHolder.add(leftBar);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, screenH, 0.032), frameMat);
    rightBar.position.set(screenW * 0.5 - 0.011, 0.11 + screenH * 0.5, 0);
    panelHolder.add(rightBar);

    const iceUniforms = { uTime: { value: 0 }, uActive: { value: 0 }, uIndex: { value: i / 4.0 } };
    const iceMat = new THREE.ShaderMaterial({
      uniforms: iceUniforms,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform float uTime; uniform float uActive; uniform float uIndex;
        void main() {
          float rowF = fract(vUv.y * 30.0);
          float barCore = smoothstep(0.39, 0.44, rowF) * smoothstep(0.61, 0.56, rowF);
          float barBloom = exp(-pow((rowF - 0.5) * 4.2, 2.0));
          float colF = fract(vUv.x * 54.0);
          float ledDot = smoothstep(0.12, 0.34, colF) * smoothstep(0.88, 0.66, colF);
          float gx = uIndex * 0.78 + vUv.x * 0.22;
          float ridge1 = 0.30 + 0.18 * sin(gx * 7.2 + uTime * 0.75) + 0.07 * cos(gx * 15.0 - uTime * 0.5);
          float ridge2 = 0.54 + 0.14 * sin(gx * 10.5 - uTime * 0.62) + 0.05 * sin(gx * 21.0);
          float ribbon = 0.76 + 0.10 * sin(gx * 9.0 + uTime * 1.15);
          float mFill = smoothstep(ridge1 + 0.04, ridge1 - 0.02, vUv.y);
          float line1 = exp(-abs(vUv.y - ridge1) * 24.0);
          float line2 = exp(-abs(vUv.y - ridge2) * 20.0);
          float goldRib = exp(-abs(vUv.y - ribbon) * 20.0);
          float sparkle = pow(max(0.0, sin(gx * 44.0 + uTime * 2.8) * cos(vUv.y * 30.0 - uTime * 1.6)), 5.0);
          float contentEnergy = clamp(mFill * 0.78 + line1 + line2 + goldRib + sparkle, 0.0, 1.0);
          vec3 pcbOff = vec3(0.07, 0.10, 0.12);
          vec3 ledColor = mix(vec3(0.02, 0.24, 0.30), vec3(0.05, 0.74, 0.68), mFill);
          ledColor += vec3(0.18, 0.96, 0.92) * (line1 * 1.15 + line2 * 0.90);
          ledColor += vec3(1.0, 0.78, 0.22) * (goldRib * 1.35 + sparkle * 1.45);
          float mask = max(barCore, barBloom * contentEnergy * uActive * 0.75);
          if (mask < 0.02) discard;
          vec3 finalRgb = mix(pcbOff, ledColor * (0.72 + 0.45 * ledDot), uActive * (0.20 + 0.80 * contentEnergy));
          float alphaOff = barCore * 0.19;
          float alphaOn = clamp(barCore * 0.22 + mask * contentEnergy * 0.88, 0.0, 0.94);
          gl_FragColor = vec4(finalRgb, mix(alphaOff, alphaOn, uActive));
        }
      `,
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW - 0.045, screenH - 0.02), iceMat);
    screenMesh.position.y = 0.11 + screenH * 0.5;
    screenMesh.renderOrder = 15;
    panelHolder.add(screenMesh);

    unitGroup.add(panelHolder);
    root.add(unitGroup);
    units.push({ i, upperArm, elbow, foreArm, panelHolder, iceUniforms });
  }

  scene.add(root);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const segDir = new THREE.Vector3();
  const origin = new THREE.Vector3(0, -0.09, 0);

  return {
    update(p, t) {
      for (const u of units) {
        u.iceUniforms.uTime.value = t;
        u.iceUniforms.uActive.value = p;
        const isLower = (u.i === 1 || u.i === 3); // Alternating panels flip 180 deg & hang cleanly BELOW bridge over the emerald pool!
        const waveY = Math.sin(t * 0.72 + u.i * 1.35) * 0.42 * p;
        const waveZ = Math.cos(t * 0.65 + u.i * 0.95) * 0.30 * p;

        // Above-bridge & below-bridge full spatial envelope:
        // Panels 0,2,4 rise ABOVE bridge held by bottom bar; panels 1,3 roll wrist 180 deg and hang BELOW bridge held cleanly by TOP bar (ZERO arm crossing the LED face!)
        const activeY = isLower ? -0.42 : 0.95;
        const targetY = 0.52 * (1 - p) + activeY * p + waveY;
        const targetZ = 0.16 + p * (isLower ? 1.55 : 2.35) + waveZ;
        const elbowPos = new THREE.Vector3(
          0,
          isLower ? (-0.28 * p + targetY * 0.45) : (-0.32 * p + targetY * 0.35),
          targetZ * 0.48 + 0.18
        );
        const wristPos = new THREE.Vector3(0, targetY, targetZ);

        u.upperArm.position.copy(origin);
        segDir.subVectors(elbowPos, origin);
        u.upperArm.quaternion.setFromUnitVectors(zAxis, segDir.clone().normalize());
        u.upperArm.scale.set(1, 1, Math.max(0.15, segDir.length()));

        u.elbow.position.copy(elbowPos);

        u.foreArm.position.copy(elbowPos);
        segDir.subVectors(wristPos, elbowPos);
        u.foreArm.quaternion.setFromUnitVectors(zAxis, segDir.clone().normalize());
        u.foreArm.scale.set(1, 1, Math.max(0.15, segDir.length()));

        u.panelHolder.position.copy(wristPos);
        u.panelHolder.rotation.z = isLower ? Math.PI * p : 0;
        u.panelHolder.rotation.y = (u.i - 2) * -0.13 * p;
        u.panelHolder.rotation.x = (isLower ? 0.06 : -0.05) * p + Math.sin(t * 0.7 + u.i) * 0.04 * p;
      }
    },
  };
}

// === 4. Realistic Anthracite-Slate + 3-Stage Telescoping Hydraulic + X-Scissor Stage Lifts (8座暗钢液压剪叉青石升台) ===
function makeSlateTileTex() {
  const sc = document.createElement("canvas");
  sc.width = sc.height = 256;
  const ctx = sc.getContext("2d");
  ctx.fillStyle = "#2b3036";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const v = 64 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v + 2},${v + 1},${v})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  const tex = new THREE.CanvasTexture(sc);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScissorLiftsSystem() {
  const group = new THREE.Group();
  const slateMat = new THREE.MeshStandardMaterial({ map: makeSlateTileTex(), roughness: 0.74, metalness: 0.10 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.48, metalness: 0.36 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.60, metalness: 0.28 });
  const pitWallMat = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.90, metalness: 0.18, side: THREE.DoubleSide });
  const pitFloorMat = new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.94, metalness: 0.12 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x38414c, roughness: 0.42, metalness: 0.44 });
  const colOuterMat = new THREE.MeshStandardMaterial({ color: 0x252a32, metalness: 0.44, roughness: 0.38 });
  const colInnerMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, metalness: 0.48, roughness: 0.32 });
  const scissorMat = new THREE.MeshStandardMaterial({ color: 0x2f353e, metalness: 0.44, roughness: 0.36 });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0x8e96a0, metalness: 0.50, roughness: 0.28 });
  const ledMat = new THREE.MeshBasicMaterial({
    color: 0xf4c870, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const pitGlowMat = new THREE.MeshBasicMaterial({
    color: 0xd8a856, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const PIT_DEPTH = 0.88;

  const lifts = LIFT_PITS.map((cfg) => {
    const unit = new THREE.Group();
    unit.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);

    // 1) PERMANENT recessed dark mechanical stage-lift pit housing seated flush inside the excavated SPZ cylinder!
    const collarOut = cfg.kind === "audience" ? cfg.r + 0.18 : cfg.r + 0.15;
    const collarShape = new THREE.Shape();
    collarShape.absarc(0, 0, collarOut, 0, Math.PI * 2, false);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, cfg.r * 0.97, 0, Math.PI * 2, true);
    collarShape.holes.push(holePath);
    const collarDepth = cfg.kind === "audience" ? 0.24 : 0.12;
    const collarGeo = new THREE.ExtrudeGeometry(collarShape, { depth: collarDepth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 32 });
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.y = 0.05;
    unit.add(collar);

    // Deep opaque dark mechanical pit shaft wall + bottom floor (ZERO see-through void, ZERO old stone pad!)
    const pitShaft = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.98, cfg.r * 0.98, PIT_DEPTH, 32, 1, true), pitWallMat);
    pitShaft.position.y = -PIT_DEPTH * 0.5;
    unit.add(pitShaft);

    const pitFloor = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.99, cfg.r * 0.99, 0.06, 28), pitFloorMat);
    pitFloor.position.y = -PIT_DEPTH;
    unit.add(pitFloor);

    // 4 vertical steel guide rails mounted inside the dark pit shaft wall
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, PIT_DEPTH * 0.92, 0.05), railMat);
      rail.position.set(Math.cos(a) * cfg.r * 0.92, -PIT_DEPTH * 0.48, Math.sin(a) * cfg.r * 0.92);
      rail.rotation.y = -a;
      unit.add(rail);
    }

    // Subtle warm recessed pit-lip safety glow (activates when deck rises out of pit)
    const pitGlow = new THREE.Mesh(new THREE.RingGeometry(cfg.r * 0.86, cfg.r * 0.97, 32), pitGlowMat);
    pitGlow.rotation.x = -Math.PI / 2;
    pitGlow.position.y = -0.02;
    pitGlow.renderOrder = 15;
    unit.add(pitGlow);

    // 2) 3-stage telescoping dark-gunmetal hydraulic Spiralift column anchored on the recessed pit floor!
    const mechGroup = new THREE.Group();
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.30, cfg.r * 0.33, 1.0, 20), colOuterMat);
    col1.geometry.translate(0, 0.5, 0);
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.22, cfg.r * 0.24, 1.0, 20), colInnerMat);
    col2.geometry.translate(0, 0.5, 0);
    const col3 = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.15, cfg.r * 0.16, 1.0, 18), colOuterMat);
    col3.geometry.translate(0, 0.5, 0);
    mechGroup.add(col1, col2, col3);

    // Dual dark-steel X-scissor stabilizer bars with steel pivot pins rising from inside the pit
    const armGeo = new THREE.BoxGeometry(0.052, 0.078, 1.0);
    const pinGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.10, 10);
    pinGeo.rotateZ(Math.PI / 2);
    const arms = [];
    for (let side of [-1, 1]) {
      const a1 = new THREE.Mesh(armGeo, scissorMat);
      const a2 = new THREE.Mesh(armGeo, scissorMat);
      const pin = new THREE.Mesh(pinGeo, pinMat);
      a1.position.x = side * cfg.r * 0.42;
      a2.position.x = side * cfg.r * 0.42;
      pin.position.x = side * cfg.r * 0.42;
      mechGroup.add(a1, a2, pin);
      arms.push({ a1, a2, pin });
    }
    mechGroup.position.y = -PIT_DEPTH + 0.04;
    unit.add(mechGroup);

    // 3) THE ACTUAL STAGE DECK: sits FLUSH in the pit collar when lowered (p=0), and RISES UP cleanly revealing the empty dark pit well when active (p>0)!
    const cap = new THREE.Group();
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.94, cfg.r * 0.91, 0.15, 28), rimMat);
    apron.position.y = -0.075;
    cap.add(apron);
    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.915, cfg.r * 0.925, 0.045, 28), slateMat);
    topDisc.position.y = 0.015;
    cap.add(topDisc);
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(cfg.r * 0.925, 0.014, 8, 40), ledMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.038;
    ledRing.renderOrder = 16;
    cap.add(ledRing);

    unit.add(cap);
    group.add(unit);
    return { cfg, unit, mechGroup, col1, col2, col3, arms, cap };
  });

  // ALWAYS visible so flush pit covers sit seamlessly in the 8 excavated SPZ pits and rise smoothly without duplicating anything!
  group.visible = true;
  scene.add(group);
  return {
    update(p, t) {
      ledMat.opacity = 0.14 + p * 0.78;
      pitGlowMat.opacity = p * 0.36;
      const showMech = p > 0.02;
      for (const item of lifts) {
        const breathe = Math.sin(t * 0.85 + item.cfg.phase) * 0.035 * p;
        const deckY = 0.01 + item.cfg.rise * p + breathe;
        item.cap.position.y = deckY;
        item.mechGroup.visible = showMech;
        if (!showMech) continue;
        const totalH = Math.max(0.20, deckY + PIT_DEPTH - 0.12);
        item.col1.scale.set(1, totalH * 0.46, 1);
        item.col2.scale.set(1, totalH * 0.74, 1);
        item.col3.scale.set(1, totalH * 0.98, 1);
        const span = item.cfg.r * 0.82;
        const diag = Math.hypot(span, totalH);
        const ang = Math.atan2(totalH, span);
        for (const pair of item.arms) {
          pair.a1.position.y = totalH * 0.5;
          pair.a1.rotation.x = ang;
          pair.a1.scale.set(1, 1, diag);
          pair.a2.position.y = totalH * 0.5;
          pair.a2.rotation.x = -ang;
          pair.a2.scale.set(1, 1, diag);
          pair.pin.position.y = totalH * 0.5;
        }
      }
    },
  };
}

// === 5. Right Cliff Option-1 Pavilion Live Shadow-Play Performance (右亭二层高空动态剪影) ===
function makeEmptyTex() {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  t.needsUpdate = true;
  return t;
}

function loadTexFast(relPath, onReady) {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  const base = window.__CDN_BASE__ || "./";
  loader.load(
    base + relPath,
    (tex) => { tex.colorSpace = THREE.SRGBColorSpace; onReady(tex); },
    undefined,
    () => { loader.load("./" + relPath, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; onReady(tex); }); }
  );
}

function createPavilionShadowSystem() {
  const group = new THREE.Group();
  const shadowUniforms = { uTex: { value: makeEmptyTex() }, uTime: { value: 0 }, uProgress: { value: 0 } };
  let texLoaded = false;
  const ensureTex = () => {
    if (texLoaded) return;
    texLoaded = true;
    loadTexFast("assets/tex_pavilion_shadow_play.png", (tex) => { shadowUniforms.uTex.value = tex; });
  };
  lazyTexCallbacks.push(ensureTex);
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: shadowUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D uTex; uniform float uTime; uniform float uProgress;
      void main() {
        vec2 uv = vUv;
        float isRight = smoothstep(0.42, 0.54, vUv.x);
        float bodyHeight = smoothstep(0.08, 0.88, vUv.y);
        float swayL = sin(uTime * 1.45) * 0.014 * bodyHeight * (1.0 - isRight);
        float swayR = sin(uTime * 1.85 + 0.8) * 0.024 * bodyHeight * isRight;
        float sleeveWave = sin(vUv.x * 16.0 - uTime * 3.2) * 0.016 * isRight * smoothstep(0.32, 0.82, vUv.y);
        uv.x += swayL + swayR;
        uv.y += sleeveWave + sin(uTime * 2.1) * 0.008 * isRight;
        vec4 s = texture2D(uTex, clamp(uv, 0.0, 1.0));
        float frameMask = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) *
                          smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float candle = 0.92 + 0.08 * sin(uTime * 3.8 + vUv.x * 4.0);
        vec3 col = mix(vec3(1.0, 0.76, 0.36) * candle, vec3(0.07, 0.04, 0.02), s.a * 0.94);
        gl_FragColor = vec4(col, clamp((0.18 + s.a * 0.80) * frameMask * uProgress, 0.0, 0.94));
      }
    `,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAV_WIN_W, PAV_WIN_H), shadowMat);
  shadowMesh.position.copy(PAV_WIN_POS).addScaledVector(PAV_WIN_NORM, 0.28);
  shadowMesh.lookAt(shadowMesh.position.clone().add(PAV_WIN_NORM));
  shadowMesh.renderOrder = 17;
  shadowMesh.visible = false;
  group.add(shadowMesh);
  scene.add(group);
  return {
    update(p, t) {
      if (p > 0.01) ensureTex();
      shadowUniforms.uTime.value = t;
      shadowUniforms.uProgress.value = p;
      shadowMesh.visible = p > 0.01;
    },
  };
}

// === 6. South 180° Direction-A Show Activation (南侧演艺激活：题诗＋百寿图＋山隙透光＋柔边光束) ===
function createSouthShowSystem() {
  const group = new THREE.Group();
  const uniformsList = [];
  const texLoaders = [];
  function makeScrimProjection(texUrl, centerPos, normalDir, w, h) {
    const u = { uTex: { value: makeEmptyTex() }, uTime: { value: 0 }, uProgress: { value: 0 } };
    uniformsList.push(u);
    const rel = texUrl.replace(/^\.\//, "");
    let loaded = false;
    const ensure = () => {
      if (loaded) return;
      loaded = true;
      loadTexFast(rel, (tex) => { u.uTex.value = tex; });
    };
    texLoaders.push(ensure);
    lazyTexCallbacks.push(ensure);
    const mat = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D uTex; uniform float uTime; uniform float uProgress;
        void main() {
          vec4 c = texture2D(uTex, vUv);
          float sweep = 0.90 + 0.18 * sin(vUv.x * 5.0 - uTime * 1.1 + vUv.y * 2.0);
          float vx = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
          float vy = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y);
          gl_FragColor = vec4(c.rgb * sweep * 1.15, c.a * vx * vy * uProgress * 0.98);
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

  const cleftUniforms = { uTime: { value: 0 }, uProgress: { value: 0 } };
  const cleftMat = new THREE.ShaderMaterial({
    uniforms: cleftUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform float uProgress;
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

  const beams = [];
  const beamGeo = new THREE.ConeGeometry(1.85, 11.5, 32, 1, true);
  beamGeo.translate(0, -5.75, 0);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
      void main() {
        vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW; uniform float uOpacity;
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
      if (showVis) for (const fn of texLoaders) fn();
      seScrim.visible = showVis; swScrim.visible = showVis; cleftBeam.visible = showVis;
      for (const u of uniformsList) { u.uTime.value = t; u.uProgress.value = p; }
      cleftUniforms.uTime.value = t; cleftUniforms.uProgress.value = p;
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

// === Instantiate ALL 6 Live Stage Machinery Systems ===
const gauzeSys  = createGauzeSystem();
const wireSys   = createCircularWireSystem();
const armsSys   = createTrueIceScreenSystem();
const liftsSys  = createScissorLiftsSystem();
const shadowSys = createPavilionShadowSystem();
const southSys  = createSouthShowSystem();

const state = {
  gauze: false, wire: false, arms: false, lifts: false, shadow: false, south: false, autoOrbit: false,
  gauzeP: 0, wireP: 0, armsP: 0, liftsP: 0, shadowP: 0, southP: 0,
};

let camTween = null;
function flyToPreset(name, durationMs = 1100) {
  const p = getPreset(name);
  if (!p) return;
  camTween = {
    startPos: camera.position.clone(), endPos: p.pos.clone(),
    startTarget: controls.target.clone(), endTarget: p.target.clone(),
    t0: performance.now(), dur: durationMs,
  };
  document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cam === name);
  });
}

function syncUI() {
  document.getElementById("btn-gauze").classList.toggle("active", state.gauze);
  document.getElementById("sub-gauze").textContent = state.gauze ? "降落透影" : "顶部收束";
  document.getElementById("btn-wire").classList.toggle("active", state.wire);
  document.getElementById("sub-wire").textContent = state.wire ? "螺旋盘旋" : "顶环待命";
  document.getElementById("btn-arms").classList.toggle("active", state.arms);
  document.getElementById("sub-arms").textContent = state.arms ? "桥上＋桥下" : "贴桥隐形";
  document.getElementById("btn-lifts").classList.toggle("active", state.lifts);
  document.getElementById("sub-lifts").textContent = state.lifts ? "8台升起" : "地井齐平";
  document.getElementById("btn-shadow").classList.toggle("active", state.shadow);
  document.getElementById("sub-shadow").textContent = state.shadow ? "剪影开演" : "静场暖窗";
  document.getElementById("btn-south").classList.toggle("active", state.south);
  document.getElementById("sub-south").textContent = state.south ? "题诗百寿" : "静场远山";

  const allOn = state.gauze && state.wire && state.arms && state.lifts && state.shadow && state.south;
  document.getElementById("btn-all").classList.toggle("active", allOn);
  const bOrb = document.getElementById("btn-orbit");
  bOrb.classList.toggle("active", state.autoOrbit);
  bOrb.textContent = state.autoOrbit ? "环绕:开" : "环绕:关";
}

document.getElementById("btn-gauze").addEventListener("click", () => { state.gauze = !state.gauze; syncUI(); });
document.getElementById("btn-wire").addEventListener("click", () => { state.wire = !state.wire; syncUI(); });
document.getElementById("btn-arms").addEventListener("click", () => { state.arms = !state.arms; syncUI(); });
document.getElementById("btn-lifts").addEventListener("click", () => { state.lifts = !state.lifts; syncUI(); });
document.getElementById("btn-shadow").addEventListener("click", () => {
  state.shadow = !state.shadow;
  syncUI();
  if (state.shadow) flyToPreset("pavilion", 1100);
});
document.getElementById("btn-south").addEventListener("click", () => {
  state.south = !state.south;
  syncUI();
  const lookDir = new THREE.Vector3();
  camera.getWorldDirection(lookDir);
  if (state.south && lookDir.z < 0.25) flyToPreset("south", 1200);
});
document.getElementById("btn-all").addEventListener("click", () => {
  const next = !(state.gauze && state.wire && state.arms && state.lifts && state.shadow && state.south);
  state.gauze = next; state.wire = next; state.arms = next; state.lifts = next; state.shadow = next; state.south = next;
  state.autoOrbit = next;
  syncUI();
});
document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => { state.autoOrbit = false; syncUI(); flyToPreset(btn.dataset.cam); });
});
document.getElementById("btn-orbit").addEventListener("click", () => {
  state.autoOrbit = !state.autoOrbit;
  if (state.autoOrbit) controls.target.set(STAGE.x, 3.4, STAGE.z);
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

  state.gauzeP  += ((state.gauze  ? 1 : 0) - state.gauzeP)  * rate;
  state.wireP   += ((state.wire   ? 1 : 0) - state.wireP)   * rate;
  state.armsP   += ((state.arms   ? 1 : 0) - state.armsP)   * rate;
  state.liftsP  += ((state.lifts  ? 1 : 0) - state.liftsP)  * rate;
  state.shadowP += ((state.shadow ? 1 : 0) - state.shadowP) * rate;
  state.southP  += ((state.south  ? 1 : 0) - state.southP)  * rate;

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

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.8, 8.8);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.15, 10.2);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -21.2, 1.15);

  gauzeSys.update(state.gauzeP, elapsed);
  wireSys.update(state.wireP, elapsed);
  armsSys.update(state.armsP, elapsed);
  liftsSys.update(state.liftsP, elapsed);
  shadowSys.update(state.shadowP, elapsed);
  southSys.update(state.southP, elapsed, Math.max(state.gauzeP, state.wireP, state.armsP) * 0.48);

  renderer.render(scene, camera);
}
animate();

window.__baguiV5 = {
  isReady: () => splatLoaded,
  setState: (opts) => {
    if ("gauze"  in opts) { state.gauze  = !!opts.gauze;  state.gauzeP  = state.gauze  ? 1 : 0; }
    if ("wire"   in opts) { state.wire   = !!opts.wire;   state.wireP   = state.wire   ? 1 : 0; }
    if ("arms"   in opts) { state.arms   = !!opts.arms;   state.armsP   = state.arms   ? 1 : 0; }
    if ("lifts"  in opts) { state.lifts  = !!opts.lifts;  state.liftsP  = state.lifts  ? 1 : 0; }
    if ("shadow" in opts) { state.shadow = !!opts.shadow; state.shadowP = state.shadow ? 1 : 0; }
    if ("south"  in opts) { state.south  = !!opts.south;  state.southP  = state.south  ? 1 : 0; }
    if ("orbit"  in opts) { state.autoOrbit = !!opts.orbit; }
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
  setClean: (on) => {
    document.body.classList.toggle("clean-mode", !!on);
    document.getElementById("btn-clean").textContent = on ? "显示操控" : "纯净观演";
  },
  stepFrame: (pos, target, gP, wP, aP, lP, shP, sP, t) => {
    camTween = null; state.autoOrbit = false;
    state.gauzeP = gP; state.wireP = wP; state.armsP = aP; state.liftsP = lP; state.shadowP = shP; state.southP = sP;
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
    gauzeSys.update(gP, t); wireSys.update(wP, t); armsSys.update(aP, t); liftsSys.update(lP, t); shadowSys.update(shP, t);
    southSys.update(sP, t, Math.max(gP, wP, aP) * 0.48);
    renderer.render(scene, camera);
  },
  camera, controls, get splats() { return activeSplats; }, state,
};
