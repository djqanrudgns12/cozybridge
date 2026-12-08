import * as THREE from 'three';
import type { LevelDefinition, LessonGuideSegment } from '@cozybridge/content';
import { CANVAS_PALETTES, type ThemeId } from '../styles/design-tokens';
import { ENV_3D_PALETTES } from './lowpoly-environment';
import { createSoftCircleTexture } from './lowpoly-geometry';
import { createAsphaltRoadTexture } from './realistic-textures';
import type { MemberData } from './command-history';

export const BRIDGE_HALF_WIDTH = 1.05;
const BEAM_THICKNESS = 0.14;
const DECK_THICKNESS = 0.15;
const DECK_WIDTH = 2.16;
const TMP_WHITE = new THREE.Color(0xffffff);

export interface BridgeVisualBundle {
  group: THREE.Group;
  frontBeam: THREE.Mesh;
  backBeam: THREE.Mesh;
  deckMesh: THREE.Mesh | null;
  crossBrace: THREE.Mesh | null;
  brokenHalfA: THREE.Mesh;
  brokenHalfB: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  deckMaterial: THREE.MeshStandardMaterial;
  isDeckCandidate: boolean;
}

export interface Truck3DHandle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  updateWheelRotation: (deltaDistanceUnits: number) => void;
  updateExhaust: (deltaSec: number, isMoving: boolean) => void;
  dispose: () => void;
}

/**
 * 격자 좌표를 3D 월드 좌표로 변환 (1 cell = 1 unit, Y-up)
 */
export function gridToWorld3D(
  gx: number,
  gy: number,
  gridHeight: number,
): THREE.Vector3 {
  return new THREE.Vector3(gx, gridHeight - gy, 0);
}

/**
 * 세련된 3D 모눈 격자 (원형 스냅 도트 + 은은한 보조선)
 */
export function buildGrid3D(
  width: number,
  height: number,
  themeId: ThemeId,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Grid3D';

  const envPal = ENV_3D_PALETTES[themeId] ?? ENV_3D_PALETTES.craft;

  const minorPositions: number[] = [];
  const majorPositions: number[] = [];

  for (let x = 0; x <= width; x++) {
    const target = x % 5 === 0 || x === width ? majorPositions : minorPositions;
    target.push(x, 0, -0.02, x, height, -0.02);
  }
  for (let y = 0; y <= height; y++) {
    const target = y % 5 === 0 || y === height ? majorPositions : minorPositions;
    target.push(0, y, -0.02, width, y, -0.02);
  }

  const minorGeo = new THREE.BufferGeometry();
  minorGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(minorPositions, 3),
  );
  const minorMat = new THREE.LineBasicMaterial({
    color: envPal.gridLine,
    transparent: true,
    opacity: envPal.isNight ? 0.16 : 0.13,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(minorGeo, minorMat));

  const majorGeo = new THREE.BufferGeometry();
  majorGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(majorPositions, 3),
  );
  const majorMat = new THREE.LineBasicMaterial({
    color: envPal.gridLine,
    transparent: true,
    opacity: envPal.isNight ? 0.3 : 0.24,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(majorGeo, majorMat));

  // 부드러운 원형 스냅 도트 (눈이 편안한 크기와 대비)
  const dotPositions: number[] = [];
  for (let x = 0; x <= width; x++) {
    for (let y = 0; y <= height; y++) {
      dotPositions.push(x, y, -0.01);
    }
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(dotPositions, 3),
  );

  const circleTex = createSoftCircleTexture(false);
  const dotMat = new THREE.PointsMaterial({
    color: envPal.gridDot,
    map: circleTex ?? undefined,
    size: circleTex ? 5.0 : 3.2,
    sizeAttenuation: false,
    transparent: true,
    alphaTest: circleTex ? 0.15 : 0,
    opacity: envPal.isNight ? 0.65 : 0.68,
    depthWrite: false,
  });
  group.add(new THREE.Points(dotGeo, dotMat));

  return group;
}

/**
 * 고디테일 3D 로우폴리 트럭 (물리 치수 60x25px, 바퀴 반지름 10px, cellSize 40px 기준)
 * 트럭 로컬 원점 (0, 0, 0) = 차체(chassis) 중심
 * 바퀴 바닥 y = -(12.5 + 10) / 40 = -0.5625
 */
