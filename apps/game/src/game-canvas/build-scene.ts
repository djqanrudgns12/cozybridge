import * as THREE from 'three';
import type { LessonGuideSegment, LevelDefinition } from '@cozybridge/content';
import {
  DEFAULT_MAX_MEMBER_LENGTH,
  type SimulationFrame,
  type EntityId,
  type GridPoint,
} from '@cozybridge/domain';
import { computeInitialTruckSpawn } from '@cozybridge/simulation';
import { CANVAS_PALETTES, type ThemeId } from '../styles/design-tokens';
import type { MemberData } from './command-history';
import {
  buildLowPolyEnvironment,
  ENV_3D_PALETTES,
  type LowPolyEnvironmentHandle,
} from './lowpoly-environment';
import {
  BRIDGE_HALF_WIDTH,
  buildAnchors3D,
  buildGoalFlag3D,
  buildGrid3D,
  createMemberVisualBundle,
  createTruck3DGroup,
  disposeGroupChildren,
  gridToWorld3D,
  rebuildLessonGuides3D,
  updateMemberVisualTransform,
  type BridgeVisualBundle,
  type Truck3DHandle,
} from './bridge-meshes';

export type CameraMode = 'build' | 'iso3d';

export interface PreviewOverlayInfo {
  visible: boolean;
  screenX: number;
  screenY: number;
  lengthCells: number;
  cost: number;
  maxLength: number;
  isTooLong: boolean;
  isOverBudget: boolean;
}

export interface GameCanvasConfig {
  parent: HTMLElement;
  level?: LevelDefinition;
  theme?: ThemeId;
  grid: {
    width: number;
    height: number;
    cellSize: number;
  };
  initialMembers?: MemberData[];
  lockedMemberIds?: ReadonlySet<string>;
  lessonGuides?: readonly LessonGuideSegment[];
  showLessonGuide?: boolean;
  initialTool?: 'build' | 'delete';
  onMemberCreated?: (member: MemberData, cost: number) => void;
  onMemberDeleted?: (member: MemberData, cost: number) => void;
  onPreviewChange?: (info: PreviewOverlayInfo | null) => void;
  onBuildWarning?: (message: string) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onGridVisibilityChange?: (visible: boolean) => void;
  onOrbitLockModeChange?: (enabled: boolean) => void;
}

export interface GameCanvasController {
  scene: BuildScene;
  destroy: () => void;
}

interface OrbitState {
  azimuth: number;
  elevation: number;
  distance: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

const BUILD_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

/**
 * Three.js 기반 풀 3D 로우폴리(Poly Bridge 스타일) 다리 건설·시뮬레이션 씬
 */
export class BuildScene {
  private container: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private threeScene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.2, 560);
  private raycaster = new THREE.Raycaster();

