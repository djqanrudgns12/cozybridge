import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import type { LevelDefinition } from '@cozybridge/content';
import type { ThemeId } from '../styles/design-tokens';
import {
  createSmoothHeightmapGeometry,
  createSoftCircleTexture,
  fbm2D,
  hash1D,
  hash2D,
  ridgedFbm2D,
} from './lowpoly-geometry';
import {
  createAirlinerFuselageTexture,
  createAsphaltRoadTexture,
  createTerrainDetailTextures,
  createWaterNormalTexture,
} from './realistic-textures';

export interface Env3DPalette {
  /** Sky.js 대기 산란 파라미터 */
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  cloudCoverage: number;
  cloudDensity: number;
  cloudElevation: number;
  fogColor: number;
  ambientColor: number;
  ambientIntensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  waterColor: number;
  waterSunColor: number;
  grassMeadow: number;
  grassDeep: number;
  cliffGranite: number;
  cliffDark: number;
  shoreGravel: number;
  snowCap: number;
  mountainForest: number;
  mountainRock: number;
  treeConiferA: number;
  treeConiferB: number;
  treeTrunk: number;
  gridLine: number;
  gridDot: number;
  memberSteel: number;
  memberDeckSteel: number;
  isNight: boolean;
}

/**
 * 4가지 테마를 현실 자연의 시간대·기상 분위기로 구성
 */
export const ENV_3D_PALETTES: Record<ThemeId, Env3DPalette> = {
  // 기본: 맑은 오후 알프스 계곡 (Clear Afternoon)
  craft: {
    sunElevationDeg: 26,
    sunAzimuthDeg: 145,
    turbidity: 2.8,
    rayleigh: 1.35,
    mieCoefficient: 0.0045,
    mieDirectionalG: 0.82,
    cloudCoverage: 0.42,
    cloudDensity: 0.48,
    cloudElevation: 0.52,
    fogColor: 0xc8ddf0,
    ambientColor: 0xfff8ef,
    ambientIntensity: 0.35,
    sunColor: 0xfff3db,
    sunIntensity: 2.35,
    hemiSky: 0x9ac6eb,
    hemiGround: 0x4f493e,
    waterColor: 0x164a5b,
    waterSunColor: 0xfff5e0,
    grassMeadow: 0x4f6d3b,
    grassDeep: 0x3b562c,
    cliffGranite: 0x6f685f,
    cliffDark: 0x49443e,
    shoreGravel: 0x867e72,
    snowCap: 0xf1f5f9,
    mountainForest: 0x3a5235,
    mountainRock: 0x676a6e,
    treeConiferA: 0x264428,
    treeConiferB: 0x325431,
    treeTrunk: 0x4f3b2b,
    gridLine: 0x0f172a,
    gridDot: 0xfef3c7,
    memberSteel: 0x5c6b78,
    memberDeckSteel: 0x475569,
    isNight: false,
  },
  // 청명한 한낮 (Crisp Midday)
  tactile: {
    sunElevationDeg: 44,
    sunAzimuthDeg: 155,
    turbidity: 2.0,
    rayleigh: 1.0,
    mieCoefficient: 0.003,
    mieDirectionalG: 0.78,
    cloudCoverage: 0.34,
    cloudDensity: 0.4,
    cloudElevation: 0.56,
    fogColor: 0xd0e6f7,
    ambientColor: 0xffffff,
    ambientIntensity: 0.38,
    sunColor: 0xfffaf0,
    sunIntensity: 2.55,
    hemiSky: 0xaad8ff,
    hemiGround: 0x524c44,
    waterColor: 0x124f6b,
    waterSunColor: 0xffffff,
    grassMeadow: 0x54783e,
    grassDeep: 0x3e5c2d,
    cliffGranite: 0x736c63,
    cliffDark: 0x4c4740,
    shoreGravel: 0x8b8275,
    snowCap: 0xf8fafc,
    mountainForest: 0x3b5836,
    mountainRock: 0x696e75,
    treeConiferA: 0x244626,
    treeConiferB: 0x305830,
    treeTrunk: 0x523c2b,
    gridLine: 0x0f172a,
    gridDot: 0xfff7ed,
    memberSteel: 0x64748b,
    memberDeckSteel: 0x475569,
    isNight: false,
  },
  // 안개 낀 이른 아침 (Misty Alpine Morning)
  architect: {
    sunElevationDeg: 16,
    sunAzimuthDeg: 132,
    turbidity: 4.5,
    rayleigh: 1.9,
    mieCoefficient: 0.009,
    mieDirectionalG: 0.85,
    cloudCoverage: 0.56,
    cloudDensity: 0.52,
    cloudElevation: 0.44,
    fogColor: 0xd8e2eb,
    ambientColor: 0xf1f5f9,
    ambientIntensity: 0.45,
    sunColor: 0xffeed6,
    sunIntensity: 1.95,
    hemiSky: 0xbcd0e2,
    hemiGround: 0x525c66,
    waterColor: 0x244759,
    waterSunColor: 0xffe9cc,
    grassMeadow: 0x4d6647,
    grassDeep: 0x384d35,
    cliffGranite: 0x6c727a,
    cliffDark: 0x484d54,
    shoreGravel: 0x838991,
    snowCap: 0xeff4f8,
    mountainForest: 0x3b4f41,
    mountainRock: 0x68707a,
    treeConiferA: 0x283f31,
    treeConiferB: 0x344f3d,
    treeTrunk: 0x4c4037,
    gridLine: 0x0f172a,
    gridDot: 0xe0f2fe,
    memberSteel: 0x526170,
    memberDeckSteel: 0x3b4856,
    isNight: false,
  },
  // 달빛 밤하늘 (Starry Moonlit Night)
  night: {
    sunElevationDeg: 18,
    sunAzimuthDeg: 140,
    turbidity: 1.2,
    rayleigh: 0.6,
    mieCoefficient: 0.002,
    mieDirectionalG: 0.75,
    cloudCoverage: 0.18,
    cloudDensity: 0.3,
    cloudElevation: 0.5,
    fogColor: 0x101c33,
    ambientColor: 0x7da4d4,
    ambientIntensity: 0.42,
    sunColor: 0xcbe0ff,
    sunIntensity: 1.25,
    hemiSky: 0x2b436e,
    hemiGround: 0x161d29,
    waterColor: 0x0b1f33,
    waterSunColor: 0xb8d4ff,
    grassMeadow: 0x283c2a,
    grassDeep: 0x1d2d1f,
    cliffGranite: 0x373e4a,
    cliffDark: 0x242933,
    shoreGravel: 0x424a56,
    snowCap: 0xcbd5e1,
    mountainForest: 0x1d2b24,
    mountainRock: 0x384150,
    treeConiferA: 0x16291d,
    treeConiferB: 0x1f3627,
    treeTrunk: 0x32261e,
    gridLine: 0x93c5fd,
    gridDot: 0x38bdf8,
    memberSteel: 0x64748b,
    memberDeckSteel: 0x475569,
    isNight: true,
  },
};