export function createTruck3DGroup(themeId: ThemeId): Truck3DHandle {
  const pal = CANVAS_PALETTES[themeId] ?? CANVAS_PALETTES.craft;
  const group = new THREE.Group();
  group.name = 'Truck3D';

  const s = 1 / 40;

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.72,
    metalness: 0.25,
  });
  const cargoMat = new THREE.MeshStandardMaterial({
    color: 0xf4f5f7,
    roughness: 0.36,
    metalness: 0.15,
  });
  const cargoRibMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.45,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.35,
    metalness: 0.15,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: pal.truckBody,
    roughness: 0.26,
    metalness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.88,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.08,
    metalness: 0.78,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1c1d21,
    roughness: 0.88,
    metalness: 0.05,
  });

  // 차체 섀시 프레임
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(68 * s, 6.5 * s, 44 * s),
    chassisMat,
  );
  chassis.position.set(1 * s, -8.2 * s, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // 뒤 화물 박스 + 세로 보강 리브 + 초록 띠 + 후미등
  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(42 * s, 32 * s, 49 * s),
    cargoMat,
  );
  cargo.position.set(-12 * s, 10 * s, 0);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  group.add(cargo);

  const cargoRoof = new THREE.Mesh(
    new THREE.BoxGeometry(43 * s, 2.5 * s, 50 * s),
    cargoRibMat,
  );
  cargoRoof.position.set(-12 * s, 26.2 * s, 0);
  group.add(cargoRoof);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(42.6 * s, 5.5 * s, 49.8 * s),
    stripeMat,
  );
  stripe.position.set(-12 * s, 7.5 * s, 0);
  group.add(stripe);

  for (const xRib of [-28 * s, -17 * s, -6 * s, 5 * s]) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(2.2 * s, 31.5 * s, 50.2 * s),
      cargoRibMat,
    );
    rib.position.set(xRib, 10 * s, 0);
    group.add(rib);
  }

  for (const zSide of [-18 * s, 18 * s]) {
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(2 * s, 4 * s, 5 * s),
      taillightMat,
    );
    tail.position.set(-33.2 * s, -6.5 * s, zSide);
    group.add(tail);
  }

  // ExtrudeGeometry 경사진 앞유리 & 보닛 캐빈 실루엣
  const cabShape = new THREE.Shape();
  cabShape.moveTo(11 * s, -5 * s);
  cabShape.lineTo(11 * s, 22 * s);
  cabShape.lineTo(20 * s, 22 * s);
  cabShape.lineTo(26 * s, 10 * s);
  cabShape.lineTo(35.5 * s, 7.5 * s);
  cabShape.lineTo(36 * s, -5 * s);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 45 * s,
    bevelEnabled: true,
    bevelThickness: 1.2 * s,
    bevelSize: 1.2 * s,
    bevelSegments: 1,
  });
  cabGeo.translate(0, 0, -22.5 * s);
  const cabMesh = new THREE.Mesh(cabGeo, cabMat);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  group.add(cabMesh);

  // 앞유리 & 측면 창문
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(9 * s, 9.5 * s, 46.2 * s),
    windowMat,
  );
  windshield.position.set(20.5 * s, 15.2 * s, 0);
  windshield.rotation.z = -0.46;
  group.add(windshield);

  const sideWin = new THREE.Mesh(
    new THREE.BoxGeometry(9.5 * s, 8.5 * s, 47.6 * s),
    windowMat,
  );
  sideWin.position.set(17.5 * s, 15 * s, 0);
  group.add(sideWin);

  // 크롬 앞 범퍼 & 라디에이터 그릴
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(4 * s, 4.5 * s, 48 * s),
    chromeMat,
  );
  frontBumper.position.set(36.5 * s, -4.5 * s, 0);
  group.add(frontBumper);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(1.8 * s, 8 * s, 24 * s),
    chromeMat,
  );
  grille.position.set(36.6 * s, 2 * s, 0);
  group.add(grille);

  // 수직 은색 배기관 2개 (캐빈 뒤편)
  for (const zSide of [-21 * s, 21 * s]) {
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6 * s, 1.8 * s, 24 * s, 8),
      chromeMat,
    );
    stack.position.set(10.2 * s, 16 * s, zSide);
    stack.castShadow = true;
    group.add(stack);
  }

  // 헤드라이트 2개
  for (const zSide of [-16 * s, 16 * s]) {
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(2.2 * s, 3.6 * s, 5.5 * s),
      headlightMat,
    );
    light.position.set(36.6 * s, 2 * s, zSide);
    group.add(light);
  }

  // 4개 바퀴 (중심 y = -12.5 * s, 반지름 10 * s -> 바닥 y = -22.5 * s = -0.5625)
  const wheels: THREE.Object3D[] = [];
  const wheelXPositions = [-21 * s, 21 * s];
  const wheelZPositions = [-24.5 * s, 24.5 * s];

  for (const wx of wheelXPositions) {
    for (const wz of wheelZPositions) {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(wx, -12.5 * s, wz);

      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(10 * s, 10 * s, 7.5 * s, 14),
        tireMat,
      );
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = true;
      wheelPivot.add(tire);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(4.8 * s, 4.8 * s, 8.2 * s, 8),
        chromeMat,
      );
      hub.rotation.x = Math.PI / 2;
      wheelPivot.add(hub);

      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(2.0 * s, 2.0 * s, 8.8 * s, 6),
        chassisMat,
      );
      bolt.rotation.x = Math.PI / 2;
      wheelPivot.add(bolt);

      group.add(wheelPivot);
      wheels.push(wheelPivot);
    }
  }

  // 배기 연기 퍼프 (주행 중에만 표시)
  const smokeGeo = new THREE.DodecahedronGeometry(3.2 * s, 0);
  const exhaustPuffs = Array.from({ length: 6 }, (_, idx) => {
    const m = new THREE.Mesh(
      smokeGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    m.visible = false;
    group.add(m);
    return { mesh: m, phase: idx / 6, side: idx % 2 === 0 ? -21 * s : 21 * s };
  });

  const wheelRadiusUnits = 10 * s;

  const updateWheelRotation = (deltaDistanceUnits: number) => {
    const dAngle = -deltaDistanceUnits / wheelRadiusUnits;
    for (const w of wheels) {
      w.rotation.z += dAngle;
    }
  };

  const updateExhaust = (deltaSec: number, isMoving: boolean) => {
    for (const p of exhaustPuffs) {
      if (!isMoving) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.visible = true;
      p.phase = (p.phase + deltaSec * 1.45) % 1;
      const t = p.phase;
      p.mesh.position.set(
        10.2 * s - t * 24 * s,
        28.5 * s + t * 18 * s,
        p.side,
      );
      p.mesh.scale.setScalar(0.55 + t * 1.35);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.55;
    }
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          if (obj instanceof THREE.Points && obj.material instanceof THREE.PointsMaterial) {
            obj.material.map?.dispose();
          }
          if (obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.map?.dispose();
          }
          obj.material.dispose();
        }
      }
    });
  };

  return { group, wheels, updateWheelRotation, updateExhaust, dispose };
}

