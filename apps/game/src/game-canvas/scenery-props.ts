import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import {
  createSmoothHeightmapGeometry,
  createSoftCircleTexture,
  fbm2D,
  hash1D,
  hash2D,
  ridgedFbm2D,
} from './lowpoly-geometry';
import {
  createAsphaltRoadTexture,
  createBuildingFacadeTexture,
  createCloudBillboardTexture,
  createIceSurfaceTexture,
  createRoadSurfaceTextures,
  createRoofTileTexture,
  createTerrainDetailTextures,
  createWaterNormalTexture,
  createWaterfallTexture,
  type ProceduralRoadSurfaceKind,
} from './realistic-textures';
import type {
  BackdropType,
  FloorType,
  GuardStyle,
  PropStyle,
  RoadStyle,
  SceneryPalette,
  SceneryPreset,
} from './scenery-presets';

export type ThemedPalette = SceneryPalette & { isNight: boolean };

export interface SceneryGridBounds {
  width: number;
  height: number;
  minAnchorX: number;
  maxAnchorX: number;
}

export interface SceneryPlateau {
  startX: number;
  endX: number;
  gridY: number;
  isMainBank: boolean;
  isSteppingStone: boolean;
  hasLeftCliff: boolean;
  hasRightCliff: boolean;
}

export interface SceneryUpdater {
  update: (elapsedSec: number, deltaSec: number, cameraPos?: THREE.Vector3) => void;
  disposeExtra?: () => void;
}

function makeMat(
  color: number,
  options: {
    roughness?: number;
    metalness?: number;
    envMapIntensity?: number;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    map?: THREE.Texture | null;
    bumpMap?: THREE.Texture | null;
    bumpScale?: number;
    side?: THREE.Side;
    depthWrite?: boolean;
  } = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.9,
    metalness: options.metalness ?? 0.02,
    envMapIntensity: options.envMapIntensity ?? 0.24,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    map: options.map ?? null,
    bumpMap: options.bumpMap ?? null,
    bumpScale: options.bumpScale ?? 0.22,
    side: options.side ?? THREE.FrontSide,
    depthWrite: options.depthWrite ?? true,
  });
}

function createWindowMat(isNight: boolean, warm = true): THREE.MeshStandardMaterial {
  if (isNight) {
    return makeMat(warm ? 0xfde68a : 0xbae6fd, {
      emissive: warm ? 0xfbbf24 : 0x7dd3fc,
      emissiveIntensity: 0.72,
      roughness: 0.38,
      envMapIntensity: 0.12,
    });
  }
  return makeMat(warm ? 0x3f546b : 0x334b63, {
    roughness: 0.28,
    metalness: 0.28,
    envMapIntensity: 0.35,
  });
}

/**
 * 실제 바퀴·유리·헤드라이트·경사진 보닛을 갖춘 차량 3D 메쉬
 */
function createRealisticCar(
  paintColor: number,
  isNight: boolean,
): { group: THREE.Group; wheels: THREE.Mesh[] } {
  const car = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const bodyMat = makeMat(paintColor, { roughness: 0.38, metalness: 0.25, envMapIntensity: 0.32 });
  const glassMat = makeMat(isNight ? 0xfde68a : 0x1e293b, {
    roughness: 0.15,
    metalness: 0.55,
    emissive: isNight ? 0xf59e0b : 0x000000,
    emissiveIntensity: isNight ? 0.25 : 0,
  });
  const tireMat = makeMat(0x1b1e23, { roughness: 0.9 });
  const rimMat = makeMat(0xcbd5e1, { roughness: 0.3, metalness: 0.7 });
  const headMat = makeMat(0xfef08a, {
    emissive: 0xfde047,
    emissiveIntensity: isNight ? 1.1 : 0.45,
  });
  const tailMat = makeMat(0xef4444, {
    emissive: 0xdc2626,
    emissiveIntensity: 0.6,
  });

  // 섀시 & 유선형 차체
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 1.92), makeMat(0x272a30, { roughness: 0.85 }));
  chassis.position.y = 0.22;
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.34, 1.98), bodyMat);
  lowerBody.position.y = 0.42;
  lowerBody.castShadow = true;

  // 경사진 캐빈
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-0.56, 0);
  cabinShape.lineTo(0.42, 0);
  cabinShape.lineTo(0.24, 0.34);
  cabinShape.lineTo(-0.42, 0.34);
  cabinShape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 0.86,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  cabinGeo.rotateY(Math.PI / 2);
  cabinGeo.translate(-0.43, 0.56, 0);
  const cabin = new THREE.Mesh(cabinGeo, bodyMat);
  cabin.castShadow = true;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.26, 0.96), glassMat);
  windshield.position.set(0, 0.71, -0.06);
  windshield.rotation.x = 0.12;

  car.add(chassis, lowerBody, cabin, windshield);

  // 헤드라이트 / 테일라이트
  for (const xSide of [-0.34, 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), headMat);
    hl.position.set(xSide, 0.42, 0.99);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), tailMat);
    tl.position.set(xSide, 0.44, -0.99);
    car.add(hl, tl);
  }

  // 4개 바퀴 + 은색 휠 허브
  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.15, 8);
  rimGeo.rotateZ(Math.PI / 2);

  for (const xSide of [-0.51, 0.51]) {
    for (const zAxle of [-0.62, 0.62]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(xSide, 0.18, zAxle);
      wheel.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheel.add(rim);
      car.add(wheel);
      wheels.push(wheel);
    }
  }

  return { group: car, wheels };
}

/**
 * 현실 어선 / 페리 선박 3D 메쉬 (유선형 선체 + 브릿지 창문 + 마스트 + 항해등)
 */
function createRealisticBoat(hullColor: number, isNight: boolean): THREE.Group {
  const g = new THREE.Group();

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.1, 0);
  hullShape.lineTo(0.85, 0);
  hullShape.lineTo(1.25, 0.42);
  hullShape.lineTo(-1.02, 0.38);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  hullGeo.translate(0, 0, -0.36);
  const hull = new THREE.Mesh(hullGeo, makeMat(hullColor, { roughness: 0.7 }));
  hull.castShadow = true;

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.08, 0.76),
    makeMat(0x8a6d4b, { roughness: 0.85 }),
  );
  deck.position.set(0.02, 0.4, 0);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.56, 0.58),
    makeMat(0xf1f5f9, { roughness: 0.62 }),
  );
  cabin.position.set(-0.22, 0.68, 0);
  cabin.castShadow = true;

  const bridgeWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.2, 0.6),
    createWindowMat(isNight, true),
  );
  bridgeWin.position.set(-0.18, 0.78, 0);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.045, 0.95, 6),
    makeMat(0x475569, { roughness: 0.5, metalness: 0.5 }),
  );
  mast.position.set(-0.32, 1.32, 0);

  const navGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 6, 6),
    makeMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: isNight ? 1.1 : 0.4 }),
  );
  navGlow.position.set(-0.32, 1.8, 0);

  // 잔잔한 물결 자국
  const wake = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.15, 18, 1, -0.4, 0.8),
    makeMat(0xe2eef8, { transparent: true, opacity: 0.25, side: THREE.DoubleSide }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-1.15, 0.03, 0);

  g.add(hull, deck, cabin, bridgeWin, mast, navGlow, wake);
  return g;
}

/**
 * 계곡/운하/호수/항구/하부차도/철도/마른협곡/구름바다/빙판/폭포 바닥 생성
 */
