import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const isMobile =
  /iPhone|iPad|iPod|Android|Mobile|MicroMessenger/i.test(navigator.userAgent) ||
  window.innerWidth < 768;
const isPortrait = () => window.innerHeight > window.innerWidth;

// ---------------------------------------------------------------------------
// Core Architectural Dimensions (meters, Y-up, Stage Center at 0,0,0)
// LED screen centered at -Z (12 o'clock), Main front camera at +Z (6 o'clock)
// ---------------------------------------------------------------------------
const HALL_R = 20.6;
const HALL_H = 15.2;
const STAGE_R = 5.85;
const STAGE_Y = 0.48;
const CENTER_LIFT_R = 1.92;
const MOAT_INNER_R = 5.85;
const MOAT_OUTER_R = 9.15;
const CROWN_Y = 10.75;
const CROWN_OUTER_R = 6.95;
const CROWN_INNER_R = 2.95;

// LED Screen geometry: matched strictly to Ref1 sleek wide panoramic curved band
// (~196 deg horizontal arc, 3.75m band height with clear headroom below ceiling lanterns!)
const LED_R = 18.85;
const LED_H = 3.78;
const LED_Y_CENTER = 6.38; // spans Y = 4.49m .. 8.27m
const LED_ARC = THREE.MathUtils.degToRad(196);

// 5 radial walkways (in radians where 0=+X, +PI/2=+Z front, -PI/2=-Z rear screen)
const WALKWAYS = [
  { angle: Math.PI * 0.5, width: 2.55, rEnd: 18.6, kind: "front" },       // 6 o'clock main front aisle
  { angle: Math.PI, width: 1.55, rEnd: 18.4, kind: "side" },              // 9 o'clock left aisle
  { angle: 0, width: 1.55, rEnd: 18.4, kind: "side" },                    // 3 o'clock right aisle
  { angle: -Math.PI * 0.5 - THREE.MathUtils.degToRad(34), width: 1.5, rEnd: 18.4, kind: "rear" }, // 11 o'clock
  { angle: -Math.PI * 0.5 + THREE.MathUtils.degToRad(34), width: 1.5, rEnd: 18.4, kind: "rear" }, // 1 o'clock
];

// 6 concentric tiered banquet rings (approx 490-500 seats, ZERO people)
const TIER_COUNT = 6;
const TIER_START_R = 9.55;
const TIER_DEPTH = 1.44;
const TIER_BASE_Y = 0.56;
const TIER_STEP_Y = 0.54;

// ---------------------------------------------------------------------------
// Renderer, Scene, Camera, Controls
// ---------------------------------------------------------------------------
const container = document.getElementById("stage-canvas");
const loaderEl = document.getElementById("loader");
const barFillEl = document.getElementById("bar-fill");
const loadPctEl = document.getElementById("load-pct");
const hintEl = document.getElementById("hint-toast");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050304);
scene.fog = new THREE.FogExp2(0x070405, 0.0115);

const camera = new THREE.PerspectiveCamera(
  isPortrait() ? 66 : 52,
  window.innerWidth / window.innerHeight,
  0.2,
  120
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = isMobile ? 0.58 : 0.68;
controls.zoomSpeed = 0.8;
controls.maxDistance = 26.5;
controls.minDistance = 4.2;
controls.minPolarAngle = 0.14;
controls.maxPolarAngle = Math.PI * 0.62;

function getPreset(name) {
  const p = isPortrait();
  const map = {
    front: {
      pos: new THREE.Vector3(0, p ? 6.9 : 6.15, p ? 18.4 : 17.4),
      target: new THREE.Vector3(0, 4.25, -3.2),
    },
    aerial: {
      pos: new THREE.Vector3(0.2, 9.65, p ? 16.8 : 15.6),
      target: new THREE.Vector3(0, 1.35, -1.8),
    },
    stage: {
      pos: new THREE.Vector3(3.8, 3.25, 10.6),
      target: new THREE.Vector3(0, 1.25, -0.4),
    },
    rig: {
      pos: new THREE.Vector3(5.6, p ? 5.85 : 5.25, p ? 11.8 : 9.8),
      target: new THREE.Vector3(0, 6.25, -0.2),
    },
    seat: {
      pos: new THREE.Vector3(-9.6, 2.65, 7.8),
      target: new THREE.Vector3(0.6, 3.7, -4.5),
    },
    crown: {
      pos: new THREE.Vector3(0, 2.35, 13.8),
      target: new THREE.Vector3(0, 9.75, -1.2),
    },
  };
  return map[name] || map.front;
}

const initCam = getPreset("front");
camera.position.copy(initCam.pos);
controls.target.copy(initCam.target);
controls.update();

// ---------------------------------------------------------------------------
// Synthetic Dark-Theater Studio Reflection Environment (PMREM)
// Gives realistic bronze & copper metallic specular highlights with zero HDRI download
// ---------------------------------------------------------------------------
function createTheaterEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x090505);

  const overheadGold = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 6.0, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd185, side: THREE.DoubleSide })
  );
  overheadGold.position.set(0, 12, 0);
  overheadGold.rotation.x = Math.PI / 2;
  envScene.add(overheadGold);

  const lanternRing = new THREE.Mesh(
    new THREE.RingGeometry(8.0, 15.0, 48),
    new THREE.MeshBasicMaterial({ color: 0x991810, side: THREE.DoubleSide })
  );
  lanternRing.position.set(0, 11, 0);
  lanternRing.rotation.x = Math.PI / 2;
  envScene.add(lanternRing);

  const screenBand = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 4.5, 48, 1, true, Math.PI * 0.45, Math.PI * 1.1),
    new THREE.MeshBasicMaterial({ color: 0x6e2812, side: THREE.BackSide })
  );
  screenBand.position.set(0, 5.5, 0);
  envScene.add(screenBand);

  const warmFloor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 32),
    new THREE.MeshBasicMaterial({ color: 0x26170b })
  );
  warmFloor.rotation.x = -Math.PI / 2;
  warmFloor.position.set(0, -1, 0);
  envScene.add(warmFloor);

  const tex = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return tex;
}
scene.environment = createTheaterEnvMap();

// ---------------------------------------------------------------------------
// Resilient Auto-Retry Texture Loader (prevents dropped textures on mobile/China networks)
// ---------------------------------------------------------------------------
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const textureJobs = [];
const clonedTextures = [];
let loadedTexCount = 0;

function updateLoadProgress() {
  const total = Math.max(1, textureJobs.length);
  const pct = Math.min(100, Math.round((loadedTexCount / total) * 100));
  barFillEl.style.width = `${pct}%`;
  loadPctEl.textContent = loadedTexCount >= total ? "场景就绪" : `加载场景贴图 ${pct}%`;
  if (loadedTexCount >= total) {
    setTimeout(() => loaderEl.classList.add("hidden"), 180);
    setTimeout(() => hintEl.classList.add("fade"), 4500);
  }
}

function loadTex(file, srgb = true, wrapRepeat = false) {
  const tex = new THREE.Texture();
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (wrapRepeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  const job = { file, tex };
  textureJobs.push(job);

  const attemptLoad = (attempt) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (img.naturalWidth > 0) {
        tex.image = img;
        tex.needsUpdate = true;
        // Sync any cloned walkway textures sharing this base texture
        for (const c of clonedTextures) {
          if (c.source === tex) {
            c.clone.image = img;
            c.clone.needsUpdate = true;
          }
        }
        loadedTexCount += 1;
        updateLoadProgress();
      } else if (attempt < 5) {
        setTimeout(() => attemptLoad(attempt + 1), 600 * attempt);
      } else {
        loadedTexCount += 1;
        updateLoadProgress();
      }
    };
    img.onerror = () => {
      if (attempt < 5) {
        setTimeout(() => attemptLoad(attempt + 1), 650 * attempt);
      } else {
        loadedTexCount += 1;
        updateLoadProgress();
      }
    };
    img.src = `./assets/${file}?v=61${attempt > 1 ? `&r=${attempt}_${Date.now()}` : ""}`;
  };
  attemptLoad(1);
  return tex;
}

function cloneManagedTex(baseTex, repeatX, repeatY) {
  const c = baseTex.clone();
  c.repeat.set(repeatX, repeatY);
  c.wrapS = THREE.RepeatWrapping;
  c.wrapT = THREE.RepeatWrapping;
  c.needsUpdate = true;
  clonedTextures.push({ source: baseTex, clone: c });
  return c;
}

const texLed = loadTex("tex_led_screen.jpg", true, false);
const texStageAlbedo = loadTex("tex_stage_drum_albedo.jpg", true, false);
const texStageBump = loadTex("tex_stage_drum_bump.jpg", false, false);
const texCrownAlbedo = loadTex("tex_ceiling_crown_albedo.jpg", true, false);
const texCrownBump = texStageBump;
const texWalkway = loadTex("tex_walkway_drum.jpg", true, true);
const texWalkwayBump = loadTex("tex_walkway_bump.jpg", false, true);
const texLantern = loadTex("tex_lantern.jpg", true, false);
const texTable = loadTex("tex_table_wood.jpg", true, true);
const texGlow = loadTex("tex_glow.png", true, false);
const texMist = loadTex("tex_mist.png", true, false);

// ---------------------------------------------------------------------------
// Lighting Rig (Supports 3 Modes: 红金开场 / 暗场聚焦 / 全厅勘察)
// ---------------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0x46221c, 0x160d09, 0.72);
scene.add(hemiLight);

const centerSpot = new THREE.SpotLight(0xffcb78, 220, 32, Math.PI * 0.24, 0.58, 1.35);
centerSpot.position.set(0, 12.6, 0);
centerSpot.target.position.set(0, 0.4, 0);
scene.add(centerSpot);
scene.add(centerSpot.target);

const stageWarmKey = new THREE.PointLight(0xffb858, 42, 22, 1.5);
stageWarmKey.position.set(0, 4.8, 2.2);
scene.add(stageWarmKey);

const crownUplight = new THREE.PointLight(0xffb456, 36, 18, 1.4);
crownUplight.position.set(0, 8.2, 0);
scene.add(crownUplight);

// Crimson lantern atmospheric bounce lights around the upper canopy
const crimsonLights = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + 0.25;
  const pl = new THREE.PointLight(0xe02818, 28, 24, 1.55);
  pl.position.set(Math.cos(a) * 11.8, 10.6, Math.sin(a) * 11.8);
  scene.add(pl);
  crimsonLights.push(pl);
}

// Subtle warm banquet fill lights so empty wooden tables & copper hotpots read cleanly
const seatFillLights = [];
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
  const fl = new THREE.PointLight(0xffa64a, 14, 24, 1.6);
  fl.position.set(Math.cos(a) * 13.5, 4.8, Math.sin(a) * 13.5);
  scene.add(fl);
  seatFillLights.push(fl);
}

const inspectLight = new THREE.DirectionalLight(0xfff1dc, 0.0);
inspectLight.position.set(6, 16, 12);
scene.add(inspectLight);