  // 조명
  private ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  private hemiLight = new THREE.HemisphereLight(0x9bd7ff, 0x6b5c49, 0.65);
  private sunLight = new THREE.DirectionalLight(0xfff5df, 1.45);
  private fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);

  // 씬 계층 그룹
  private envHandle: LowPolyEnvironmentHandle | null = null;
  private gridGroup: THREE.Group | null = null;
  private anchorGroup = new THREE.Group();
  private goalFlagGroup = new THREE.Group();
  private memberGroup = new THREE.Group();
  private nodeGroup = new THREE.Group();
  private guideGroup = new THREE.Group();
  private previewGroup = new THREE.Group();
  private waitingTruck: Truck3DHandle | null = null;
  private simTruck: Truck3DHandle | null = null;

  // 재사용 노드 볼트 풀 (시뮬레이션 중 할당 0)
  private sharedNodeBoltGeo = new THREE.CylinderGeometry(
    0.1,
    0.1,
    BRIDGE_HALF_WIDTH * 2 + 0.16,
    8,
  );
  private sharedNodeCapGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10);
  private sharedNodeBoltMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.42,
    metalness: 0.55,
  });
  private sharedNodeCapMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf9,
    roughness: 0.32,
    metalness: 0.45,
  });
  private nodePool = new Map<string, THREE.Group>();

  // 재사용 프리뷰 메쉬
  private hoverRingMesh: THREE.Mesh;
  private hoverRingMat: THREE.MeshBasicMaterial;
  private previewStartDot: THREE.Mesh;
  private previewFrontBeam: THREE.Mesh;
  private previewBackBeam: THREE.Mesh;
  private previewBeamMat: THREE.MeshStandardMaterial;

  // 부재 메쉬 풀
  private memberBundles = new Map<string, BridgeVisualBundle>();

  // 상태
  private gridConfig = { width: 20, height: 12, cellSize: 40 };
  private level?: LevelDefinition;
  private themeId: ThemeId = 'craft';
  private isMounted = false;
  private isDestroyed = false;

  private isSimulating = false;
  private activeTool: 'build' | 'delete' = 'build';
  private cameraMode: CameraMode = 'build';
  private showGrid = true;
  private orbitLockMode = false;

  private buildStartNode: { x: number; y: number } | null = null;
  private hoveredGrid: { x: number; y: number } | null = null;
  private lastPointerScreen: { x: number; y: number } | null = null;

  private nodes: Map<string, { x: number; y: number }> = new Map();
  private members: MemberData[] = [];
  private lockedMemberIds: Set<string> = new Set();
  private lessonGuides: readonly LessonGuideSegment[] = [];
  private showLessonGuide = true;

  // 시뮬레이션 트럭 바퀴 회전 추적
  private prevSimTruckX: number | null = null;

  // 카메라 궤도 상태
  private camCurrent: OrbitState = {
    azimuth: -0.14,
    elevation: 0.2,
    distance: 24,
    targetX: 10,
    targetY: 5.5,
    targetZ: 0,
  };
  private camTarget: OrbitState = { ...this.camCurrent };
  private userAdjustedCamera = false;

  // 입력 드래그 추적
  private dragMode: 'none' | 'orbit' | 'pan' = 'none';
  private dragStartX = 0;
  private dragStartY = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private rightButtonMoved = false;

  // 루프 & 옵저버
  private animFrameId: number | null = null;
  private clockStartMs = performance.now();
  private lastFrameMs = performance.now();
  private resizeObserver: ResizeObserver | null = null;
  private cleanupListeners: Array<() => void> = [];

  // 콜백
  private onMemberCreated?: (member: MemberData, cost: number) => void;
  private onMemberDeleted?: (member: MemberData, cost: number) => void;
  private onPreviewChange?: (info: PreviewOverlayInfo | null) => void;
  private onBuildWarning?: (message: string) => void;
  private onCameraModeChange?: (mode: CameraMode) => void;
  private onGridVisibilityChange?: (visible: boolean) => void;
  private onOrbitLockModeChange?: (enabled: boolean) => void;

  constructor() {
    this.sharedNodeBoltGeo.rotateX(Math.PI / 2);
    this.sharedNodeCapGeo.rotateX(Math.PI / 2);

    this.hoverRingMat = new THREE.MeshBasicMaterial({
      color: 0xde5438,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    this.hoverRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 24),
      this.hoverRingMat,
    );
    this.hoverRingMesh.visible = false;
    this.previewGroup.add(this.hoverRingMesh);

    this.previewStartDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      this.hoverRingMat,
    );
    this.previewStartDot.visible = false;
    this.previewGroup.add(this.previewStartDot);

    this.previewBeamMat = new THREE.MeshStandardMaterial({
      color: 0xde5438,
      transparent: true,
      opacity: 0.65,
      flatShading: true,
      roughness: 0.5,
    });
    const previewBeamGeo = new THREE.BoxGeometry(1, 0.14, 0.14);
    this.previewFrontBeam = new THREE.Mesh(previewBeamGeo, this.previewBeamMat);
    this.previewFrontBeam.position.z = BRIDGE_HALF_WIDTH;
    this.previewFrontBeam.visible = false;
    this.previewBackBeam = new THREE.Mesh(previewBeamGeo, this.previewBeamMat);
    this.previewBackBeam.position.z = -BRIDGE_HALF_WIDTH;
    this.previewBackBeam.visible = false;
    this.previewGroup.add(this.previewFrontBeam, this.previewBackBeam);

    this.threeScene.add(
      this.ambientLight,
      this.hemiLight,
      this.sunLight,
      this.fillLight,
      this.anchorGroup,
      this.goalFlagGroup,
      this.memberGroup,
      this.nodeGroup,
      this.guideGroup,
      this.previewGroup,
    );
  }

  mount(parent: HTMLElement) {
    this.container = parent;
    this.isMounted = true;

    const width = Math.max(parent.clientWidth, 320);
    const height = Math.max(parent.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;

      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      parent.appendChild(renderer.domElement);
      this.renderer = renderer;
    } catch {
      // jsdom 등 WebGL 미지원 환경에서는 headless 모드로 동작
      this.renderer = null;
    }

    this.rebuildEnvironment();
    this.applyLightsAndFog();
    this.rebuildGrid();
    this.rebuildAnchorsAndFlag();
    this.rebuildWaitingTruck();
    this.rebuildAllMembers();
    this.rebuildLessonGuides();
    this.rebuildStaticNodes();
    this.applyPresetCamera(this.cameraMode, true);

    if (this.renderer) {
      this.setupInput(this.renderer.domElement);
      this.setupResizeObserver(parent);
      this.clockStartMs = performance.now();
      this.lastFrameMs = this.clockStartMs;
      this.startLoop();
    }
  }

  setLevel(level?: LevelDefinition) {
    this.level = level;
    if (level) {
      this.gridConfig = level.gridConfig;
    }
    if (!this.isMounted) return;
    this.rebuildEnvironment();
    this.applyLightsAndFog();
    this.rebuildGrid();
    this.rebuildAnchorsAndFlag();
    this.rebuildWaitingTruck();
    this.applyPresetCamera(this.cameraMode, true);
  }

  setGridConfig(config: { width: number; height: number; cellSize: number }) {
    this.gridConfig = config;
    if (!this.isMounted) return;
    this.rebuildEnvironment();
    this.rebuildGrid();
    this.applyPresetCamera(this.cameraMode, true);
  }

  setTheme(theme: ThemeId) {
    this.themeId = theme;
    if (!this.isMounted) return;
    this.rebuildEnvironment();
    this.applyLightsAndFog();
    this.rebuildGrid();
    this.rebuildAnchorsAndFlag();
    this.rebuildWaitingTruck();
    this.rebuildAllMembers();
    this.rebuildLessonGuides();
    this.rebuildStaticNodes();
  }

  setLockedMemberIds(ids: ReadonlySet<string>) {
    this.lockedMemberIds = new Set(ids);
    if (this.isMounted && !this.isSimulating) {
      this.rebuildAllMembers();
      this.rebuildLessonGuides();
    }
  }

  setLessonGuide(guides: readonly LessonGuideSegment[], show: boolean) {
    this.lessonGuides = guides;
    this.showLessonGuide = show;
    if (this.isMounted && !this.isSimulating) {
      this.rebuildLessonGuides();
    }
  }

  setCallbacks(callbacks: {
    onMemberCreated?: (member: MemberData, cost: number) => void;
    onMemberDeleted?: (member: MemberData, cost: number) => void;
    onPreviewChange?: (info: PreviewOverlayInfo | null) => void;
    onBuildWarning?: (message: string) => void;
    onCameraModeChange?: (mode: CameraMode) => void;
    onGridVisibilityChange?: (visible: boolean) => void;
    onOrbitLockModeChange?: (enabled: boolean) => void;
  }) {
    this.onMemberCreated = callbacks.onMemberCreated;
    this.onMemberDeleted = callbacks.onMemberDeleted;
    this.onPreviewChange = callbacks.onPreviewChange;
    this.onBuildWarning = callbacks.onBuildWarning;
    this.onCameraModeChange = callbacks.onCameraModeChange;
    this.onGridVisibilityChange = callbacks.onGridVisibilityChange;
    this.onOrbitLockModeChange = callbacks.onOrbitLockModeChange;
  }

  setOrbitLockMode(enabled: boolean) {
    this.orbitLockMode = enabled;
    if (enabled) {
      this.buildStartNode = null;
      this.hoveredGrid = null;
      this.updatePreviewVisuals();
      this.onPreviewChange?.(null);
    }
    this.onOrbitLockModeChange?.(enabled);
  }

  getOrbitLockMode(): boolean {
    return this.orbitLockMode;
  }

  rotateBy(deltaAzimuthRad: number, deltaElevationRad: number = 0) {
    this.userAdjustedCamera = true;
    this.camTarget.azimuth += deltaAzimuthRad;
    this.camTarget.elevation = THREE.MathUtils.clamp(
      this.camTarget.elevation + deltaElevationRad,
      -0.04,
      1.38,
    );
  }

  setShowGrid(visible: boolean) {
    this.showGrid = visible;
    if (this.gridGroup && !this.isSimulating) {
      this.gridGroup.visible = visible;
    }
    this.onGridVisibilityChange?.(visible);
  }

  getShowGrid(): boolean {
    return this.showGrid;
  }

  setActiveTool(tool: 'build' | 'delete') {
    this.activeTool = tool;
    this.buildStartNode = null;
    if (this.orbitLockMode) {
      this.setOrbitLockMode(false);
    }
    this.updatePreviewVisuals();
    this.onPreviewChange?.(null);
  }

  getCameraMode(): CameraMode {
    return this.cameraMode;
  }

  setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.userAdjustedCamera = false;
    this.applyPresetCamera(mode, false);
    this.onCameraModeChange?.(mode);
  }

  resetCamera() {
    this.userAdjustedCamera = false;
    this.applyPresetCamera(this.cameraMode, false);
  }

  setSimulating(simulating: boolean) {
    this.isSimulating = simulating;
    if (simulating) {
      this.buildStartNode = null;
      this.hoveredGrid = null;
      this.updatePreviewVisuals();
      this.onPreviewChange?.(null);
      if (this.gridGroup) this.gridGroup.visible = false;
      this.guideGroup.visible = false;
      if (this.waitingTruck) this.waitingTruck.group.visible = false;
      this.ensureSimTruck();
      if (this.simTruck) this.simTruck.group.visible = true;
      this.prevSimTruckX = null;

      // 시뮬레이션 시작 시 Poly Bridge 스타일 3D 쿼터뷰로 부드럽게 전환
      if (!this.userAdjustedCamera) {
        this.applyPresetCamera('iso3d', false);
        this.onCameraModeChange?.('iso3d');
      }
    } else {
      if (this.simTruck) this.simTruck.group.visible = false;
      if (this.waitingTruck) this.waitingTruck.group.visible = true;
      if (this.gridGroup) this.gridGroup.visible = this.showGrid;
      this.guideGroup.visible = true;
      this.prevSimTruckX = null;

      this.rebuildAllMembers();
      this.rebuildLessonGuides();
      this.rebuildStaticNodes();

      if (!this.userAdjustedCamera) {
        this.applyPresetCamera(this.cameraMode, false);
        this.onCameraModeChange?.(this.cameraMode);
      }
    }
  }

  renderSimulationFrame(
    frame: SimulationFrame,
    _nodeMap?: ReadonlyMap<EntityId, GridPoint>,
  ) {
    if (!this.isMounted) return;

    const gridH = this.gridConfig.height;

    // 1. 관절 핀 업데이트 (노드 풀 재사용)
    const activeNodeKeys = new Set<string>();
    for (const [nodeId, pos] of frame.nodePositions.entries()) {
      activeNodeKeys.add(nodeId);
      const bolt = this.getOrCreatePooledNode(nodeId);
      bolt.visible = true;
      bolt.position.set(pos.x, gridH - pos.y, 0);
    }
    for (const [id, bolt] of this.nodePool.entries()) {
      if (!activeNodeKeys.has(id)) {
        bolt.visible = false;
      }
    }

    // 2. 부재 위치/회전 및 하중 색상 업데이트
    for (const member of this.members) {
      const bundle = this.memberBundles.get(member.id);
      if (!bundle) continue;

      const stress = frame.memberStresses.get(member.id) ?? 0;
      const isBroken = frame.brokenMemberIds?.has(member.id) ?? false;

      const startPos = frame.nodePositions.get(
        `node-${member.startX}-${member.startY}`,
      ) ?? { x: member.startX, y: member.startY };
      const endPos = frame.nodePositions.get(
        `node-${member.endX}-${member.endY}`,
      ) ?? { x: member.endX, y: member.endY };

      updateMemberVisualTransform(
        bundle,
        startPos.x,
        gridH - startPos.y,
        endPos.x,
        gridH - endPos.y,
        stress,
        isBroken,
        this.themeId,
      );
    }

    // 3. 시뮬레이션 트럭 업데이트
    this.ensureSimTruck();
    if (this.simTruck) {
      this.simTruck.group.visible = true;
      const tx = frame.truckPosition.x;
      const ty = gridH - frame.truckPosition.y;
      if (this.prevSimTruckX !== null) {
        this.simTruck.updateWheelRotation(tx - this.prevSimTruckX);
      }
      this.prevSimTruckX = tx;
      this.simTruck.group.position.set(tx, ty, 0);
      this.simTruck.group.rotation.z = -(frame.truckAngle ?? 0);
    }
  }

  getCurrentDesignData() {
    return {
      nodes: Array.from(this.nodes.values()),
      members: [...this.members],
    };
  }

  loadDesignData(
    nodes: Array<{ x: number; y: number }>,
    members: MemberData[],
  ) {
    this.nodes.clear();
    for (const n of nodes) {
      this.nodes.set(`${n.x},${n.y}`, { x: n.x, y: n.y });
    }
    this.members = [...members];
    this.pruneUnusedNodes();
    if (!this.isMounted) return;
    this.rebuildAnchorsAndFlag();
    this.rebuildAllMembers();
    this.rebuildLessonGuides();
    this.rebuildStaticNodes();
  }

  clearDesign() {
    if (this.lockedMemberIds.size > 0) {
      this.members = this.members.filter((m) => this.lockedMemberIds.has(m.id));
    } else {
      this.members = [];
    }
    this.nodes.clear();
    for (const m of this.members) {
      this.ensureNode(m.startX, m.startY);
      this.ensureNode(m.endX, m.endY);
    }
    if (!this.isMounted) return;
    this.rebuildAnchorsAndFlag();
    this.rebuildAllMembers();
    this.rebuildLessonGuides();
    this.rebuildStaticNodes();
  }

  destroy() {
    if (this.isDestroyed) return;
    this.isDestroyed = true;

    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    for (const cleanup of this.cleanupListeners) {
      cleanup();
    }
    this.cleanupListeners = [];

    this.envHandle?.dispose();
    this.envHandle = null;

    this.threeScene.environment = null;
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.pmremGenerator?.dispose();
    this.pmremGenerator = null;

    if (this.gridGroup) {
      disposeGroupChildren(this.gridGroup);
      this.threeScene.remove(this.gridGroup);
      this.gridGroup = null;
    }

    disposeGroupChildren(this.anchorGroup);
    disposeGroupChildren(this.goalFlagGroup);
    disposeGroupChildren(this.memberGroup);
    disposeGroupChildren(this.guideGroup);
    disposeGroupChildren(this.previewGroup);

    this.nodePool.clear();
    this.nodeGroup.clear();
    this.sharedNodeBoltGeo.dispose();
    this.sharedNodeCapGeo.dispose();
    this.sharedNodeBoltMat.dispose();
    this.sharedNodeCapMat.dispose();

    this.waitingTruck?.dispose();
    this.waitingTruck = null;
    this.simTruck?.dispose();
    this.simTruck = null;

    this.memberBundles.clear();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
  }

  // ─── 내부 빌더 & 카메라 헬퍼 ───────────────────────────

  private applyLightsAndFog() {
    const envPal = ENV_3D_PALETTES[this.themeId] ?? ENV_3D_PALETTES.craft;
    const pal = CANVAS_PALETTES[this.themeId] ?? CANVAS_PALETTES.craft;
    const lighting = this.envHandle?.lighting;
    const isNight = lighting?.isNight ?? envPal.isNight;

    this.threeScene.fog = new THREE.Fog(
      lighting?.fogColor ?? envPal.fogColor,
      lighting?.fogNear ?? 62,
      lighting?.fogFar ?? 205,
    );
    this.threeScene.environmentIntensity = isNight ? 0.34 : 0.45;

    this.ambientLight.color.setHex(lighting?.ambientColor ?? envPal.ambientColor);
    this.ambientLight.intensity = lighting?.ambientIntensity ?? envPal.ambientIntensity;

    this.hemiLight.color.setHex(lighting?.hemiSky ?? envPal.hemiSky);
    this.hemiLight.groundColor.setHex(lighting?.hemiGround ?? envPal.hemiGround);
    this.hemiLight.intensity = lighting?.hemiIntensity ?? (isNight ? 0.44 : 0.52);

    const cx = this.gridConfig.width * 0.5;
    const cy = this.gridConfig.height * 0.5;
    const sunDir = this.envHandle?.sunDirection ?? new THREE.Vector3(0.45, 0.58, 0.68).normalize();
    this.sunLight.color.setHex(lighting?.sunColor ?? envPal.sunColor);
    this.sunLight.intensity = lighting?.sunIntensity ?? envPal.sunIntensity;
    this.sunLight.position.set(
      cx + sunDir.x * 46,
      cy + sunDir.y * 46,
      sunDir.z * 46,
    );
    this.sunLight.target.position.set(cx, cy - 2, 0);
    this.sunLight.target.updateMatrixWorld();

    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 120;
    const shadowHalf = Math.max(20, this.gridConfig.width * 0.9);
    this.sunLight.shadow.camera.left = -shadowHalf;
    this.sunLight.shadow.camera.right = shadowHalf;
    this.sunLight.shadow.camera.top = shadowHalf;
    this.sunLight.shadow.camera.bottom = -shadowHalf;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;

    this.fillLight.position.set(
      cx - sunDir.x * 30,
      cy + 14,
      -sunDir.z * 30,
    );
    this.fillLight.intensity = lighting?.fillIntensity ?? (isNight ? 0.2 : 0.24);

    this.sharedNodeBoltMat.color.setHex(pal.nodeInner);
    this.sharedNodeCapMat.color.setHex(pal.nodeOuter);
  }

  private rebuildEnvironment() {
    if (this.envHandle) {
      this.threeScene.remove(this.envHandle.group);
      this.envHandle.dispose();
      this.envHandle = null;
    }
    this.envHandle = buildLowPolyEnvironment(
      this.level,
      this.gridConfig,
      this.themeId,
      this.renderer !== null,
    );
    this.threeScene.add(this.envHandle.group);

    if (this.renderer) {
      try {
        if (!this.pmremGenerator) {
          this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        }
        this.envRenderTarget?.dispose();
        const envScene = this.envHandle.createEnvScene();
        this.envRenderTarget = this.pmremGenerator.fromScene(envScene, 0.02);
        this.threeScene.environment = this.envRenderTarget.texture;
        envScene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
      } catch {
        this.threeScene.environment = null;
      }
    }
  }

  private rebuildGrid() {
    if (this.gridGroup) {
      disposeGroupChildren(this.gridGroup);
      this.threeScene.remove(this.gridGroup);
      this.gridGroup = null;
    }
    this.gridGroup = buildGrid3D(
      this.gridConfig.width,
      this.gridConfig.height,
      this.themeId,
    );
    this.gridGroup.visible = !this.isSimulating && this.showGrid;
    this.threeScene.add(this.gridGroup);
  }

  private rebuildAnchorsAndFlag() {
    disposeGroupChildren(this.anchorGroup);
    disposeGroupChildren(this.goalFlagGroup);

    const anchors = buildAnchors3D(
      this.level,
      this.gridConfig.height,
      this.themeId,
    );
    while (anchors.children.length > 0) {
      this.anchorGroup.add(anchors.children[0]!);
    }

    if (this.level) {
      for (const a of this.level.anchors) {
        this.ensureNode(a.x, a.y);
      }
    }

    const flag = buildGoalFlag3D(
      this.level,
      this.gridConfig.width,
      this.gridConfig.height,
      this.themeId,
    );
    while (flag.children.length > 0) {
      this.goalFlagGroup.add(flag.children[0]!);
    }
  }

  private rebuildWaitingTruck() {
    if (this.waitingTruck) {
      this.threeScene.remove(this.waitingTruck.group);
      this.waitingTruck.dispose();
      this.waitingTruck = null;
    }
    if (this.simTruck) {
      this.threeScene.remove(this.simTruck.group);
      this.simTruck.dispose();
      this.simTruck = null;
    }

    if (!this.level) return;

    this.waitingTruck = createTruck3DGroup(this.themeId);
    const spawn = computeInitialTruckSpawn(this.level);
    const gx = spawn.worldX / this.gridConfig.cellSize;
    const gy = spawn.worldY / this.gridConfig.cellSize;
    this.waitingTruck.group.position.set(gx, this.gridConfig.height - gy, 0);
    this.waitingTruck.group.visible = !this.isSimulating;
    this.threeScene.add(this.waitingTruck.group);
  }

  private ensureSimTruck() {
    if (this.simTruck) return;
    this.simTruck = createTruck3DGroup(this.themeId);
    this.simTruck.group.visible = this.isSimulating;
    this.threeScene.add(this.simTruck.group);
  }

  private rebuildAllMembers() {
    disposeGroupChildren(this.memberGroup);
    this.memberBundles.clear();

    for (const member of this.members) {
      const bundle = createMemberVisualBundle(
        member,
        this.gridConfig.height,
        this.themeId,
      );
      this.memberBundles.set(member.id, bundle);
      this.memberGroup.add(bundle.group);
    }
  }

  private rebuildStaticNodes() {
    const anchorSet = new Set(
      (this.level?.anchors ?? []).map((a) => `${a.x},${a.y}`),
    );
    const activeKeys = new Set<string>();

    for (const node of this.nodes.values()) {
      const key = `${node.x},${node.y}`;
      if (anchorSet.has(key)) continue;
      activeKeys.add(key);
      const bolt = this.getOrCreatePooledNode(key);
      bolt.visible = true;
      bolt.position.copy(gridToWorld3D(node.x, node.y, this.gridConfig.height));
    }

    for (const [key, bolt] of this.nodePool.entries()) {
      if (!activeKeys.has(key)) {
        bolt.visible = false;
      }
    }
  }

  private getOrCreatePooledNode(key: string): THREE.Group {
    const existing = this.nodePool.get(key);
    if (existing) return existing;

    const joint = new THREE.Group();
    const bolt = new THREE.Mesh(this.sharedNodeBoltGeo, this.sharedNodeBoltMat);
    bolt.castShadow = true;
    joint.add(bolt);

    for (const zSide of [-BRIDGE_HALF_WIDTH - 0.04, BRIDGE_HALF_WIDTH + 0.04]) {
      const cap = new THREE.Mesh(this.sharedNodeCapGeo, this.sharedNodeCapMat);
      cap.position.z = zSide;
      joint.add(cap);
    }

    this.nodePool.set(key, joint);
    this.nodeGroup.add(joint);
    return joint;
  }

  private rebuildLessonGuides() {
    if (!this.showLessonGuide || this.isSimulating) {
      disposeGroupChildren(this.guideGroup);
      return;
    }
    rebuildLessonGuides3D(
      this.guideGroup,
      this.lessonGuides,
      this.members,
      this.level?.id,
      this.gridConfig.height,
      this.themeId,
    );
  }

  private applyPresetCamera(mode: CameraMode, immediate: boolean) {
    const aspect = Math.max(this.camera.aspect || 1.6, 0.75);
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const fitHeightDist =
      (this.gridConfig.height + 3.4) / (2 * Math.tan(vFovRad / 2));
    const hFovTan = Math.tan(vFovRad / 2) * aspect;
    const fitWidthDist = (this.gridConfig.width + 3.6) / (2 * hFovTan);
    const baseDist = Math.max(fitHeightDist, fitWidthDist);

    const targetX = this.gridConfig.width * 0.5;
    const targetY = this.gridConfig.height * 0.43;

    const targetAz = mode === 'iso3d' ? -0.44 : 0;
    // 360도 회전 후 복귀 시 최단 각도 경로로 돌아오도록 현재 각도를 정규화
    let diff = (this.camCurrent.azimuth - targetAz) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    this.camCurrent.azimuth = targetAz + diff;

    if (mode === 'iso3d') {
      this.camTarget = {
        azimuth: targetAz,
        elevation: 0.32,
        distance: baseDist * 1.08,
        targetX,
        targetY: targetY - 0.25,
        targetZ: 0,
      };
    } else {
      this.camTarget = {
        azimuth: targetAz,
        elevation: 0.1,
        distance: baseDist * 1.04,
        targetX,
        targetY: this.gridConfig.height * 0.45,
        targetZ: 0,
      };
    }

    if (immediate) {
      this.camCurrent = { ...this.camTarget };
      this.applyOrbitToCamera();
    }
  }

  private applyOrbitToCamera() {
    const { azimuth, elevation, distance, targetX, targetY, targetZ } =
      this.camCurrent;
    const cosEl = Math.cos(elevation);
    const ox = distance * cosEl * Math.sin(azimuth);
    const oy = distance * Math.sin(elevation);
    const oz = distance * cosEl * Math.cos(azimuth);

    const minCamY = (this.envHandle?.waterY ?? -2) + 0.75;
    const camY = Math.max(minCamY, targetY + oy);

    this.camera.position.set(targetX + ox, camY, targetZ + oz);
    this.camera.lookAt(targetX, targetY, targetZ);
  }

  private startLoop() {
    const tick = (nowMs: number) => {
      if (this.isDestroyed) return;
      const deltaSec = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
      const elapsedSec = (nowMs - this.clockStartMs) / 1000;
      this.lastFrameMs = nowMs;

      // 시뮬레이션 중 트럭 배기 연기 & 미세 카메라 추적
      if (this.isSimulating && this.simTruck) {
        this.simTruck.updateExhaust(deltaSec, true);
        if (!this.userAdjustedCamera) {
          const desiredX = THREE.MathUtils.lerp(
            this.gridConfig.width * 0.5,
            this.simTruck.group.position.x,
            0.22,
          );
          this.camTarget.targetX = desiredX;
        }
      }

      // 카메라 부드러운 보간
      const lerpFactor = 1 - Math.exp(-8.5 * deltaSec);
      this.camCurrent.azimuth +=
        (this.camTarget.azimuth - this.camCurrent.azimuth) * lerpFactor;
      this.camCurrent.elevation +=
        (this.camTarget.elevation - this.camCurrent.elevation) * lerpFactor;
      this.camCurrent.distance +=
        (this.camTarget.distance - this.camCurrent.distance) * lerpFactor;
      this.camCurrent.targetX +=
        (this.camTarget.targetX - this.camCurrent.targetX) * lerpFactor;
      this.camCurrent.targetY +=
        (this.camTarget.targetY - this.camCurrent.targetY) * lerpFactor;
      this.camCurrent.targetZ +=
        (this.camTarget.targetZ - this.camCurrent.targetZ) * lerpFactor;
      this.applyOrbitToCamera();

      this.envHandle?.update(elapsedSec, deltaSec, this.camera.position);
      this.renderer?.render(this.threeScene, this.camera);

      this.animFrameId = requestAnimationFrame(tick);
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  private setupResizeObserver(parent: HTMLElement) {
    const handleResize = () => {
      if (!this.renderer || !this.container) return;
      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(handleResize);
      this.resizeObserver.observe(parent);
    } else {
      window.addEventListener('resize', handleResize);
      this.cleanupListeners.push(() =>
        window.removeEventListener('resize', handleResize),
      );
    }
  }

  // ─── 입력 처리 (Raycasting 스냅 건설 + 3D Orbit/Pan/Zoom) ───

  private raycastBuildPlane(
    clientX: number,
    clientY: number,
  ): { gx: number; gy: number; screenX: number; screenY: number } | null {
    if (!this.renderer) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    const ndc = new THREE.Vector2(
      (screenX / rect.width) * 2 - 1,
      -(screenY / rect.height) * 2 + 1,
    );

    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(BUILD_PLANE, hit)) {
      return null;
    }

    return {
      gx: hit.x,
      gy: this.gridConfig.height - hit.y,
      screenX,
      screenY,
    };
  }

  private setupInput(domElement: HTMLElement) {
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        this.dragMode = e.shiftKey ? 'pan' : 'orbit';
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.rightButtonMoved = false;
        return;
      }

      if (e.button === 1) {
        e.preventDefault();
        this.dragMode = 'pan';
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        return;
      }

      if (e.button === 0) {
        if (this.isSimulating || this.orbitLockMode) {
          this.dragMode = 'orbit';
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
          this.lastMouseX = e.clientX;
          this.lastMouseY = e.clientY;
          return;
        }

        const hit = this.raycastBuildPlane(e.clientX, e.clientY);
        if (
          !hit ||
          hit.gx < -0.5 ||
          hit.gx > this.gridConfig.width + 0.5 ||
          hit.gy < -0.5 ||
          hit.gy > this.gridConfig.height + 0.5
        ) {
          // 격자 바깥 빈 배경을 좌클릭 드래그하면 360도 자유 회전
          this.dragMode = 'orbit';
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
          this.lastMouseX = e.clientX;
          this.lastMouseY = e.clientY;
          return;
        }

        if (this.activeTool === 'delete') {
          this.handleDeleteAt(hit.gx, hit.gy);
          return;
        }

        const gridX = Math.round(hit.gx);
        const gridY = Math.round(hit.gy);
        if (
          gridX < 0 ||
          gridX > this.gridConfig.width ||
          gridY < 0 ||
          gridY > this.gridConfig.height
        ) {
          return;
        }
        this.hoveredGrid = { x: gridX, y: gridY };
        this.lastPointerScreen = { x: hit.screenX, y: hit.screenY };

        if (!this.buildStartNode) {
          this.buildStartNode = { x: gridX, y: gridY };
          this.updatePreviewVisuals();
        } else {
          this.tryCreateMember(this.buildStartNode, { x: gridX, y: gridY });
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.dragMode === 'orbit') {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;

        if (
          Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) >
          5
        ) {
          this.rightButtonMoved = true;
          this.userAdjustedCamera = true;
        }

        // 360도 무제한 수평 회전
        this.camTarget.azimuth -= dx * 0.0075;
        this.camTarget.elevation = THREE.MathUtils.clamp(
          this.camTarget.elevation + dy * 0.0055,
          -0.04,
          1.38,
        );
        return;
      }

      if (this.dragMode === 'pan') {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;

        if (
          Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) >
          5
        ) {
          this.rightButtonMoved = true;
          this.userAdjustedCamera = true;
        }

        const panScale = this.camTarget.distance * 0.0014;
        const rightX = Math.cos(this.camCurrent.azimuth);
        const rightZ = -Math.sin(this.camCurrent.azimuth);

        this.camTarget.targetX = THREE.MathUtils.clamp(
          this.camTarget.targetX - dx * panScale * rightX,
          -8,
          this.gridConfig.width + 8,
        );
        this.camTarget.targetZ = THREE.MathUtils.clamp(
          this.camTarget.targetZ - dx * panScale * rightZ,
          -12,
          12,
        );
        this.camTarget.targetY = THREE.MathUtils.clamp(
          this.camTarget.targetY + dy * panScale,
          -2,
          this.gridConfig.height + 6,
        );
        return;
      }

      if (this.isSimulating || this.orbitLockMode) return;

      const hit = this.raycastBuildPlane(e.clientX, e.clientY);
      if (!hit) {
        this.hoveredGrid = null;
        this.updatePreviewVisuals();
        return;
      }

      const gridX = Math.round(hit.gx);
      const gridY = Math.round(hit.gy);
      if (
        gridX >= 0 &&
        gridX <= this.gridConfig.width &&
        gridY >= 0 &&
        gridY <= this.gridConfig.height
      ) {
        this.hoveredGrid = { x: gridX, y: gridY };
        this.lastPointerScreen = { x: hit.screenX, y: hit.screenY };
      } else {
        this.hoveredGrid = null;
      }
      this.updatePreviewVisuals();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2 && !this.rightButtonMoved && !this.isSimulating) {
        // 우클릭 짧은 클릭은 기존과 동일하게 건설 시작점 취소
        this.buildStartNode = null;
        this.updatePreviewVisuals();
        this.onPreviewChange?.(null);
      }
      if (e.button === 0 || e.button === 1 || e.button === 2) {
        this.dragMode = 'none';
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.userAdjustedCamera = true;
      const factor = 1 + Math.sign(e.deltaY) * 0.08;
      this.camTarget.distance = THREE.MathUtils.clamp(
        this.camTarget.distance * factor,
        8,
        58,
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape' && this.buildStartNode) {
        this.buildStartNode = null;
        this.updatePreviewVisuals();
        this.onPreviewChange?.(null);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.rotateBy(-Math.PI / 18, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.rotateBy(Math.PI / 18, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.rotateBy(0, 0.08);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.rotateBy(0, -0.08);
      }
    };

    domElement.addEventListener('contextmenu', onContextMenu);
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    this.cleanupListeners.push(() => {
      domElement.removeEventListener('contextmenu', onContextMenu);
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    });
  }

  private getMaxMemberLength(): number {
    return this.level?.maxMemberLength ?? DEFAULT_MAX_MEMBER_LENGTH;
  }

  private getCurrentTotalCost(): number {
    const unitCost = this.level?.unitCost ?? 500;
    let total = 0;
    for (const m of this.members) {
      total += Math.hypot(m.endX - m.startX, m.endY - m.startY) * unitCost;
    }
    return total;
  }

  private tryCreateMember(
    start: { x: number; y: number },
    end: { x: number; y: number },
  ) {
    if (end.x !== start.x || end.y !== start.y) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const maxMemberLen = this.getMaxMemberLength();

      if (length > maxMemberLen + 1e-6) {
        this.onBuildWarning?.(
          `막대 하나는 최대 ${maxMemberLen}칸까지만 이을 수 있어요.`,
        );
        return;
      }

      const unitCost = this.level?.unitCost ?? 500;
      const budget = this.level?.budget ?? Infinity;
      const newCost = length * unitCost;
      if (
        Number.isFinite(budget) &&
        this.getCurrentTotalCost() + newCost > budget + 1e-6
      ) {
        this.onBuildWarning?.(
          '남은 돈이 부족해서 더 긴 막대를 놓을 수 없어요.',
        );
        return;
      }

      const isDuplicate = this.members.some(
        (m) =>
          (m.startX === start.x &&
            m.startY === start.y &&
            m.endX === end.x &&
            m.endY === end.y) ||
          (m.startX === end.x &&
            m.startY === end.y &&
            m.endX === start.x &&
            m.endY === start.y),
      );

      if (!isDuplicate) {
        this.ensureNode(start.x, start.y);
        this.ensureNode(end.x, end.y);
        const newMember: MemberData = {
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          startX: start.x,
          startY: start.y,
          endX: end.x,
          endY: end.y,
        };
        this.members.push(newMember);
        this.rebuildAllMembers();
        this.rebuildLessonGuides();
        this.rebuildStaticNodes();
        this.onMemberCreated?.(newMember, newCost);
      }
    }

    this.buildStartNode = null;
    this.updatePreviewVisuals();
    this.onPreviewChange?.(null);
  }

  private handleDeleteAt(gx: number, gy: number) {
    const threshold = 0.45;
    const index = this.members.findIndex(
      (m) =>
        this.distToSegment(
          { x: gx, y: gy },
          { x: m.startX, y: m.startY },
          { x: m.endX, y: m.endY },
        ) <= threshold,
    );

    if (index !== -1) {
      const candidate = this.members[index]!;
      if (this.lockedMemberIds.has(candidate.id)) {
        this.onBuildWarning?.(
          '기본으로 놓인 다리 막대예요! 지우지 않아도 괜찮아요.',
        );
        return;
      }

      const removed = this.members.splice(index, 1)[0]!;
      this.pruneUnusedNodes();
      this.rebuildAllMembers();
      this.rebuildLessonGuides();
      this.rebuildStaticNodes();
      const length = Math.hypot(
        removed.endX - removed.startX,
        removed.endY - removed.startY,
      );
      const cost = length * (this.level?.unitCost ?? 500);
      this.onMemberDeleted?.(removed, cost);
    }
  }

  private updatePreviewVisuals() {
    const pal = CANVAS_PALETTES[this.themeId] ?? CANVAS_PALETTES.craft;
    const gridH = this.gridConfig.height;

    if (this.hoveredGrid && !this.isSimulating) {
      const hoverColor =
        this.activeTool === 'delete' ? pal.memberInvalid : pal.memberPreview;
      this.hoverRingMat.color.setHex(hoverColor);
      this.hoverRingMesh.visible = true;
      this.hoverRingMesh.position.set(
        this.hoveredGrid.x,
        gridH - this.hoveredGrid.y,
        0.04,
      );
    } else {
      this.hoverRingMesh.visible = false;
    }

    if (
      this.buildStartNode &&
      this.hoveredGrid &&
      this.activeTool === 'build' &&
      !this.isSimulating
    ) {
      const wx1 = this.buildStartNode.x;
      const wy1 = gridH - this.buildStartNode.y;
      const wx2 = this.hoveredGrid.x;
      const wy2 = gridH - this.hoveredGrid.y;

      this.previewStartDot.visible = true;
      this.previewStartDot.position.set(wx1, wy1, 0.04);

      const isSame =
        this.buildStartNode.x === this.hoveredGrid.x &&
        this.buildStartNode.y === this.hoveredGrid.y;

      if (!isSame) {
        const dx = wx2 - wx1;
        const dy = wy2 - wy1;
        const length = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const midX = (wx1 + wx2) * 0.5;
        const midY = (wy1 + wy2) * 0.5;

        const maxMemberLen = this.getMaxMemberLength();
        const unitCost = this.level?.unitCost ?? 500;
        const budget = this.level?.budget ?? Infinity;
        const cost = length * unitCost;
        const isTooLong = length > maxMemberLen + 1e-6;
        const isOverBudget =
          Number.isFinite(budget) &&
          this.getCurrentTotalCost() + cost > budget + 1e-6;
        const invalid = isTooLong || isOverBudget;

        this.previewBeamMat.color.setHex(
          invalid ? pal.memberInvalid : pal.memberPreview,
        );
        this.previewBeamMat.opacity = invalid ? 0.55 : 0.78;

        for (const beam of [this.previewFrontBeam, this.previewBackBeam]) {
          beam.visible = true;
          beam.position.x = midX;
          beam.position.y = midY;
          beam.rotation.z = angle;
          beam.scale.set(length, 1, 1);
        }

        if (this.lastPointerScreen) {
          this.onPreviewChange?.({
            visible: true,
            screenX: this.lastPointerScreen.x,
            screenY: this.lastPointerScreen.y,
            lengthCells: Math.round(length * 10) / 10,
            cost: Math.round(cost),
            maxLength: maxMemberLen,
            isTooLong,
            isOverBudget,
          });
        }
      } else {
        this.previewFrontBeam.visible = false;
        this.previewBackBeam.visible = false;
        this.onPreviewChange?.(null);
      }
    } else {
      this.previewStartDot.visible = false;
      this.previewFrontBeam.visible = false;
      this.previewBackBeam.visible = false;
      if (!this.buildStartNode) {
        this.onPreviewChange?.(null);
      }
    }
  }

  private pruneUnusedNodes() {
    const usedKeys = new Set<string>();
    if (this.level) {
      for (const anchor of this.level.anchors) {
        usedKeys.add(`${anchor.x},${anchor.y}`);
      }
    }
    for (const m of this.members) {
      usedKeys.add(`${m.startX},${m.startY}`);
      usedKeys.add(`${m.endX},${m.endY}`);
    }
    for (const key of Array.from(this.nodes.keys())) {
      if (!usedKeys.has(key)) {
        this.nodes.delete(key);
      }
    }
  }

  private distToSegment(
    p: { x: number; y: number },
    v: { x: number; y: number },
    w: { x: number; y: number },
  ): number {
    const l2 = Math.pow(v.x - w.x, 2) + Math.pow(v.y - w.y, 2);
    if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(
      p.x - (v.x + t * (w.x - v.x)),
      p.y - (v.y + t * (w.y - v.y)),
    );
  }

  private ensureNode(x: number, y: number) {
    const key = `${x},${y}`;
    if (!this.nodes.has(key)) {
      this.nodes.set(key, { x, y });
    }
  }
}