export function buildValleyFloor(
  floorType: FloorType,
  waterY: number,
  worldCenterX: number,
  grid: SceneryGridBounds,
  palette: ThemedPalette,
  accentBuildingColor: number,
  sunDirection: THREE.Vector3,
  hasWebGL: boolean,
): { group: THREE.Group; updater: SceneryUpdater } {
  const group = new THREE.Group();
  group.name = `Floor_${floorType}`;
  const disposableTextures: THREE.Texture[] = [];

  if (floorType === 'dry_road') {
    const roadBaseY = waterY - 0.15;
    const terrainTex = hasWebGL ? createTerrainDetailTextures() : null;
    if (terrainTex) {
      disposableTextures.push(terrainTex.albedoDetail, terrainTex.bumpMap);
    }

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 260),
      makeMat(palette.grassDeep, {
        map: terrainTex?.albedoDetail ?? null,
        bumpMap: terrainTex?.bumpMap ?? null,
        roughness: 0.95,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(worldCenterX, roadBaseY - 0.18, 0);
    ground.receiveShadow = true;
    group.add(ground);

    // 4차선 하부 도시 차도
    const roadTex = hasWebGL ? createAsphaltRoadTexture() : null;
    if (roadTex) {
      roadTex.repeat.set(16, 1);
      disposableTextures.push(roadTex);
    }
    const lowerRoad = new THREE.Mesh(
      new THREE.BoxGeometry(110, 0.18, 4.8),
      makeMat(roadTex ? 0xe4e8ed : 0x3b4048, {
        map: roadTex,
        roughness: 0.88,
        envMapIntensity: 0.2,
      }),
    );
    lowerRoad.rotation.y = Math.PI / 2;
    lowerRoad.position.set(worldCenterX, roadBaseY, 0);
    lowerRoad.receiveShadow = true;
    group.add(lowerRoad);

    const concreteTex = hasWebGL ? createRoadSurfaceTextures('concrete', palette.roadCurb) : null;
    if (concreteTex) {
      concreteTex.map.repeat.set(18, 1);
      disposableTextures.push(concreteTex.map, concreteTex.bumpMap);
    }
    const sidewalkMat = makeMat(concreteTex ? 0xffffff : palette.roadCurb, {
      map: concreteTex?.map ?? null,
      bumpMap: concreteTex?.bumpMap ?? null,
      roughness: 0.9,
    });
    for (const xSide of [-2.95, 2.95]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.24, 110), sidewalkMat);
      walk.position.set(worldCenterX + xSide, roadBaseY + 0.04, 0);
      walk.receiveShadow = true;
      group.add(walk);
    }

    // 실제 바퀴를 가진 차량 3대 주행
    const cars: Array<{
      group: THREE.Group;
      wheels: THREE.Mesh[];
      dir: 1 | -1;
      speed: number;
    }> = [];
    const carColors = [0xb54b38, 0x3b6e8c, 0xc7953c];
    for (let i = 0; i < 3; i++) {
      const carObj = createRealisticCar(carColors[i]!, palette.isNight);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneX = worldCenterX + (dir === 1 ? -1.15 : 1.15);
      carObj.group.position.set(laneX, roadBaseY + 0.09, -32 + i * 24);
      if (dir === -1) carObj.group.rotation.y = Math.PI;
      group.add(carObj.group);
      cars.push({ ...carObj, dir, speed: 4.4 + i * 0.8 });
    }

    return {
      group,
      updater: {
        update: (_elapsed, deltaSec) => {
          for (const c of cars) {
            const dz = c.dir * c.speed * deltaSec;
            c.group.position.z += dz;
            for (const w of c.wheels) w.rotation.x += c.speed * deltaSec * 5.2;
            if (c.dir === 1 && c.group.position.z > 38) c.group.position.z = -38;
            if (c.dir === -1 && c.group.position.z < -38) c.group.position.z = 38;
          }
        },
        disposeExtra: () => disposableTextures.forEach((t) => t.dispose()),
      },
    };
  }

  if (floorType === 'dry_railway') {
    const railBaseY = waterY - 0.1;
    const terrainTex = hasWebGL ? createTerrainDetailTextures() : null;
    if (terrainTex) disposableTextures.push(terrainTex.albedoDetail, terrainTex.bumpMap);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 260),
      makeMat(palette.grassDeep, {
        map: terrainTex?.albedoDetail ?? null,
        bumpMap: terrainTex?.bumpMap ?? null,
        roughness: 0.95,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(worldCenterX, railBaseY - 0.18, 0);
    ground.receiveShadow = true;
    group.add(ground);

    // 자갈 도상 + 범프
    const ballast = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.24, 120),
      makeMat(palette.shoreColor, {
        map: terrainTex?.albedoDetail ?? null,
        bumpMap: terrainTex?.bumpMap ?? null,
        bumpScale: 0.35,
        roughness: 0.95,
      }),
    );
    ballast.position.set(worldCenterX, railBaseY, 0);
    ballast.receiveShadow = true;
    group.add(ballast);

    const tieMat = makeMat(0x4a3b2e, { roughness: 0.92 });
    const railMat = makeMat(0x64748b, { roughness: 0.4, metalness: 0.7 });
    for (const trackOffset of [-1.25, 1.25]) {
      for (let z = -34; z <= 34; z += 1.2) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.24), tieMat);
        tie.position.set(worldCenterX + trackOffset, railBaseY + 0.14, z);
        group.add(tie);
      }
      for (const railSide of [-0.52, 0.52]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 100), railMat);
        rail.position.set(worldCenterX + trackOffset + railSide, railBaseY + 0.2, 0);
        group.add(rail);
      }
    }

    // 전철주 아치 & 가공전차선(Catenary Wire)
    const poleMat = makeMat(0x525861, { roughness: 0.55, metalness: 0.45 });
    for (let z = -28; z <= 28; z += 14) {
      for (const xSide of [-2.75, 2.75]) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.14), poleMat);
        pole.position.set(worldCenterX + xSide, railBaseY + 1.45, z);
        group.add(pole);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.12, 0.12), poleMat);
      cross.position.set(worldCenterX, railBaseY + 2.8, z);
      group.add(cross);
    }
    for (const trackOffset of [-1.25, 1.25]) {
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 96, 5),
        poleMat,
      );
      wire.rotation.x = Math.PI / 2;
      wire.position.set(worldCenterX + trackOffset, railBaseY + 2.48, 0);
      group.add(wire);
    }

    // 현실 유선형 전동차 (보그 대차 + 바퀴 + 경사 선두부 + 판토그래프 + 승객 창문)
    const train = new THREE.Group();
    const trainBodyMat = makeMat(0xe6ebf0, { roughness: 0.4, metalness: 0.12, envMapIntensity: 0.28 });
    const trainRoofMat = makeMat(0x94a3b8, { roughness: 0.55, metalness: 0.3 });
    const trainStripeMat = makeMat(accentBuildingColor, { roughness: 0.45 });
    const winMat = createWindowMat(palette.isNight, true);
    const bogieMat = makeMat(0x1f2937, { roughness: 0.8 });

    for (let c = 0; c < 3; c++) {
      const car = new THREE.Group();
      car.position.z = (c - 1) * 5.2;

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.12, 4.7), trainBodyMat);
      body.position.y = 0.86;
      body.castShadow = true;

      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 4.7, 10, 1, false, 0, Math.PI), trainRoofMat);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.y = Math.PI / 2;
      roof.scale.set(1, 0.24, 1);
      roof.position.y = 1.42;

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.41, 0.2, 4.72), trainStripeMat);
      stripe.position.y = 0.6;

      // 개별 창문 열
      for (let w = -1.8; w <= 1.8; w += 0.72) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 0.48), winMat);
        win.position.set(0, 0.98, w);
        car.add(win);
      }

      // 하부 대차 & 바퀴
      for (const bz of [-1.5, 1.5]) {
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.9), bogieMat);
        bogie.position.set(0, 0.22, bz);
        car.add(bogie);
      }

      // 선두부(+Z) 경사진 코 & 전조등
      if (c === 2) {
        const nose = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.95, 0.65), trainBodyMat);
        nose.position.set(0, 0.78, 2.45);
        nose.rotation.x = 0.28;
        const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 0.22), winMat);
        cabGlass.position.set(0, 1.02, 2.58);
        cabGlass.rotation.x = 0.28;
        const headLight = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.14, 0.1),
          makeMat(0xfef08a, { emissive: 0xfde047, emissiveIntensity: 0.9 }),
        );
        headLight.position.set(0, 0.56, 2.74);
        car.add(nose, cabGlass, headLight);
      }

      // 중앙 차량 판토그래프
      if (c === 1) {
        const panto = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.6), poleMat);
        panto.position.set(0, 1.78, 0);
        car.add(panto);
      }

      car.add(body, roof, stripe);
      train.add(car);
    }
    train.position.set(worldCenterX - 1.25, railBaseY + 0.24, -26);
    group.add(train);

    return {
      group,
      updater: {
        update: (_elapsed, deltaSec) => {
          train.position.z += deltaSec * 5.2;
          if (train.position.z > 42) train.position.z = -42;
        },
        disposeExtra: () => disposableTextures.forEach((t) => t.dispose()),
      },
    };
  }

  if (floorType === 'dry_canyon') {
    const floorY = waterY - 0.1;
    const terrainTex = hasWebGL ? createTerrainDetailTextures() : null;
    if (terrainTex) disposableTextures.push(terrainTex.albedoDetail, terrainTex.bumpMap);

    const sandGeo = new THREE.PlaneGeometry(340, 260, 44, 34);
    sandGeo.rotateX(-Math.PI / 2);
    const pos = sandGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) + worldCenterX;
      const vz = pos.getZ(i);
      const dune = (fbm2D(vx * 0.08 + 2.1, vz * 0.08 - 1.4, 3) - 0.5) * 0.65;
      pos.setY(i, dune);
    }
    sandGeo.computeVertexNormals();
    const sandMesh = new THREE.Mesh(
      sandGeo,
      makeMat(palette.shoreColor, {
        map: terrainTex?.albedoDetail ?? null,
        bumpMap: terrainTex?.bumpMap ?? null,
        bumpScale: 0.35,
        roughness: 0.96,
        envMapIntensity: 0.18,
      }),
    );
    sandMesh.position.set(worldCenterX, floorY, 0);
    sandMesh.receiveShadow = true;
    group.add(sandMesh);

    const rockMat = makeMat(palette.cliffMain, {
      map: terrainTex?.albedoDetail ?? null,
      bumpMap: terrainTex?.bumpMap ?? null,
      roughness: 0.94,
    });
    const cactusMat = makeMat(0x4e7a4b, { roughness: 0.88 });
    for (let i = 0; i < 14; i++) {
      const rx = worldCenterX + (hash1D(i * 13 + 1) - 0.5) * 14;
      const rz = (hash1D(i * 19 + 3) - 0.5) * 34;
      if (Math.abs(rz) < 1.8) continue;

      const boulderGeo = new THREE.IcosahedronGeometry(0.45 + hash1D(i * 7) * 0.45, 1);
      const bPos = boulderGeo.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < bPos.count; v++) {
        const f = 0.78 + hash2D(v * 3.1 + i, bPos.getY(v) * 5) * 0.42;
        bPos.setXYZ(v, bPos.getX(v) * f, bPos.getY(v) * f * 0.7, bPos.getZ(v) * f);
      }
      boulderGeo.computeVertexNormals();
      const boulder = new THREE.Mesh(boulderGeo, rockMat);
      boulder.position.set(rx, floorY + 0.12, rz);
      boulder.castShadow = true;
      group.add(boulder);

      if (i % 3 === 0) {
        const cactus = createSaguaroCactus(cactusMat, 0.9 + hash1D(i * 5) * 0.45);
        cactus.position.set(rx + 0.9, floorY, rz + 0.5);
        group.add(cactus);
      }
    }

    return {
      group,
      updater: {
        update: () => {},
        disposeExtra: () => disposableTextures.forEach((t) => t.dispose()),
      },
    };
  }

  if (floorType === 'cloud_sea') {
    const cloudBaseY = waterY - 0.5;
    const lowerAbyss = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 280),
      makeMat(palette.backdropSecondary, { roughness: 0.95, envMapIntensity: 0.1 }),
    );
    lowerAbyss.rotation.x = -Math.PI / 2;
    lowerAbyss.position.set(worldCenterX, cloudBaseY - 3.6, 0);
    group.add(lowerAbyss);

    // 부드러운 빌보드 텍스처 운해 (딱딱한 구체 제거)
    const cloudTex = hasWebGL ? createCloudBillboardTexture() : null;
    if (cloudTex) disposableTextures.push(cloudTex);
    const cloudSprites: Array<{ sprite: THREE.Sprite; baseX: number; speed: number; phase: number }> = [];

    for (let i = 0; i < 28; i++) {
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: i % 2 === 0 ? palette.waterColor : palette.cloudColor,
        transparent: true,
        opacity: cloudTex ? 0.82 : 0.45,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const bx = worldCenterX + (hash1D(i * 17 + 2) - 0.5) * 76;
      const bz = (hash1D(i * 23 + 7) - 0.5) * 60;
      const wScale = 12 + hash1D(i * 11) * 14;
      sp.position.set(bx, cloudBaseY + (i % 3) * 0.55, bz);
      sp.scale.set(wScale, wScale * 0.42, 1);
      group.add(sp);
      cloudSprites.push({ sprite: sp, baseX: bx, speed: 0.18 + (i % 4) * 0.05, phase: i * 0.8 });
    }

    return {
      group,
      updater: {
        update: (elapsedSec) => {
          for (const c of cloudSprites) {
            c.sprite.position.x = c.baseX + Math.sin(elapsedSec * c.speed + c.phase) * 3.5;
          }
        },
        disposeExtra: () => disposableTextures.forEach((t) => t.dispose()),
      },
    };
  }

  if (floorType === 'frozen_river') {
    const iceTex = hasWebGL ? createIceSurfaceTexture(palette.waterColor) : null;
    if (iceTex) disposableTextures.push(iceTex);

    const ice = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 260),
      makeMat(iceTex ? 0xffffff : palette.waterColor, {
        map: iceTex,
        roughness: 0.58,
        metalness: 0.06,
        envMapIntensity: 0.25,
      }),
    );
    ice.rotation.x = -Math.PI / 2;
    ice.position.set(worldCenterX, waterY, 0);
    ice.receiveShadow = true;
    group.add(ice);

    const snowMat = makeMat(palette.grassTop, { roughness: 0.94, envMapIntensity: 0.2 });
    for (let i = 0; i < 8; i++) {
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 0.14, 12), snowMat);
      patch.position.set(
        worldCenterX + (hash1D(i * 7 + 3) - 0.5) * 14,
        waterY + 0.02,
        (hash1D(i * 11 + 5) - 0.5) * 24,
      );
      group.add(patch);
    }
    return {
      group,
      updater: {
        update: () => {},
        disposeExtra: () => disposableTextures.forEach((t) => t.dispose()),
      },
    };
  }

  // 기본 수면 계열 (brook / river / canal / lake / harbor / waterfall)
  const waterSizeW = floorType === 'harbor' ? 380 : floorType === 'lake' ? 280 : 220;
  const waterSizeH = floorType === 'harbor' ? 340 : 220;
  const geo = new THREE.PlaneGeometry(waterSizeW, waterSizeH);
  const waterNormals = hasWebGL ? createWaterNormalTexture() : null;
  if (waterNormals) disposableTextures.push(waterNormals);

  let waterUpdate: (deltaSec: number, cameraPos?: THREE.Vector3) => void = () => {};

  if (hasWebGL && waterNormals) {
    const water = new Water(geo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals,
      sunDirection: sunDirection.clone(),
      sunColor: palette.waterSunColor,
      waterColor: palette.waterColor,
      distortionScale: floorType === 'brook' || floorType === 'canal' ? 0.9 : 1.45,
      fog: true,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.set(worldCenterX, waterY, 0);
    if (water.material.uniforms['size']) {
      water.material.uniforms['size'].value =
        floorType === 'brook' || floorType === 'canal' ? 6.5 : 5.0;
    }
    group.add(water);

    waterUpdate = (deltaSec, cameraPos) => {
      if (water.material.uniforms['time']) {
        water.material.uniforms['time'].value += deltaSec * 0.42;
      }
      if (cameraPos && water.material.uniforms['eye']) {
        (water.material.uniforms['eye'].value as THREE.Vector3).copy(cameraPos);
      }
    };
  } else {
    const mesh = new THREE.Mesh(geo, makeMat(palette.waterColor, { roughness: 0.25, metalness: 0.2 }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(worldCenterX, waterY, 0);
    group.add(mesh);
  }

  // 2단 폭포 리본 + 스크롤링 포말 텍스처 + 물안개
  const mistSprites: Array<{ sprite: THREE.Sprite; phase: number; baseY: number }> = [];
  let waterfallTex: THREE.CanvasTexture | null = null;
  if (floorType === 'waterfall') {
    const terrainTex = hasWebGL ? createTerrainDetailTextures() : null;
    if (terrainTex) disposableTextures.push(terrainTex.albedoDetail, terrainTex.bumpMap);
    waterfallTex = hasWebGL ? createWaterfallTexture() : null;
    if (waterfallTex) disposableTextures.push(waterfallTex);

    const rockMat = makeMat(palette.cliffDark, {
      map: terrainTex?.albedoDetail ?? null,
      bumpMap: terrainTex?.bumpMap ?? null,
      roughness: 0.85,
    });
    const fallMat = makeMat(0xeef6fc, {
      map: waterfallTex,
      roughness: 0.22,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });

    for (const step of [
      { x: worldCenterX - 3.5, y: waterY + 3.2, z: -13.5, h: 4.5, w: 3.6 },
      { x: worldCenterX + 1.2, y: waterY + 1.6, z: -10.5, h: 3.3, w: 3.0 },
    ]) {
      const cliff = new THREE.Mesh(
        new THREE.BoxGeometry(step.w + 4.2, step.h + 1.6, 4.2),
        rockMat,
      );
      cliff.position.set(step.x, step.y - step.h * 0.35, step.z - 1.7);
      cliff.castShadow = true;
      cliff.receiveShadow = true;
      group.add(cliff);

      const stream = new THREE.Mesh(new THREE.PlaneGeometry(step.w, step.h), fallMat);
      stream.position.set(step.x, step.y - step.h * 0.22, step.z + 0.48);
      stream.rotation.x = -0.14;
      group.add(stream);

      const splash = new THREE.Mesh(
        new THREE.RingGeometry(0.4, step.w * 0.65, 16),
        makeMat(0xdbeafe, { transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
      );
      splash.rotation.x = -Math.PI / 2;
      splash.position.set(step.x, waterY + 0.04, step.z + 0.85);
      group.add(splash);
    }

    const softTex = hasWebGL ? createSoftCircleTexture(true) : null;
    if (softTex) {
      disposableTextures.push(softTex);
      for (let i = 0; i < 8; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: softTex,
            color: 0xe2eef8,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
          }),
        );
        const bx = worldCenterX - 3 + (hash1D(i * 9) - 0.5) * 8;
        const by = waterY + 0.5 + hash1D(i * 5) * 0.8;
        sp.position.set(bx, by, -10.2 + hash1D(i * 3) * 2.5);
        sp.scale.set(2.8, 1.8, 1);
        group.add(sp);
        mistSprites.push({ sprite: sp, phase: i * 0.9, baseY: by });
      }
    }
  }

  // 운하(canal)일 경우 석축 호안 벽 + 질감
  if (floorType === 'canal') {
    const terrainTex = hasWebGL ? createTerrainDetailTextures() : null;
    if (terrainTex) disposableTextures.push(terrainTex.albedoDetail, terrainTex.bumpMap);
    const canalWallMat = makeMat(palette.abutmentColor, {
      map: terrainTex?.albedoDetail ?? null,
      bumpMap: terrainTex?.bumpMap ?? null,
      roughness: 0.92,
    });
    for (const wx of [grid.minAnchorX - 0.25, grid.maxAnchorX + 0.25]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 46), canalWallMat);
      wall.position.set(wx, waterY + 0.4, 0);
      wall.receiveShadow = true;
      group.add(wall);
    }
  }

  return {
    group,
    updater: {
      update: (elapsedSec, deltaSec, cameraPos) => {
        waterUpdate(deltaSec, cameraPos);
        if (waterfallTex) {
          waterfallTex.offset.y -= deltaSec * 1.35;
        }
        for (const m of mistSprites) {
          m.sprite.position.y = m.baseY + Math.sin(elapsedSec * 1.4 + m.phase) * 0.22;
        }
      },
      disposeExtra: () => disposableTextures.forEach((t) => t.dispose()),
    },
  };
}

