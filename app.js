import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";

const isMobile = /iPhone|iPad|iPod|Android|Mobile|MicroMessenger/i.test(navigator.userAgent) || window.innerWidth < 768;
const isPortrait = () => window.innerHeight > window.innerWidth;

// Exact measured V5.1 World Labs Atlas 3D landmarks (Y-up, right-handed RUB)
const STAGE = new THREE.Vector3(-0.024, 0.24, -11.966);
const CEIL_Y = 11.4;

// Clean bare oblique bridge girder endpoints (ZERO baked glass on V5.1 bridge)
const BRIDGE_L = new THREE.Vector3(-2.10, 5.04, -26.05);
const BRIDGE_R = new THREE.Vector3(4.52, 5.12, -20.52);
const BRIDGE_TAN = new THREE.Vector3().subVectors(BRIDGE_R, BRIDGE_L).setY(0).normalize();
const BRIDGE_FRONT = new THREE.Vector3(-BRIDGE_TAN.z, 0, BRIDGE_TAN.x).normalize();

// Option 1 Right Cliff Pavilion 2nd-floor panoramic amber mulberry-paper shadow window
const PAV_WIN_POS = new THREE.Vector3(8.695, 10.364, -20.476);
const PAV_WIN_NORM = new THREE.Vector3(-0.694, 0, 0.720).normalize();
const PAV_WIN_W = 2.48;
const PAV_WIN_H = 1.16;

// Measured real mossy stone-capped hydraulic rock islands around pool & terraces
// Note: 1 Atlas unit ≈ 2.25m (Stage R=2.12 ≈ 4.8m), so real 1.6m-2.2m hydraulic lift rise = 0.78-1.05 units
const LIFT_ISLANDS = [
  { pos: [-3.59, 0.70, -8.20],  r: 0.96, rise: 0.86, phase: 0.0 },
  { pos: [ 2.97, 0.64, -8.20],  r: 0.90, rise: 0.92, phase: 0.7 },
  { pos: [-6.52, 1.20, -12.14], r: 0.86, rise: 0.98, phase: 1.4 },
  { pos: [ 6.38, 1.21, -11.33], r: 0.84, rise: 0.95, phase: 2.1 },
  { pos: [-5.06, 1.25, -15.01], r: 0.76, rise: 1.04, phase: 2.8 },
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
    front:    { pos: new THREE.Vector3(0.0, p ? 3.55 : 3.35, p ? 0.45 : -0.35), target: new THREE.Vector3(0.0, 3.35, -12.0) },
    bridge:   { pos: new THREE.Vector3(-3.0, 5.35, p ? -11.4 : -13.2), target: new THREE.Vector3(1.25, 5.65, -23.1) },
    pavilion: { pos: new THREE.Vector3(1.6, 7.6, p ? -11.0 : -12.4),   target: new THREE.Vector3(8.5, 9.2, -20.4) },
    south:    { pos: new THREE.Vector3(p ? -3.4 : 0.0, p ? 4.45 : 4.25, p ? -17.6 : -16.8), target: new THREE.Vector3(p ? 2.4 : 0.0, 5.5, p ? 0.6 : 2.5) },
    seat:     { pos: new THREE.Vector3(-6.4, 2.65, -5.8), target: new THREE.Vector3(0.6, 3.45, -15.2) },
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
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI * 0.62;
controls.target.copy(initCam.target);
controls.update();

scene.add(new THREE.AmbientLight(0xa8cfc9, 1.25));
scene.add(new THREE.HemisphereLight(0x9be2d8, 0x2c3b28, 0.95));
const keyLight = new THREE.DirectionalLight(0xffe2b4, 1.65);
keyLight.position.set(3, 14, -6);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x5ae0d0, 1.15);
fillLight.position.set(-6, 7, -14);
scene.add(fillLight);

let splatLoaded = false;
const splats = new SplatMesh({
  url: "./assets/scene.spz?v=51",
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

  const trackMat = new THREE.MeshStandardMaterial({ color: 0x1e2524, metalness: 0.78, roughness: 0.32 });
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.06, 0.065, 12, 72), trackMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.set(STAGE.x, CEIL_Y, STAGE.z);
  group.add(topRing);

  const botRingMat = new THREE.MeshBasicMaterial({ color: 0xf6cf80, transparent: true, opacity: 0.0, depthWrite: false });
  const botRing = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.042, 12, 72), botRingMat);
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
        float sway = sin(uv.x * 18.8495 + uTime * 1.35) * 0.038 * (1.0 - uv.y) * uProgress;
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