export interface LowPolyEnvironmentHandle {
  group: THREE.Group;
  waterY: number;
  sunDirection: THREE.Vector3;
  createEnvScene: () => THREE.Scene;
  update: (elapsedSec: number, deltaSec: number, cameraPos?: THREE.Vector3) => void;
  dispose: () => void;
}

export interface GridDimensions {
  width: number;
  height: number;
  cellSize: number;
}

interface LandPlateau {
  startX: number;
  endX: number;
  gridY: number;
  isMainBank: boolean;
  isSteppingStone: boolean;
  hasLeftCliff: boolean;
  hasRightCliff: boolean;
}

function computeSunDirection(palette: Env3DPalette): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - palette.sunElevationDeg);
  const theta = THREE.MathUtils.degToRad(palette.sunAzimuthDeg);
  return new THREE.Vector3().setFromSphericalCoords(1, phi, theta).normalize();
}

function configureSkyObject(
  sky: Sky,
  palette: Env3DPalette,
  sunDirection: THREE.Vector3,
  scale: number,
) {
  sky.scale.setScalar(scale);
  const u = sky.material.uniforms;
  if (u['turbidity']) u['turbidity'].value = palette.turbidity;
  if (u['rayleigh']) u['rayleigh'].value = palette.rayleigh;
  if (u['mieCoefficient']) u['mieCoefficient'].value = palette.mieCoefficient;
  if (u['mieDirectionalG']) u['mieDirectionalG'].value = palette.mieDirectionalG;
  if (u['sunPosition']) (u['sunPosition'].value as THREE.Vector3).copy(sunDirection);
  if (u['cloudCoverage']) u['cloudCoverage'].value = palette.cloudCoverage;
  if (u['cloudDensity']) u['cloudDensity'].value = palette.cloudDensity;
  if (u['cloudElevation']) u['cloudElevation'].value = palette.cloudElevation;
  if (u['cloudScale']) u['cloudScale'].value = 0.00018;
  if (u['cloudSpeed']) u['cloudSpeed'].value = 0.000018;
  if (u['showSunDisc']) u['showSunDisc'].value = 1;
}

function extractLandPlateaus(
  level: LevelDefinition | undefined,
  gridConfig: GridDimensions,
): { plateaus: LandPlateau[]; waterY: number } {
  const terrain =
    level?.terrain && level.terrain.length > 0
      ? level.terrain
      : [
          { x: 0, y: 9 },
          { x: 1, y: 9 },
          { x: 2, y: 9 },
          { x: 3, y: 9 },
          { x: 4, y: 9 },
          { x: 16, y: 9 },
          { x: 17, y: 9 },
          { x: 18, y: 9 },
          { x: 19, y: 9 },
          { x: 20, y: 9 },
          { x: 5, y: 12 },
          { x: 15, y: 12 },
        ];

  const anchors = level?.anchors ?? [];
  const terrainSet = new Set(terrain.map((t) => `${t.x},${t.y}`));
  const anchorSet = new Set(anchors.map((a) => `${a.x},${a.y}`));

  let maxGridY = -Infinity;
  for (const t of terrain) {
    if (t.y > maxGridY) maxGridY = t.y;
  }

  const elevatedTiles = terrain
    .filter((t) => t.y < maxGridY)
    .sort((a, b) => a.x - b.x || a.y - b.y);

  const plateaus: LandPlateau[] = [];

  if (elevatedTiles.length === 0) {
    const sorted = [...terrain].sort((a, b) => a.x - b.x);
    const first = sorted[0]?.x ?? 0;
    const last = sorted[sorted.length - 1]?.x ?? gridConfig.width;
    plateaus.push({
      startX: first - 34,
      endX: last + 34,
      gridY: maxGridY,
      isMainBank: true,
      isSteppingStone: false,
      hasLeftCliff: false,
      hasRightCliff: false,
    });
    const waterY = gridConfig.height - maxGridY - 2.2;
    return { plateaus, waterY };
  }

  const topByX = new Map<number, number>();
  for (const t of elevatedTiles) {
    const prev = topByX.get(t.x);
    if (prev === undefined || t.y < prev) {
      topByX.set(t.x, t.y);
    }
  }

  const sortedX = Array.from(topByX.keys()).sort((a, b) => a - b);
  let runStartIdx = 0;

  for (let i = 1; i <= sortedX.length; i++) {
    const prevX = sortedX[i - 1]!;
    const prevY = topByX.get(prevX)!;
    const currX = sortedX[i];
    const currY = currX !== undefined ? topByX.get(currX) : undefined;

    if (currX === undefined || currX !== prevX + 1 || currY !== prevY) {
      const firstTileX = sortedX[runStartIdx]!;
      const lastTileX = prevX;
      const yVal = prevY;

      const hasLeftOfFirst = terrainSet.has(`${firstTileX - 1},${yVal}`);
      const hasRightOfFirst = terrainSet.has(`${firstTileX + 1},${yVal}`);
      const firstHasAnchor = anchorSet.has(`${firstTileX},${yVal}`);

      const hasLeftOfLast = terrainSet.has(`${lastTileX - 1},${yVal}`);
      const hasRightOfLast = terrainSet.has(`${lastTileX + 1},${yVal}`);
      const lastHasAnchor = anchorSet.has(`${lastTileX},${yVal}`);

      const leftEdge =
        !hasLeftOfFirst && hasRightOfFirst && firstHasAnchor
          ? firstTileX
          : firstTileX - 0.5;
      const rightEdge =
        hasLeftOfLast && !hasRightOfLast && lastHasAnchor
          ? lastTileX
          : lastTileX + 0.5;

      const isMainBank = yVal <= maxGridY - 2 || rightEdge - leftEdge >= 3.5;

      plateaus.push({
        startX: leftEdge,
        endX: rightEdge,
        gridY: yVal,
        isMainBank,
        isSteppingStone: !isMainBank,
        hasLeftCliff: true,
        hasRightCliff: true,
      });

      runStartIdx = i;
    }
  }

  if (plateaus.length > 0) {
    plateaus[0]!.startX = -34;
    plateaus[0]!.hasLeftCliff = false;
    plateaus[plateaus.length - 1]!.endX = gridConfig.width + 34;
    plateaus[plateaus.length - 1]!.hasRightCliff = false;
  }

  const valleyFloorY = gridConfig.height - maxGridY;
  let lowestPlateauTopY = Infinity;
  for (const p of plateaus) {
    const topY = gridConfig.height - p.gridY;
    if (topY < lowestPlateauTopY) lowestPlateauTopY = topY;
  }
  const waterY = Math.min(valleyFloorY + 0.55, lowestPlateauTopY - 0.45);

  return { plateaus, waterY };
}

/**
 * 야간 테마 전용 별빛 밤하늘 돔 + 보름달
 */