/**
 * 풍경과 어울리는 실사 도로, 석축/콘크리트 교대, 난간/가로등 생성
 */
export function buildCohesiveRoadAndAbutment(
  plateau: SceneryPlateau,
  grid: SceneryGridBounds,
  preset: SceneryPreset,
  palette: ThemedPalette,
  roadTex: THREE.CanvasTexture | null,
  hasWebGL: boolean,
  disposableTextures: THREE.Texture[],
): THREE.Group {
  const group = new THREE.Group();
  const topWorldY = grid.height - plateau.gridY;

  const roadMinX = plateau.hasLeftCliff ? plateau.startX : Math.max(plateau.startX, -21);
  const roadMaxX = plateau.hasRightCliff ? plateau.endX : Math.min(plateau.endX, grid.width + 21);
  const roadWidth = Math.max(0.8, roadMaxX - roadMinX);
  const roadCenterX = (roadMinX + roadMaxX) * 0.5;

  const roadStyle: RoadStyle = preset.roadStyle;
  const isAsphalt =
    roadStyle === 'city_avenue' ||
    roadStyle === 'city_overpass' ||
    roadStyle === 'farm_paved' ||
    roadStyle === 'country_lane' ||
    roadStyle === 'snow_plowed';

  let roadMat: THREE.MeshStandardMaterial;
  if (isAsphalt && roadTex) {
    const clonedTex = roadTex.clone();
    clonedTex.repeat.set(Math.max(1, roadWidth / 3.2), 1);
    clonedTex.needsUpdate = true;
    disposableTextures.push(clonedTex);
    roadMat = makeMat(palette.isNight ? 0xb8c2cc : 0xe4e8ed, {
      map: clonedTex,
      roughness: 0.88,
      envMapIntensity: 0.2,
    });
  } else if (hasWebGL) {
    const surfaceKind: ProceduralRoadSurfaceKind =
      roadStyle === 'city_brick' || roadStyle === 'park_promenade'
        ? 'cobble'
        : roadStyle === 'harbor_concrete' || roadStyle === 'highland_stone'
          ? 'concrete'
          : roadStyle === 'forest_timber'
            ? 'timber'
            : roadStyle === 'desert_sandstone'
              ? 'sandstone'
              : 'dirt';
    const texBundle = createRoadSurfaceTextures(surfaceKind, palette.roadBase);
    if (texBundle) {
      texBundle.map.repeat.set(Math.max(1, roadWidth / 3.0), 1);
      texBundle.bumpMap.repeat.set(Math.max(1, roadWidth / 3.0), 1);
      disposableTextures.push(texBundle.map, texBundle.bumpMap);
      roadMat = makeMat(0xffffff, {
        map: texBundle.map,
        bumpMap: texBundle.bumpMap,
        bumpScale: 0.24,
        roughness: 0.92,
        envMapIntensity: 0.18,
      });
    } else {
      roadMat = makeMat(palette.roadBase, { roughness: 0.94 });
    }
  } else {
    roadMat = makeMat(palette.roadBase, { roughness: 0.94, envMapIntensity: 0.18 });
  }

  const roadMesh = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.22, 2.3), roadMat);
  roadMesh.position.set(roadCenterX, topWorldY - 0.01, 0);
  roadMesh.receiveShadow = true;
  roadMesh.castShadow = true;
  group.add(roadMesh);

  // 연석 / 인도 (질감 포함)
  const curbDetail = hasWebGL ? createRoadSurfaceTextures('concrete', palette.roadCurb) : null;
  if (curbDetail) {
    curbDetail.map.repeat.set(Math.max(1, roadWidth / 3.0), 1);
    disposableTextures.push(curbDetail.map, curbDetail.bumpMap);
  }
  const isCitySidewalk =
    roadStyle === 'city_avenue' ||
    roadStyle === 'city_brick' ||
    roadStyle === 'city_overpass' ||
    roadStyle === 'park_promenade';
  const curbWidth = isCitySidewalk ? 0.44 : 0.16;
  const curbMat = makeMat(curbDetail ? 0xffffff : palette.roadCurb, {
    map: curbDetail?.map ?? null,
    bumpMap: curbDetail?.bumpMap ?? null,
    roughness: 0.9,
  });
  for (const zSide of [-1.22 - (isCitySidewalk ? 0.12 : 0), 1.22 + (isCitySidewalk ? 0.12 : 0)]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.25, curbWidth), curbMat);
    curb.position.set(roadCenterX, topWorldY + 0.01, zSide);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // 다리 접합부 교대(Abutment) + 날개벽(Wing Wall)
  const terrainDetail = hasWebGL ? createTerrainDetailTextures() : null;
  if (terrainDetail) disposableTextures.push(terrainDetail.albedoDetail, terrainDetail.bumpMap);
  const abutmentMat = makeMat(palette.abutmentColor, {
    map: terrainDetail?.albedoDetail ?? null,
    bumpMap: terrainDetail?.bumpMap ?? null,
    roughness: 0.92,
  });
  if (plateau.hasRightCliff) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 2.8), abutmentMat);
    abut.position.set(plateau.endX - 0.35, topWorldY - 0.74, 0);
    abut.castShadow = true;
    abut.receiveShadow = true;
    group.add(abut);
  }
  if (plateau.hasLeftCliff) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 2.8), abutmentMat);
    abut.position.set(plateau.startX + 0.35, topWorldY - 0.74, 0);
    abut.castShadow = true;
    abut.receiveShadow = true;
    group.add(abut);
  }

  // 가드레일 / 울타리 / 가로등
  const guardSegments: Array<[number, number]> = [];
  if (roadMinX < grid.minAnchorX - 0.8) guardSegments.push([roadMinX + 0.5, grid.minAnchorX - 0.65]);
  if (roadMaxX > grid.maxAnchorX + 0.8) guardSegments.push([grid.maxAnchorX + 0.65, roadMaxX - 0.5]);

  const guardStyle: GuardStyle = preset.guardStyle;
  const woodMat = makeMat(0x7c5b3e, { roughness: 0.92 });
  const whiteWoodMat = makeMat(0xdcd8cf, { roughness: 0.88 });
  const ironMat = makeMat(0x363d47, { roughness: 0.45, metalness: 0.5 });
  const steelMat = makeMat(0x7d8896, { roughness: 0.45, metalness: 0.5 });
  const yellowMat = makeMat(0xd99b26, { roughness: 0.55 });
  const snowPoleMat = makeMat(0xc94a38, { roughness: 0.65 });
  const lampGlowMat = makeMat(palette.isNight ? 0xfef08a : 0xe2e8f0, {
    emissive: palette.isNight ? 0xfbbf24 : 0x000000,
    emissiveIntensity: palette.isNight ? 0.95 : 0,
    roughness: 0.35,
  });

  for (const [gStart, gEnd] of guardSegments) {
    const gLen = gEnd - gStart;
    if (gLen <= 0.4) continue;
    const gMid = (gStart + gEnd) * 0.5;
    const zPos = isCitySidewalk ? 1.5 : 1.25;

    if (guardStyle === 'wood_fence' || guardStyle === 'timber_log') {
      const mat = preset.roadStyle === 'farm_paved' ? whiteWoodMat : woodMat;
      for (const zSide of [-zPos, zPos]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(gLen, 0.08, 0.06), mat);
        rail.position.set(gMid, topWorldY + 0.36, zSide);
        const rail2 = new THREE.Mesh(new THREE.BoxGeometry(gLen, 0.07, 0.05), mat);
        rail2.position.set(gMid, topWorldY + 0.2, zSide);
        group.add(rail, rail2);
        for (let x = gStart; x <= gEnd; x += 1.6) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.09), mat);
          post.position.set(x, topWorldY + 0.23, zSide);
          post.castShadow = true;
          group.add(post);
        }
      }
    } else if (
      guardStyle === 'city_lamppost' ||
      guardStyle === 'brick_iron' ||
      guardStyle === 'park_lamp' ||
      guardStyle === 'bridge_arch'
    ) {
      const railMat = guardStyle === 'brick_iron' ? ironMat : steelMat;
      for (const zSide of [-zPos, zPos]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(gLen, 0.09, 0.06), railMat);
        rail.position.set(gMid, topWorldY + 0.32, zSide);
        group.add(rail);
        for (let x = gStart; x <= gEnd; x += 3.8) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.06, 1.55, 8), railMat);
          post.position.set(x, topWorldY + 0.78, zSide);
          post.castShadow = true;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.28), railMat);
          arm.position.set(x, topWorldY + 1.52, zSide + (zSide > 0 ? -0.1 : 0.1));
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), lampGlowMat);
          lamp.position.set(x, topWorldY + 1.48, zSide + (zSide > 0 ? -0.2 : 0.2));
          group.add(post, arm, lamp);
        }
      }
    } else if (guardStyle === 'harbor_bollard') {
      for (const zSide of [-zPos, zPos]) {
        for (let x = gStart; x <= gEnd; x += 2.2) {
          const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.44, 10), yellowMat);
          bollard.position.set(x, topWorldY + 0.22, zSide);
          bollard.castShadow = true;
          group.add(bollard);
        }
      }
    } else if (guardStyle === 'snow_pole') {
      for (const zSide of [-zPos, zPos]) {
        for (let x = gStart; x <= gEnd; x += 2.4) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), snowPoleMat);
          pole.position.set(x, topWorldY + 0.36, zSide);
          group.add(pole);
        }
      }
    } else {
      const mat = guardStyle === 'highway_barrier' ? abutmentMat : steelMat;
      for (const zSide of [-zPos, zPos]) {
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(gLen, guardStyle === 'highway_barrier' ? 0.34 : 0.12, 0.1),
          mat,
        );
        beam.position.set(gMid, topWorldY + (guardStyle === 'highway_barrier' ? 0.22 : 0.3), zSide);
        beam.castShadow = true;
        group.add(beam);
      }
    }
  }

  // 22단계(bridge_arch) 다리 입구 교문 아치 포인트
  if (guardStyle === 'bridge_arch') {
    const portalX = plateau.hasRightCliff ? plateau.endX - 0.6 : plateau.startX + 0.6;
    const archMat = makeMat(preset.accentBuildingColor, { roughness: 0.48, metalness: 0.28 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.28), archMat);
    leftPillar.position.set(portalX, topWorldY + 1.38, -1.52);
    const rightPillar = leftPillar.clone();
    rightPillar.position.z = 1.52;
    const topCross = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 3.36), archMat);
    topCross.position.set(portalX, topWorldY + 2.7, 0);
    group.add(leftPillar, rightPillar, topCross);
  }

  return group;
}