// === 2. Authentic Stage Transparent LED Ice-Screens + 5 Under-Bridge Robotic Arms ===
// Real physical structure: ultra-slim matte-black aluminum perimeter frame + compact bottom power bar +
// horizontal 1.0mm black side-emitting LED light bars with ~78% open air transparency (ZERO blue frosted glass!).
function createTrueIceScreenSystem() {
  const root = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c393e, metalness: 0.35, roughness: 0.42 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x344349, metalness: 0.38, roughness: 0.38 });
  const servoMat = new THREE.MeshStandardMaterial({
    color: 0xdca854, metalness: 0.45, roughness: 0.28, emissive: 0x452d0a, emissiveIntensity: 0.55,
  });
  const baseYaw = Math.atan2(BRIDGE_FRONT.x, BRIDGE_FRONT.z);
  const screenW = 1.44;
  const screenH = 2.32;
  const units = [];

  for (let i = 0; i < 5; i++) {
    const frac = 0.09 + i * 0.205;
    const anchorPos = new THREE.Vector3().lerpVectors(BRIDGE_L, BRIDGE_R, frac);
    anchorPos.y -= 0.44; // Mounted strictly UNDER the bare bridge steel girder

    const unitGroup = new THREE.Group();
    unitGroup.position.copy(anchorPos);
    unitGroup.rotation.y = baseYaw;

    // Under-bridge motorized rail mount + servo base
    const baseMount = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), armMat);
    unitGroup.add(baseMount);
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.20, 14), servoMat);
    shoulder.rotation.z = Math.PI / 2;
    shoulder.position.y = -0.09;
    unitGroup.add(shoulder);

    // 2-segment industrial robotic arm reaching out to the bottom power bar of the Ice-LED screen
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 1.0), armMat);
    upperArm.geometry.translate(0, 0, 0.5);
    unitGroup.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 14), servoMat);
    elbow.rotation.z = Math.PI / 2;
    unitGroup.add(elbow);

    const foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 1.0), armMat);
    foreArm.geometry.translate(0, 0, 0.5);
    unitGroup.add(foreArm);

    // Screen assembly pivoted cleanly at its BOTTOM power/receiver control bar (where the wrist attaches!)
    const panelHolder = new THREE.Group();
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12), servoMat);
    panelHolder.add(wrist);

    // Sleek bottom power/receiver housing bar (0.085m) + ultra-slim 0.022m perimeter frame (NO center crossbar!)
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

    // Horizontal thin black PCB micro-LED louver strip array: ~80% open air when off, vivid floating LED pixels when on!
    const iceUniforms = { uTime: { value: 0 }, uActive: { value: 0 }, uIndex: { value: i / 4.0 } };
    const iceMat = new THREE.ShaderMaterial({
      uniforms: iceUniforms,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uActive;
        uniform float uIndex;
        void main() {
          // 30 razor-thin horizontal black PCB LED strips + micro optical bloom when lit
          float rowF = fract(vUv.y * 30.0);
          float barCore = smoothstep(0.39, 0.44, rowF) * smoothstep(0.61, 0.56, rowF);
          float barBloom = exp(-pow((rowF - 0.5) * 4.2, 2.0));

          // Discrete micro-LED pixels along each horizontal strip
          float colF = fract(vUv.x * 54.0);
          float ledDot = smoothstep(0.12, 0.34, colF) * smoothstep(0.88, 0.66, colF);

          // Synchronized continuous Guilin emerald karst mountains + golden water ribbons across all 5 panels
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
          // Rich saturated emerald-teal & gold contrast that reads vividly even over bright white waterfall
          vec3 pcbOff = vec3(0.07, 0.10, 0.12);
          vec3 ledColor = mix(vec3(0.02, 0.24, 0.30), vec3(0.05, 0.74, 0.68), mFill);
          ledColor += vec3(0.18, 0.96, 0.92) * (line1 * 1.15 + line2 * 0.90);
          ledColor += vec3(1.0, 0.78, 0.22) * (goldRib * 1.35 + sparkle * 1.45);

          float mask = max(barCore, barBloom * contentEnergy * uActive * 0.75);
          if (mask < 0.02) discard;

          vec3 finalRgb = mix(pcbOff, ledColor * (0.72 + 0.45 * ledDot), uActive * (0.20 + 0.80 * contentEnergy));
          float alphaOff = barCore * 0.19; // ~85% invisible over waterfall when LEDs are off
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
  const origin = new THREE.Vector3(0, -0.10, 0);

  return {
    update(p, t) {
      for (const u of units) {
        u.iceUniforms.uTime.value = t;
        u.iceUniforms.uActive.value = p;
        const centerDist = Math.abs(u.i - 2);
        const waveY = Math.sin(t * 1.0 + u.i * 1.15) * 0.52 * p;
        const waveZ = Math.cos(t * 0.78 + u.i * 0.95) * 0.45 * p;

        // Stowed (p=0): clean aligned transparent LED screen row right along the bare bridge (ZERO double ghosting!)
        // Active (p=1): 5 under-bridge robotic arms swing THE SAME 5 SCREENS forward & up in kinetic 3D choreography!
        const targetZ = 0.16 + p * (2.25 + centerDist * 0.34) + waveZ;
        const targetY = 0.54 + p * (0.65 - centerDist * 0.25) + waveY;
        const elbowPos = new THREE.Vector3(0, -0.35 - 0.28 * p + targetY * 0.32, targetZ * 0.46 + 0.25);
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
        u.panelHolder.rotation.y = (u.i - 2) * -0.14 * p;
        u.panelHolder.rotation.x = Math.sin(t * 0.75 + u.i) * 0.08 * p - 0.04 * p;
      }
    },
  };
}

// === 3. Organic Mossy Rock-Island Hydraulic Lifts (席间升台：青苔原石液压升降岛) ===
function makeProceduralLiftTextures() {
  // Realistic dark slate stone tile texture matching the real theater main stage & island caps
  const sc = document.createElement("canvas");
  sc.width = sc.height = 256;
  const sctx = sc.getContext("2d");
  sctx.fillStyle = "#485154";
  sctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const v = 58 + Math.floor(Math.random() * 24);
      sctx.fillStyle = `rgb(${v},${v + 5},${v + 7})`;
      sctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  const slateTex = new THREE.CanvasTexture(sc);
  slateTex.colorSpace = THREE.SRGBColorSpace;

  // Lush mossy karst limestone edge texture matching the real terraced moss in the hall
  const mc = document.createElement("canvas");
  mc.width = mc.height = 256;
  const mctx = mc.getContext("2d");
  mctx.fillStyle = "#3b562a";
  mctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 2 + Math.random() * 7;
    const isRock = y > 165 && Math.random() > 0.35;
    mctx.fillStyle = isRock ? `rgba(${68 + (i % 25)},${72 + (i % 20)},${66 + (i % 20)},0.65)`
                            : `rgba(${54 + (i % 45)},${88 + (i % 55)},${30 + (i % 24)},0.70)`;
    mctx.beginPath(); mctx.arc(x, y, r, 0, Math.PI * 2); mctx.fill();
  }
  const mossTex = new THREE.CanvasTexture(mc);
  mossTex.colorSpace = THREE.SRGBColorSpace;
  return { slateTex, mossTex };
}

function createRockLiftsSystem() {
  const group = new THREE.Group();
  const { slateTex, mossTex } = makeProceduralLiftTextures();
  const slateMat = new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.68, metalness: 0.12 });
  const mossMat = new THREE.MeshStandardMaterial({ map: mossTex, roughness: 0.90, metalness: 0.04 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x38454a, metalness: 0.36, roughness: 0.40 });
  const pistonMat = new THREE.MeshStandardMaterial({
    color: 0xb89658, metalness: 0.48, roughness: 0.28, emissive: 0x3b2608, emissiveIntensity: 0.45,
  });
  const rimGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf4c468, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const underGlowMat = new THREE.MeshBasicMaterial({
    color: 0x52d4bc, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const lifts = LIFT_ISLANDS.map((cfg) => {
    const unit = new THREE.Group();
    unit.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);

    // Ribbed telescoping satin-steel hydraulic pedestal + bronze actuator ring + subtle teal mechanical glow
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.28, cfg.r * 0.34, 1.0, 16), steelMat);
    shaft.geometry.translate(0, 0.5, 0);
    unit.add(shaft);

    const innerCol = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.17, cfg.r * 0.19, 1.0, 16), pistonMat);
    innerCol.geometry.translate(0, 0.5, 0);
    unit.add(innerCol);

    const glowRing = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.32, cfg.r * 0.36, 0.08, 20, 1, true), underGlowMat);
    glowRing.position.y = 0.08;
    glowRing.renderOrder = 15;
    unit.add(glowRing);

    // Sculpted organic mossy-stone rising platform cap
    const cap = new THREE.Group();
    const mossRimGeo = new THREE.CylinderGeometry(cfg.r * 1.03, cfg.r * 1.09, 0.20, 12);
    const posAttr = mossRimGeo.attributes.position;
    for (let k = 0; k < posAttr.count; k++) {
      const vx = posAttr.getX(k), vz = posAttr.getZ(k);
      const ang = Math.atan2(vz, vx);
      const wobble = 1.0 + 0.065 * Math.sin(ang * 3.0 + cfg.phase) + 0.035 * Math.cos(ang * 5.0);
      posAttr.setX(k, vx * wobble);
      posAttr.setZ(k, vz * wobble);
    }
    mossRimGeo.computeVertexNormals();
    const mossRim = new THREE.Mesh(mossRimGeo, mossMat);
    mossRim.position.y = -0.04;
    cap.add(mossRim);

    const slateTop = new THREE.Mesh(new THREE.CylinderGeometry(cfg.r * 0.88, cfg.r * 0.91, 0.10, 12), slateMat);
    slateTop.position.y = 0.04;
    cap.add(slateTop);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(cfg.r * 0.89, 0.018, 8, 36), rimGlowMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.095;
    ledRing.renderOrder = 16;
    cap.add(ledRing);

    unit.add(cap);
    group.add(unit);
    return { cfg, unit, shaft, innerCol, glowRing, cap };
  });

  group.visible = false;
  scene.add(group);
  return {
    update(p, t) {
      group.visible = p > 0.015;
      if (!group.visible) return;
      rimGlowMat.opacity = p * 0.82;
      underGlowMat.opacity = p * 0.45;
      for (const item of lifts) {
        const breathe = Math.sin(t * 0.85 + item.cfg.phase) * 0.06 * p;
        const h = Math.max(0.05, item.cfg.rise * p + breathe);
        item.cap.position.y = h;
        item.shaft.scale.set(1, h * 0.56, 1);
        item.innerCol.scale.set(1, h, 1);
        item.glowRing.position.y = h * 0.56;
      }
    },
  };
}