function buildNightSkyDome(
  worldCenterX: number,
  sunDirection: THREE.Vector3,
  softGlowTex: THREE.CanvasTexture | null,
): THREE.Group {
  const skyGroup = new THREE.Group();
  const geo = new THREE.SphereGeometry(240, 32, 20);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cTop = new THREE.Color(0x050b18);
  const cMid = new THREE.Color(0x0c1933);
  const cHorizon = new THREE.Color(0x1b2d52);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = THREE.MathUtils.clamp((y + 12) / 180, 0, 1);
    if (t < 0.35) {
      tmp.copy(cHorizon).lerp(cMid, t / 0.35);
    } else {
      tmp.copy(cMid).lerp(cTop, (t - 0.35) / 0.65);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.position.set(worldCenterX, 0, 0);
  skyGroup.add(dome);

  // 달
  const moonPos = sunDirection.clone().multiplyScalar(170);
  moonPos.x += worldCenterX;
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf1f5f9,
      fog: false,
      depthWrite: false,
    }),
  );
  moonDisc.position.copy(moonPos);
  moonDisc.lookAt(worldCenterX, 5, 0);
  skyGroup.add(moonDisc);

  if (softGlowTex) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softGlowTex,
        color: 0xbfdbfe,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        fog: false,
      }),
    );
    halo.position.copy(moonPos);
    halo.scale.set(28, 28, 1);
    skyGroup.add(halo);
  }

  // 별빛
  const starCount = 480;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = hash1D(i * 3 + 1) * Math.PI * 2;
    const phi = hash1D(i * 3 + 2) * Math.PI * 0.44;
    const r = 210;
    starPositions[i * 3] = worldCenterX + r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 8;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    map: softGlowTex ?? undefined,
    transparent: softGlowTex !== null,
    alphaTest: softGlowTex ? 0.1 : 0,
    size: 1.5,
    sizeAttenuation: true,
    fog: false,
  });
  skyGroup.add(new THREE.Points(starGeo, starMat));

  return skyGroup;
}

/**
 * 실시간 반사 수면 (WebGL: Three.js Water.js + 타일링 물결 노멀맵 / Headless: 안전 폴백)
 */