/**
 * 원경 스카이라인 / 구릉 / 산맥 생성 (실사 창문 텍스처 빌딩 + 자연 능선)
 */
export function buildSceneryBackdrop(
  backdropType: BackdropType,
  worldCenterX: number,
  waterY: number,
  palette: ThemedPalette,
  hasWebGL: boolean,
  disposableTextures: THREE.Texture[],
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Backdrop_${backdropType}`;

  const cMain = new THREE.Color(palette.backdropMain);
  const cSec = new THREE.Color(palette.backdropSecondary);
  const cAcc = new THREE.Color(palette.backdropAccent);
  const tmp = new THREE.Color();

  // 도시 스카이라인 계열
  if (
    backdropType === 'city_skyline' ||
    backdropType === 'european_oldtown' ||
    backdropType === 'industrial_port' ||
    backdropType === 'bay_metropolis'
  ) {
    const glassTex = hasWebGL
      ? createBuildingFacadeTexture('glass', palette.backdropMain, palette.isNight, 10, 5)
      : null;
    const brickTex = hasWebGL
      ? createBuildingFacadeTexture('brick', palette.backdropAccent, palette.isNight, 7, 4)
      : null;
    if (glassTex) disposableTextures.push(glassTex);
    if (brickTex) disposableTextures.push(brickTex);

    const matGlass = makeMat(glassTex ? 0xffffff : palette.backdropMain, {
      map: glassTex,
      roughness: 0.45,
      metalness: 0.22,
      envMapIntensity: 0.25,
    });
    const matBrick = makeMat(brickTex ? 0xffffff : palette.backdropAccent, {
      map: brickTex,
      roughness: 0.85,
      envMapIntensity: 0.2,
    });
    const matRoof = makeMat(palette.backdropSecondary, { roughness: 0.88 });

    const count = backdropType === 'bay_metropolis' ? 32 : 24;
    for (let i = 0; i < count; i++) {
      const bx = worldCenterX - 66 + (i / (count - 1)) * 132 + (hash1D(i * 11) - 0.5) * 2.5;
      const bz = -34 - hash1D(i * 17 + 3) * 26;
      const bw = 3.2 + hash1D(i * 7 + 1) * 4.2;
      const bd = 3.2 + hash1D(i * 9 + 2) * 3.8;
      let bh = 6 + hash1D(i * 13 + 5) * 14;
      if (backdropType === 'european_oldtown') bh = 4.5 + hash1D(i * 13) * 5.2;
      if (backdropType === 'industrial_port') bh = 4.0 + hash1D(i * 13) * 4.6;
      if (backdropType === 'bay_metropolis') bh = 8 + hash1D(i * 13) * 18;

      const mat =
        backdropType === 'european_oldtown'
          ? matBrick
          : i % 3 === 0
            ? matBrick
            : matGlass;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      bldg.position.set(bx, waterY + bh * 0.5 - 1.2, bz);
      group.add(bldg);

      if (backdropType === 'european_oldtown') {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.72, 2.2, 4), matRoof);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(bx, waterY + bh - 0.1, bz);
        group.add(roof);
      } else if (backdropType === 'industrial_port' && i % 4 === 0) {
        // 항만 갠트리 크레인 트러스 실루엣
        const boom = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 0.42), matBrick);
        boom.position.set(bx, waterY + bh + 2.0, bz);
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), matRoof);
        legL.position.set(bx - 1.6, waterY + bh + 0.4, bz);
        const legR = legL.clone();
        legR.position.x = bx + 0.6;
        group.add(boom, legL, legR);
      } else if (i % 2 === 0) {
        // 옥상 기계실 & 안테나
        const ph = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.45, 0.85, bd * 0.45), matRoof);
        ph.position.set(bx, waterY + bh - 0.75, bz);
        group.add(ph);
      }
    }

    const hill = createSmoothHeightmapGeometry(220, 46, 56, 18, {
      centerX: worldCenterX,
      centerZ: -74,
      uvScale: 0.06,
      getY: (x, z) => {
        const edge = THREE.MathUtils.clamp(1 - Math.abs(z + 74) / 24, 0, 1);
        return waterY - 1.5 + (4.5 + fbm2D(x * 0.04, z * 0.04, 3) * 7) * edge;
      },
      getVertexColor: (_x, _y, _z, _ny, out) => out.copy(cSec),
    });
    const hillMesh = new THREE.Mesh(
      hill,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
        metalness: 0.0,
        envMapIntensity: 0.15,
      }),
    );
    group.add(hillMesh);
    return group;
  }

  // 자연/시골/사막/설원/고원 원경 높이맵
  const addRange = (
    width: number,
    depth: number,
    cx: number,
    cz: number,
    maxHeight: number,
    seed: number,
    isSharpRidge: boolean,
  ) => {
    const geo = createSmoothHeightmapGeometry(width, depth, 76, 30, {
      centerX: cx,
      centerZ: cz,
      uvScale: 0.08,
      getY: (x, z) => {
        const dx = Math.abs(x - cx) / (width * 0.5);
        const dz = Math.abs(z - cz) / (depth * 0.5);
        const fade =
          Math.pow(THREE.MathUtils.clamp(1 - dx * dx, 0, 1), 1.3) *
          Math.pow(THREE.MathUtils.clamp(1 - dz * dz, 0, 1), 1.4);

        const baseNoise = isSharpRidge
          ? ridgedFbm2D(x * 0.048 + seed, z * 0.048 - seed, 4) * 0.68 +
            fbm2D(x * 0.03, z * 0.03, 3) * 0.32
          : fbm2D(x * 0.032 + seed, z * 0.035 - seed, 4);

        let h = baseNoise * maxHeight * fade;
        if (backdropType === 'red_mesa') {
          h = Math.min(h, maxHeight * 0.58 * fade) + Math.floor(h / 2.8) * 0.45;
        }
        return waterY - 1.6 + h;
      },
      getVertexColor: (x, y, z, ny, out) => {
        const n = fbm2D(x * 0.1 + seed, z * 0.1, 3);
        const h = y - waterY;
        if (ny < 0.62) {
          tmp.copy(cSec).lerp(cMain, n * 0.6);
        } else if (backdropType === 'nordic_snow_hills' && h > maxHeight * 0.36) {
          tmp.copy(cMain).lerp(cAcc, 0.72);
        } else if (backdropType === 'autumn_ridge' || backdropType === 'cherry_park') {
          tmp.copy(cMain).lerp(cAcc, n * 0.62);
        } else {
          tmp.copy(cMain).lerp(cAcc, n * 0.35);
        }
        out.copy(tmp);
      },
    });
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const isAlpineOrGorge =
    backdropType === 'limestone_gorge' ||
    backdropType === 'basalt_waterfall' ||
    backdropType === 'cloud_peaks' ||
    backdropType === 'red_mesa';

  const h1 =
    backdropType === 'rolling_meadow' || backdropType === 'country_hills'
      ? 10.5
      : backdropType === 'harbor_horizon'
        ? 8.5
        : 17.5;
  const h2 =
    backdropType === 'rolling_meadow' || backdropType === 'country_hills'
      ? 14.5
      : backdropType === 'harbor_horizon'
        ? 11.5
        : 24.5;

  addRange(180, 44, worldCenterX - 4, -50, h1, 3.7, isAlpineOrGorge);
  addRange(230, 56, worldCenterX + 8, -82, h2, 11.3, isAlpineOrGorge);
  addRange(140, 36, worldCenterX - 24, 72, h1 * 0.85, 19.1, false);
  addRange(150, 38, worldCenterX + 36, 78, h1 * 0.95, 25.4, false);

  return group;
}

// ─── 실사 수목 · 건축 3D 메쉬 빌더 ───

function createSaguaroCactus(mat: THREE.Material, scale: number): THREE.Group {
  const cactus = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.25, 8), mat);
  stem.position.y = 0.62;
  stem.castShadow = true;
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 7), mat);
  armL.position.set(-0.22, 0.72, 0);
  const jointL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), mat);
  jointL.position.set(-0.12, 0.5, 0);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.42, 7), mat);
  armR.position.set(0.2, 0.84, 0);
  const jointR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.13), mat);
  jointR.position.set(0.11, 0.65, 0);
  cactus.add(stem, armL, jointL, armR, jointR);
  cactus.scale.setScalar(scale);
  return cactus;
}

/**
 * 6단 유기적 정점 변형 실사 침엽수 (전나무/소나무)
 */
function createRealisticConiferTree(
  foliageColor: number,
  trunkColor: number,
  scale: number,
  seed: number,
  isSnowy = false,
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.14, 1.1, 8),
    makeMat(trunkColor, { roughness: 0.92 }),
  );
  trunk.position.y = 0.55;
  trunk.castShadow = true;
  g.add(trunk);

  const folMat = makeMat(foliageColor, { roughness: 0.88 });
  const snowMat = makeMat(0xd5dee8, { roughness: 0.92, envMapIntensity: 0.2 });

  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const radius = THREE.MathUtils.lerp(0.68, 0.18, t) * (0.9 + hash1D(seed + i) * 0.2);
    const h = THREE.MathUtils.lerp(0.84, 0.48, t);
    const y = 0.84 + i * 0.33;
    const coneGeo = new THREE.ConeGeometry(radius, h, 14, 2);
    const cPos = coneGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < cPos.count; v++) {
      const vx = cPos.getX(v);
      const vy = cPos.getY(v);
      const vz = cPos.getZ(v);
      const rHoriz = Math.hypot(vx, vz);
      if (rHoriz > 0.05) {
        const n = hash2D(v * 3.1 + seed, i * 7.7 + vy * 5) - 0.5;
        const scaleR = 1 + n * 0.32;
        cPos.setXYZ(v, vx * scaleR, vy + n * 0.09, vz * scaleR);
      }
    }
    coneGeo.computeVertexNormals();
    const cone = new THREE.Mesh(coneGeo, folMat);
    cone.position.y = y;
    cone.rotation.y = hash1D(seed + i * 7) * Math.PI * 2;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    if (isSnowy && i >= 2) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.72, h * 0.35, 10), snowMat);
      cap.position.y = y + h * 0.28;
      g.add(cap);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * 다중 엽상 유기적 활엽수 / 단풍나무 / 벚나무 / 수양버들
 */
function createRealisticDeciduousTree(
  canopyColor: number,
  trunkColor: number,
  scale: number,
  seed: number,
  isWillow = false,
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.16, 1.15, 8),
    makeMat(trunkColor, { roughness: 0.92 }),
  );
  trunk.position.y = 0.56;
  trunk.castShadow = true;
  g.add(trunk);

  const mat = makeMat(canopyColor, { roughness: 0.88 });
  const clusters: Array<[number, number, number, number]> = [
    [0, 1.48, 0, 0.62],
    [-0.36, 1.24, 0.2, 0.45],
    [0.34, 1.28, -0.18, 0.46],
    [0.12, 1.56, 0.25, 0.42],
    [-0.18, 1.44, -0.28, 0.42],
  ];
  for (let c = 0; c < clusters.length; c++) {
    const [ox, oy, oz, r] = clusters[c]!;
    const geo = new THREE.IcosahedronGeometry(r, 1);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const f = 0.82 + hash2D(v * 5.3 + seed, c * 11.1) * 0.36;
      pos.setXYZ(v, pos.getX(v) * f, pos.getY(v) * f * 0.88, pos.getZ(v) * f);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(ox, oy, oz);
    mesh.castShadow = true;
    g.add(mesh);
  }

  // 버드나무 수양 가지
  if (isWillow) {
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.95, 5), mat);
      frond.position.set(Math.cos(ang) * 0.48, 0.92, Math.sin(ang) * 0.48);
      g.add(frond);
    }
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * 처마·굴뚝·석조 기단·창틀이 있는 실사 전원 농가/오두막
 */
function createRealisticCottage(
  wallColor: number,
  roofColor: number,
  isNight: boolean,
  hasWebGL: boolean,
  disposableTextures: THREE.Texture[],
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  const wallTex = hasWebGL
    ? createBuildingFacadeTexture('cottage', wallColor, isNight, 2, 3)
    : null;
  const roofTex = hasWebGL ? createRoofTileTexture(roofColor) : null;
  if (wallTex) disposableTextures.push(wallTex);
  if (roofTex) disposableTextures.push(roofTex);

  // 석조 기초 기단
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.22, 1.48),
    makeMat(0x6b6760, { roughness: 0.94 }),
  );
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 1.12, 1.38),
    makeMat(wallTex ? 0xffffff : wallColor, { map: wallTex, roughness: 0.88 }),
  );
  body.position.y = 0.76;
  body.castShadow = true;
  body.receiveShadow = true;

  // 처마가 돌출된 박공 지붕 (ExtrudeGeometry)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.12, 0);
  roofShape.lineTo(0, 0.78);
  roofShape.lineTo(1.12, 0);
  roofShape.lineTo(0.98, -0.06);
  roofShape.lineTo(0, 0.64);
  roofShape.lineTo(-0.98, -0.06);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.62,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 1.3, -0.81);
  const roof = new THREE.Mesh(
    roofGeo,
    makeMat(roofTex ? 0xffffff : roofColor, { map: roofTex, roughness: 0.84 }),
  );
  roof.castShadow = true;

  // 박공 삼각 벽면 채우기
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.91, 0);
  gableShape.lineTo(0, 0.65);
  gableShape.lineTo(0.91, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.38, bevelEnabled: false });
  gableGeo.translate(0, 1.31, -0.69);
  const gable = new THREE.Mesh(gableGeo, makeMat(wallColor, { roughness: 0.88 }));

  // 벽돌 굴뚝
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.56, 0.24),
    makeMat(0x7c483a, { roughness: 0.9 }),
  );
  chimney.position.set(0.45, 1.98, -0.25);
  chimney.castShadow = true;

  // 나무 현관문
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.58, 0.06),
    makeMat(0x5c3d28, { roughness: 0.85 }),
  );
  door.position.set(0, 0.5, 0.7);

  g.add(plinth, body, gable, roof, chimney, door);
  g.scale.setScalar(scale);
  return g;
}

/**
 * 실제 도심 빌딩 (PBR 유리/벽돌 외벽 + 저층부 캐노피 + 옥상 파라펫/기계실)
 */
function createRealisticCityBuilding(
  w: number,
  h: number,
  d: number,
  wallColor: number,
  kind: 'glass' | 'brick',
  isNight: boolean,
  hasWebGL: boolean,
  disposableTextures: THREE.Texture[],
): THREE.Group {
  const g = new THREE.Group();
  const floors = Math.max(3, Math.round(h * 1.45));
  const cols = Math.max(3, Math.round(w * 1.8));
  const facadeTex = hasWebGL
    ? createBuildingFacadeTexture(kind, wallColor, isNight, floors, cols)
    : null;
  if (facadeTex) disposableTextures.push(facadeTex);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    makeMat(facadeTex ? 0xffffff : wallColor, {
      map: facadeTex,
      roughness: kind === 'glass' ? 0.35 : 0.84,
      metalness: kind === 'glass' ? 0.25 : 0.04,
      envMapIntensity: kind === 'glass' ? 0.3 : 0.2,
    }),
  );
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 저층부 포디엄 / 상가 캐노피
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.18, 0.1, d + 0.24),
    makeMat(0x334155, { roughness: 0.65, metalness: 0.3 }),
  );
  canopy.position.y = 0.68;
  g.add(canopy);

  // 옥상 파라펫 + 기계실/HVAC
  const roofMat = makeMat(0x475569, { roughness: 0.88 });
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.16, d + 0.08), roofMat);
  parapet.position.y = h + 0.05;
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.38, d * 0.42), roofMat);
  hvac.position.set(w * 0.1, h + 0.28, 0);
  g.add(parapet, hvac);

  return g;
}

function createWindmill(accentColor: number): { group: THREE.Group; blades: THREE.Group } {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.58, 2.45, 12),
    makeMat(0xe5dfd3, { roughness: 0.88 }),
  );
  tower.position.y = 1.22;
  tower.castShadow = true;
  const balcony = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.1, 12),
    makeMat(0x6e5138, { roughness: 0.9 }),
  );
  balcony.position.y = 1.25;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 0.6, 12),
    makeMat(accentColor, { roughness: 0.82 }),
  );
  roof.position.y = 2.72;
  g.add(tower, balcony, roof);

  const blades = new THREE.Group();
  blades.position.set(0, 2.15, 0.44);
  const sparMat = makeMat(0x6e4e34, { roughness: 0.88 });
  const sailMat = makeMat(0xf1ede4, { roughness: 0.92 });
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 0.05), sparMat);
    spar.position.y = 0.64;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 0.02), sailMat);
    sail.position.set(0.14, 0.72, 0);
    pivot.add(spar, sail);
    blades.add(pivot);
  }
  g.add(blades);
  return { group: g, blades };
}

/**
 * 22종 풍경별 일관된 실사 3D 소품 & 생활감 애니메이션 배치
 */
export function populateSceneryProps(
  plateaus: SceneryPlateau[],
  sampleFns: Array<((x: number, z: number) => number) | null>,
  grid: SceneryGridBounds,
  waterY: number,
  preset: SceneryPreset,
  palette: ThemedPalette,
  hasWebGL: boolean,
  disposableTextures: THREE.Texture[],
): { group: THREE.Group; updater: SceneryUpdater } {
  const group = new THREE.Group();
  group.name = `Props_${preset.propStyle}`;

  const spinningWindmills: THREE.Group[] = [];
  const movingBoats: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; phase: number }> = [];
  const flyingBirds: Array<{ mesh: THREE.Group; centerX: number; phase: number; speed: number }> = [];
  const fallingParticles: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];

  const style: PropStyle = preset.propStyle;
  const isCity = preset.category === 'city';
  const isCountry = preset.category === 'countryside';

  plateaus.forEach((p, idx) => {
    if (!p.isMainBank) return;
    const sampleY = sampleFns[idx];
    const topY = grid.height - p.gridY;

    const minX = Math.max(p.hasLeftCliff ? p.startX + 1.8 : p.startX + 2.0, -14);
    const maxX = Math.min(p.hasRightCliff ? p.endX - 1.8 : p.endX - 2.0, grid.width + 14);
    if (maxX <= minX) return;

    const span = maxX - minX;
    const isLeftBank = idx === 0;
    const anchorNearX = isLeftBank ? maxX - 1.8 : minX + 1.8;
    const syLand = sampleY ? sampleY(anchorNearX, -4.6) : topY;

    if (style === 'farm_homestead' || style === 'ranch_windmill') {
      if (isLeftBank) {
        const barn = createRealisticCottage(
          0xd9d2c5,
          preset.accentBuildingColor,
          palette.isNight,
          hasWebGL,
          disposableTextures,
          1.15,
        );
        barn.position.set(anchorNearX - 1.5, syLand - 0.04, -4.8);
        group.add(barn);

        const hayMat = makeMat(0xc7a354, { roughness: 0.94 });
        for (let h = 0; h < 2; h++) {
          const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), hayMat);
          hay.rotation.z = Math.PI / 2;
          hay.position.set(anchorNearX + 0.55 + h * 0.72, syLand + 0.3, -3.5);
          hay.castShadow = true;
          group.add(hay);
        }
      } else {
        const wm = createWindmill(preset.accentBuildingColor);
        wm.group.position.set(anchorNearX + 1.4, syLand - 0.04, -5.0);
        group.add(wm.group);
        spinningWindmills.push(wm.blades);
      }
    } else if (style === 'willow_village' || style === 'rice_terrace' || style === 'flower_meadow') {
      const cottage = createRealisticCottage(
        0xeae4d7,
        isLeftBank ? preset.accentBuildingColor : 0x5c755e,
        palette.isNight,
        hasWebGL,
        disposableTextures,
        1.0,
      );
      cottage.position.set(anchorNearX + (isLeftBank ? -1.4 : 1.4), syLand - 0.04, -4.8);
      group.add(cottage);

      if (style === 'flower_meadow') {
        const yellowMat = makeMat(0xd4ac3b, { roughness: 0.94 });
        const lavMat = makeMat(0x8e72a8, { roughness: 0.94 });
        for (let f = 0; f < 5; f++) {
          const patch = new THREE.Mesh(
            new THREE.BoxGeometry(1.6, 0.14, 2.2),
            f % 2 === 0 ? yellowMat : lavMat,
          );
          const fx = minX + 1.5 + f * (span / 5.5);
          const fz = -7.2 + (f % 2) * 1.4;
          const fy = sampleY ? sampleY(fx, fz) : topY;
          patch.position.set(fx, fy + 0.03, fz);
          group.add(patch);
        }
      }
    } else if (isCity) {
      const count = Math.max(2, Math.floor(span / 3.4));
      const paletteChoices = [
        palette.backdropMain,
        palette.backdropSecondary,
        preset.accentBuildingColor,
        0x8a929c,
      ];
      for (let b = 0; b < count; b++) {
        const bx = minX + 1.4 + (b + 0.3) * (span / count);
        const bz = -4.6 - (b % 2) * 2.2;
        const by = sampleY ? sampleY(bx, bz) : topY;
        const bh =
          style === 'modern_waterfront' || style === 'riverfront_park'
            ? 3.8 + hash1D(idx * 31 + b * 7) * 4.2
            : 2.3 + hash1D(idx * 31 + b * 7) * 2.4;
        const bldgKind =
          style === 'brick_oldtown' || style === 'hillside_suburb'
            ? 'brick'
            : b % 2 === 0
              ? 'glass'
              : 'brick';
        const bldg = createRealisticCityBuilding(
          1.95 + hash1D(b * 13) * 0.75,
          bh,
          1.85,
          paletteChoices[b % paletteChoices.length]!,
          bldgKind,
          palette.isNight,
          hasWebGL,
          disposableTextures,
        );
        bldg.position.set(bx, by - 0.05, bz);
        group.add(bldg);
      }
    } else if (style === 'lumber_camp' || style === 'autumn_pavilion' || style === 'sakura_lakeside') {
      if (isLeftBank) {
        const cabin = createRealisticCottage(
          0x8a6142,
          preset.accentBuildingColor,
          palette.isNight,
          hasWebGL,
          disposableTextures,
          0.95,
        );
        cabin.position.set(anchorNearX - 1.2, syLand - 0.04, -4.6);
        group.add(cabin);
      }
    } else if (style === 'fishing_lighthouse') {
      if (isLeftBank) {
        const lh = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.6, 2.8, 14),
          makeMat(0xf1f5f9, { roughness: 0.78 }),
        );
        base.position.y = 1.4;
        base.castShadow = true;
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.49, 0.53, 0.65, 14),
          makeMat(0xc24b3d, { roughness: 0.78 }),
        );
        band.position.y = 1.6;
        const gallery = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.56, 0.12, 14),
          makeMat(0x334155, { roughness: 0.6 }),
        );
        gallery.position.y = 2.75;
        const lantern = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.45, 10),
          makeMat(0xfef08a, {
            emissive: 0xfbbf24,
            emissiveIntensity: palette.isNight ? 1.25 : 0.45,
          }),
        );
        lantern.position.y = 3.0;
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.44, 0.46, 12),
          makeMat(0xc24b3d, { roughness: 0.75 }),
        );
        cap.position.y = 3.45;
        lh.add(base, band, gallery, lantern, cap);
        lh.position.set(anchorNearX - 0.8, syLand - 0.05, -3.8);
        group.add(lh);
      } else {
        const warehouse = createRealisticCottage(
          0xd5d8dc,
          0x48627a,
          palette.isNight,
          hasWebGL,
          disposableTextures,
          1.05,
        );
        warehouse.position.set(anchorNearX + 1.5, syLand - 0.05, -4.5);
        group.add(warehouse);
      }
    } else if (style === 'nordic_cabins') {
      const cabin = createRealisticCottage(
        0xa84438,
        0xd1dae3,
        true,
        hasWebGL,
        disposableTextures,
        0.95,
      );
      cabin.position.set(anchorNearX + (isLeftBank ? -1.4 : 1.4), syLand - 0.04, -4.5);
      group.add(cabin);
    } else if (style === 'highland_observatory') {
      if (!isLeftBank) {
        const pav = new THREE.Group();
        const pillarMat = makeMat(0x646870, { roughness: 0.88 });
        for (const [px, pz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
          const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.3, 8), pillarMat);
          pMesh.position.set(px, 0.65, pz);
          pav.add(pMesh);
        }
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(1.28, 0.68, 4),
          makeMat(preset.accentBuildingColor, { roughness: 0.82 }),
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 1.55;
        pav.add(roof);
        pav.position.set(anchorNearX + 1.0, syLand - 0.02, -4.0);
        group.add(pav);
      }
    } else if (style === 'container_terminal') {
      const contColors = [0xc96838, 0x3b6e8c, 0x4f7a58, 0xc29838];
      for (let c = 0; c < 4; c++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.72, 0.86),
          makeMat(contColors[c % contColors.length]!, { roughness: 0.7 }),
        );
        const cx = minX + 1.8 + (c % 2) * 2.1;
        const cy = (sampleY ? sampleY(cx, -4.4) : topY) + 0.36 + Math.floor(c / 2) * 0.73;
        box.position.set(cx, cy, -4.4);
        box.castShadow = true;
        group.add(box);
      }
      // 근경 대형 갠트리 크레인
      if (isLeftBank) {
        const craneMat = makeMat(0xc96838, { roughness: 0.55, metalness: 0.35 });
        const craneX = anchorNearX - 1.5;
        const cy = sampleY ? sampleY(craneX, -6.5) : topY;
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 0.22), craneMat);
        legL.position.set(craneX - 1.1, cy + 2.1, -6.5);
        const legR = legL.clone();
        legR.position.x = craneX + 1.1;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 0.36), craneMat);
        beam.position.set(craneX + 0.4, cy + 4.15, -6.5);
        group.add(legL, legR, beam);
      }
    } else if (style === 'harbor_gateway') {
      const bldg = createRealisticCityBuilding(
        2.3,
        4.8,
        2.1,
        0x526075,
        'glass',
        palette.isNight,
        hasWebGL,
        disposableTextures,
      );
      bldg.position.set(anchorNearX + (isLeftBank ? -1.8 : 1.8), syLand - 0.05, -5.2);
      group.add(bldg);
    }

    // 2. 자연/가로수/선인장/바위 분포
    const propCount = Math.max(5, Math.round(span * 0.9));
    const placed: Array<{ x: number; z: number }> = [];
    const rockMat = makeMat(palette.cliffMain, { roughness: 0.94 });

    for (let i = 0; i < propCount; i++) {
      const s = idx * 173 + i * 13 + 7;
      const px = minX + hash1D(s) * span;
      const pz = -(3.4 + hash1D(s + 2) * 10.5);

      if (placed.some((o) => Math.hypot(o.x - px, o.z - pz) < 2.2)) continue;
      const py = sampleY ? sampleY(px, pz) : topY;
      if (py < waterY + 0.55) continue;
      placed.push({ x: px, z: pz });

      if (style === 'desert_cactus') {
        if (hash1D(s + 3) > 0.45) {
          const cactus = createSaguaroCactus(makeMat(0x4e7a4b, { roughness: 0.88 }), 0.95);
          cactus.position.set(px, py - 0.04, pz);
          group.add(cactus);
        } else {
          const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), rockMat);
          rock.scale.set(1.4, 0.65, 1.1);
          rock.position.set(px, py + 0.1, pz);
          rock.castShadow = true;
          group.add(rock);
        }
      } else if (
        style === 'lumber_camp' ||
        style === 'gorge_conifers' ||
        style === 'mossy_waterfall' ||
        style === 'nordic_cabins'
      ) {
        const tree = createRealisticConiferTree(
          style === 'nordic_cabins' ? 0x2b4238 : 0x2a4a2c,
          0x4f3b2b,
          0.78 + hash1D(s + 5) * 0.55,
          s,
          style === 'nordic_cabins',
        );
        tree.position.set(px, py - 0.1, pz);
        group.add(tree);
      } else if (style === 'autumn_pavilion') {
        const colors = [0xb84a2e, 0xd4762c, 0xc99c32];
        const tree = createRealisticDeciduousTree(
          colors[i % colors.length]!,
          0x4f3b2b,
          0.82 + hash1D(s + 5) * 0.45,
          s,
        );
        tree.position.set(px, py - 0.08, pz);
        group.add(tree);
      } else if (style === 'sakura_lakeside') {
        const colors = [0xe39aae, 0xd9849b, 0x5c804b];
        const tree = createRealisticDeciduousTree(
          colors[i % colors.length]!,
          0x544034,
          0.85 + hash1D(s + 5) * 0.4,
          s,
        );
        tree.position.set(px, py - 0.08, pz);
        group.add(tree);
      } else if (isCity) {
        if (i % 2 === 0 && pz > -5.5) {
          const tree = createRealisticDeciduousTree(0x4b6e44, 0x4f3b2b, 0.7, s);
          tree.position.set(px, py - 0.06, -2.5);
          group.add(tree);
        }
      } else if (isCountry) {
        const tree =
          i % 3 === 0
            ? createRealisticConiferTree(0x3a5c35, 0x4f3b2b, 0.82, s, false)
            : createRealisticDeciduousTree(
                0x527841,
                0x4f3b2b,
                0.82 + hash1D(s + 5) * 0.35,
                s,
                style === 'willow_village' && i % 2 === 0,
              );
        tree.position.set(px, py - 0.08, pz);
        group.add(tree);
      }
    }
  });

  // 3. 풍경별 미세 애니메이션 (실사 보트 / 새 / 낙엽 / 눈송이)
  if (preset.ambientMotion === 'boats') {
    const boatColors = [0xc24b3d, 0x3b6e8c, 0xd49642];
    for (let i = 0; i < 2; i++) {
      const boat = createRealisticBoat(boatColors[i % boatColors.length]!, palette.isNight);
      const bx = grid.width * 0.5 + (i === 0 ? -2.2 : 2.6);
      const bz = i === 0 ? -9.5 : -13.5;
      boat.position.set(bx, waterY + 0.02, bz);
      group.add(boat);
      movingBoats.push({ mesh: boat, baseX: bx, baseZ: bz, phase: i * 2.1 });
    }
  } else if (preset.ambientMotion === 'birds') {
    const birdMat = makeMat(0x292524, { roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const bird = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.1), birdMat);
      wingL.position.x = -0.14;
      wingL.rotation.z = 0.25;
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.1), birdMat);
      wingR.position.x = 0.14;
      wingR.rotation.z = -0.25;
      bird.add(wingL, wingR);
      const cx = grid.width * 0.5 + (i - 1.5) * 2.4;
      bird.position.set(cx, grid.height + 2.5 + (i % 2) * 0.8, -14 - i * 1.5);
      group.add(bird);
      flyingBirds.push({ mesh: bird, centerX: cx, phase: i * 1.4, speed: 0.9 + i * 0.12 });
    }
  } else if (preset.ambientMotion === 'leaves' || preset.ambientMotion === 'snow') {
    const isSnow = preset.ambientMotion === 'snow';
    const pMat = makeMat(isSnow ? 0xeef4fa : 0xd46a34, {
      roughness: 0.9,
      envMapIntensity: 0.15,
    });
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(
        isSnow ? new THREE.SphereGeometry(0.06, 5, 4) : new THREE.BoxGeometry(0.11, 0.02, 0.08),
        pMat,
      );
      const bx = (hash1D(i * 11) - 0.15) * (grid.width + 6);
      const by = waterY + 2 + hash1D(i * 7) * 9;
      const bz = (hash1D(i * 13) - 0.5) * 12;
      m.position.set(bx, by, bz);
      group.add(m);
      fallingParticles.push({ mesh: m, baseY: by, phase: i * 0.7, speed: isSnow ? 0.8 : 1.1 });
    }
  }

  return {
    group,
    updater: {
      update: (elapsedSec, deltaSec) => {
        for (const bl of spinningWindmills) {
          bl.rotation.z -= deltaSec * 0.75;
        }
        for (const bt of movingBoats) {
          bt.mesh.position.x = bt.baseX + Math.sin(elapsedSec * 0.28 + bt.phase) * 2.2;
          bt.mesh.position.y = waterY + 0.02 + Math.sin(elapsedSec * 1.6 + bt.phase) * 0.03;
        }
        for (const bd of flyingBirds) {
          bd.mesh.position.x = bd.centerX + Math.sin(elapsedSec * 0.42 * bd.speed + bd.phase) * 5.2;
          bd.mesh.position.y += Math.sin(elapsedSec * 3.5 + bd.phase) * 0.004;
        }
        for (const pt of fallingParticles) {
          pt.mesh.position.y -= deltaSec * pt.speed;
          pt.mesh.position.x += Math.sin(elapsedSec * 1.5 + pt.phase) * 0.008;
          if (pt.mesh.position.y < waterY + 0.3) {
            pt.mesh.position.y = waterY + 10.5;
          }
        }
      },
    },
  };
}