// === 4. Right Cliff Option-1 Pavilion Live Shadow-Play Performance (右亭二层高空剪影演艺) ===
function createPavilionShadowSystem() {
  const group = new THREE.Group();
  const tex = new THREE.TextureLoader().load("./assets/tex_pavilion_shadow_play.png");
  tex.colorSpace = THREE.SRGBColorSpace;

  const shadowUniforms = { uTex: { value: tex }, uTime: { value: 0 }, uProgress: { value: 0 } };
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: shadowUniforms,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D uTex;
      uniform float uTime;
      uniform float uProgress;
      void main() {
        vec2 uv = vUv;
        // Organic independent live motion: left seated pipa musician strumming/swaying, right dancer flowing water sleeves
        float isRight = smoothstep(0.42, 0.54, vUv.x);
        float bodyHeight = smoothstep(0.08, 0.88, vUv.y);
        float swayL = sin(uTime * 1.45) * 0.014 * bodyHeight * (1.0 - isRight);
        float swayR = sin(uTime * 1.85 + 0.8) * 0.024 * bodyHeight * isRight;
        float sleeveWave = sin(vUv.x * 16.0 - uTime * 3.2) * 0.016 * isRight * smoothstep(0.32, 0.82, vUv.y);
        uv.x += swayL + swayR;
        uv.y += sleeveWave + sin(uTime * 2.1) * 0.008 * isRight;

        // Warm mulberry-paper backlit lantern bloom + crisp dark ink silhouette
        vec4 s = texture2D(uTex, clamp(uv, 0.0, 1.0));
        float frameMask = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) *
                          smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float candle = 0.92 + 0.08 * sin(uTime * 3.8 + vUv.x * 4.0);
        vec3 warmPaper = vec3(1.0, 0.76, 0.36) * candle;
        vec3 darkInk = vec3(0.07, 0.04, 0.02);
        vec3 col = mix(warmPaper, darkInk, s.a * 0.94);
        float alpha = (0.18 + s.a * 0.80) * frameMask * uProgress;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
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
      shadowUniforms.uTime.value = t;
      shadowUniforms.uProgress.value = p;
      shadowMesh.visible = p > 0.01;
    },
  };
}