/**
 * 고정 지지 핀 (교대 + 브래킷 + 볼트) 3D 메쉬 생성
 */
export function buildAnchors3D(
  level: LevelDefinition | undefined,
  gridHeight: number,
  themeId: ThemeId,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Anchors3D';
  if (!level) return group;

  const pal = CANVAS_PALETTES[themeId] ?? CANVAS_PALETTES.craft;

  const pinMat = new THREE.MeshStandardMaterial({
    color: pal.anchorFill,
    roughness: 0.32,
    metalness: 0.45,
  });
  const bracketMat = new THREE.MeshStandardMaterial({
    color: pal.anchorStroke,
    roughness: 0.45,
    metalness: 0.62,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x8b929a,
    roughness: 0.9,
    metalness: 0.04,
  });

  const boltGeo = new THREE.CylinderGeometry(
    0.16,
    0.16,
    BRIDGE_HALF_WIDTH * 2 + 0.4,
    10,
  );
  boltGeo.rotateX(Math.PI / 2);

  const capGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.14, 12);
  capGeo.rotateX(Math.PI / 2);

  const bracketGeo = new THREE.ConeGeometry(0.36, 0.45, 4);
  const padGeo = new THREE.BoxGeometry(0.62, 0.26, BRIDGE_HALF_WIDTH * 2 + 0.3);

  for (const anchor of level.anchors) {
    const pos = gridToWorld3D(anchor.x, anchor.y, gridHeight);
    const anchorGroup = new THREE.Group();
    anchorGroup.position.copy(pos);

    const pad = new THREE.Mesh(padGeo, concreteMat);
    pad.position.y = -0.34;
    pad.castShadow = true;
    pad.receiveShadow = true;
    anchorGroup.add(pad);

    const bolt = new THREE.Mesh(boltGeo, bracketMat);
    bolt.castShadow = true;
    anchorGroup.add(bolt);

    for (const zSide of [-BRIDGE_HALF_WIDTH - 0.12, BRIDGE_HALF_WIDTH + 0.12]) {
      const cap = new THREE.Mesh(capGeo, pinMat);
      cap.position.z = zSide;
      cap.castShadow = true;
      anchorGroup.add(cap);

      const bracket = new THREE.Mesh(bracketGeo, pinMat);
      bracket.position.set(0, -0.22, zSide * 0.9);
      bracket.rotation.y = Math.PI / 4;
      anchorGroup.add(bracket);
    }

    group.add(anchorGroup);
  }

  return group;
}