export function createGameCanvas(config: GameCanvasConfig): GameCanvasController {
  const scene = new BuildScene();
  const initialTheme = config.theme ?? 'craft';
  scene.setLevel(config.level);
  scene.setGridConfig(config.grid);
  scene.setTheme(initialTheme);
  if (config.lockedMemberIds) {
    scene.setLockedMemberIds(config.lockedMemberIds);
  }
  if (config.lessonGuides) {
    scene.setLessonGuide(config.lessonGuides, config.showLessonGuide ?? true);
  }
  if (config.initialTool) {
    scene.setActiveTool(config.initialTool);
  }
  if (config.initialMembers && config.initialMembers.length > 0) {
    const initialNodes: Array<{ x: number; y: number }> = [];
    for (const m of config.initialMembers) {
      initialNodes.push({ x: m.startX, y: m.startY });
      initialNodes.push({ x: m.endX, y: m.endY });
    }
    scene.loadDesignData(initialNodes, config.initialMembers);
  }
  scene.setCallbacks({
    onMemberCreated: config.onMemberCreated,
    onMemberDeleted: config.onMemberDeleted,
    onPreviewChange: config.onPreviewChange,
    onBuildWarning: config.onBuildWarning,
    onCameraModeChange: config.onCameraModeChange,
    onGridVisibilityChange: config.onGridVisibilityChange,
    onOrbitLockModeChange: config.onOrbitLockModeChange,
  });

  scene.mount(config.parent);

  return {
    scene,
    destroy: () => scene.destroy(),
  };
}
