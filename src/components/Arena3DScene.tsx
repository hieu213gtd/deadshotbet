import { memo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CannonAim, ShellType, TurnOwner } from '../types/game';

interface Arena3DSceneProps {
  aim: CannonAim;
  turnOwner: TurnOwner;
  isChaos: boolean;
  overcharged: boolean;
  allInActive: boolean;
  chamberCount: number;
  spentShells: ShellType[];
  lastShotEffect: { id: number; shell: ShellType; shockwave?: boolean } | null;
  lookOffsetRef: React.MutableRefObject<{ x: number; y: number }>;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _spotTargetPos = new THREE.Vector3(0, 0, 0);
const _lampPos = new THREE.Vector3(0, 8.6, 0.35);
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3(1, 1, 1);

// Cached procedural source canvases so re-entering ArenaView is instant (< 2ms)
let cachedFeltNormalCanvas: HTMLCanvasElement | null = null;
let cachedFeltChaosCanvas: HTMLCanvasElement | null = null;
let cachedWoodCanvas: HTMLCanvasElement | null = null;
let cachedContactShadowCanvas: HTMLCanvasElement | null = null;
let cachedCardAceCanvas: HTMLCanvasElement | null = null;
let cachedCardSkullCanvas: HTMLCanvasElement | null = null;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getFeltTexture(isChaos: boolean, maxAniso: number): THREE.CanvasTexture {
  const existing = isChaos ? cachedFeltChaosCanvas : cachedFeltNormalCanvas;
  let canvas = existing;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Rich luxury underground casino baize
      const grad = ctx.createRadialGradient(256, 256, 16, 256, 256, 260);
      if (isChaos) {
        grad.addColorStop(0, '#2B1942');
        grad.addColorStop(0.45, '#19102A');
        grad.addColorStop(0.82, '#0E0918');
        grad.addColorStop(1, '#07050C');
      } else {
        grad.addColorStop(0, '#17302B');
        grad.addColorStop(0.45, '#10211F');
        grad.addColorStop(0.82, '#0A1314');
        grad.addColorStop(1, '#06090B');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle diagonal baize weave & micro grain
      ctx.strokeStyle = 'rgba(255,255,255,0.018)';
      ctx.lineWidth = 1;
      for (let i = -512; i < 512; i += 12) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 512, 512);
        ctx.stroke();
      }
      for (let i = 0; i < 2200; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const alpha = Math.random() * 0.048;
        ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
        ctx.fillRect(x, y, 2, 2);
      }

      const goldLine = isChaos ? 'rgba(216,180,254,0.36)' : 'rgba(245,188,65,0.36)';
      const goldSoft = isChaos ? 'rgba(192,132,252,0.18)' : 'rgba(251,191,36,0.18)';

      // Outer & inner ornate stitched betting rings
      ctx.strokeStyle = goldLine;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(256, 256, 212, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(256, 256, 204, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([6, 7]);
      ctx.strokeStyle = goldLine;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(256, 256, 148, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Art-Deco 8-point compass ticks & duel lane chevrons
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = 1.4;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(ang) * 154, 256 + Math.sin(ang) * 154);
        ctx.lineTo(256 + Math.cos(ang) * 198, 256 + Math.sin(ang) * 198);
        ctx.stroke();
      }

      // Subtle duel axis chevrons (Top = Opponent, Bottom = Player)
      ctx.strokeStyle = goldLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(242, 82);
      ctx.lineTo(256, 66);
      ctx.lineTo(270, 82);
      ctx.moveTo(242, 430);
      ctx.lineTo(256, 446);
      ctx.lineTo(270, 430);
      ctx.stroke();
    }
    if (isChaos) cachedFeltChaosCanvas = canvas;
    else cachedFeltNormalCanvas = canvas;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function getMahoganyTexture(maxAniso: number): THREE.CanvasTexture {
  if (!cachedWoodCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#31150B';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        const wave = Math.sin(y * 0.11) * 12 + Math.cos(y * 0.29) * 5;
        const shade = 26 + Math.floor(Math.sin(y * 0.2 + wave * 0.05) * 14);
        ctx.fillStyle = `rgb(${shade + 28}, ${Math.max(10, shade)}, ${Math.max(5, Math.floor(shade * 0.5))})`;
        ctx.fillRect(0, y, 256, 2);
      }
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 28, 1);
      }
    }
    cachedWoodCanvas = canvas;
  }
  const tex = new THREE.CanvasTexture(cachedWoodCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAniso;
  return tex;
}