/**
 * 우측 도착 체크 깃발 3D 메쉬 생성
 */
export function buildGoalFlag3D(
  level: LevelDefinition | undefined,
  gridWidth: number,
  gridHeight: number,
  themeId: ThemeId,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'GoalFlag3D';
  if (!level || level.anchors.length === 0) return group;

  const pal = CANVAS_PALETTES[themeId] ?? CANVAS_PALETTES.craft;
  const sortedAnchors = [...level.anchors].sort((a, b) => a.x - b.x);
  const rightAnchor = sortedAnchors[sortedAnchors.length - 1];
  if (!rightAnchor) return group;

  const fx = Math.min(gridWidth - 1.2, rightAnchor.x + 2.2);
  const fy = gridHeight - rightAnchor.y + 0.1;

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    flatShading: true,
    roughness: 0.45,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: pal.goalFlag,
    flatShading: true,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.065, 1.55, 8),
    poleMat,
  );
  pole.position.set(fx, fy + 0.78, -1.16);
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), poleMat);
  finial.position.set(fx, fy + 1.56, -1.16);
  group.add(finial);

  const flagShape = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    0, 0.32, 0,
    0.78, 0.06, 0.06,
    0, -0.22, 0,
  ]);
  flagShape.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  flagShape.computeVertexNormals();
  const flagMesh = new THREE.Mesh(flagShape, flagMat);
  flagMesh.position.set(fx, fy + 1.2, -1.16);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  return group;
}

/**
 * Poly Bridge 스타일 3D 다리 부재 생성
 */