// ---------------------------------------------------------------------------
// 1. Dark Black-Box Circular Arena Shell & Structural Ceiling Truss
// ---------------------------------------------------------------------------
function buildHallShell() {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x0c090a,
    roughness: 0.92,
    metalness: 0.08,
    side: THREE.BackSide,
  });
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(HALL_R, HALL_R, HALL_H, 72, 1, true),
    shellMat
  );
  wall.position.y = HALL_H * 0.5;
  group.add(wall);

  // Dark acoustic roof deck
  const roof = new THREE.Mesh(
    new THREE.CircleGeometry(HALL_R + 0.4, 72),
    new THREE.MeshStandardMaterial({ color: 0x070506, roughness: 0.95 })
  );
  roof.rotation.x = Math.PI / 2;
  roof.position.y = HALL_H;
  group.add(roof);

  // Dark floor basin underneath entire venue
  const basin = new THREE.Mesh(
    new THREE.CircleGeometry(HALL_R + 0.4, 72),
    new THREE.MeshStandardMaterial({ color: 0x080708, roughness: 0.9 })
  );
  basin.rotation.x = -Math.PI / 2;
  basin.position.y = -0.35;
  group.add(basin);

  // Matte black architectural acoustic ribs along perimeter wall
  const ribGeo = new THREE.BoxGeometry(0.32, HALL_H, 0.48);
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x151112, roughness: 0.82, metalness: 0.25 });
  const ribCount = 36;
  const ribs = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * (HALL_R - 0.18), HALL_H * 0.5, Math.sin(a) * (HALL_R - 0.18));
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  group.add(ribs);

  // Overhead dark steel space-frame roof trusses (visible softly behind crimson lanterns)
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x191516, roughness: 0.55, metalness: 0.72 });
  for (let r of [11.5, 16.4, 19.6]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 8, 72), trussMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 13.65;
    group.add(ring);
  }
  const spokeGeo = new THREE.BoxGeometry(0.18, 0.26, HALL_R * 1.94);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(spokeGeo, trussMat);
    spoke.position.y = 13.78;
    spoke.rotation.y = (i / 6) * Math.PI;
    group.add(spoke);
  }

  scene.add(group);
}

// ---------------------------------------------------------------------------
// 2. Curved Panoramic LED Screen (Ref1 Width/Height Band + Ref2 Artwork)
// ---------------------------------------------------------------------------
let ledScreenMat;
function buildCurvedLedScreen() {
  const group = new THREE.Group();

  // CylinderGeometry angle theta=0 is +Z, PI is -Z.
  // So spanning [PI - LED_ARC/2, PI + LED_ARC/2] centers dead-on at -Z (12 o'clock)!
  const thetaStart = Math.PI - LED_ARC * 0.5;
  const segs = 128;
  const geo = new THREE.CylinderGeometry(LED_R, LED_R, LED_H, segs, 1, true, thetaStart, LED_ARC);
  // Flip UV horizontally so inner BackSide reads left-to-right ("八桂大宴" NOT mirrored!)
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1.0 - uv.getX(i));
  }
  uv.needsUpdate = true;

  ledScreenMat = new THREE.MeshBasicMaterial({
    map: texLed,
    side: THREE.BackSide,
    toneMapped: true,
  });
  const screenMesh = new THREE.Mesh(geo, ledScreenMat);
  screenMesh.position.y = LED_Y_CENTER;
  group.add(screenMesh);

  // Matte black precision top & bottom curved aluminum LED bezels
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x100c0d, roughness: 0.45, metalness: 0.78 });
  for (const dy of [-LED_H * 0.5 - 0.1, LED_H * 0.5 + 0.1]) {
    const railGeo = new THREE.CylinderGeometry(LED_R - 0.06, LED_R - 0.06, 0.22, segs, 1, true, thetaStart - 0.015, LED_ARC + 0.03);
    const rail = new THREE.Mesh(railGeo, bezelMat);
    rail.position.y = LED_Y_CENTER + dy;
    group.add(rail);
  }
  // Curved dark backing shell right behind the LED screen
  const backShell = new THREE.Mesh(
    new THREE.CylinderGeometry(LED_R + 0.18, LED_R + 0.18, LED_H + 0.36, segs, 1, true, thetaStart - 0.015, LED_ARC + 0.03),
    bezelMat
  );
  backShell.position.y = LED_Y_CENTER;
  group.add(backShell);

  scene.add(group);
}

// ---------------------------------------------------------------------------
// 3. Central Dry Bronze-Drum Stage + Animated Inner Lift Platform
// ---------------------------------------------------------------------------
let liftGroup;
function buildCentralStage() {
  const group = new THREE.Group();

  // Main bronze-drum deck (100% dry stage, elevated cleanly above skirt rim -> ZERO Z-fighting!)
  const deckGeo = new THREE.CircleGeometry(STAGE_R, 96);
  const deckMat = new THREE.MeshStandardMaterial({
    map: texStageAlbedo,
    bumpMap: texStageBump,
    bumpScale: 0.11,
    metalness: 0.56,
    roughness: 0.34,
    emissive: new THREE.Color(0x52310d),
    emissiveIntensity: 0.48,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = STAGE_Y + 0.015;
  group.add(deck);

  // Sculpted open-ended bronze outer skirt descending into the water moat (openEnded=true eliminates any cap Z-fighting!)
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x3f2812,
    metalness: 0.74,
    roughness: 0.36,
  });
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(STAGE_R, STAGE_R + 0.24, STAGE_Y + 0.36, 96, 1, true),
    skirtMat
  );
  skirt.position.y = (STAGE_Y - 0.36) * 0.5;
  group.add(skirt);

  // Stepped burnished bronze outer lip ring + recessed warm under-lip LED glow
  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(STAGE_R + 0.03, 0.075, 16, 112),
    new THREE.MeshStandardMaterial({ color: 0xc49042, metalness: 0.82, roughness: 0.28 })
  );
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.y = STAGE_Y - 0.02;
  group.add(lipRing);

  const underGlow = new THREE.Mesh(
    new THREE.TorusGeometry(STAGE_R + 0.1, 0.04, 12, 112),
    new THREE.MeshBasicMaterial({ color: 0xffb34d })
  );
  underGlow.rotation.x = Math.PI / 2;
  underGlow.position.y = STAGE_Y - 0.16;
  group.add(underGlow);

  // Inner Raised Circular Lift Platform (default +0.34m, lifts up to +1.42m!)
  liftGroup = new THREE.Group();
  const liftDeck = new THREE.Mesh(
    new THREE.CircleGeometry(CENTER_LIFT_R, 72),
    new THREE.MeshStandardMaterial({
      map: texStageAlbedo,
      bumpMap: texStageBump,
      bumpScale: 0.085,
      metalness: 0.62,
      roughness: 0.30,
      emissive: new THREE.Color(0x5e380e),
      emissiveIntensity: 0.50,
    })
  );
  liftDeck.rotation.x = -Math.PI / 2;
  liftDeck.position.y = 0.015;
  liftGroup.add(liftDeck);

  // Inner platform drum column & stepped bronze rings (openEnded=true avoids top cap overlap!)
  const liftBody = new THREE.Mesh(
    new THREE.CylinderGeometry(CENTER_LIFT_R, CENTER_LIFT_R + 0.14, 1.85, 72, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x5c3a18,
      metalness: 0.74,
      roughness: 0.34,
      emissive: new THREE.Color(0x2c1706),
      emissiveIntensity: 0.42,
    })
  );
  liftBody.position.y = -0.92;
  liftGroup.add(liftBody);

  const liftMidBand = new THREE.Mesh(
    new THREE.TorusGeometry(CENTER_LIFT_R + 0.055, 0.04, 12, 80),
    new THREE.MeshStandardMaterial({ color: 0xc99342, metalness: 0.84, roughness: 0.26 })
  );
  liftMidBand.rotation.x = Math.PI / 2;
  liftMidBand.position.y = -0.62;
  liftGroup.add(liftMidBand);

  const liftCollar1 = new THREE.Mesh(
    new THREE.TorusGeometry(CENTER_LIFT_R + 0.02, 0.055, 14, 80),
    new THREE.MeshStandardMaterial({ color: 0xe6b55c, metalness: 0.85, roughness: 0.24 })
  );
  liftCollar1.rotation.x = Math.PI / 2;
  liftCollar1.position.y = -0.02;
  liftGroup.add(liftCollar1);

  const liftGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(CENTER_LIFT_R + 0.07, 0.032, 10, 80),
    new THREE.MeshBasicMaterial({ color: 0xffc668 })
  );
  liftGlowRing.rotation.x = Math.PI / 2;
  liftGlowRing.position.y = -0.18;
  liftGroup.add(liftGlowRing);

  liftGroup.position.y = STAGE_Y + 0.34;
  group.add(liftGroup);

  // Fixed stepped decorative base ring around center lift
  const baseStep = new THREE.Mesh(
    new THREE.CylinderGeometry(CENTER_LIFT_R + 0.34, CENTER_LIFT_R + 0.44, 0.14, 72),
    new THREE.MeshStandardMaterial({ color: 0x5c3c1b, metalness: 0.72, roughness: 0.35 })
  );
  baseStep.position.y = STAGE_Y + 0.07;
  group.add(baseStep);

  scene.add(group);
}

// ---------------------------------------------------------------------------
// 4. Circular Reflective Water Moat (Custom GLSL Shader) + Low-Lying Mist (雾森)
// ---------------------------------------------------------------------------
let waterUniforms;
let mistGroup;
const mistSprites = [];