function getContactShadowTexture(): THREE.CanvasTexture {
  if (!cachedContactShadowCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    cachedContactShadowCanvas = canvas;
  }
  return new THREE.CanvasTexture(cachedContactShadowCanvas);
}

function getCardTexture(variant: 'ace' | 'skull', maxAniso: number): THREE.CanvasTexture {
  const cached = variant === 'ace' ? cachedCardAceCanvas : cachedCardSkullCanvas;
  let canvas = cached;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#EAE2D0';
      ctx.fillRect(0, 0, 128, 180);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 112, 164);

      if (variant === 'ace') {
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 26px serif';
        ctx.fillText('A', 16, 36);
        ctx.font = 'bold 58px serif';
        ctx.textAlign = 'center';
        ctx.fillText('♠', 64, 110);
      } else {
        ctx.fillStyle = '#991B1B';
        ctx.font = 'bold 24px serif';
        ctx.fillText('★', 16, 36);
        ctx.font = 'bold 52px serif';
        ctx.textAlign = 'center';
        ctx.fillText('♦', 64, 108);
      }
    }
    if (variant === 'ace') cachedCardAceCanvas = canvas;
    else cachedCardSkullCanvas = canvas;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createShellMeshGroup(
  rimGeo: THREE.BufferGeometry,
  hullGeo: THREE.BufferGeometry,
  capGeo: THREE.BufferGeometry,
  brassMat: THREE.Material,
  hullMat: THREE.Material,
  crimpMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(rimGeo, brassMat);
  rim.position.y = 0.055;
  rim.castShadow = true;

  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.29;
  hull.castShadow = true;

  const cap = new THREE.Mesh(capGeo, crimpMat);
  cap.position.y = 0.49;

  g.add(rim, hull, cap);
  return g;
}