export function createMemberVisualBundle(
  member: MemberData,
  gridHeight: number,
  themeId: ThemeId,
): BridgeVisualBundle {
  const envPal = ENV_3D_PALETTES[themeId] ?? ENV_3D_PALETTES.craft;
  const group = new THREE.Group();

  const dx = member.endX - member.startX;
  const dy = member.endY - member.startY;
  const isDeckCandidate =
    Math.abs(dx) >= 0.45 && Math.abs(dy) <= Math.abs(dx) * 0.55;
  const segLen = Math.max(1, Math.hypot(dx, dy));

  const material = new THREE.MeshStandardMaterial({
    color: envPal.memberSteel,
    roughness: 0.38,
    metalness: 0.54,
  });
  const asphaltTex = isDeckCandidate ? createAsphaltRoadTexture() : null;
  if (asphaltTex) {
    asphaltTex.repeat.set(Math.max(1, segLen / 2.2), 1);
  }
  const deckMaterial = new THREE.MeshStandardMaterial({
    color: asphaltTex ? 0xffffff : envPal.memberDeckSteel,
    map: asphaltTex,
    roughness: 0.84,
    metalness: 0.08,
  });

  const unitBeamGeo = new THREE.BoxGeometry(1, BEAM_THICKNESS, BEAM_THICKNESS);
  const frontBeam = new THREE.Mesh(unitBeamGeo, material);
  frontBeam.position.z = BRIDGE_HALF_WIDTH;
  frontBeam.castShadow = true;
  frontBeam.receiveShadow = true;
  group.add(frontBeam);

  const backBeam = new THREE.Mesh(unitBeamGeo, material);
  backBeam.position.z = -BRIDGE_HALF_WIDTH;
  backBeam.castShadow = true;
  backBeam.receiveShadow = true;
  group.add(backBeam);

  let deckMesh: THREE.Mesh | null = null;
  let crossBrace: THREE.Mesh | null = null;

  if (isDeckCandidate) {
    const unitDeckGeo = new THREE.BoxGeometry(1, DECK_THICKNESS, DECK_WIDTH);
    deckMesh = new THREE.Mesh(unitDeckGeo, deckMaterial);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    group.add(deckMesh);
  } else {
    // 트러스 부재 중앙 횡연결 보강재
    const braceGeo = new THREE.BoxGeometry(
      0.08,
      0.08,
      BRIDGE_HALF_WIDTH * 2 - 0.06,
    );
    crossBrace = new THREE.Mesh(braceGeo, material);
    crossBrace.castShadow = true;
    group.add(crossBrace);
  }

  const brokenHalfA = new THREE.Mesh(unitBeamGeo, material);
  brokenHalfA.visible = false;
  group.add(brokenHalfA);

  const brokenHalfB = new THREE.Mesh(unitBeamGeo, material);
  brokenHalfB.visible = false;
  group.add(brokenHalfB);

  const bundle: BridgeVisualBundle = {
    group,
    frontBeam,
    backBeam,
    deckMesh,
    crossBrace,
    brokenHalfA,
    brokenHalfB,
    material,
    deckMaterial,
    isDeckCandidate,
  };

  updateMemberVisualTransform(
    bundle,
    member.startX,
    gridHeight - member.startY,
    member.endX,
    gridHeight - member.endY,
    null,
    false,
    themeId,
  );

  return bundle;
}

/**
 * 3D 월드 좌표로 부재 트랜스폼 및 하중 색상 갱신 (프레임당 할당 0)
 */
export function updateMemberVisualTransform(
  bundle: BridgeVisualBundle,
  wx1: number,
  wy1: number,
  wx2: number,
  wy2: number,
  stress: number | null,
  isBroken: boolean,
  themeId: ThemeId,
) {
  const pal = CANVAS_PALETTES[themeId] ?? CANVAS_PALETTES.craft;
  const envPal = ENV_3D_PALETTES[themeId] ?? ENV_3D_PALETTES.craft;

  const dx = wx2 - wx1;
  const dy = wy2 - wy1;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const midX = (wx1 + wx2) * 0.5;
  const midY = (wy1 + wy2) * 0.5;

  if (isBroken) {
    bundle.frontBeam.visible = false;
    bundle.backBeam.visible = false;
    if (bundle.deckMesh) bundle.deckMesh.visible = false;
    if (bundle.crossBrace) bundle.crossBrace.visible = false;

    bundle.material.color.setHex(pal.stressDanger);
    bundle.brokenHalfA.visible = true;
    bundle.brokenHalfB.visible = true;

    const halfLen = Math.max(0.2, length * 0.4);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    bundle.brokenHalfA.position.set(
      wx1 + cos * (halfLen * 0.5),
      wy1 + sin * (halfLen * 0.5) - 0.14,
      BRIDGE_HALF_WIDTH * 0.5,
    );
    bundle.brokenHalfA.rotation.z = angle - 0.24;
    bundle.brokenHalfA.scale.set(halfLen, 1, 1);

    bundle.brokenHalfB.position.set(
      wx2 - cos * (halfLen * 0.5),
      wy2 - sin * (halfLen * 0.5) - 0.14,
      -BRIDGE_HALF_WIDTH * 0.5,
    );
    bundle.brokenHalfB.rotation.z = angle + 0.24;
    bundle.brokenHalfB.scale.set(halfLen, 1, 1);
    return;
  }

  bundle.brokenHalfA.visible = false;
  bundle.brokenHalfB.visible = false;
  bundle.frontBeam.visible = true;
  bundle.backBeam.visible = true;
  if (bundle.deckMesh) bundle.deckMesh.visible = true;
  if (bundle.crossBrace) bundle.crossBrace.visible = true;

  let shakeX = 0;
  let shakeY = 0;

  if (stress === null) {
    bundle.material.color.setHex(envPal.memberSteel);
    bundle.deckMaterial.color.setHex(
      bundle.deckMaterial.map ? 0xffffff : envPal.memberDeckSteel,
    );
  } else {
    let stressHex: number;
    if (stress >= 0.72) {
      stressHex = pal.stressDanger;
    } else if (stress >= 0.38) {
      stressHex = pal.stressWarn;
    } else {
      stressHex = pal.stressSafe;
    }
    bundle.material.color.setHex(stressHex);
    bundle.deckMaterial.color.setHex(stressHex).lerp(TMP_WHITE, 0.25);

    if (stress >= 0.65) {
      const amp = Math.min((stress - 0.5) * 0.08, 0.05);
      shakeX = (Math.random() - 0.5) * amp;
      shakeY = (Math.random() - 0.5) * amp;
    }
  }

  const safeLen = Math.max(0.05, length);
  for (const beam of [bundle.frontBeam, bundle.backBeam]) {
    beam.position.x = midX + shakeX;
    beam.position.y = midY + shakeY;
    beam.rotation.z = angle;
    beam.scale.set(safeLen, 1, 1);
  }

  if (bundle.deckMesh) {
    bundle.deckMesh.position.set(midX + shakeX, midY + shakeY, 0);
    bundle.deckMesh.rotation.z = angle;
    bundle.deckMesh.scale.set(safeLen, 1, 1);
  }

  if (bundle.crossBrace) {
    bundle.crossBrace.position.set(midX + shakeX, midY + shakeY, 0);
    bundle.crossBrace.rotation.z = angle;
  }
}