function buildRealisticWater(
  waterY: number,
  centerX: number,
  palette: Env3DPalette,
  sunDirection: THREE.Vector3,
  hasWebGL: boolean,
): {
  mesh: THREE.Mesh;
  waterNormals: THREE.CanvasTexture | null;
  update: (deltaSec: number, cameraPos?: THREE.Vector3) => void;
} {
  const geo = new THREE.PlaneGeometry(380, 340);
  const waterNormals = hasWebGL ? createWaterNormalTexture() : null;

  if (hasWebGL && waterNormals) {
    const water = new Water(geo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals,
      sunDirection: sunDirection.clone(),
      sunColor: palette.waterSunColor,
      waterColor: palette.waterColor,
      distortionScale: 1.9,
      fog: true,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.set(centerX, waterY, 0);
    if (water.material.uniforms['size']) {
      water.material.uniforms['size'].value = 5.5;
    }

    const update = (deltaSec: number, cameraPos?: THREE.Vector3) => {
      if (water.material.uniforms['time']) {
        water.material.uniforms['time'].value += deltaSec * 0.55;
      }
      if (cameraPos && water.material.uniforms['eye']) {
        (water.material.uniforms['eye'].value as THREE.Vector3).copy(cameraPos);
      }
    };

    return { mesh: water, waterNormals, update };
  }

  // Headless(jsdom) 폴백
  const mat = new THREE.MeshStandardMaterial({
    color: palette.waterColor,
    roughness: 0.15,
    metalness: 0.35,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(centerX, waterY, 0);
  return {
    mesh,
    waterNormals: null,
    update: () => {},
  };
}

/**
 * 스무스 셰이딩 + PBR 질감의 현실 피오르드 반도 지형 메쉬
 */
function buildRealisticBankMesh(
  plateau: LandPlateau,
  gridConfig: GridDimensions,
  waterY: number,
  palette: Env3DPalette,
  detailTextures: { albedoDetail: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null,
): {
  mesh: THREE.Mesh;
  sampleSurfaceY: (x: number, z: number) => number;
} {
  const topWorldY = gridConfig.height - plateau.gridY;
  const bottomY = waterY - 4.2;

  const xCoords: number[] = [];
  const rawMinX = plateau.startX;
  const rawMaxX = plateau.endX;

  const addXSteps = (from: number, to: number, step: number) => {
    const count = Math.max(1, Math.ceil((to - from) / step));
    for (let i = 0; i < count; i++) {
      xCoords.push(from + ((to - from) * i) / count);
    }
  };

  if (plateau.hasLeftCliff) {
    xCoords.push(rawMinX - 0.95);
    xCoords.push(rawMinX - 0.35);
    xCoords.push(rawMinX - 0.08);
    xCoords.push(rawMinX);
  } else {
    xCoords.push(rawMinX);
    addXSteps(rawMinX, Math.min(rawMaxX - 1.5, -7), 3.0);
  }

  const denseStart = plateau.hasLeftCliff ? rawMinX : Math.max(rawMinX, -7);
  const denseEnd = plateau.hasRightCliff
    ? rawMaxX
    : Math.min(rawMaxX, gridConfig.width + 7);

  if (denseEnd > denseStart) {
    addXSteps(denseStart, denseEnd, 0.9);
  }

  if (plateau.hasRightCliff) {
    xCoords.push(rawMaxX);
    xCoords.push(rawMaxX + 0.08);
    xCoords.push(rawMaxX + 0.35);
    xCoords.push(rawMaxX + 0.95);
  } else {
    addXSteps(denseEnd, rawMaxX, 3.0);
    xCoords.push(rawMaxX);
  }

  const xs = xCoords
    .sort((a, b) => a - b)
    .filter((v, idx, arr) => idx === 0 || v - arr[idx - 1]! > 0.02);

  const zs = [
    -26, -22, -18.5, -15.5, -12.5, -9.8, -7.4, -5.2, -3.4, -2.0, -1.45, -0.7,
    0, 0.7, 1.45, 2.0, 3.5, 5.5, 7.8, 10.4, 13.4, 16.6, 20.0, 23.0,
  ];

  const cols = xs.length;
  const rows = zs.length;

  const sampleSurfaceY = (x: number, z: number): number => {
    let cliffFactor = 1;
    if (plateau.hasRightCliff) {
      if (x >= rawMaxX + 0.9) cliffFactor = 0;
      else if (x > rawMaxX) {
        const t = (x - rawMaxX) / 0.95;
        cliffFactor = Math.max(0, 1 - Math.pow(t, 0.72));
      }
    }
    if (plateau.hasLeftCliff) {
      if (x <= rawMinX - 0.9) cliffFactor = 0;
      else if (x < rawMinX) {
        const t = (rawMinX - x) / 0.95;
        cliffFactor = Math.min(cliffFactor, Math.max(0, 1 - Math.pow(t, 0.72)));
      }
    }

    if (Math.abs(z) <= 1.48) {
      return bottomY + (topWorldY - bottomY) * cliffFactor;
    }

    let targetY = topWorldY;
    if (z < -1.48) {
      const backDist = -1.48 - z;
      const hillRise =
        Math.min(1, backDist / 9) * 3.9 +
        (fbm2D(x * 0.14 + 3.2, z * 0.14 - 5.1, 4) - 0.34) *
          Math.min(5.2, backDist * 0.38);
      const peakY = topWorldY + Math.max(0, hillRise);
      if (z < -17.5) {
        const backShoreT = THREE.MathUtils.clamp((-17.5 - z) / 8.5, 0, 1);
        const eased = backShoreT * backShoreT * (3 - 2 * backShoreT);
        targetY = THREE.MathUtils.lerp(peakY, bottomY, eased);
      } else {
        targetY = peakY;
      }
    } else {
      const frontDist = z - 1.48;
      const noise = (fbm2D(x * 0.18 + 7.4, z * 0.16 + 2.1, 4) - 0.5) * 0.85;
      if (frontDist < 6.4) {
        targetY = topWorldY + noise * 0.35 * (frontDist / 6.4);
      } else {
        const shoreT = THREE.MathUtils.clamp((frontDist - 6.4) / 10.2, 0, 1);
        const eased = shoreT * shoreT * (3 - 2 * shoreT);
        targetY =
          THREE.MathUtils.lerp(topWorldY, bottomY, eased) + noise * (1 - eased);
      }
    }

    const nearEdge =
      (plateau.hasRightCliff && x > rawMaxX - 0.35) ||
      (plateau.hasLeftCliff && x < rawMinX + 0.35);
    if (nearEdge && cliffFactor < 1) {
      targetY = Math.min(targetY, topWorldY + 0.55);
    }

    let outerFade = 1;
    if (!plateau.hasLeftCliff && x < -22) {
      const t = THREE.MathUtils.clamp((-22 - x) / 12, 0, 1);
      outerFade = 1 - t * t * (3 - 2 * t);
    }
    if (!plateau.hasRightCliff && x > gridConfig.width + 22) {
      const t = THREE.MathUtils.clamp((x - (gridConfig.width + 22)) / 12, 0, 1);
      outerFade = Math.min(outerFade, 1 - t * t * (3 - 2 * t));
    }

    const landY = bottomY + (targetY - bottomY) * cliffFactor;
    return bottomY + (landY - bottomY) * outerFade;
  };

  const vertexCount = cols * rows;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const colors = new Float32Array(vertexCount * 3);

  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const idx = iz * cols + ix;
      let px = xs[ix]!;
      let pz = zs[iz]!;

      const isRoadZ = Math.abs(pz) <= 1.5;
      const isCliffEdge =
        (plateau.hasRightCliff && Math.abs(px - rawMaxX) < 0.25) ||
        (plateau.hasLeftCliff && Math.abs(px - rawMinX) < 0.25);
      const isOuter =
        ix === 0 || ix === cols - 1 || iz === 0 || iz === rows - 1;

      if (!isOuter && !isRoadZ) {
        if (!isCliffEdge) {
          px += (hash2D(ix * 11.3, iz * 19.7) - 0.5) * 0.28;
        }
        pz += (hash2D(iz * 31.9, ix * 7.3) - 0.5) * 0.28;
      }

      const py = sampleSurfaceY(px, pz);
      // 절벽 사면(|pz| > 1.55)에 암반 요철 추가해 수직 평면감 제거
      const isCliffSlope =
        (plateau.hasRightCliff && px > rawMaxX + 0.01 && px < rawMaxX + 0.96) ||
        (plateau.hasLeftCliff && px < rawMinX - 0.01 && px > rawMinX - 0.96);
      if (isCliffSlope && !isRoadZ) {
        const ledgeNoise = fbm2D(py * 0.8 + px, pz * 0.55, 3) - 0.5;
        px += ledgeNoise * 0.55;
      }

      positions[idx * 3] = px;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = pz;
      // 수직 절벽에서도 암석 지층/질감이 뭉개지지 않도록 py를 UV에 반영
      uvs[idx * 2] = (px + py * 0.65) * 0.14;
      uvs[idx * 2 + 1] = (pz + py * 0.65) * 0.14;
    }
  }

  const indices: number[] = [];
  for (let iz = 0; iz < rows - 1; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      const b = iz * cols + (ix + 1);
      const c = (iz + 1) * cols + ix;
      const d = (iz + 1) * cols + (ix + 1);
      indices.push(a, c, d, a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const normals = geo.attributes.normal as THREE.BufferAttribute;
  const cMeadow = new THREE.Color(palette.grassMeadow);
  const cDeep = new THREE.Color(palette.grassDeep);
  const cGranite = new THREE.Color(palette.cliffGranite);
  const cDarkRock = new THREE.Color(palette.cliffDark);
  const cShore = new THREE.Color(palette.shoreGravel);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < vertexCount; i++) {
    const px = positions[i * 3]!;
    const py = positions[i * 3 + 1]!;
    const pz = positions[i * 3 + 2]!;
    const ny = normals.getY(i);

    const n = fbm2D(px * 0.25, pz * 0.25, 3);
    if (py < waterY + 0.35) {
      tmpCol.copy(cShore).lerp(cDarkRock, py < waterY ? 0.6 : 0.15);
    } else if (ny < 0.72) {
      // 가파른 화강암/현무암 절벽
      tmpCol.copy(cDarkRock).lerp(cGranite, n);
    } else {
      // 자연스러운 초원·숲 바닥
      const hillMix = THREE.MathUtils.clamp((py - topWorldY) / 3.8, 0, 1);
      tmpCol.copy(cMeadow).lerp(cDeep, hillMix * 0.55 + n * 0.35);
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailTextures?.albedoDetail ?? null,
    bumpMap: detailTextures?.bumpMap ?? null,
    bumpScale: 0.42,
    roughness: 0.91,
    metalness: 0.03,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return { mesh, sampleSurfaceY };
}

/**
 * 중앙 바위섬(디딤돌) — 스무스 암반 셰이딩 + 범프맵
 */
function buildRealisticSteppingStone(
  plateau: LandPlateau,
  gridConfig: GridDimensions,
  waterY: number,
  palette: Env3DPalette,
  detailTextures: { albedoDetail: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null,
): THREE.Mesh {
  const topWorldY = gridConfig.height - plateau.gridY;
  const width = Math.max(1.2, plateau.endX - plateau.startX);
  const centerX = (plateau.startX + plateau.endX) * 0.5;
  const height = Math.max(1.2, topWorldY - (waterY - 2.2));

  const geo = new THREE.CylinderGeometry(
    width * 0.48,
    width * 0.72,
    height,
    18,
    6,
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const isTop = vy > height * 0.44;
    const n = fbm2D(vx * 0.9 + 2.1, vy * 0.7 + vz * 0.9, 3) - 0.5;
    const amp = isTop ? 0.06 : 0.32;
    pos.setXYZ(i, vx + n * amp, vy, vz * 1.38 + n * amp);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: palette.cliffGranite,
    map: detailTextures?.albedoDetail ?? null,
    bumpMap: detailTextures?.bumpMap ?? null,
    bumpScale: 0.22,
    roughness: 0.88,
    metalness: 0.04,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(centerX, topWorldY - height * 0.5 - 0.02, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 현실 알프스 산맥 (고해상도 스무스 리지드 멀티프랙탈 + 수목·암벽·만년설 바이옴)
 */
function buildRealisticMountainRanges(
  worldCenterX: number,
  waterY: number,
  palette: Env3DPalette,
  detailTextures: { albedoDetail: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null,
): THREE.Group {
  const group = new THREE.Group();

  const cForest = new THREE.Color(palette.mountainForest);
  const cRock = new THREE.Color(palette.mountainRock);
  const cDarkRock = new THREE.Color(palette.cliffDark);
  const cShore = new THREE.Color(palette.shoreGravel);
  const cSnow = new THREE.Color(palette.snowCap);

  const createRange = (
    width: number,
    depth: number,
    centerX: number,
    centerZ: number,
    maxHeight: number,
    seed: number,
    segX: number,
    segZ: number,
    snowThreshold: number,
  ) => {
    const getY = (x: number, z: number) => {
      const dxEdge = Math.abs(x - centerX) / (width * 0.5);
      const dzEdge = Math.abs(z - centerZ) / (depth * 0.5);
      const edgeFade =
        Math.pow(THREE.MathUtils.clamp(1 - Math.pow(dxEdge, 2.1), 0, 1), 1.3) *
        Math.pow(THREE.MathUtils.clamp(1 - Math.pow(dzEdge, 1.8), 0, 1), 1.4);

      const macro = fbm2D(x * 0.028 + seed, z * 0.032 - seed, 3);
      const ridge = ridgedFbm2D(x * 0.055 - seed * 0.7, z * 0.055 + seed, 5);
      const detail = fbm2D(x * 0.16 + 5.1, z * 0.16 - 3.7, 3);

      const elevation = (macro * 0.35 + ridge * 0.65) * maxHeight * edgeFade;
      return waterY - 1.5 + elevation + (detail - 0.5) * 1.1 * edgeFade;
    };

    const geo = createSmoothHeightmapGeometry(width, depth, segX, segZ, {
      centerX,
      centerZ,
      uvScale: 0.09,
      getY,
      getVertexColor: (x, y, z, ny, out) => {
        const h = y - waterY;
        const n = fbm2D(x * 0.12 + seed, z * 0.12, 3);

        if (h < 0.8) {
          out.copy(cShore).lerp(cForest, THREE.MathUtils.clamp(h / 0.8, 0, 1));
          return;
        }

        // 고지대 완만 능선 만년설 + 암벽 노출
        if (h > snowThreshold + (n - 0.5) * 3.0 && ny > 0.56) {
          const snowMix = THREE.MathUtils.clamp(
            (ny - 0.56) * 2.8,
            0,
            1,
          );
          out.copy(cRock).lerp(cSnow, snowMix);
          return;
        }

        if (ny < 0.64) {
          // 가파른 화강암/현무암 절벽
          out.copy(cDarkRock).lerp(cRock, n * 0.85);
        } else if (h > snowThreshold * 0.72) {
          // 수목 한계선 위 바위·이끼 지대
          out.copy(cForest).lerp(cRock, 0.55 + (1 - ny) * 0.8);
        } else {
          // 침엽수림 산허리
          out.copy(cForest).lerp(cRock, (1 - ny) * 0.75 + n * 0.15);
        }
      },
    });

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: detailTextures?.albedoDetail ?? null,
      bumpMap: detailTextures?.bumpMap ?? null,
      bumpScale: 0.32,
      roughness: 0.92,
      metalness: 0.02,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  // 중경 피오르드 산기슭 + 원경 웅장한 알프스 설산 (-Z)
  createRange(170, 44, worldCenterX - 6, -50, 19.5, 4.2, 80, 36, 13.5);
  createRange(240, 62, worldCenterX + 8, -88, 34.0, 11.7, 96, 44, 17.5);

  // 360도 후면 회전 시 앞쪽(+Z) 원경 해안 산맥 섬
  createRange(130, 38, worldCenterX - 28, 74, 17.0, 19.3, 64, 28, 12.5);
  createRange(145, 42, worldCenterX + 42, 82, 20.0, 27.1, 64, 28, 13.5);

  return group;
}

function createRealisticRock(
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  material: THREE.Material,
  seed: number,
): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(0.48, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = fbm2D(vx * 2.1 + seed, vz * 2.1 - vy * 1.4, 3);
    const f = 0.74 + n * 0.52;
    pos.setXYZ(i, vx * f, vy * f, vz * f);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.set(scaleX, scaleY, scaleZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 6단 겹침 실루엣의 현실 침엽수 (전나무/소나무)
 */
function createRealisticConifer(
  scale: number,
  foliageMat: THREE.Material,
  trunkMat: THREE.Material,
  seed: number,
): THREE.Group {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.14, 1.1, 8),
    trunkMat,
  );
  trunk.position.y = 0.55;
  trunk.castShadow = true;
  tree.add(trunk);

  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const radius = THREE.MathUtils.lerp(0.68, 0.18, t) * (0.9 + hash1D(seed + i) * 0.2);
    const h = THREE.MathUtils.lerp(0.85, 0.5, t);
    const y = 0.85 + i * 0.34;
    const coneGeo = new THREE.ConeGeometry(radius, h, 14, 2);
    const cPos = coneGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < cPos.count; v++) {
      const vx = cPos.getX(v);
      const vy = cPos.getY(v);
      const vz = cPos.getZ(v);
      const rHoriz = Math.hypot(vx, vz);
      if (rHoriz > 0.05) {
        const n = hash2D(v * 3.1 + seed, i * 7.7 + vy * 5) - 0.5;
        const scaleR = 1 + n * 0.34;
        cPos.setXYZ(v, vx * scaleR, vy + n * 0.1, vz * scaleR);
      }
    }
    coneGeo.computeVertexNormals();
    const cone = new THREE.Mesh(coneGeo, foliageMat);
    cone.position.y = y;
    cone.rotation.y = hash1D(seed + i * 7) * Math.PI * 2;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);
  }

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * 정확한 형상의 현실 민항기 (Lathe 동체 + 에어포일 후퇴익 + 윙렛 + 쌍발 터보팬 엔진 + 항법등 + 비행운)
 * 기수 방향: +X, 꼬리: -X, 상단: +Y, 우측 날개: +Z
 */
function createRealisticAirliner(palette: Env3DPalette): {
  group: THREE.Group;
  fuselageTex: THREE.CanvasTexture | null;
  strobeMat: THREE.MeshBasicMaterial;
  leftEngineWorldOffset: THREE.Vector3;
  rightEngineWorldOffset: THREE.Vector3;
} {
  const plane = new THREE.Group();
  const fuselageTex = createAirlinerFuselageTexture(palette.isNight);

  const fuselageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: fuselageTex,
    roughness: 0.26,
    metalness: 0.24,
  });
  const wingMetalMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.3,
    metalness: 0.38,
  });
  const cobaltTailMat = new THREE.MeshStandardMaterial({
    color: 0x1b4b8a,
    roughness: 0.28,
    metalness: 0.22,
  });
  const engineCowlMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.28,
    metalness: 0.35,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.65,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.85,
  });

  // 1. 유선형 Lathe 동체 (꼬리 -2.45 .. 기수 +2.42)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -2.48),
    new THREE.Vector2(0.09, -2.25),
    new THREE.Vector2(0.22, -1.7),
    new THREE.Vector2(0.32, -1.1),
    new THREE.Vector2(0.35, -0.55),
    new THREE.Vector2(0.35, 1.15),
    new THREE.Vector2(0.32, 1.52),
    new THREE.Vector2(0.24, 1.88),
    new THREE.Vector2(0.14, 2.18),
    new THREE.Vector2(0.05, 2.36),
    new THREE.Vector2(0.0, 2.44),
  ];
  const fuselageGeo = new THREE.LatheGeometry(profile, 28, Math.PI / 2, Math.PI * 2);
  fuselageGeo.rotateZ(-Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
  fuselage.castShadow = true;
  plane.add(fuselage);

  // 2. 후퇴 주날개 (상반각 +4.5° + 블렌디드 윙렛)
  const buildMainWing = (signZ: 1 | -1) => {
    const wingGroup = new THREE.Group();
    const shape = new THREE.Shape();
    // XZ 평면 반쪽 날개 (rotateX(π/2) 후: x는 +X 유지, y는 +Z로)
    shape.moveTo(0.62, 0.22);
    shape.lineTo(-0.88, 2.38);
    shape.lineTo(-1.18, 2.38);
    shape.lineTo(-0.56, 0.22);
    shape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    wingGeo.rotateX(Math.PI / 2);

    const wingMesh = new THREE.Mesh(wingGeo, wingMetalMat);
    if (signZ === -1) wingMesh.scale.z = -1;
    wingMesh.castShadow = true;
    wingGroup.add(wingMesh);

    // 블렌디드 윙렛
    const wletShape = new THREE.Shape();
    wletShape.moveTo(-0.88, 0);
    wletShape.lineTo(-1.14, 0.42);
    wletShape.lineTo(-1.32, 0.42);
    wletShape.lineTo(-1.18, 0);
    wletShape.closePath();

    const wletGeo = new THREE.ExtrudeGeometry(wletShape, {
      depth: 0.022,
      bevelEnabled: false,
    });
    const wlet = new THREE.Mesh(wletGeo, cobaltTailMat);
    wlet.position.set(0, 0, signZ * 2.37);
    wlet.rotation.x = signZ * 0.28;
    wingGroup.add(wlet);

    // 날개 끝 항법등 (좌 빨강, 우 초록)
    const navLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 6),
      new THREE.MeshBasicMaterial({
        color: signZ === -1 ? 0xef4444 : 0x22c55e,
      }),
    );
    navLight.position.set(-1.02, 0.01, signZ * 2.39);
    wingGroup.add(navLight);

    // 날개 하부 터보팬 제트엔진 + 파일론
    const engineGroup = new THREE.Group();
    engineGroup.position.set(0.24, -0.22, signZ * 0.96);

    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.16, 0.06),
      wingMetalMat,
    );
    pylon.position.set(-0.08, 0.14, 0);
    engineGroup.add(pylon);

    const nacelleProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.09, -0.4),
      new THREE.Vector2(0.14, -0.2),
      new THREE.Vector2(0.165, 0.05),
      new THREE.Vector2(0.165, 0.34),
      new THREE.Vector2(0.145, 0.42),
      new THREE.Vector2(0.12, 0.38),
    ];
    const nacelleGeo = new THREE.LatheGeometry(nacelleProfile, 20);
    nacelleGeo.rotateZ(-Math.PI / 2);
    const nacelle = new THREE.Mesh(nacelleGeo, engineCowlMat);
    engineGroup.add(nacelle);

    const intakeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.018, 8, 20),
      chromeMat,
    );
    intakeRing.rotation.y = Math.PI / 2;
    intakeRing.position.x = 0.41;
    engineGroup.add(intakeRing);

    const fanDisk = new THREE.Mesh(
      new THREE.CircleGeometry(0.135, 16),
      darkMetalMat,
    );
    fanDisk.rotation.y = Math.PI / 2;
    fanDisk.position.x = 0.36;
    engineGroup.add(fanDisk);

    const spinner = new THREE.Mesh(
      new THREE.ConeGeometry(0.042, 0.1, 10),
      chromeMat,
    );
    spinner.rotation.z = -Math.PI / 2;
    spinner.position.x = 0.4;
    engineGroup.add(spinner);

    const exhaustCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.24, 12),
      darkMetalMat,
    );
    exhaustCone.rotation.z = Math.PI / 2;
    exhaustCone.position.x = -0.44;
    engineGroup.add(exhaustCone);

    wingGroup.add(engineGroup);

    wingGroup.position.set(0.12, -0.09, 0);
    wingGroup.rotation.x = signZ * -0.078; // 상반각 (+4.5°)
    return wingGroup;
  };

  plane.add(buildMainWing(1));
  plane.add(buildMainWing(-1));

  // 3. 수직 꼬리날개 (코발트 블루 항공사 도장)
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(-1.35, 0.18);
  vTailShape.lineTo(-2.18, 1.18);
  vTailShape.lineTo(-2.52, 1.18);
  vTailShape.lineTo(-2.22, 0.18);
  vTailShape.closePath();

  const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  const vTail = new THREE.Mesh(vTailGeo, cobaltTailMat);
  vTail.position.z = -0.02;
  vTail.castShadow = true;
  plane.add(vTail);

  // 4. 수평 미익
  const hTailShape = new THREE.Shape();
  hTailShape.moveTo(-1.72, 0.08);
  hTailShape.lineTo(-2.25, 0.92);
  hTailShape.lineTo(-2.46, 0.92);
  hTailShape.lineTo(-2.24, 0.08);
  hTailShape.closePath();
  const hTailGeo = new THREE.ExtrudeGeometry(hTailShape, {
    depth: 0.03,
    bevelEnabled: false,
  });
  hTailGeo.rotateX(Math.PI / 2);

  const hTailR = new THREE.Mesh(hTailGeo, wingMetalMat);
  hTailR.position.y = 0.09;
  const hTailL = hTailR.clone();
  hTailL.scale.z = -1;
  plane.add(hTailR, hTailL);

  // 꼬리 상단 백색 점멸 스트로브
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const strobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 8, 6),
    strobeMat,
  );
  strobe.position.set(-2.36, 1.2, 0);
  plane.add(strobe);

  return {
    group: plane,
    fuselageTex,
    strobeMat,
    leftEngineWorldOffset: new THREE.Vector3(-0.22, -0.24, -0.96),
    rightEngineWorldOffset: new THREE.Vector3(-0.22, -0.24, 0.96),
  };
}