// === 5. South 180° Direction-A Show Activation (南侧演艺激活：题诗＋百寿图＋山隙透光＋柔边光束) ===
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

// === Instantiate ALL 5 Live Stage Machinery Systems ===
const gauzeSys = createGauzeSystem();
const armsSys = createTrueIceScreenSystem();
const liftsSys = createRockLiftsSystem();
const shadowSys = createPavilionShadowSystem();
const southSys = createSouthShowSystem();

const state = {
  gauze: false, arms: false, lifts: false, shadow: false, south: false, autoOrbit: false,
  gauzeP: 0, armsP: 0, liftsP: 0, shadowP: 0, southP: 0,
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
  document.getElementById("btn-arms").classList.toggle("active", state.arms);
  document.getElementById("sub-arms").textContent = state.arms ? "展阵亮屏" : "贴桥隐形";
  document.getElementById("btn-lifts").classList.toggle("active", state.lifts);
  document.getElementById("sub-lifts").textContent = state.lifts ? "石台升起" : "齐平隐入";
  document.getElementById("btn-shadow").classList.toggle("active", state.shadow);
  document.getElementById("sub-shadow").textContent = state.shadow ? "剪影开演" : "静场暖窗";
  document.getElementById("btn-south").classList.toggle("active", state.south);
  document.getElementById("sub-south").textContent = state.south ? "题诗百寿" : "静场远山";

  const allOn = state.gauze && state.arms && state.lifts && state.shadow && state.south;
  document.getElementById("btn-all").classList.toggle("active", allOn);
  const bOrb = document.getElementById("btn-orbit");
  bOrb.classList.toggle("active", state.autoOrbit);
  bOrb.textContent = state.autoOrbit ? "环绕:开" : "环绕:关";
}