function buildWaterMoatAndMist() {
  waterUniforms = {
    uTime: { value: 0 },
    uCrimsonBoost: { value: 1.0 },
  };

  const waterGeo = new THREE.RingGeometry(MOAT_INNER_R - 0.15, MOAT_OUTER_R + 0.15, 128, 12);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uCrimsonBoost;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz;
        float r = length(p);
        float a = atan(p.y, p.x);

        // Multi-scale concentric & subtle wind ripples
        float w1 = sin(r * 5.8 - uTime * 1.35 + sin(a * 6.0) * 0.45);
        float w2 = sin(p.x * 2.6 + p.y * 2.1 + uTime * 0.95);
        float w3 = cos(r * 11.5 + a * 4.0 - uTime * 1.75);
        float ripple = (w1 * 0.48 + w2 * 0.32 + w3 * 0.20);

        vec3 N = normalize(vec3(ripple * 0.075, 1.0, (w2 - w3) * 0.065));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);

        // Deep obsidian mirror water base
        vec3 col = vec3(0.014, 0.015, 0.020);

        // Golden central stage rim reflection hugging inner shore
        float innerGlow = exp(-max(r - 5.85, 0.0) * 1.15);
        col += vec3(0.86, 0.56, 0.20) * innerGlow * (0.34 + 0.22 * ripple);

        // Crimson ceiling lantern shimmer reflected across the dark moat (matching Ref2!)
        float crimsonShimmer = (0.35 + 0.65 * pow(max(0.0, ripple * 0.5 + 0.5), 2.0));
        float radialBand = smoothstep(5.9, 7.1, r) * (1.0 - smoothstep(8.4, 9.2, r) * 0.35);
        col += vec3(0.56, 0.065, 0.055) * fresnel * crimsonShimmer * radialBand * 1.85 * uCrimsonBoost;

        // Warm gold specular glints from stage & overhead spotlights
        vec3 L1 = normalize(vec3(0.0, 11.5, -2.0) - vWorldPos);
        vec3 H1 = normalize(L1 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 36.0);
        col += vec3(1.0, 0.78, 0.42) * spec1 * 0.95;

        // Subtle pale mist reflection hugging outer curb only
        float outerShore = smoothstep(8.45, 9.15, r);
        col += vec3(0.18, 0.14, 0.14) * outerShore * 0.25;

        gl_FragColor = vec4(col, 0.97);
      }
    `,
    transparent: true,
  });

  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.02;
  scene.add(water);

  // Outer moat stone/bronze retaining curb
  const curb = new THREE.Mesh(
    new THREE.CylinderGeometry(MOAT_OUTER_R + 0.32, MOAT_OUTER_R + 0.32, 0.56, 112, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.72, metalness: 0.32, side: THREE.DoubleSide })
  );
  curb.position.y = 0.28;
  scene.add(curb);

  const curbTop = new THREE.Mesh(
    new THREE.RingGeometry(MOAT_OUTER_R, MOAT_OUTER_R + 0.42, 112),
    new THREE.MeshStandardMaterial({ color: 0x453120, roughness: 0.52, metalness: 0.55 })
  );
  curbTop.rotation.x = -Math.PI / 2;
  curbTop.position.y = 0.56;
  scene.add(curbTop);

  // Soft warm mist-slot rim glow tucked along outer water edge
  const moatRimLight = new THREE.Mesh(
    new THREE.TorusGeometry(MOAT_OUTER_R + 0.02, 0.032, 10, 112),
    new THREE.MeshBasicMaterial({ color: 0xdba05c })
  );
  moatRimLight.rotation.x = Math.PI / 2;
  moatRimLight.position.y = 0.52;
  scene.add(moatRimLight);

  // Low-lying White Mist (雾森) drifting softly in wispy bands so dark reflective crimson-gold water shines through!
  mistGroup = new THREE.Group();
  const count = isMobile ? 44 : 64;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
    // Cluster softly near inner stage edge and outer moat curb, leaving middle water reflections open!
    const nearInner = i % 2 === 0;
    const radius = nearInner
      ? MOAT_INNER_R + 0.38 + Math.random() * 1.05
      : MOAT_OUTER_R - 0.35 - Math.random() * 0.95;
    const mat = new THREE.SpriteMaterial({
      map: texMist,
      color: i % 3 === 0 ? 0xf2c8be : 0xdde0e6,
      transparent: true,
      opacity: 0.085 + Math.random() * 0.075,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const scale = 1.9 + Math.random() * 1.45;
    sp.scale.set(scale * 1.55, scale * 0.44, 1);
    const baseY = 0.14 + Math.random() * 0.18;
    sp.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
    mistGroup.add(sp);
    mistSprites.push({
      sprite: sp,
      baseAngle: angle,
      radius,
      baseY,
      speed: (0.016 + Math.random() * 0.018) * (i % 2 === 0 ? 1 : -1),
      bobPhase: Math.random() * Math.PI * 2,
      baseOpacity: mat.opacity,
    });
  }
  scene.add(mistGroup);
}

// ---------------------------------------------------------------------------
// 5. Radial Ornate Bronze-Drum Walkways (5 aisles matching Ref2)
// ---------------------------------------------------------------------------
function buildWalkways() {
  const group = new THREE.Group();
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x5c3d1e, metalness: 0.72, roughness: 0.35 });

  for (const w of WALKWAYS) {
    // Part A: Flat ornate bronze bridge over the water moat (R = 5.75 .. 9.40)
    const bridgeLen = 9.45 - 5.72;
    const bridgeTex = cloneManagedTex(texWalkway, 1, (bridgeLen / w.width) * 0.75);
    const bridgeBump = cloneManagedTex(texWalkwayBump, 1, (bridgeLen / w.width) * 0.75);

    const bridgeMat = new THREE.MeshStandardMaterial({
      map: bridgeTex,
      bumpMap: bridgeBump,
      bumpScale: 0.055,
      metalness: 0.56,
      roughness: 0.38,
      emissive: new THREE.Color(0x361e08),
      emissiveIntensity: 0.32,
    });

    const bridgeGroup = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w.width, 0.16, bridgeLen), bridgeMat);
    slab.position.set(0, STAGE_Y - 0.075, (5.72 + 9.45) * 0.5);
    bridgeGroup.add(slab);

    // Side bronze trims
    for (const sx of [-w.width * 0.5 - 0.06, w.width * 0.5 + 0.06]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, bridgeLen), curbMat);
      trim.position.set(sx, STAGE_Y - 0.05, (5.72 + 9.45) * 0.5);
      bridgeGroup.add(trim);
    }

    // Part B: Tiered sloping bronze walkway continuing smoothly up through the 6 audience rings (R = 9.40 .. rEnd)
    // Built as an exact trapezoidal wedge underneath so NOTHING ever pokes above the golden walkway deck!
    const rStart = 9.38;
    const slopeLen = w.rEnd - rStart;
    const yStart = STAGE_Y;
    const yEnd = TIER_BASE_Y + (TIER_COUNT - 1) * TIER_STEP_Y + 0.08;
    const slopeRise = yEnd - yStart;
    const slopeHyp = Math.hypot(slopeLen, slopeRise);
    const slopePitch = Math.atan2(slopeRise, slopeLen);

    const slopeTex = cloneManagedTex(texWalkway, 1, (slopeHyp / w.width) * 0.72);
    const slopeBump = cloneManagedTex(texWalkwayBump, 1, (slopeHyp / w.width) * 0.72);
    const slopeMat = new THREE.MeshStandardMaterial({
      map: slopeTex,
      bumpMap: slopeBump,
      bumpScale: 0.055,
      metalness: 0.56,
      roughness: 0.38,
      emissive: new THREE.Color(0x42260b),
      emissiveIntensity: 0.36,
    });

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(w.width, 0.14, slopeHyp), slopeMat);
    ramp.position.set(0, (yStart + yEnd) * 0.5 - 0.04, rStart + slopeLen * 0.5);
    ramp.rotation.x = -slopePitch;
    bridgeGroup.add(ramp);

    // Side bronze trims along the sloped walkway
    for (const sx of [-w.width * 0.5 - 0.05, w.width * 0.5 + 0.05]) {
      const sTrim = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.18, slopeHyp), curbMat);
      sTrim.position.set(sx, (yStart + yEnd) * 0.5 - 0.02, rStart + slopeLen * 0.5);
      sTrim.rotation.x = -slopePitch;
      bridgeGroup.add(sTrim);
    }

    // Exact trapezoidal under-wedge flush BELOW the ramp (zero protrusion!)
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(rStart, 0.0);
    wedgeShape.lineTo(w.rEnd, 0.0);
    wedgeShape.lineTo(w.rEnd, yEnd - 0.10);
    wedgeShape.lineTo(rStart, yStart - 0.10);
    wedgeShape.closePath();
    const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: w.width + 0.16,
      bevelEnabled: false,
    });
    // ExtrudeGeometry puts shape in XY and extrudes along +Z; rotate so shape X->+Z, Y->+Y, Z->X centered!
    wedgeGeo.translate(0, 0, -(w.width + 0.16) * 0.5);
    wedgeGeo.rotateY(-Math.PI / 2);
    const rampBase = new THREE.Mesh(
      wedgeGeo,
      new THREE.MeshStandardMaterial({ color: 0x16100f, roughness: 0.86 })
    );
    bridgeGroup.add(rampBase);

    // Rotate bridgeGroup so local +Z points along angle w.angle in XZ (x=cos, z=sin)
    bridgeGroup.rotation.y = Math.atan2(Math.cos(w.angle), Math.sin(w.angle));
    group.add(bridgeGroup);
  }

  scene.add(group);
}

// ---------------------------------------------------------------------------
// 6. 500-Seat Empty Tiered Circular Banquet Dining Arena (NO PEOPLE!)
//    Curved risers + dark walnut brocade long tables + glowing copper hotpots + ~495 empty chairs
// ---------------------------------------------------------------------------
let hotpotGlowMat;
function buildBanquetArena() {
  const group = new THREE.Group();

  // Compute angular sectors cleanly between the 5 radial walkways
  const sortedAngles = WALKWAYS.map((w) => ({
    a: ((w.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2),
    halfW: w.width * 0.5 + 0.34,
  })).sort((p, q) => p.a - q.a);

  const riserMat = new THREE.MeshStandardMaterial({ color: 0x151110, roughness: 0.84, metalness: 0.12 });
  const stepTrimMat = new THREE.MeshBasicMaterial({ color: 0x996b30 });
  const tableTopMat = new THREE.MeshStandardMaterial({
    map: texTable,
    roughness: 0.38,
    metalness: 0.14,
  });
  const tableApronMat = new THREE.MeshStandardMaterial({ color: 0x26150d, roughness: 0.62, metalness: 0.12 });

  // Collect transforms for GPU-instanced chairs, copper hotpots, tableware, and warm tabletop glows
  const chairMatrices = [];
  const potMatrices = [];
  const bowlMatrices = [];
  const glowPositions = [];
  const dummy = new THREE.Object3D();

  // Build curved segmented ring geometry helper in XZ plane (angle measured from +X toward +Z)
  function makeArcStripGeo(rIn, rOut, yBottom, yTop, aStart, aEnd, segs) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = aStart + (i / segs) * (aEnd - aStart);
      const x = Math.cos(a) * rOut;
      const y = -Math.sin(a) * rOut; // Shape XY rotates -PI/2 around X -> world (x, z=-y)
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = aStart + (i / segs) * (aEnd - aStart);
      shape.lineTo(Math.cos(a) * rIn, -Math.sin(a) * rIn);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yTop - yBottom, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yBottom, 0);
    // Clean cylindrical UV for wood & brocade runner texture
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const rr = Math.hypot(px, pz);
      const ang = Math.atan2(pz, px);
      uv.setXY(i, ang * 4.5, (rr - rIn) / Math.max(0.05, rOut - rIn));
    }
    uv.needsUpdate = true;
    return g;
  }

  for (let tier = 0; tier < TIER_COUNT; tier++) {
    const rIn = TIER_START_R + tier * TIER_DEPTH;
    const rOut = rIn + TIER_DEPTH + 0.04;
    const floorY = TIER_BASE_Y + tier * TIER_STEP_Y;

    for (let s = 0; s < sortedAngles.length; s++) {
      const w0 = sortedAngles[s];
      const w1 = sortedAngles[(s + 1) % sortedAngles.length];
      let a0 = w0.a + Math.atan2(w0.halfW, rIn);
      let a1 = (s + 1 < sortedAngles.length ? w1.a : w1.a + Math.PI * 2) - Math.atan2(w1.halfW, rIn);
      if (a1 - a0 < 0.08) continue;

      const arcLen = (a1 - a0) * ((rIn + rOut) * 0.5);
      const segs = Math.max(6, Math.round(arcLen / 0.85));

      // Tier stepped concrete/wood platform
      const riser = new THREE.Mesh(makeArcStripGeo(rIn, rOut, 0.0, floorY, a0, a1, segs), riserMat);
      group.add(riser);

      // Subtle step nose warm bronze guide line
      const trim = new THREE.Mesh(makeArcStripGeo(rIn, rIn + 0.05, floorY - 0.03, floorY + 0.01, a0, a1, segs), stepTrimMat);
      group.add(trim);

      // Curved long walnut dining table along the front inner side of the tier
      const tIn = rIn + 0.14;
      const tOut = rIn + 0.70;
      const tableY = floorY + 0.74;
      const tA0 = a0 + 0.015;
      const tA1 = a1 - 0.015;
      if (tA1 - tA0 < 0.06) continue;

      const tTop = new THREE.Mesh(makeArcStripGeo(tIn, tOut, tableY - 0.06, tableY, tA0, tA1, segs), tableTopMat);
      group.add(tTop);

      // Front dark-wood apron skirt under table (hides guest legs cleanly like Ref2!)
      const tApron = new THREE.Mesh(makeArcStripGeo(tIn + 0.02, tIn + 0.09, floorY, tableY - 0.06, tA0, tA1, segs), tableApronMat);
      group.add(tApron);

      // Place empty low-back dining chairs (~0.86m per seat -> ~500 total seats exact spec!) + copper hotpots!
      const rChair = rIn + 1.06;
      const seatArc = (tA1 - tA0) * rChair;
      const seatsInSeg = Math.max(2, Math.floor(seatArc / 0.86));
      const dAng = (tA1 - tA0) / seatsInSeg;

      for (let k = 0; k < seatsInSeg; k++) {
        const a = tA0 + (k + 0.5) * dAng;
        const cx = Math.cos(a) * rChair;
        const cz = Math.sin(a) * rChair;
        dummy.position.set(cx, floorY, cz);
        // Chair faces inward toward (0, floorY, 0)
        dummy.rotation.set(0, Math.atan2(-cx, -cz), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        chairMatrices.push(dummy.matrix.clone());

        // Individual porcelain bowl / plate at every seat on table
        const rBowl = tOut - 0.15;
        dummy.position.set(Math.cos(a) * rBowl, tableY + 0.02, Math.sin(a) * rBowl);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bowlMatrices.push(dummy.matrix.clone());

        // Copper hotpot shared per ~2 seats (authentic Guangxi copper hotpot banquet!)
        if (k % 2 === 0 || seatsInSeg === 2) {
          const aPot = k + 1 < seatsInSeg ? a + dAng * 0.5 : a;
          const rPot = (tIn + tOut) * 0.5 - 0.04;
          const px = Math.cos(aPot) * rPot;
          const pz = Math.sin(aPot) * rPot;
          dummy.position.set(px, tableY, pz);
          dummy.rotation.set(0, aPot, 0);
          dummy.updateMatrix();
          potMatrices.push(dummy.matrix.clone());
          glowPositions.push(new THREE.Vector3(px, tableY + 0.24, pz));
        }
      }
    }
  }

  // --- Instanced Empty Low-Back Banquet Chairs (wood frame + dark cushion, ZERO people!) ---
  const chairWoodMat = new THREE.MeshStandardMaterial({ color: 0x26160e, roughness: 0.55, metalness: 0.15 });
  const chairPadMat = new THREE.MeshStandardMaterial({ color: 0x3a1816, roughness: 0.78, metalness: 0.05 });

  const seatGeo = new THREE.BoxGeometry(0.46, 0.07, 0.44);
  seatGeo.translate(0, 0.45, 0);
  const backGeo = new THREE.BoxGeometry(0.46, 0.40, 0.06);
  backGeo.translate(0, 0.68, -0.20);
  const legGeo = new THREE.BoxGeometry(0.42, 0.44, 0.40);
  legGeo.translate(0, 0.22, 0);

  const instSeat = new THREE.InstancedMesh(seatGeo, chairPadMat, chairMatrices.length);
  const instBack = new THREE.InstancedMesh(backGeo, chairWoodMat, chairMatrices.length);
  const instLeg = new THREE.InstancedMesh(legGeo, chairWoodMat, chairMatrices.length);
  chairMatrices.forEach((m, i) => {
    instSeat.setMatrixAt(i, m);
    instBack.setMatrixAt(i, m);
    instLeg.setMatrixAt(i, m);
  });
  group.add(instSeat, instBack, instLeg);

  // --- Instanced Gleaming Copper Hotpots (铜锅) ---
  const potPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.135, 0.07),
    new THREE.Vector2(0.125, 0.13),
    new THREE.Vector2(0.145, 0.145),
    new THREE.Vector2(0.095, 0.19),
    new THREE.Vector2(0.025, 0.215),
    new THREE.Vector2(0.032, 0.24),
    new THREE.Vector2(0.0, 0.245),
  ];
  const potGeo = new THREE.LatheGeometry(potPts, 16);
  const potMat = new THREE.MeshStandardMaterial({
    color: 0xd98b44,
    metalness: 0.88,
    roughness: 0.24,
    emissive: new THREE.Color(0x5c2608),
    emissiveIntensity: 0.42,
  });
  const instPot = new THREE.InstancedMesh(potGeo, potMat, potMatrices.length);
  potMatrices.forEach((m, i) => instPot.setMatrixAt(i, m));
  group.add(instPot);

  // --- Instanced Porcelain Tableware Bowls ---
  const bowlGeo = new THREE.CylinderGeometry(0.095, 0.065, 0.045, 12);
  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0xe6ddd0,
    roughness: 0.28,
    metalness: 0.05,
    emissive: new THREE.Color(0x261a10),
    emissiveIntensity: 0.25,
  });
  const instBowl = new THREE.InstancedMesh(bowlGeo, bowlMat, bowlMatrices.length);
  bowlMatrices.forEach((m, i) => instBowl.setMatrixAt(i, m));
  group.add(instBowl);

  // --- Warm Tabletop Candle/Copper-Pot Micro Glow Points (matching Ref2's starry banquet tables!) ---
  const glowPosArr = new Float32Array(glowPositions.length * 3);
  glowPositions.forEach((v, i) => {
    glowPosArr[i * 3] = v.x;
    glowPosArr[i * 3 + 1] = v.y;
    glowPosArr[i * 3 + 2] = v.z;
  });
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute("position", new THREE.BufferAttribute(glowPosArr, 3));
  hotpotGlowMat = new THREE.PointsMaterial({
    map: texGlow,
    color: 0xffb250,
    size: 0.72,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  group.add(new THREE.Points(glowGeo, hotpotGlowMat));

  scene.add(group);
  return { seatCount: chairMatrices.length, potCount: potMatrices.length };
}

// ---------------------------------------------------------------------------
// 7. Overhead Sculpted Bronze-Drum Ceiling Crown + Outer Truss & Light Beams
// ---------------------------------------------------------------------------
let beamGroup;
function buildCeilingCrownAndBeams() {
  const group = new THREE.Group();

  // Multi-tiered sculptural 3D Lathe profile for the antique-bronze drum crown (matching Ref1 & Ref2!)
  const crownPts = [
    new THREE.Vector2(CROWN_INNER_R, 0.52),
    new THREE.Vector2(CROWN_INNER_R, -0.08),
    new THREE.Vector2(CROWN_INNER_R + 0.22, -0.18),
    new THREE.Vector2(CROWN_INNER_R + 0.52, -0.12),
    new THREE.Vector2(CROWN_INNER_R + 0.72, 0.08),
    new THREE.Vector2(CROWN_INNER_R + 1.05, 0.04),
    new THREE.Vector2(CROWN_INNER_R + 1.25, 0.28),
    new THREE.Vector2(CROWN_OUTER_R - 0.72, 0.42),
    new THREE.Vector2(CROWN_OUTER_R - 0.42, 0.62),
    new THREE.Vector2(CROWN_OUTER_R, 0.74),
    new THREE.Vector2(CROWN_OUTER_R, 1.38),
    new THREE.Vector2(CROWN_INNER_R, 1.38),
  ];
  const crownGeo = new THREE.LatheGeometry(crownPts, 112);
  // Radial planar UV mapping so the concentric bronze-drum texture wraps perfectly!
  const pos = crownGeo.attributes.position;
  const uv = crownGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    uv.setXY(i, 0.5 + (px / (CROWN_OUTER_R * 2.02)), 0.5 + (pz / (CROWN_OUTER_R * 2.02)));
  }
  uv.needsUpdate = true;

  const crownMat = new THREE.MeshStandardMaterial({
    map: texCrownAlbedo,
    bumpMap: texCrownBump,
    bumpScale: 0.16,
    metalness: 0.74,
    roughness: 0.36,
    emissive: new THREE.Color(0x28180a),
    emissiveIntensity: 0.22,
  });
  const crown = new THREE.Mesh(crownGeo, crownMat);
  crown.position.y = CROWN_Y;
  group.add(crown);

  // Dark inner skylight drum well above the central hole
  const well = new THREE.Mesh(
    new THREE.CylinderGeometry(CROWN_INNER_R - 0.02, CROWN_INNER_R - 0.02, 2.8, 64, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x100b09, roughness: 0.85, side: THREE.BackSide })
  );
  well.position.y = CROWN_Y + 1.4;
  group.add(well);

  // Sculpted golden bronze accent rings on the underside of the crown
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd9a854, metalness: 0.86, roughness: 0.25 });
  for (const [r, yOff, tube] of [
    [CROWN_INNER_R + 0.14, -0.14, 0.075],
    [CROWN_INNER_R + 1.05, 0.06, 0.08],
    [CROWN_OUTER_R - 0.45, 0.56, 0.095],
    [CROWN_OUTER_R + 0.04, 0.76, 0.09],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 112), goldTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = CROWN_Y + yOff;
    group.add(ring);
  }

  // Outer black steel lighting truss ring around crown + 28 stage spotlights
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x171516, metalness: 0.75, roughness: 0.45 });
  for (const dy of [0.95, 1.48]) {
    const tRing = new THREE.Mesh(new THREE.TorusGeometry(CROWN_OUTER_R + 0.55, 0.08, 10, 96), trussMat);
    tRing.rotation.x = Math.PI / 2;
    tRing.position.y = CROWN_Y + dy;
    group.add(tRing);
  }

  const headGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.34, 10);
  const lensGeo = new THREE.CircleGeometry(0.11, 10);
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xffe4ad, side: THREE.DoubleSide });
  const spotCount = 28;
  const instHeads = new THREE.InstancedMesh(headGeo, trussMat, spotCount);
  const instLenses = new THREE.InstancedMesh(lensGeo, lensMat, spotCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spotCount; i++) {
    const a = (i / spotCount) * Math.PI * 2;
    const rr = CROWN_OUTER_R + 0.52;
    dummy.position.set(Math.cos(a) * rr, CROWN_Y + 0.72, Math.sin(a) * rr);
    dummy.lookAt(0, STAGE_Y, 0);
    dummy.rotateX(Math.PI / 2);
    dummy.updateMatrix();
    instHeads.setMatrixAt(i, dummy.matrix);
    dummy.translateY(0.18);
    dummy.rotateX(Math.PI / 2);
    dummy.updateMatrix();
    instLenses.setMatrixAt(i, dummy.matrix);
  }
  group.add(instHeads, instLenses);

  // Volumetric Golden Spotlight Beams (Central God-Ray + Angled Perimeter Beams from Ref1!)
  beamGroup = new THREE.Group();
  const beamShaderMat = (colorHex, opacity) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float edge = pow(abs(dot(vNormal, vViewDir)), 1.65);
          float vFade = smoothstep(0.0, 0.22, vUv.y) * pow(vUv.y, 0.85) * smoothstep(1.0, 0.86, vUv.y);
          float alpha = edge * vFade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

  // Central golden god-ray shaft pouring down through bronze-drum crown opening
  const centralBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 3.65, CROWN_Y - STAGE_Y + 0.4, 48, 1, true),
    beamShaderMat(0xffc872, 0.22)
  );
  centralBeam.position.y = (CROWN_Y + STAGE_Y) * 0.5 + 0.15;
  beamGroup.add(centralBeam);

  // Inner brighter core shaft
  const innerBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 2.05, CROWN_Y - STAGE_Y + 0.4, 36, 1, true),
    beamShaderMat(0xffe0a6, 0.16)
  );
  innerBeam.position.y = (CROWN_Y + STAGE_Y) * 0.5 + 0.15;
  beamGroup.add(innerBeam);

  // 8 angled golden-amber perimeter beams fanning INWARD from upper ring truss toward stage (Ref1 signature!)
  // Rotate -PI/2 around X maps local -Y (beam shaft) onto +Z so Object3D.lookAt(target) aims directly at stage!
  const sideBeamGeo = new THREE.CylinderGeometry(0.15, 1.75, 14.5, 24, 1, true);
  sideBeamGeo.translate(0, -7.25, 0);
  sideBeamGeo.rotateX(-Math.PI / 2);
  const sideBeamMat = beamShaderMat(0xffbe5e, 0.15);
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x181516, metalness: 0.75, roughness: 0.4 });
  const housingGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10);
  housingGeo.rotateX(-Math.PI / 2);
  const sideBeamAngles = [-155, -138, -120, -60, -42, -25, 28, 152];
  for (const deg of sideBeamAngles) {
    const a = THREE.MathUtils.degToRad(deg);
    const origin = new THREE.Vector3(Math.cos(a) * 16.4, 11.45, Math.sin(a) * 16.4);
    const target = new THREE.Vector3(Math.cos(a) * 2.2, STAGE_Y + 0.35, Math.sin(a) * 2.2);
    const bMesh = new THREE.Mesh(sideBeamGeo, sideBeamMat);
    bMesh.position.copy(origin);
    bMesh.lookAt(target);
    beamGroup.add(bMesh);

    const fix = new THREE.Mesh(housingGeo, housingMat);
    fix.position.copy(origin);
    fix.lookAt(target);
    beamGroup.add(fix);
  }

  group.add(beamGroup);
  scene.add(group);
}

// ---------------------------------------------------------------------------
// 8. Ceiling Crimson-Red Small Ethnic Lantern Matrix (108 lanterns matching Ref2!)
// ---------------------------------------------------------------------------
let lanternMat;
let lanternHaloMat;
const lanternRoot = new THREE.Group();

function buildCeilingCrimsonLanterns() {
  // Concentric radial matrix cleanly framing the central bronze-drum crown across the dark ceiling
  const rings = [
    { r: 8.2, count: 20, y: 11.45 },
    { r: 10.4, count: 24, y: 11.68 },
    { r: 12.7, count: 30, y: 11.95 },
    { r: 15.1, count: 34, y: 12.22 },
  ];

  // Sculpted flat-round ethnic drum lantern profile (Ref2 signature small flat glowing red lanterns!)
  const lanPts = [
    new THREE.Vector2(0.0, 0.28),
    new THREE.Vector2(0.18, 0.27),
    new THREE.Vector2(0.34, 0.20),
    new THREE.Vector2(0.43, 0.06),
    new THREE.Vector2(0.42, -0.08),
    new THREE.Vector2(0.32, -0.21),
    new THREE.Vector2(0.18, -0.26),
    new THREE.Vector2(0.0, -0.25),
  ];
  const lanGeo = new THREE.LatheGeometry(lanPts, 20);
  // Flip V so 0=top cap, 1=bottom bright amber opening
  const uv = lanGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, 1.0 - uv.getY(i));
  }
  uv.needsUpdate = true;

  lanternMat = new THREE.MeshStandardMaterial({
    map: texLantern,
    emissiveMap: texLantern,
    emissive: new THREE.Color(0xcf1510),
    emissiveIntensity: 1.28,
    roughness: 0.48,
    metalness: 0.08,
  });

  const cordGeo = new THREE.CylinderGeometry(0.015, 0.015, 2.2, 6);
  const cordMat = new THREE.MeshBasicMaterial({ color: 0x261816 });

  const positions = [];
  for (let ri = 0; ri < rings.length; ri++) {
    const ring = rings[ri];
    const phase = (ri % 2) * (Math.PI / ring.count);
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + phase;
      const lx = Math.cos(a) * ring.r;
      const lz = Math.sin(a) * ring.r;
      const ly = ring.y + Math.sin(i * 1.7 + ri) * 0.12;
      positions.push(new THREE.Vector3(lx, ly, lz));
    }
  }

  const instLan = new THREE.InstancedMesh(lanGeo, lanternMat, positions.length);
  const instCord = new THREE.InstancedMesh(cordGeo, cordMat, positions.length);
  const dummy = new THREE.Object3D();
  const haloPos = new Float32Array(positions.length * 3);

  positions.forEach((p, idx) => {
    dummy.position.copy(p);
    dummy.rotation.set(0, idx * 0.45, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instLan.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 1.32, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    instCord.setMatrixAt(idx, dummy.matrix);

    haloPos[idx * 3] = p.x;
    haloPos[idx * 3 + 1] = p.y - 0.06;
    haloPos[idx * 3 + 2] = p.z;
  });

  lanternRoot.add(instLan, instCord);

  // Soft warm crimson-red glow halo around every lantern (gives that unmistakable Ref2 glow!)
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute("position", new THREE.BufferAttribute(haloPos, 3));
  lanternHaloMat = new THREE.PointsMaterial({
    map: texGlow,
    color: 0xe61c14,
    size: 2.15,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  lanternRoot.add(new THREE.Points(haloGeo, lanternHaloMat));
  scene.add(lanternRoot);
  return positions.length;
}

// ---------------------------------------------------------------------------
// 9. Overhead Aerial Silk & Flying-Wire Rigging System (绸吊威亚装置)
//    Anchored inside central bronze-drum crown skylight well (R < 2.93m, Y = 10.75..13.78m)
//    - Fixed gunmetal steel dual-chord ring truss + cross I-beams + 360 deg motorized monorail
//    - Master central CNC hoist hub + 4 flanking track trolleys (45/135/225/315 deg to keep LED text clear)
//    - Gleaming steel wire ropes + brushed-gold aerial flying hoop + 5 pairs (10 strands) animated crimson-gold silks
// ---------------------------------------------------------------------------
const RIG_MODES = [
  { name: "绸吊：演出展开", deploy: 1.0, silkVis: 1.0, spinSpeed: 0.0, wireDropDeep: false },
  { name: "绸吊：飞旋演艺", deploy: 1.0, silkVis: 1.0, spinSpeed: 0.56, wireDropDeep: false },
  { name: "威亚：仅看钢丝", deploy: 1.0, silkVis: 0.0, spinSpeed: 0.22, wireDropDeep: true },
  { name: "威亚：顶冠收起", deploy: 0.0, silkVis: 0.0, spinSpeed: 0.0, wireDropDeep: false },
];

const rigState = {
  modeIdx: 0,
  deploy: 1.0,
  silkAmt: 1.0,
  wireDeep: 0.0,
  carouselAngle: 0.0,
  centerSpin: 0.0,
  spinVel: 0.0,
};

let rigWorkLight;
let rigSilkHeroMat;
let rigSilkRingMat;
let rigSystem = null;

function createSilkClothTexture(isHero) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Rich theatrical crimson-vermilion velvet-silk vertical drape gradient (never washes out orange)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (isHero) {
    grad.addColorStop(0.0, "#54070b");
    grad.addColorStop(0.14, "#960e12");
    grad.addColorStop(0.44, "#be1716");
    grad.addColorStop(0.76, "#9e1012");
    grad.addColorStop(0.94, "#740a0e");
    grad.addColorStop(1.0, "#4c0609");
  } else {
    grad.addColorStop(0.0, "#4a060b");
    grad.addColorStop(0.18, "#840d13");
    grad.addColorStop(0.50, "#a81416");
    grad.addColorStop(0.82, "#800c11");
    grad.addColorStop(1.0, "#46060a");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Supple multi-fold vertical silk drapery shadows & soft sheen highlights
  for (let x = 0; x < w; x++) {
    const u = x / w;
    const pleat =
      Math.sin(u * Math.PI * 5.0 + 0.3) * 0.52 +
      Math.sin(u * Math.PI * 11.0 + 1.1) * 0.28 +
      Math.cos(u * Math.PI * 2.0) * 0.20;
    if (pleat > 0) {
      ctx.fillStyle = `rgba(255, 168, 138, ${(pleat * (isHero ? 0.13 : 0.10)).toFixed(3)})`;
      ctx.fillRect(x, 0, 1, h);
    } else {
      ctx.fillStyle = `rgba(22, 2, 4, ${(-pleat * 0.30).toFixed(3)})`;
      ctx.fillRect(x, 0, 1, h);
    }
  }

  // Fine horizontal woven silk weft texture
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,195,165,0.028)" : "rgba(18,2,4,0.036)";
    ctx.fillRect(0, y, w, 1);
  }

  // Refined delicate antique-bronze gold hairline trim along both silk edges (never garish thick yellow)
  const borderW = isHero ? 5 : 4;
  const goldGrad = ctx.createLinearGradient(0, 0, 0, h);
  goldGrad.addColorStop(0.0, "#7c5622");
  goldGrad.addColorStop(0.35, "#cfa04e");
  goldGrad.addColorStop(0.7, "#b68336");
  goldGrad.addColorStop(1.0, "#7a5320");

  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 0, borderW, h);
  ctx.fillRect(w - borderW, 0, borderW, h);

  ctx.fillStyle = "rgba(56, 8, 8, 0.72)";
  ctx.fillRect(borderW, 0, 2, h);
  ctx.fillRect(w - borderW - 2, 0, 2, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSilkStrand(mat, widthSegs = 6, heightSegs = 36) {
  const cols = widthSegs + 1;
  const rows = heightSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  for (let r = 0; r < rows; r++) {
    const v = r / heightSegs;
    for (let c = 0; c < cols; c++) {
      const u = c / widthSegs;
      const idx = r * cols + c;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = 1.0 - v;
    }
  }
  for (let r = 0; r < heightSegs; r++) {
    for (let c = 0; c < widthSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, geo, widthSegs, heightSegs };
}

function updateSilkStrandGeometry(strand, cfg, elapsed, silkAmt, spinStrength) {
  const { geo, widthSegs, heightSegs } = strand;
  const pos = geo.attributes.position;
  const cols = widthSegs + 1;
  const len = cfg.length * silkAmt;

  for (let r = 0; r <= heightSegs; r++) {
    const t = r / heightSegs;
    const easeDrop = Math.pow(t, 1.35);
    const tailEase = Math.pow(t, 2.25);

    // Gathered tight inside top metal swivel bell, billowing gracefully wide through mid-body, softly tapered hem
    const flare = 0.14 + 0.86 * Math.pow(Math.sin(Math.min(1, t * 1.18) * Math.PI * 0.5), 0.85);
    const hemTaper = 1.0 - 0.34 * Math.pow(Math.max(0, (t - 0.82) / 0.18), 1.6);
    const widthProfile = cfg.baseWidth * flare * hemTaper;

    const y = -t * len;

    // Natural gravity-draped separation + organic flowing S-wave cloth ripples (stronger billow while spinning!)
    const billowBoost = 1.0 + spinStrength * 1.45;
    const sepBase = cfg.sideSign * cfg.pairSpread * Math.pow(t, 0.72);
    const wave1 = Math.sin(t * 5.2 - elapsed * 1.75 + cfg.phase) * (0.06 + 0.19 * easeDrop) * billowBoost;
    const wave2 = Math.cos(t * 8.4 - elapsed * 2.35 + cfg.phase * 1.6) * (0.03 + 0.09 * tailEase) * billowBoost;
    const crossWave =
      Math.sin(t * 4.2 - elapsed * 1.45 + cfg.phase + cfg.sideSign * 1.2) * (0.05 + 0.15 * easeDrop) * billowBoost;

    // Smooth catenary centrifugal sweep when spinning (stays vertical near top, whips gracefully outward at lower half!)
    const radialKick = cfg.isRing ? spinStrength * (1.42 * tailEase + 0.14 * Math.sin(t * Math.PI * 1.6) * easeDrop) : 0.0;
    const trailKick = cfg.isRing ? -spinStrength * (1.18 * tailEase + 0.20 * Math.pow(t, 1.5)) : 0.0;

    // Center hero strands drape softly behind/flanking the golden hoop instead of forming a stiff oval arch
    const cx = cfg.isRing
      ? radialKick + wave1 * 0.62 + cfg.sideSign * 0.06 * easeDrop
      : sepBase + wave1 * 0.92;
    const cz = cfg.isRing
      ? sepBase + trailKick + crossWave
      : cfg.zOffset * Math.min(1, t * 2.8) + wave2 + crossWave * 0.75;

    // Gentle cloth ribbon twist so wide crimson silk faces remain lushly visible from front & 3/4 views
    const twist =
      cfg.baseTwist +
      t * cfg.twistTurns +
      Math.sin(elapsed * 0.95 + cfg.phase + t * 2.8) * 0.28 * easeDrop +
      spinStrength * 0.65 * tailEase;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);

    for (let c = 0; c <= widthSegs; c++) {
      const u = (c / widthSegs) * 2.0 - 1.0; // -1 .. +1 across silk width
      const halfSpan = u * widthProfile * 0.5;
      // Rich sculpted 3D cloth drapery pleats across width
      const pleatDepth =
        (Math.sin(u * Math.PI * 1.8 + t * 2.6 + cfg.phase) * 0.062 + (1.0 - u * u) * 0.036) *
        (0.20 + 0.80 * easeDrop);

      const vx = cx + halfSpan * ct - pleatDepth * st;
      const vz = cz + halfSpan * st + pleatDepth * ct;
      // Soft diagonal flowing silk hem tail (eliminates harsh flat scissor-cut bottom!)
      const hemFlow = (u * cfg.sideSign * 0.18 + Math.sin(u * Math.PI) * 0.04) * Math.pow(t, 3.2);
      const vy = y + hemFlow;
      pos.setXYZ(r * cols + c, vx, vy, vz);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function buildAerialRiggingSystem() {
  const root = new THREE.Group();

  const RIG_TRUSS_R = 2.42;
  const RIG_TRACK_R = 2.22;
  const TRUSS_LOW_Y = 11.42;
  const TRUSS_HIGH_Y = 12.16;
  const TRACK_Y = 11.02;
  const HUB_EXIT_Y = 10.78;
  const TROLLEY_EXIT_Y = 10.74;

  // Materials matching dark-theater precision stage rigging + bronze-drum gold accents
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x26252a,
    metalness: 0.86,
    roughness: 0.34,
  });
  const steelBrushedMat = new THREE.MeshStandardMaterial({
    color: 0x5c616b,
    metalness: 0.88,
    roughness: 0.28,
  });
  const trackBronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb98a42,
    metalness: 0.88,
    roughness: 0.26,
    emissive: new THREE.Color(0x301d07),
    emissiveIntensity: 0.32,
  });
  const goldHardwareMat = new THREE.MeshStandardMaterial({
    color: 0xe2b25c,
    metalness: 0.90,
    roughness: 0.22,
    emissive: new THREE.Color(0x452a08),
    emissiveIntensity: 0.35,
  });
  const wireSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2eaf2,
    metalness: 0.95,
    roughness: 0.16,
    emissive: new THREE.Color(0x526070),
    emissiveIntensity: 0.45,
  });
  const ledAmberMat = new THREE.MeshBasicMaterial({ color: 0xffb84a });
  const ledRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f });

  const texSilkHero = createSilkClothTexture(true);
  const texSilkRing = createSilkClothTexture(false);
  rigSilkHeroMat = new THREE.MeshStandardMaterial({
    map: texSilkHero,
    roughness: 0.62,
    metalness: 0.03,
    emissive: new THREE.Color(0x7c0b0b),
    emissiveMap: texSilkHero,
    emissiveIntensity: 0.48,
    side: THREE.DoubleSide,
  });
  rigSilkRingMat = new THREE.MeshStandardMaterial({
    map: texSilkRing,
    roughness: 0.66,
    metalness: 0.03,
    emissive: new THREE.Color(0x680a0b),
    emissiveMap: texSilkRing,
    emissiveIntensity: 0.42,
    side: THREE.DoubleSide,
  });

  // Dedicated subtle crown-well worklight so overhead trusses, winches & steel wires read cleanly
  rigWorkLight = new THREE.PointLight(0xffcf88, 18, 11.5, 1.45);
  rigWorkLight.position.set(0, 11.25, 0);
  root.add(rigWorkLight);

  // -------------------------------------------------------------------------
  // A. Fixed Overhead Circular Truss, Cross I-Beams, Roof Hangers & Monorail
  // -------------------------------------------------------------------------
  const fixedGroup = new THREE.Group();

  // Dual-chord circular box-truss ring inside crown skylight well
  for (const ty of [TRUSS_LOW_Y, TRUSS_HIGH_Y]) {
    const chord = new THREE.Mesh(new THREE.TorusGeometry(RIG_TRUSS_R, 0.062, 12, 72), steelDarkMat);
    chord.rotation.x = Math.PI / 2;
    chord.position.y = ty;
    fixedGroup.add(chord);
  }

  // 16 vertical & diagonal tubular truss lacings around the ring
  const vStrutGeo = new THREE.CylinderGeometry(0.032, 0.032, TRUSS_HIGH_Y - TRUSS_LOW_Y, 8);
  const diagLen = Math.hypot((2 * Math.PI * RIG_TRUSS_R) / 16, TRUSS_HIGH_Y - TRUSS_LOW_Y);
  const dStrutGeo = new THREE.CylinderGeometry(0.024, 0.024, diagLen, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const aNext = ((i + 1) / 16) * Math.PI * 2;
    const vs = new THREE.Mesh(vStrutGeo, steelBrushedMat);
    vs.position.set(Math.cos(a) * RIG_TRUSS_R, (TRUSS_LOW_Y + TRUSS_HIGH_Y) * 0.5, Math.sin(a) * RIG_TRUSS_R);
    fixedGroup.add(vs);

    const p0 = new THREE.Vector3(Math.cos(a) * RIG_TRUSS_R, TRUSS_LOW_Y, Math.sin(a) * RIG_TRUSS_R);
    const p1 = new THREE.Vector3(Math.cos(aNext) * RIG_TRUSS_R, TRUSS_HIGH_Y, Math.sin(aNext) * RIG_TRUSS_R);
    const ds = new THREE.Mesh(dStrutGeo, steelDarkMat);
    ds.position.copy(p0).add(p1).multiplyScalar(0.5);
    ds.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    fixedGroup.add(ds);
  }

  // 8 vertical heavy roof suspension hangers anchoring into roof space-frame (Y = 13.78m) + 8 wall braces
  const roofHangerGeo = new THREE.CylinderGeometry(0.042, 0.042, 13.78 - TRUSS_HIGH_Y, 8);
  const wallBraceGeo = new THREE.BoxGeometry(0.09, 0.09, CROWN_INNER_R - RIG_TRUSS_R + 0.05);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const hanger = new THREE.Mesh(roofHangerGeo, steelDarkMat);
    hanger.position.set(Math.cos(a) * RIG_TRUSS_R, (13.78 + TRUSS_HIGH_Y) * 0.5, Math.sin(a) * RIG_TRUSS_R);
    fixedGroup.add(hanger);

    const brace = new THREE.Mesh(wallBraceGeo, steelDarkMat);
    const midR = (RIG_TRUSS_R + CROWN_INNER_R - 0.02) * 0.5;
    brace.position.set(Math.cos(a) * midR, TRUSS_HIGH_Y - 0.14, Math.sin(a) * midR);
    brace.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    fixedGroup.add(brace);
  }

  // Orthogonal Cross Bridge Steel I-Beams supporting the central master hoist hub
  for (const rotY of [0, Math.PI * 0.5]) {
    const beamGrp = new THREE.Group();
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, RIG_TRUSS_R * 2.02), steelDarkMat);
    const topFlange = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, RIG_TRUSS_R * 2.02), steelBrushedMat);
    topFlange.position.y = 0.17;
    const botFlange = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, RIG_TRUSS_R * 2.02), steelBrushedMat);
    botFlange.position.y = -0.17;
    beamGrp.add(web, topFlange, botFlange);
    beamGrp.position.y = 11.78;
    beamGrp.rotation.y = rotY;
    fixedGroup.add(beamGrp);
  }

  // 360-degree Circular Motorized Monorail Track (R = 2.04m, Y = 11.02m) hung cleanly beneath truss
  const railMain = new THREE.Mesh(new THREE.TorusGeometry(RIG_TRACK_R, 0.055, 12, 84), steelBrushedMat);
  railMain.rotation.x = Math.PI / 2;
  railMain.position.y = TRACK_Y + 0.04;
  fixedGroup.add(railMain);

  const railLowerFlange = new THREE.Mesh(new THREE.TorusGeometry(RIG_TRACK_R, 0.048, 12, 84), trackBronzeMat);
  railLowerFlange.rotation.x = Math.PI / 2;
  railLowerFlange.position.y = TRACK_Y - 0.045;
  fixedGroup.add(railLowerFlange);

  // 12 radial rail suspension brackets tying monorail solidly to circular truss
  const bracketLen = Math.hypot(RIG_TRUSS_R - RIG_TRACK_R, TRUSS_LOW_Y - (TRACK_Y + 0.06));
  const bracketGeo = new THREE.CylinderGeometry(0.026, 0.026, bracketLen, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pTop = new THREE.Vector3(Math.cos(a) * RIG_TRUSS_R, TRUSS_LOW_Y, Math.sin(a) * RIG_TRUSS_R);
    const pBot = new THREE.Vector3(Math.cos(a) * RIG_TRACK_R, TRACK_Y + 0.06, Math.sin(a) * RIG_TRACK_R);
    const br = new THREE.Mesh(bracketGeo, steelDarkMat);
    br.position.copy(pTop).add(pBot).multiplyScalar(0.5);
    br.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pTop.clone().sub(pBot).normalize());
    fixedGroup.add(br);
  }

  // Central Master High-Speed CNC Winch Hub (mounted directly under cross-beam intersection)
  const hubGroup = new THREE.Group();
  hubGroup.position.y = 11.34;
  const hubPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.14, 24), steelDarkMat);
  hubPlate.position.y = 0.24;
  hubGroup.add(hubPlate);

  const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.42, 24), steelBrushedMat);
  hubGroup.add(hubCore);

  // Twin side-mounted CNC hoist winch drums with metallic steel wire spools
  for (const sx of [-0.46, 0.46]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 16), wireSteelMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(sx, 0.04, 0);
    hubGroup.add(drum);
    const motorCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14), steelDarkMat);
    motorCap.rotation.z = Math.PI / 2;
    motorCap.position.set(sx * 1.48, 0.04, 0);
    hubGroup.add(motorCap);
  }

  // Bottom antique-gold bronze fairlead collar & rotary swivel housing exiting at HUB_EXIT_Y = 10.78
  const hubFairlead = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.28, 24), goldHardwareMat);
  hubFairlead.position.y = -0.34;
  hubGroup.add(hubFairlead);
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 10, 32), trackBronzeMat);
  hubRing.rotation.x = Math.PI / 2;
  hubRing.position.y = -0.22;
  hubGroup.add(hubRing);

  // Subtle industrial servo pilot LEDs around central winch collar
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), i % 2 === 0 ? ledAmberMat : ledRedMat);
    led.position.set(Math.cos(a) * 0.44, -0.10, Math.sin(a) * 0.44);
    hubGroup.add(led);
  }
  fixedGroup.add(hubGroup);
  root.add(fixedGroup);

  // -------------------------------------------------------------------------
  // B. Central Dynamic Wire-Rig, Hero Double-Strand Silk & Aerial Flying Hoop
  // -------------------------------------------------------------------------
  const centerWireGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.0, 8);
  const centerWireL = new THREE.Mesh(centerWireGeo, wireSteelMat);
  const centerWireR = new THREE.Mesh(centerWireGeo, wireSteelMat);
  centerWireL.frustumCulled = false;
  centerWireR.frustumCulled = false;
  root.add(centerWireL, centerWireR);

  const centerRigGroup = new THREE.Group();
  // Heavy-duty rotary swivel + antique-gold Rescue-8 / Silk Bell knot collar
  const swivelTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.07), steelBrushedMat);
  swivelTopBar.position.y = 0.12;
  const swivelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.22, 18), goldHardwareMat);
  const swivelBellRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 12, 28), goldHardwareMat);
  swivelBellRing.position.y = -0.14;
  centerRigGroup.add(swivelTopBar, swivelBody, swivelBellRing);

  // Paired central hero crimson-gold aerial silks anchored inside the swivel bell
  const centerStrands = [];
  for (let s = 0; s < 2; s++) {
    const sideSign = s === 0 ? -1 : 1;
    const st = createSilkStrand(rigSilkHeroMat, 6, 40);
    st.mesh.position.y = -0.14;
    centerRigGroup.add(st.mesh);
    centerStrands.push({
      strand: st,
      cfg: {
        isRing: false,
        sideSign,
        length: 7.25,
        baseWidth: 0.54,
        pairSpread: 0.34,
        zOffset: -0.16 * sideSign,
        baseTwist: sideSign * 0.18,
        twistTurns: sideSign * 0.72,
        phase: s * 2.4,
      },
    });
  }

  // Central Aerial Flying Hoop / Wire Rig (brushed-gold circular Lyra suspended on twin steel V-bridle wires)
  const hoopRigGroup = new THREE.Group();
  const HOOP_R = 0.62;
  const hoopTorus = new THREE.Mesh(new THREE.TorusGeometry(HOOP_R, 0.034, 14, 48), goldHardwareMat);
  const hoopAccent = new THREE.Mesh(new THREE.TorusGeometry(HOOP_R - 0.055, 0.012, 8, 48), trackBronzeMat);
  const hoopTopClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), steelBrushedMat);
  hoopTopClamp.position.y = HOOP_R + 0.04;
  hoopRigGroup.add(hoopTorus, hoopAccent, hoopTopClamp);

  // Twin slender steel wire stays connecting center swivel down to the flying hoop
  const hoopWireL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.0, 8), wireSteelMat);
  const hoopWireR = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.0, 8), wireSteelMat);
  hoopWireL.frustumCulled = false;
  hoopWireR.frustumCulled = false;
  centerRigGroup.add(hoopWireL, hoopWireR, hoopRigGroup);
  root.add(centerRigGroup);

  // -------------------------------------------------------------------------
  // C. 4-Point Circular Monorail Motorized Trolleys + Wire Ropes + Ring Silks
  //    Placed at 45 / 135 / 225 / 315 deg -> frames center stage without blocking rear LED lettering!
  // -------------------------------------------------------------------------
  const trackCarousel = new THREE.Group();
  const ringUnits = [];
  const trolleyAngles = [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ];

  for (let i = 0; i < trolleyAngles.length; i++) {
    const baseAngle = trolleyAngles[i];
    const unitGrp = new THREE.Group();
    unitGrp.rotation.y = -baseAngle; // Local +X points radially outward along (cos(a), sin(a))!

    // Motorized servo trolley riding the R = 2.04m circular monorail
    const bogie = new THREE.Group();
    bogie.position.set(RIG_TRACK_R, TRACK_Y, 0);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.42), steelDarkMat);
    const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.26, 14), wireSteelMat);
    winchDrum.rotation.z = Math.PI / 2;
    winchDrum.position.set(0.08, -0.02, 0);
    const sheave = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 14), goldHardwareMat);
    sheave.position.set(0, -0.22, 0);
    const wheel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12), steelBrushedMat);
    wheel1.rotation.x = Math.PI / 2;
    wheel1.position.set(0, 0.10, 0.14);
    const wheel2 = wheel1.clone();
    wheel2.position.z = -0.14;
    const statusDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), ledAmberMat);
    statusDot.position.set(0.17, -0.04, 0.14);

    bogie.add(chassis, winchDrum, sheave, wheel1, wheel2, statusDot);
    unitGrp.add(bogie);

    // Crisp vertical steel wire rope descending from trolley sheave (TROLLEY_EXIT_Y = 10.74)
    const wireMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1.0, 8), wireSteelMat);
    wireMesh.frustumCulled = false;
    unitGrp.add(wireMesh);

    // Descending aerial swivel + silk bell + quick-release carabiner shackle
    const dropGrp = new THREE.Group();
    dropGrp.position.set(RIG_TRACK_R, 9.55, 0);
    const dSwivel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 14), goldHardwareMat);
    const dBell = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 22), goldHardwareMat);
    dBell.position.y = -0.11;
    const dShackle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 18), steelBrushedMat);
    dShackle.position.y = -0.20;
    dShackle.rotation.y = Math.PI / 2;
    dropGrp.add(dSwivel, dBell, dShackle);

    // Paired accompanying double-strand aerial silks
    const strands = [];
    for (let s = 0; s < 2; s++) {
      const sideSign = s === 0 ? -1 : 1;
      const st = createSilkStrand(rigSilkRingMat, 6, 40);
      st.mesh.position.y = -0.12;
      dropGrp.add(st.mesh);
      strands.push({
        strand: st,
        cfg: {
          isRing: true,
          sideSign,
          length: 6.95,
          baseWidth: 0.40,
          pairSpread: 0.22,
          zOffset: 0.0,
          baseTwist: sideSign * 0.22 + i * 0.35,
          twistTurns: sideSign * 0.78,
          phase: i * 1.55 + s * 2.2,
        },
      });
    }

    unitGrp.add(dropGrp);
    trackCarousel.add(unitGrp);
    ringUnits.push({ unitGrp, wireMesh, dropGrp, strands });
  }

  root.add(trackCarousel);
  scene.add(root);

  function updateRigVisuals(elapsed, dt, snapImmediate = false) {
    const targetMode = RIG_MODES[rigState.modeIdx];
    const rate = snapImmediate ? 1.0 : Math.min(1.0, dt * 3.8);
    rigState.deploy += (targetMode.deploy - rigState.deploy) * rate;
    rigState.silkAmt += (targetMode.silkVis - rigState.silkAmt) * rate;
    rigState.wireDeep += ((targetMode.wireDropDeep ? 1.0 : 0.0) - rigState.wireDeep) * rate;
    rigState.spinVel += (targetMode.spinSpeed - rigState.spinVel) * (snapImmediate ? 1.0 : Math.min(1.0, dt * 2.6));

    if (!snapImmediate) {
      rigState.carouselAngle += rigState.spinVel * dt;
      rigState.centerSpin += (rigState.spinVel * 0.72 + (rigState.deploy > 0.5 ? 0.08 : 0.0)) * dt;
    }

    const deploy = rigState.deploy;
    const silkAmt = rigState.silkAmt * deploy;
    const spinStrength = Math.min(1.0, rigState.spinVel / 0.56);

    trackCarousel.rotation.y = rigState.carouselAngle;

    // Smart lift-stage clearance: automatically raise central silk bottom when bronze lift rises
    const liftRaiseRatio = THREE.MathUtils.clamp((liftGroup.position.y - (STAGE_Y + 0.34)) / 1.08, 0, 1);

    // Center swivel altitude: tucked at 10.74m when stowed, drops to 9.20m deployed (or 8.75m in wire-only)
    const centerBob = deploy * spinStrength * Math.sin(elapsed * 1.35) * 0.26;
    const centerSwivelY = THREE.MathUtils.lerp(
      HUB_EXIT_Y - 0.02,
      9.20 - rigState.wireDeep * 0.45 + centerBob,
      deploy
    );
    centerRigGroup.position.y = centerSwivelY;
    centerRigGroup.rotation.y = rigState.centerSpin;

    // Update twin center steel wire ropes between HUB_EXIT_Y and centerSwivelY
    const cWireLen = Math.max(0.02, HUB_EXIT_Y - (centerSwivelY + 0.12));
    const cWireMidY = (HUB_EXIT_Y + centerSwivelY + 0.12) * 0.5;
    const showCenterWires = deploy > 0.03;
    centerWireL.visible = showCenterWires;
    centerWireR.visible = showCenterWires;
    if (showCenterWires) {
      const cosS = Math.cos(rigState.centerSpin) * 0.07;
      const sinS = Math.sin(rigState.centerSpin) * 0.07;
      centerWireL.scale.set(1, cWireLen, 1);
      centerWireL.position.set(-cosS, cWireMidY, sinS);
      centerWireR.scale.set(1, cWireLen, 1);
      centerWireR.position.set(cosS, cWireMidY, -sinS);
    }
    centerRigGroup.visible = deploy > 0.02;

    // Update central hero double-strand aerial silks
    const heroDynamicLen = 7.25 - liftRaiseRatio * 1.15;
    const showSilk = silkAmt > 0.03;
    for (const item of centerStrands) {
      item.strand.mesh.visible = showSilk;
      if (showSilk) {
        item.cfg.length = heroDynamicLen;
        updateSilkStrandGeometry(item.strand, item.cfg, elapsed, silkAmt, spinStrength);
      }
    }

    // Central brushed-gold aerial flying hoop suspended below swivel on twin V-bridle steel cables
    const hoopWorldY = THREE.MathUtils.lerp(
      HUB_EXIT_Y + 0.02,
      4.55 + liftRaiseRatio * 0.82 + Math.sin(elapsed * 1.15) * (0.12 + 0.32 * spinStrength),
      deploy
    );
    const hoopLocalY = hoopWorldY - centerSwivelY;
    hoopRigGroup.visible = deploy > 0.04;
    hoopRigGroup.position.y = hoopLocalY;
    hoopRigGroup.scale.setScalar(0.25 + 0.75 * deploy);

    const hoopWireTopY = -0.12;
    const hoopWireBotY = hoopLocalY + HOOP_R * (0.25 + 0.75 * deploy);
    const showHoopWires = deploy > 0.05 && hoopWireTopY - hoopWireBotY > 0.05;
    hoopWireL.visible = showHoopWires;
    hoopWireR.visible = showHoopWires;
    if (showHoopWires) {
      for (const [wireObj, sx] of [[hoopWireL, -1], [hoopWireR, 1]]) {
        const pTop = new THREE.Vector3(sx * 0.09, hoopWireTopY, 0);
        const pBot = new THREE.Vector3(sx * 0.03, hoopWireBotY, 0);
        const vec = pTop.clone().sub(pBot);
        wireObj.position.copy(pTop).add(pBot).multiplyScalar(0.5);
        wireObj.scale.set(1, vec.length(), 1);
        wireObj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.normalize());
      }
    }

    // Update 4 circular-track trolleys, steel wire ropes & flanking aerial silks
    for (let i = 0; i < ringUnits.length; i++) {
      const u = ringUnits[i];
      const phaseBob = Math.sin(elapsed * 1.2 + i * 1.57) * (0.08 + 0.24 * spinStrength) * deploy;
      const targetSwivelY = THREE.MathUtils.lerp(9.55, 4.35 + (i % 2) * 0.65, rigState.wireDeep);
      const swivelY = THREE.MathUtils.lerp(TROLLEY_EXIT_Y - 0.02, targetSwivelY + phaseBob, deploy);
      u.dropGrp.position.y = swivelY;
      u.dropGrp.visible = deploy > 0.02;

      const wLen = Math.max(0.02, TROLLEY_EXIT_Y - (swivelY + 0.09));
      u.wireMesh.visible = deploy > 0.03;
      if (u.wireMesh.visible) {
        u.wireMesh.scale.set(1, wLen, 1);
        u.wireMesh.position.set(RIG_TRACK_R, (TROLLEY_EXIT_Y + swivelY + 0.09) * 0.5, 0);
      }

      for (const item of u.strands) {
        item.strand.mesh.visible = showSilk;
        if (showSilk) {
          updateSilkStrandGeometry(item.strand, item.cfg, elapsed, silkAmt, spinStrength);
        }
      }
    }
  }

  // Initialize deployed pose immediately for frame 0
  updateRigVisuals(0.0, 0.016, true);
  return {
    update: updateRigVisuals,
    stats: {
      rigPoints: 5,
      silkStrands: 10,
      trussRadius: RIG_TRUSS_R,
      trackRadius: RIG_TRACK_R,
    },
  };
}

// Build complete theater
buildHallShell();
buildCurvedLedScreen();
buildCentralStage();
buildWaterMoatAndMist();
buildWalkways();
const arenaStats = buildBanquetArena();
buildCeilingCrownAndBeams();
const lanternCount = buildCeilingCrimsonLanterns();
rigSystem = buildAerialRiggingSystem();

// ---------------------------------------------------------------------------
// Interactive State, Camera Transitions & Lighting Modes
// ---------------------------------------------------------------------------
const state = {
  liftRaised: false,
  mistOn: true,
  autoOrbit: false,
  lightModeIdx: 0, // 0: 红金开场 (default Ref2+Ref1), 1: 暗场聚焦, 2: 全厅勘察
};
const LIGHT_MODES = [
  {
    name: "灯光：红金开场",
    exposure: 1.12,
    hemi: 0.72,
    spot: 220,
    crimson: 28,
    seatFill: 14,
    inspect: 0.0,
    lanternEmissive: 1.28,
    lanternHalo: 0.42,
    hotpotGlow: 0.82,
    beamVis: true,
    waterCrimson: 1.0,
  },
  {
    name: "灯光：暗场演出",
    exposure: 0.96,
    hemi: 0.34,
    spot: 280,
    crimson: 13,
    seatFill: 5,
    inspect: 0.0,
    lanternEmissive: 0.72,
    lanternHalo: 0.24,
    hotpotGlow: 0.45,
    beamVis: true,
    waterCrimson: 0.55,
  },
  {
    name: "灯光：全厅勘察",
    exposure: 1.36,
    hemi: 1.85,
    spot: 190,
    crimson: 22,
    seatFill: 42,
    inspect: 1.45,
    lanternEmissive: 1.35,
    lanternHalo: 0.34,
    hotpotGlow: 0.65,
    beamVis: false,
    waterCrimson: 0.75,
  },
];

function applyLightMode(idx) {
  state.lightModeIdx = idx % LIGHT_MODES.length;
  const m = LIGHT_MODES[state.lightModeIdx];
  renderer.toneMappingExposure = m.exposure;
  hemiLight.intensity = m.hemi;
  centerSpot.intensity = m.spot;
  crimsonLights.forEach((l) => (l.intensity = m.crimson));
  seatFillLights.forEach((l) => (l.intensity = m.seatFill));
  inspectLight.intensity = m.inspect;
  lanternMat.emissiveIntensity = m.lanternEmissive;
  lanternHaloMat.opacity = m.lanternHalo;
  hotpotGlowMat.opacity = m.hotpotGlow;
  beamGroup.visible = m.beamVis;
  waterUniforms.uCrimsonBoost.value = m.waterCrimson;
  if (rigWorkLight) {
    rigWorkLight.intensity = state.lightModeIdx === 2 ? 36 : state.lightModeIdx === 1 ? 13 : 19;
  }
  if (rigSilkHeroMat && rigSilkRingMat) {
    rigSilkHeroMat.emissiveIntensity = state.lightModeIdx === 2 ? 0.22 : state.lightModeIdx === 1 ? 0.60 : 0.48;
    rigSilkRingMat.emissiveIntensity = state.lightModeIdx === 2 ? 0.18 : state.lightModeIdx === 1 ? 0.52 : 0.42;
  }
  const btn = document.getElementById("btn-mode");
  if (btn) btn.textContent = m.name;
}

function applyRigMode(idx, snapImmediate = false) {
  rigState.modeIdx = ((idx % RIG_MODES.length) + RIG_MODES.length) % RIG_MODES.length;
  const m = RIG_MODES[rigState.modeIdx];
  const btn = document.getElementById("btn-rig");
  if (btn) {
    btn.textContent = m.name;
    btn.classList.toggle("active", rigState.modeIdx !== 3);
  }
  if (snapImmediate && rigSystem) {
    rigSystem.update(clock.elapsedTime, 0.016, true);
  }
}

// Smooth camera tween
let camTween = null;
function flyToPreset(name, instant = false) {
  const p = getPreset(name);
  document.querySelectorAll("#cam-row .chip").forEach((el) => {
    el.classList.toggle("active", el.dataset.cam === name);
  });
  if (instant) {
    camTween = null;
    camera.position.copy(p.pos);
    controls.target.copy(p.target);
    controls.update();
    return;
  }
  camTween = {
    t: 0,
    dur: 0.85,
    p0: camera.position.clone(),
    t0: controls.target.clone(),
    p1: p.pos.clone(),
    t1: p.target.clone(),
  };
}

// Wire UI
document.querySelectorAll("#cam-row .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.autoOrbit = false;
    document.getElementById("btn-orbit").classList.remove("active");
    flyToPreset(btn.dataset.cam);
  });
});

document.getElementById("btn-rig").addEventListener("click", () => {
  applyRigMode(rigState.modeIdx + 1);
});

document.getElementById("btn-lift").addEventListener("click", (e) => {
  state.liftRaised = !state.liftRaised;
  e.currentTarget.classList.toggle("active", state.liftRaised);
  e.currentTarget.textContent = state.liftRaised ? "中央台降回" : "中央台升起";
});

document.getElementById("btn-mist").addEventListener("click", (e) => {
  state.mistOn = !state.mistOn;
  e.currentTarget.classList.toggle("active", state.mistOn);
  mistGroup.visible = state.mistOn;
});

document.getElementById("btn-mode").addEventListener("click", () => {
  applyLightMode(state.lightModeIdx + 1);
});

document.getElementById("btn-orbit").addEventListener("click", (e) => {
  state.autoOrbit = !state.autoOrbit;
  e.currentTarget.classList.toggle("active", state.autoOrbit);
});

document.getElementById("btn-clean").addEventListener("click", (e) => {
  const clean = document.body.classList.toggle("clean-mode");
  e.currentTarget.textContent = clean ? "显示界面" : "隐藏界面";
});

controls.addEventListener("start", () => {
  camTween = null;
  if (state.autoOrbit) {
    state.autoOrbit = false;
    document.getElementById("btn-orbit").classList.remove("active");
  }
});

// Resize
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = isPortrait() ? 66 : 52;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Debug / Automated Visual Verification Hook
window.__THEATER_DEBUG__ = {
  stats: { ...arenaStats, lanternCount, ...(rigSystem ? rigSystem.stats : {}) },
  texturesReady: () => textureJobs.every((j) => Boolean(j.tex.image && j.tex.image.naturalWidth > 0)),
  setPreset: (name) => flyToPreset(name, true),
  setCamera: (px, py, pz, tx, ty, tz) => {
    camTween = null;
    camera.position.set(px, py, pz);
    controls.target.set(tx, ty, tz);
    controls.update();
  },
  setState: (opts = {}) => {
    if (typeof opts.liftRaised === "boolean") {
      state.liftRaised = opts.liftRaised;
      liftGroup.position.y = STAGE_Y + (state.liftRaised ? 1.42 : 0.34);
      const b = document.getElementById("btn-lift");
      b.classList.toggle("active", state.liftRaised);
      b.textContent = state.liftRaised ? "中央台降回" : "中央台升起";
    }
    if (typeof opts.rigModeIdx === "number") {
      applyRigMode(opts.rigModeIdx, true);
    }
    if (typeof opts.rigAngle === "number") {
      rigState.carouselAngle = opts.rigAngle;
      rigState.centerSpin = opts.rigAngle * 0.72;
    }
    if (rigSystem && (typeof opts.rigModeIdx === "number" || typeof opts.liftRaised === "boolean" || typeof opts.rigTime === "number")) {
      rigSystem.update(typeof opts.rigTime === "number" ? opts.rigTime : 1.25, 0.016, true);
    }
    if (typeof opts.mistOn === "boolean") {
      state.mistOn = opts.mistOn;
      mistGroup.visible = state.mistOn;
      document.getElementById("btn-mist").classList.toggle("active", state.mistOn);
    }
    if (typeof opts.lightModeIdx === "number") {
      applyLightMode(opts.lightModeIdx);
    }
    if (typeof opts.clean === "boolean") {
      document.body.classList.toggle("clean-mode", opts.clean);
      document.getElementById("btn-clean").textContent = opts.clean ? "显示界面" : "隐藏界面";
    }
  },
  renderOnce: () => renderer.render(scene, camera),
};

// ---------------------------------------------------------------------------
// Animation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  waterUniforms.uTime.value = elapsed;

  // Smooth central lift interpolation
  const targetLiftY = STAGE_Y + (state.liftRaised ? 1.42 : 0.34);
  liftGroup.position.y += (targetLiftY - liftGroup.position.y) * Math.min(1, dt * 4.5);

  // Aerial silk & flying-wire rigging real-time animation
  if (rigSystem) {
    rigSystem.update(elapsed, dt, false);
  }

  // Subtle mist drift around the circular water moat
  if (state.mistOn) {
    for (let i = 0; i < mistSprites.length; i++) {
      const m = mistSprites[i];
      const ang = m.baseAngle + elapsed * m.speed;
      m.sprite.position.x = Math.cos(ang) * m.radius;
      m.sprite.position.z = Math.sin(ang) * m.radius;
      m.sprite.position.y = m.baseY + Math.sin(elapsed * 0.7 + m.bobPhase) * 0.06;
    }
  }

  // Camera smooth fly-to
  if (camTween) {
    camTween.t = Math.min(1, camTween.t + dt / camTween.dur);
    const e = 1 - Math.pow(1 - camTween.t, 3);
    camera.position.lerpVectors(camTween.p0, camTween.p1, e);
    controls.target.lerpVectors(camTween.t0, camTween.t1, e);
    if (camTween.t >= 1) camTween = null;
  }

  // Gentle auto-orbit
  if (state.autoOrbit) {
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.16);
    camera.position.copy(controls.target).add(offset);
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