/**
 * 수업 모드 점선 가이드 3D 생성
 */
export function rebuildLessonGuides3D(
  group: THREE.Group,
  guides: readonly LessonGuideSegment[],
  members: readonly MemberData[],
  levelId: string | undefined,
  gridHeight: number,
  themeId: ThemeId,
) {
  disposeGroupChildren(group);
  if (guides.length === 0) return;

  const pal = CANVAS_PALETTES[themeId] ?? CANVAS_PALETTES.craft;

  const hasMember = (sx: number, sy: number, ex: number, ey: number) =>
    members.some(
      (m) =>
        (m.startX === sx && m.startY === sy && m.endX === ex && m.endY === ey) ||
        (m.startX === ex && m.startY === ey && m.endX === sx && m.endY === sy),
    );

  for (const seg of guides) {
    const exists = hasMember(seg.startX, seg.startY, seg.endX, seg.endY);
    const isLesson5AltDone =
      levelId === 'lesson-005' &&
      seg.action === 'add' &&
      hasMember(11, 8, 8, 10);

    const p1 = gridToWorld3D(seg.startX, seg.startY, gridHeight);
    const p2 = gridToWorld3D(seg.endX, seg.endY, gridHeight);
    p1.z = 0.05;
    p2.z = 0.05;

    if (seg.action === 'add' && !exists && !isLesson5AltDone) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const lineMat = new THREE.LineDashedMaterial({
        color: pal.memberPreview,
        dashSize: 0.28,
        gapSize: 0.16,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.computeLineDistances();
      group.add(line);

      const ringGeo = new THREE.RingGeometry(0.18, 0.27, 20);
      const ringMat = new THREE.MeshBasicMaterial({
        color: pal.memberPreview,
        side: THREE.DoubleSide,
      });
      const r1 = new THREE.Mesh(ringGeo, ringMat);
      r1.position.copy(p1);
      const r2 = new THREE.Mesh(ringGeo, ringMat);
      r2.position.copy(p2);
      group.add(r1, r2);
    } else if (seg.action === 'erase' && exists) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const lineMat = new THREE.LineDashedMaterial({
        color: pal.memberInvalid,
        dashSize: 0.24,
        gapSize: 0.14,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.computeLineDistances();
      group.add(line);

      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      const badge = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 10, 8),
        new THREE.MeshBasicMaterial({ color: pal.memberInvalid }),
      );
      badge.position.copy(mid);
      group.add(badge);
    }
  }
}

export function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Line ||
        obj instanceof THREE.LineSegments ||
        obj instanceof THREE.Points
      ) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          if (obj instanceof THREE.Points && obj.material instanceof THREE.PointsMaterial) {
            obj.material.map?.dispose();
          }
          if (obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.map?.dispose();
          }
          obj.material.dispose();
        }
      }
    });
  }
}