/**
 * 실사 PBR 자연 환경 + 현실 산맥 + 실시간 반사 수면 + 현실 민항기 생성 (보트 제거)
 */
export function buildLowPolyEnvironment(
  level: LevelDefinition | undefined,
  gridConfig: GridDimensions,
  themeId: ThemeId,
  hasWebGL: boolean = true,
): LowPolyEnvironmentHandle {
  const palette = ENV_3D_PALETTES[themeId] ?? ENV_3D_PALETTES.craft;
  const root = new THREE.Group();
  root.name = 'RealisticEnvironment';

  const { plateaus, waterY } = extractLandPlateaus(level, gridConfig);
  const worldCenterX = gridConfig.width * 0.5;
  const sunDirection = computeSunDirection(palette);

  const softGlowTex = hasWebGL ? createSoftCircleTexture(true) : null;
  const detailTextures = hasWebGL ? createTerrainDetailTextures() : null;
  const roadTex = hasWebGL ? createAsphaltRoadTexture() : null;

  // 1. 물리 기반 하늘 (+ 실시간 볼류메트릭 구름) 또는 밤하늘 돔
  let skyMesh: Sky | null = null;
  if (!palette.isNight) {
    skyMesh = new Sky();
    configureSkyObject(skyMesh, palette, sunDirection, 420);
    skyMesh.position.set(worldCenterX, 0, 0);
    root.add(skyMesh);
  } else {
    root.add(buildNightSkyDome(worldCenterX, sunDirection, softGlowTex));
  }

  // IBL 환경맵 베이킹용 격리 씬 (scale=40으로 PMREM frustum 내부에 정확히 수납)
  const createEnvScene = (): THREE.Scene => {
    const envScene = new THREE.Scene();
    if (!palette.isNight) {
      const envSky = new Sky();
      configureSkyObject(envSky, palette, sunDirection, 40);
      if (envSky.material.uniforms['showSunDisc']) {
        envSky.material.uniforms['showSunDisc'].value = 0;
      }
      envScene.add(envSky);
    } else {
      envScene.add(buildNightSkyDome(0, sunDirection, null));
    }
    return envScene;
  };

  // 2. 실시간 반사 수면 (Water.js)
  const waterHandle = buildRealisticWater(
    waterY,
    worldCenterX,
    palette,
    sunDirection,
    hasWebGL,
  );
  root.add(waterHandle.mesh);

  // 3. 현실 알프스 산맥 (360° 파노라마)
  root.add(
    buildRealisticMountainRanges(worldCenterX, waterY, palette, detailTextures),
  );

  // 4. 계곡 지형, 아스팔트 도로, 고속도로 금속 가드레일, 침엽수림, 암석
  const roadMat = new THREE.MeshStandardMaterial({
    color: roadTex ? 0xffffff : 0x3b4048,
    map: roadTex,
    roughness: 0.85,
    metalness: 0.05,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.88,
    metalness: 0.04,
  });
  const guardrailSteelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.72,
  });
  const foliageMatA = new THREE.MeshStandardMaterial({
    color: palette.treeConiferA,
    roughness: 0.88,
  });
  const foliageMatB = new THREE.MeshStandardMaterial({
    color: palette.treeConiferB,
    roughness: 0.86,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: palette.treeTrunk,
    roughness: 0.92,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: palette.cliffGranite,
    map: detailTextures?.albedoDetail ?? null,
    bumpMap: detailTextures?.bumpMap ?? null,
    bumpScale: 0.2,
    roughness: 0.88,
  });
  const rockDarkMat = new THREE.MeshStandardMaterial({
    color: palette.cliffDark,
    map: detailTextures?.albedoDetail ?? null,
    bumpMap: detailTextures?.bumpMap ?? null,
    bumpScale: 0.2,
    roughness: 0.9,
  });

  const minAnchorX =
    level && level.anchors.length > 0
      ? Math.min(...level.anchors.map((a) => a.x))
      : 4;
  const maxAnchorX =
    level && level.anchors.length > 0
      ? Math.max(...level.anchors.map((a) => a.x))
      : gridConfig.width - 4;

  plateaus.forEach((p, idx) => {
    const topWorldY = gridConfig.height - p.gridY;
    const width = Math.max(0.8, p.endX - p.startX);
    const centerX = (p.startX + p.endX) * 0.5;

    if (p.isMainBank) {
      const bank = buildRealisticBankMesh(
        p,
        gridConfig,
        waterY,
        palette,
        detailTextures,
      );
      root.add(bank.mesh);

      const roadMinX = p.hasLeftCliff ? p.startX : Math.max(p.startX, -21);
      const roadMaxX = p.hasRightCliff
        ? p.endX
        : Math.min(p.endX, gridConfig.width + 21);
      const roadWidth = Math.max(0.8, roadMaxX - roadMinX);
      const roadCenterX = (roadMinX + roadMaxX) * 0.5;

      // 아스팔트 도로 상판 (UV repeat 설정)
      const clonedRoadMat = roadMat.clone();
      if (clonedRoadMat.map) {
        const clonedTex = clonedRoadMat.map.clone();
        clonedTex.repeat.set(Math.max(1, roadWidth / 3.2), 1);
        clonedTex.needsUpdate = true;
        clonedRoadMat.map = clonedTex;
      }
      const roadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(roadWidth, 0.22, 2.3),
        clonedRoadMat,
      );
      roadMesh.position.set(roadCenterX, topWorldY - 0.01, 0);
      roadMesh.receiveShadow = true;
      roadMesh.castShadow = true;
      root.add(roadMesh);

      // 콘크리트 도로 연석
      for (const zSide of [-1.22, 1.22]) {
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(roadWidth, 0.24, 0.14),
          curbMat,
        );
        curb.position.set(roadCenterX, topWorldY, zSide);
        curb.receiveShadow = true;
        root.add(curb);
      }

      // 현실 고속도로 W-빔 금속 가드레일 (앵커 바깥쪽 진입 도로)
      const guardSegments: Array<[number, number]> = [];
      if (roadMinX < minAnchorX - 0.8) {
        guardSegments.push([roadMinX + 0.5, minAnchorX - 0.65]);
      }
      if (roadMaxX > maxAnchorX + 0.8) {
        guardSegments.push([maxAnchorX + 0.65, roadMaxX - 0.5]);
      }
      for (const [gStart, gEnd] of guardSegments) {
        const gLen = gEnd - gStart;
        if (gLen <= 0.4) continue;
        const gMid = (gStart + gEnd) * 0.5;
        for (const zSide of [-1.25, 1.25]) {
          const railBeam = new THREE.Mesh(
            new THREE.BoxGeometry(gLen, 0.11, 0.05),
            guardrailSteelMat,
          );
          railBeam.position.set(gMid, topWorldY + 0.3, zSide);
          railBeam.castShadow = true;
          root.add(railBeam);

          for (let x = gStart; x <= gEnd; x += 1.9) {
            const post = new THREE.Mesh(
              new THREE.BoxGeometry(0.07, 0.34, 0.07),
              guardrailSteelMat,
            );
            post.position.set(x, topWorldY + 0.18, zSide);
            post.castShadow = true;
            root.add(post);
          }
        }
      }

      // 현실 침엽수림 & 자연 암석 군락 (도로·다리 시야를 가리지 않도록 뒤쪽 배경 언덕에만 간격을 두고 배치)
      const visibleMinX = Math.max(
        p.hasLeftCliff ? p.startX + 2.4 : p.startX + 2.0,
        -13,
      );
      const visibleMaxX = Math.min(
        p.hasRightCliff ? p.endX - 2.4 : p.endX - 2.0,
        gridConfig.width + 13,
      );
      if (visibleMaxX > visibleMinX) {
        const span = visibleMaxX - visibleMinX;
        const propCount = Math.max(6, Math.round(span * 1.1));
        const placedProps: Array<{ x: number; z: number }> = [];

        for (let i = 0; i < propCount; i++) {
          const s = idx * 173 + i * 11 + 5;
          const px = visibleMinX + hash1D(s) * span;
          const pz = -(4.5 + hash1D(s + 2) * 11.5);

          // 다른 나무/바위와 겹치지 않도록 최소 거리(2.4) 보장
          const tooClose = placedProps.some(
            (other) => Math.hypot(other.x - px, other.z - pz) < 2.4,
          );
          if (tooClose) continue;

          const surfaceY = bank.sampleSurfaceY(px, pz);
          if (surfaceY < waterY + 0.65) continue;

          placedProps.push({ x: px, z: pz });

          if (hash1D(s + 3) > 0.34) {
            const tree = createRealisticConifer(
              0.78 + hash1D(s + 5) * 0.68,
              i % 2 === 0 ? foliageMatA : foliageMatB,
              trunkMat,
              s,
            );
            tree.position.set(px, surfaceY - 0.25, pz);
            root.add(tree);
          } else {
            const rock = createRealisticRock(
              0.55 + hash1D(s + 5) * 0.85,
              0.42 + hash1D(s + 6) * 0.48,
              0.55 + hash1D(s + 7) * 0.78,
              i % 2 === 0 ? rockDarkMat : rockMat,
              s,
            );
            rock.position.set(px, surfaceY - 0.05, pz);
            rock.rotation.y = hash1D(s + 8) * Math.PI * 2;
            root.add(rock);
          }
        }
      }
    } else {
      // 중앙 바위섬 (디딤돌)
      root.add(
        buildRealisticSteppingStone(
          p,
          gridConfig,
          waterY,
          palette,
          detailTextures,
        ),
      );
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.22, 2.2),
        roadMat,
      );
      pad.position.set(centerX, topWorldY - 0.01, 0);
      pad.receiveShadow = true;
      root.add(pad);
    }
  });

  // 5. 알프스 산맥 상공을 순항하는 현실 민항기 + 쌍발 엔진 비행운
  const airliner = createRealisticAirliner(palette);
  airliner.group.scale.setScalar(1.35);
  const planeBaseY = gridConfig.height + 4.4;
  airliner.group.position.set(-4, planeBaseY, -19.0);
  // 살짝 기수를 올리고 완만한 선회 뱅크
  airliner.group.rotation.z = 0.03;
  airliner.group.rotation.x = 0.04;
  root.add(airliner.group);

  const contrailMatBase = new THREE.SpriteMaterial({
    map: softGlowTex,
    color: palette.isNight ? 0x94a3b8 : 0xf8fafc,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const contrails: Array<{ sprite: THREE.Sprite; age: number }> = [];
  if (softGlowTex) {
    for (let i = 0; i < 24; i++) {
      const sprite = new THREE.Sprite(contrailMatBase.clone());
      sprite.position.set(
        airliner.group.position.x - 1.5 - Math.floor(i / 2) * 0.9,
        planeBaseY - 0.2,
        -19.0 + (i % 2 === 0 ? -1.3 : 1.3),
      );
      root.add(sprite);
      contrails.push({ sprite, age: (Math.floor(i / 2) / 12) * 2.2 });
    }
  }
  let contrailTimer = 0;
  let contrailCursor = 0;

  const update = (
    elapsedSec: number,
    deltaSec: number,
    cameraPos?: THREE.Vector3,
  ) => {
    waterHandle.update(deltaSec, cameraPos);

    if (skyMesh && skyMesh.material.uniforms['time']) {
      skyMesh.material.uniforms['time'].value = elapsedSec * 12;
    }

    // 현실 민항기 순항
    airliner.group.position.x += deltaSec * 2.6;
    airliner.group.position.y =
      planeBaseY + Math.sin(elapsedSec * 0.45) * 0.18;
    if (airliner.group.position.x > gridConfig.width + 32) {
      airliner.group.position.x = -30;
    }

    // 꼬리 스트로브 점멸
    const strobeOn = Math.sin(elapsedSec * 5.2) > 0.82;
    airliner.strobeMat.color.setHex(strobeOn ? 0xffffff : 0x475569);

    // 쌍발 엔진 비행운 업데이트
    if (contrails.length > 0) {
      contrailTimer += deltaSec;
      if (contrailTimer >= 0.14) {
        contrailTimer = 0;
        const leftPuff = contrails[contrailCursor]!;
        const rightPuff = contrails[contrailCursor + 1]!;
        const px = airliner.group.position.x - 0.6;
        const py = airliner.group.position.y - 0.28;
        const pz = airliner.group.position.z;
        leftPuff.sprite.position.set(px, py, pz - 1.28);
        leftPuff.age = 0;
        rightPuff.sprite.position.set(px, py, pz + 1.28);
        rightPuff.age = 0;
        contrailCursor = (contrailCursor + 2) % contrails.length;
      }

      for (const c of contrails) {
        c.age += deltaSec;
        const t = THREE.MathUtils.clamp(c.age / 2.2, 0, 1);
        const s = 0.65 + t * 2.1;
        c.sprite.scale.set(s, s, 1);
        (c.sprite.material as THREE.SpriteMaterial).opacity =
          (1 - t) * (palette.isNight ? 0.14 : 0.34);
      }
    }
  };

  const dispose = () => {
    softGlowTex?.dispose();
    detailTextures?.albedoDetail.dispose();
    detailTextures?.bumpMap.dispose();
    roadTex?.dispose();
    airliner.fuselageTex?.dispose();
    waterHandle.waterNormals?.dispose();

    root.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Points ||
        obj instanceof THREE.Sprite
      ) {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
        }
        const disposeMat = (m: THREE.Material) => {
          if (m instanceof THREE.MeshStandardMaterial && m.map && m.map !== roadTex && m.map !== detailTextures?.albedoDetail && m.map !== airliner.fuselageTex) {
            m.map.dispose();
          }
          m.dispose();
        };
        if (Array.isArray(obj.material)) {
          obj.material.forEach(disposeMat);
        } else {
          disposeMat(obj.material);
        }
      }
    });
  };

  return {
    group: root,
    waterY,
    sunDirection,
    createEnvScene,
    update,
    dispose,
  };
}