document.getElementById("btn-gauze").addEventListener("click", () => { state.gauze = !state.gauze; syncUI(); });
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
  const next = !(state.gauze && state.arms && state.lifts && state.shadow && state.south);
  state.gauze = next; state.arms = next; state.lifts = next; state.shadow = next; state.south = next;
  state.autoOrbit = next;
  syncUI();
});
document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => { state.autoOrbit = false; syncUI(); flyToPreset(btn.dataset.cam); });
});
document.getElementById("btn-orbit").addEventListener("click", () => {
  state.autoOrbit = !state.autoOrbit;
  if (state.autoOrbit) controls.target.set(STAGE.x, 3.0, STAGE.z);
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
  armsSys.update(state.armsP, elapsed);
  liftsSys.update(state.liftsP, elapsed);
  shadowSys.update(state.shadowP, elapsed);
  southSys.update(state.southP, elapsed, Math.max(state.gauzeP, state.armsP, state.liftsP) * 0.50);

  renderer.render(scene, camera);
}
animate();

window.__baguiV5 = {
  isReady: () => splatLoaded,
  setState: (opts) => {
    if ("gauze"  in opts) { state.gauze  = !!opts.gauze;  state.gauzeP  = state.gauze  ? 1 : 0; }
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
  stepFrame: (pos, target, gP, aP, lP, shP, sP, t) => {
    camTween = null; state.autoOrbit = false;
    state.gauzeP = gP; state.armsP = aP; state.liftsP = lP; state.shadowP = shP; state.southP = sP;
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
    gauzeSys.update(gP, t); armsSys.update(aP, t); liftsSys.update(lP, t); shadowSys.update(shP, t);
    southSys.update(sP, t, Math.max(gP, aP, lP) * 0.50);
    renderer.render(scene, camera);
  },
  camera, controls, splats, state,
};