export const Arena3DScene = memo(function Arena3DScene({
  aim,
  turnOwner,
  isChaos,
  overcharged,
  allInActive,
  chamberCount,
  spentShells,
  lastShotEffect,
  lookOffsetRef,
}: Arena3DSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  const liveStateRef = useRef({
    aim,
    turnOwner,
    isChaos,
    overcharged,
    allInActive,
    chamberCount,
    spentShells,
  });
  liveStateRef.current = {
    aim,
    turnOwner,
    isChaos,
    overcharged,
    allInActive,
    chamberCount,
    spentShells,
  };

  const flashPulseRef = useRef<{ id: number; colorHex: number; intensity: number }>({
    id: 0,
    colorHex: 0xff7b29,
    intensity: 0,
  });

  useEffect(() => {
    if (!lastShotEffect) return;
    let colorHex = 0xff7b29;
    let intensity = 28;
    if (lastShotEffect.shell === 'LIVE') {
      colorHex = lastShotEffect.shockwave ? 0xff4518 : 0xff7b29;
      intensity = lastShotEffect.shockwave ? 45 : 30;
    } else if (lastShotEffect.shell === 'REVERSE') {
      colorHex = 0xc084fc;
      intensity = 24;
    } else if (lastShotEffect.shell === 'HEAL') {
      colorHex = 0x34d399;
      intensity = 24;
    } else {
      colorHex = 0x94a3b8;
      intensity = 6;
    }
    flashPulseRef.current = { id: lastShotEffect.id, colorHex, intensity };
  }, [lastShotEffect]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.15));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050609);
    scene.fog = new THREE.FogExp2(0x050609, 0.04);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(0, 6.2, 7.6);
    camera.lookAt(0, -0.25, -0.35);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.52;
    pmremGenerator.dispose();

    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const feltTexture = getFeltTexture(liveStateRef.current.isChaos, maxAniso);
    const woodTexture = getMahoganyTexture(maxAniso);
    const contactShadowTexture = getContactShadowTexture();
    const cardAceTex = getCardTexture('ace', maxAniso);
    const cardSkullTex = getCardTexture('skull', maxAniso);

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      feltTexture,
      woodTexture,
      contactShadowTexture,
      cardAceTex,
      cardSkullTex,
    ];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // === 3-POINT + GAZE SPOTLIGHT RIG ===
    const hemiLight = new THREE.HemisphereLight(0x7c93b5, 0x24130a, 0.65);
    scene.add(hemiLight);

    // Cool slate-blue rim light from back-left for metallic separation
    const rimLightCool = new THREE.DirectionalLight(0x93c5fd, 0.72);
    rimLightCool.position.set(-5.2, 4.0, -5.8);
    scene.add(rimLightCool);

    // Warm amber accent rim from back-right
    const rimLightWarm = new THREE.DirectionalLight(0xfbbf24, 0.58);
    rimLightWarm.position.set(5.4, 3.6, -4.5);
    scene.add(rimLightWarm);

    // Gaze-Following Overhead Spotlight (Primary Shadow Caster)
    const spotLight = new THREE.SpotLight(
      liveStateRef.current.isChaos ? 0xe9d5ff : 0xffd584,
      74,
      28,
      Math.PI / 4.8,
      0.74,
      1.55
    );
    spotLight.position.copy(_lampPos);
    spotLight.castShadow = !isSoftwareGl;
    spotLight.shadow.mapSize.width = 512;
    spotLight.shadow.mapSize.height = 512;
    spotLight.shadow.camera.near = 2.0;
    spotLight.shadow.camera.far = 16.0;
    spotLight.shadow.bias = -0.0005;
    spotLight.shadow.normalBias = 0.03;
    scene.add(spotLight);
    scene.add(spotLight.target);

    const muzzleLight = new THREE.PointLight(0xff7b29, 0, 15, 1.7);
    muzzleLight.position.set(0, 1.0, 0.2);
    scene.add(muzzleLight);

    // === SHARED PBR MATERIALS ===
    const mahoganyMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: woodTexture,
        roughness: 0.34,
        metalness: 0.08,
      })
    );
    const leatherRailMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x160d0a,
        roughness: 0.62,
        metalness: 0.06,
      })
    );
    const feltMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: feltTexture,
        roughness: 0.9,
        metalness: 0.03,
      })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0a23b,
        roughness: 0.22,
        metalness: 0.92,
      })
    );
    const gunmetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2430,
        roughness: 0.3,
        metalness: 0.86,
      })
    );
    const pedestalGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: liveStateRef.current.isChaos ? 0xc084fc : 0xf59e0b,
        transparent: true,
        opacity: 0.36,
      })
    );
    const contactShadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTexture,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    const liveHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.14 })
    );
    const blankHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.34, metalness: 0.14 })
    );
    const reverseHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.32, metalness: 0.16 })
    );
    const healHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.32, metalness: 0.16 })
    );
    const mysteryHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.45 })
    );
    const crimpMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.2 })
    );

    const freezeStatic = (obj: THREE.Object3D) => {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    };

    // === 1. LUXURY 3-TIER CASINO TABLE ===
    const tableGroup = new THREE.Group();
    scene.add(tableGroup);

    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.95, metalness: 0.04 })
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 34)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    freezeStatic(floor);
    tableGroup.add(floor);

    // Outer Padded Espresso Leather Armrest Bumper
    const leatherBumper = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(5.96, 0.24, 10, 36)),
      leatherRailMat
    );
    leatherBumper.rotation.x = Math.PI / 2;
    leatherBumper.position.y = -0.05;
    leatherBumper.receiveShadow = true;
    freezeStatic(leatherBumper);
    tableGroup.add(leatherBumper);

    // Lacquered Mahogany Octagonal Rail
    const rimMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.78, 5.95, 0.36, 12)),
      mahoganyMat
    );
    rimMesh.position.y = -0.2;
    rimMesh.receiveShadow = true;
    freezeStatic(rimMesh);
    tableGroup.add(rimMesh);

    // Recessed Tactical Baize Felt Mat
    const feltMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.16, 5.16, 0.08, 36)),
      feltMat
    );
    feltMesh.position.y = -0.04;
    feltMesh.receiveShadow = true;
    freezeStatic(feltMesh);
    tableGroup.add(feltMesh);

    // Inner Beveled Brass Trim Ring
    const brassRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(5.17, 0.052, 8, 44)),
      brassMat
    );
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.01;
    freezeStatic(brassRing);
    tableGroup.add(brassRing);

    // Instanced 12 Brass Corner Studs
    const studGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.092, 0.05, 8));
    const studsInstanced = new THREE.InstancedMesh(studGeo, brassMat, 12);
    studsInstanced.castShadow = true;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      _dummyPos.set(Math.cos(ang) * 5.48, -0.005, Math.sin(ang) * 5.48);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      studsInstanced.setMatrixAt(i, _dummyMatrix);
    }
    studsInstanced.instanceMatrix.needsUpdate = true;
    studsInstanced.computeBoundingSphere();
    freezeStatic(studsInstanced);
    tableGroup.add(studsInstanced);

    // === 2. CENTRAL 3D ORNATE DUEL TURNTABLE & CRADLE ===
    const cradleGroup = new THREE.Group();
    cradleGroup.position.set(0, 0.0, 0.12);
    scene.add(cradleGroup);

    const cradleContact = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.2, 4.2)),
      contactShadowMat
    );
    cradleContact.rotation.x = -Math.PI / 2;
    cradleContact.position.y = 0.004;
    cradleGroup.add(cradleContact);

    const plateBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.62, 1.74, 0.075, 32)),
      gunmetalMat
    );
    plateBase.position.y = 0.038;
    plateBase.castShadow = true;
    plateBase.receiveShadow = true;

    const plateRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.59, 0.038, 8, 36)),
      brassMat
    );
    plateRing.rotation.x = Math.PI / 2;
    plateRing.position.y = 0.076;

    const innerGlowRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.16, 1.22, 32)),
      pedestalGlowMat
    );
    innerGlowRing.rotation.x = -Math.PI / 2;
    innerGlowRing.position.y = 0.078;

    const mountBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.18, 0.36)),
      gunmetalMat
    );
    mountBeam.position.y = 0.145;
    mountBeam.castShadow = true;
    mountBeam.receiveShadow = true;

    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.145, 0.32, 10));
    const frontPillar = new THREE.Mesh(pillarGeo, brassMat);
    frontPillar.position.set(0.76, 0.21, 0);
    frontPillar.castShadow = true;

    const rearPillar = new THREE.Mesh(pillarGeo, brassMat);
    rearPillar.position.set(-0.76, 0.2, 0);
    rearPillar.castShadow = true;

    // Brass Directional Pointer Arrow on Turntable
    const pointerTip = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.11, 0.26, 4)),
      brassMat
    );
    pointerTip.rotation.z = -Math.PI / 2;
    pointerTip.position.set(1.36, 0.095, 0);
    pointerTip.castShadow = true;

    cradleGroup.add(
      plateBase,
      plateRing,
      innerGlowRing,
      mountBeam,
      frontPillar,
      rearPillar,
      pointerTip
    );

    // === 3. LEFT 3D STEEL AMMO RACK + STANDING SHELLS + FANNED CARDS ===
    const rackGroup = new THREE.Group();
    rackGroup.position.set(-3.35, 0.0, 0.42);
    rackGroup.rotation.y = 0.24;
    scene.add(rackGroup);

    const rackContact = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.7, 1.0)),
      contactShadowMat
    );
    rackContact.rotation.x = -Math.PI / 2;
    rackContact.position.y = 0.004;
    freezeStatic(rackContact);
    rackGroup.add(rackContact);

    const rackBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.18, 0.11, 0.48)),
      gunmetalMat
    );
    rackBase.position.y = 0.055;
    rackBase.castShadow = true;
    rackBase.receiveShadow = true;
    freezeStatic(rackBase);
    rackGroup.add(rackBase);

    const capBoxGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.17, 0.52));
    [-1.09, 1.09].forEach((capX) => {
      const cap = new THREE.Mesh(capBoxGeo, brassMat);
      cap.position.set(capX, 0.085, 0);
      cap.castShadow = true;
      freezeStatic(cap);
      rackGroup.add(cap);
    });

    const sharedRimGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.11, 10));
    const sharedHullGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 10));
    const sharedCapGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.04, 10));

    const standingShells: THREE.Group[] = [];
    for (let i = 0; i < 7; i++) {
      const sh = createShellMeshGroup(
        sharedRimGeo,
        sharedHullGeo,
        sharedCapGeo,
        brassMat,
        mysteryHullMat,
        crimpMat
      );
      sh.position.set(-0.84 + i * 0.28, 0.11, 0);
      freezeStatic(sh);
      rackGroup.add(sh);
      standingShells.push(sh);
    }

    // Two Vintage Playing Cards Fanned Near Left Rail
    const cardGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.012, 0.65));
    const cardAceMat = trackMat(
      new THREE.MeshStandardMaterial({ map: cardAceTex, roughness: 0.55, metalness: 0.05 })
    );
    const cardSkullMat = trackMat(
      new THREE.MeshStandardMaterial({ map: cardSkullTex, roughness: 0.55, metalness: 0.05 })
    );

    const card1 = new THREE.Mesh(cardGeo, cardAceMat);
    card1.position.set(-3.7, 0.009, -0.68);
    card1.rotation.y = 0.42;
    card1.castShadow = true;
    card1.receiveShadow = true;
    freezeStatic(card1);
    scene.add(card1);

    const card2 = new THREE.Mesh(cardGeo, cardSkullMat);
    card2.position.set(-3.46, 0.021, -0.6);
    card2.rotation.y = 0.14;
    card2.castShadow = true;
    card2.receiveShadow = true;
    freezeStatic(card2);
    scene.add(card2);

    // === 4. SCATTERED SPENT 3D CASINGS ON FELT ===
    const spentGroup = new THREE.Group();
    spentGroup.position.set(-3.05, 0.0, 1.35);
    scene.add(spentGroup);

    const spentRimGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.09, 10));
    const spentHullGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.28, 10));

    const spentMeshes: Array<{
      group: THREE.Group;
      hullMesh: THREE.Mesh;
    }> = [];
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const rim = new THREE.Mesh(spentRimGeo, brassMat);
      rim.position.y = 0.045;
      rim.castShadow = true;

      const hull = new THREE.Mesh(spentHullGeo, liveHullMat);
      hull.position.y = 0.23;
      hull.castShadow = true;
      g.add(rim, hull);

      const row = Math.floor(i / 5);
      const col = i % 5;
      g.position.set(-0.6 + col * 0.34 + row * 0.12, 0.09, row * 0.36);
      g.rotation.z = Math.PI / 2;
      g.rotation.y = ((i * 73) % 100) * 0.03 - 1.5;
      g.visible = false;
      freezeStatic(g);
      spentGroup.add(g);
      spentMeshes.push({ group: g, hullMesh: hull });
    }

    // === 5. RIGHT 3D CHIP STACKS (INSTANCED) & BRASS CHRONOMETER PEDESTAL ===
    const rightPropsGroup = new THREE.Group();
    rightPropsGroup.position.set(3.25, 0.0, 0.35);
    scene.add(rightPropsGroup);

    const chipRedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.18 })
    );
    const chipGoldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.72 })
    );
    const chipDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.3 })
    );
    const chipGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16));

    const stackSpecs = [
      { x: -0.48, z: 0.44, count: 6, mat: chipRedMat },
      { x: 0.12, z: 0.65, count: 5, mat: chipGoldMat },
      { x: -0.15, z: 0.96, count: 4, mat: chipDarkMat },
      { x: 0.56, z: 0.46, count: 3, mat: chipGoldMat },
    ];
    stackSpecs.forEach((st) => {
      const stackInst = new THREE.InstancedMesh(chipGeo, st.mat, st.count);
      stackInst.castShadow = true;
      stackInst.receiveShadow = true;
      for (let c = 0; c < st.count; c++) {
        _dummyPos.set(
          st.x + (c % 2 === 0 ? 1 : -1) * 0.008,
          0.03 + c * 0.062,
          st.z + (c % 3 === 0 ? 1 : -1) * 0.008
        );
        _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
        stackInst.setMatrixAt(c, _dummyMatrix);
      }
      stackInst.instanceMatrix.needsUpdate = true;
      stackInst.computeBoundingSphere();
      freezeStatic(stackInst);
      rightPropsGroup.add(stackInst);
    });

    const timerContact = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.9, 1.9)),
      contactShadowMat
    );
    timerContact.rotation.x = -Math.PI / 2;
    timerContact.position.set(0.32, 0.004, -0.35);
    freezeStatic(timerContact);
    rightPropsGroup.add(timerContact);

    const timerPad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.7, 0.78, 0.1, 24)),
      brassMat
    );
    timerPad.position.set(0.32, 0.05, -0.35);
    timerPad.castShadow = true;
    timerPad.receiveShadow = true;
    freezeStatic(timerPad);
    rightPropsGroup.add(timerPad);

    const timerInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.57, 0.57, 0.11, 24)),
      gunmetalMat
    );
    timerInner.position.set(0.32, 0.055, -0.35);
    timerInner.receiveShadow = true;
    freezeStatic(timerInner);
    rightPropsGroup.add(timerInner);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // === REAL-TIME deltaTime ANIMATION LOOP (60–120 FPS SMOOTH) ===
    let frameId = 0;
    let disposed = false;
    let lastFrameTime = performance.now();
    let lastHandledPulseId = 0;
    let currentMuzzleIntensity = 0;

    let currentCamX = 0;
    let currentCamY = 6.2;
    let currentSpotX = 0;
    let currentSpotZ = 0;
    let currentCradleRotY = 0;

    let prevChamberCount = -1;
    let prevSpentLen = -1;
    let prevIsChaos = liveStateRef.current.isChaos;
    let prevArmed = false;
    let forceRender = true;
    let lastShadowSpotX = 999;
    let lastShadowSpotZ = 999;
    let lastShadowCradleY = 999;

    const renderFrame = (now: number) => {
      const elapsedMs = now - lastFrameTime;
      lastFrameTime = now;
      const delta = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));

      if (document.hidden) {
        frameId = requestAnimationFrame(renderFrame);
        return;
      }

      const state = liveStateRef.current;
      const look = lookOffsetRef.current;
      let shadowDirty = false;
      let needsRender = forceRender;
      forceRender = false;

      if (state.chamberCount !== prevChamberCount) {
        prevChamberCount = state.chamberCount;
        for (let i = 0; i < standingShells.length; i++) {
          standingShells[i].visible = i < state.chamberCount;
        }
        shadowDirty = true;
        needsRender = true;
      }

      if (state.spentShells.length !== prevSpentLen) {
        prevSpentLen = state.spentShells.length;
        const spentSlice = state.spentShells.slice(-10);
        for (let i = 0; i < spentMeshes.length; i++) {
          const entry = spentMeshes[i];
          if (i < spentSlice.length) {
            entry.group.visible = true;
            const sh = spentSlice[i];
            entry.hullMesh.material =
              sh === 'LIVE'
                ? liveHullMat
                : sh === 'REVERSE'
                ? reverseHullMat
                : sh === 'HEAL'
                ? healHullMat
                : blankHullMat;
          } else {
            entry.group.visible = false;
          }
        }
        shadowDirty = true;
        needsRender = true;
      }

      // Compute spotlight & gaze targets (pointer look + tactical aim)
      const aimBiasZ =
        state.aim === 'boss'
          ? -1.65
          : state.aim === 'player'
          ? 1.55
          : state.turnOwner === 'BOSS'
          ? -0.55
          : 0.25;

      const targetSpotX = THREE.MathUtils.clamp(look.x * 2.8, -3.2, 3.2);
      const targetSpotZ = THREE.MathUtils.clamp(look.y * 1.9 + aimBiasZ, -2.5, 2.5);

      const nextSpotX = THREE.MathUtils.damp(currentSpotX, targetSpotX, 7.5, delta);
      const nextSpotZ = THREE.MathUtils.damp(currentSpotZ, targetSpotZ, 7.5, delta);
      if (Math.abs(nextSpotX - currentSpotX) > 0.0005 || Math.abs(nextSpotZ - currentSpotZ) > 0.0005) {
        needsRender = true;
      }
      currentSpotX = nextSpotX;
      currentSpotZ = nextSpotZ;

      _spotTargetPos.set(currentSpotX, 0, currentSpotZ);
      spotLight.target.position.copy(_spotTargetPos);
      spotLight.target.updateMatrixWorld();

      // Subtle camera parallax matching player gaze
      const targetCamX = THREE.MathUtils.clamp(look.x * 0.62, -0.75, 0.75);
      const targetCamY = 6.2 + THREE.MathUtils.clamp(-look.y * 0.28, -0.35, 0.35);
      const nextCamX = THREE.MathUtils.damp(currentCamX, targetCamX, 6.5, delta);
      const nextCamY = THREE.MathUtils.damp(currentCamY, targetCamY, 6.5, delta);
      if (Math.abs(nextCamX - currentCamX) > 0.0005 || Math.abs(nextCamY - currentCamY) > 0.0005) {
        needsRender = true;
      }
      currentCamX = nextCamX;
      currentCamY = nextCamY;
      camera.position.set(currentCamX, currentCamY, 7.6);
      camera.lookAt(currentSpotX * 0.12, -0.25, -0.35);

      const targetCradleRotY =
        state.aim === 'boss' ? Math.PI / 2 : state.aim === 'player' ? -Math.PI / 2 : 0;
      const nextCradleRotY = THREE.MathUtils.damp(currentCradleRotY, targetCradleRotY, 9, delta);
      if (Math.abs(nextCradleRotY - currentCradleRotY) > 0.0005) {
        needsRender = true;
      }
      currentCradleRotY = nextCradleRotY;
      cradleGroup.rotation.y = currentCradleRotY;

      if (
        !isSoftwareGl &&
        (shadowDirty ||
          Math.abs(currentSpotX - lastShadowSpotX) > 0.035 ||
          Math.abs(currentSpotZ - lastShadowSpotZ) > 0.035 ||
          Math.abs(currentCradleRotY - lastShadowCradleY) > 0.015)
      ) {
        renderer.shadowMap.needsUpdate = true;
        lastShadowSpotX = currentSpotX;
        lastShadowSpotZ = currentSpotZ;
        lastShadowCradleY = currentCradleRotY;
        needsRender = true;
      }

      const isArmed = state.allInActive || state.overcharged;
      const nextIntensity = THREE.MathUtils.damp(
        spotLight.intensity,
        isArmed ? 92 : 74,
        6,
        delta
      );
      if (
        Math.abs(nextIntensity - spotLight.intensity) > 0.01 ||
        isArmed !== prevArmed ||
        state.isChaos !== prevIsChaos
      ) {
        needsRender = true;
        prevArmed = isArmed;
        prevIsChaos = state.isChaos;
      }
      spotLight.intensity = nextIntensity;
      pedestalGlowMat.color.setHex(
        state.allInActive
          ? 0xef4444
          : state.overcharged
          ? 0xf59e0b
          : state.isChaos
          ? 0xc084fc
          : 0xf59e0b
      );
      pedestalGlowMat.opacity = isArmed ? 0.65 : 0.32;

      if (flashPulseRef.current.id !== lastHandledPulseId) {
        lastHandledPulseId = flashPulseRef.current.id;
        muzzleLight.color.setHex(flashPulseRef.current.colorHex);
        currentMuzzleIntensity = flashPulseRef.current.intensity;
        needsRender = true;
      }
      if (currentMuzzleIntensity > 0.05) {
        currentMuzzleIntensity = THREE.MathUtils.damp(currentMuzzleIntensity, 0, 12, delta);
        needsRender = true;
      } else if (currentMuzzleIntensity !== 0) {
        currentMuzzleIntensity = 0;
        needsRender = true;
      }
      muzzleLight.intensity = currentMuzzleIntensity;

      if (needsRender) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(() => renderFrame(performance.now()));
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }
    };

    function afterDraw(cb: () => void) {
      if (disposed) return;
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (st === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // Fallback if fenceSync unavailable
      }
      frameId = window.setTimeout(cb, 80);
    }

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      forceRender = true;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    const onContextRestored = () => {
      if (!disposed) {
        renderer.shadowMap.needsUpdate = true;
        forceRender = true;
        lastFrameTime = performance.now();
        frameId = requestAnimationFrame(renderFrame);
      }
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    renderFrame(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [lookOffsetRef]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      aria-hidden="true"
    />
  );
});
