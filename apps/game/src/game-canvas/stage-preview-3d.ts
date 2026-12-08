import * as THREE from 'three';
import type { LevelDefinition } from '@cozybridge/content';
import { computeInitialTruckSpawn } from '@cozybridge/simulation';
import type { ThemeId } from '../styles/design-tokens';
import {
  buildLowPolyEnvironment,
  type LowPolyEnvironmentHandle,
} from './lowpoly-environment';
import {
  buildAnchors3D,
  buildGoalFlag3D,
  createTruck3DGroup,
  disposeGroupChildren,
  type Truck3DHandle,
} from './bridge-meshes';

/**
 * 스테이지/수업 선택 화면용 경량 3D 실사 라이브 프리뷰 컨트롤러
 * - 단일 WebGLRenderer & PMREMGenerator 컨텍스트를 재사용해 스테이지 전환 시 낭비/누수 0
 * - 카드 내부 좌클릭 드래그 360° 회전 & 휠 줌 지원
 */
export class StagePreview3D {
  private container: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.2, 560);

  private ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
  private hemiLight = new THREE.HemisphereLight(0x9ac6eb, 0x4f493e, 0.65);
  private sunLight = new THREE.DirectionalLight(0xfff3db, 2.3);
  private fillLight = new THREE.DirectionalLight(0xdbeafe, 0.35);

  private envHandle: LowPolyEnvironmentHandle | null = null;
  private anchorGroup = new THREE.Group();
  private flagGroup = new THREE.Group();
  private truckHandle: Truck3DHandle | null = null;

  private level: LevelDefinition;
  private themeId: ThemeId;
  private isDestroyed = false;

  // 카메라 상태
  private baseDistance = 24;
  private targetX = 10;
  private targetY = 5;
  private azimuth = -0.32;
  private targetAzimuth = -0.32;
  private elevation = 0.24;
  private targetElevation = 0.24;
  private distance = 24;
  private targetDistance = 24;
  private userInteracted = false;

  // 드래그 상태
  private isDragging = false;
  private lastX = 0;
  private lastY = 0;

  // 루프 & 정리
  private animFrameId: number | null = null;
  private clockStartMs = performance.now();
  private lastFrameMs = performance.now();
  private resizeObserver: ResizeObserver | null = null;
  private cleanupListeners: Array<() => void> = [];

  constructor(level: LevelDefinition, themeId: ThemeId) {
    this.level = level;
    this.themeId = themeId;

    this.scene.add(
      this.ambientLight,
      this.hemiLight,
      this.sunLight,
      this.fillLight,
      this.anchorGroup,
      this.flagGroup,
    );
  }

  mount(parent: HTMLElement): boolean {
    this.container = parent;
    const width = Math.max(parent.clientWidth, 320);
    const height = Math.max(parent.clientHeight, 180);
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
      this.renderer = null;
      return false;
    }

    this.rebuildScene();
    this.setupInput(this.renderer.domElement);
    this.setupResizeObserver(parent);

    this.clockStartMs = performance.now();
    this.lastFrameMs = this.clockStartMs;
    this.startLoop();
    return true;
  }

  setLevel(level: LevelDefinition) {
    if (this.level.id === level.id) return;
    this.level = level;
    this.userInteracted = false;
    if (!this.renderer || this.isDestroyed) return;
    this.rebuildScene();
  }

  setTheme(themeId: ThemeId) {
    if (this.themeId === themeId) return;
    this.themeId = themeId;
    if (!this.renderer || this.isDestroyed) return;
    this.rebuildScene();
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

    this.disposeSceneObjects();

    this.scene.environment = null;
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.pmremGenerator?.dispose();
    this.pmremGenerator = null;

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
  }

  private disposeSceneObjects() {
    if (this.envHandle) {
      this.scene.remove(this.envHandle.group);
      this.envHandle.dispose();
      this.envHandle = null;
    }
    disposeGroupChildren(this.anchorGroup);
    disposeGroupChildren(this.flagGroup);
    if (this.truckHandle) {
      this.scene.remove(this.truckHandle.group);
      this.truckHandle.dispose();
      this.truckHandle = null;
    }
  }

  private rebuildScene() {
    this.disposeSceneObjects();

    const gridConfig = this.level.gridConfig;

    // 1. 실사 3D 환경
    this.envHandle = buildLowPolyEnvironment(
      this.level,
      gridConfig,
      this.themeId,
      this.renderer !== null,
    );
    this.scene.add(this.envHandle.group);

    // 2. IBL 환경맵
    if (this.renderer) {
      try {
        if (!this.pmremGenerator) {
          this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        }
        this.envRenderTarget?.dispose();
        const envScene = this.envHandle.createEnvScene();
        this.envRenderTarget = this.pmremGenerator.fromScene(envScene, 0.02);
        this.scene.environment = this.envRenderTarget.texture;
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
        this.scene.environment = null;
      }
    }

    // 3. 안개 & 조명 (프리셋 무눈부심 조명 적용)
    const lighting = this.envHandle.lighting;
    const isNight = lighting.isNight;
    this.scene.fog = new THREE.Fog(lighting.fogColor, lighting.fogNear, lighting.fogFar);
    this.scene.environmentIntensity = isNight ? 0.34 : 0.45;
    this.ambientLight.color.setHex(lighting.ambientColor);
    this.ambientLight.intensity = lighting.ambientIntensity;
    this.hemiLight.color.setHex(lighting.hemiSky);
    this.hemiLight.groundColor.setHex(lighting.hemiGround);
    this.hemiLight.intensity = lighting.hemiIntensity;

    const cx = gridConfig.width * 0.5;
    const cy = gridConfig.height * 0.5;
    const sunDir = this.envHandle.sunDirection;
    this.sunLight.color.setHex(lighting.sunColor);
    this.sunLight.intensity = lighting.sunIntensity;
    this.sunLight.position.set(
      cx + sunDir.x * 42,
      cy + sunDir.y * 42,
      sunDir.z * 42,
    );
    this.sunLight.target.position.set(cx, cy - 2, 0);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const shadowHalf = Math.max(18, gridConfig.width * 0.85);
    this.sunLight.shadow.camera.left = -shadowHalf;
    this.sunLight.shadow.camera.right = shadowHalf;
    this.sunLight.shadow.camera.top = shadowHalf;
    this.sunLight.shadow.camera.bottom = -shadowHalf;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;

    this.fillLight.position.set(
      cx - sunDir.x * 28,
      cy + 12,
      -sunDir.z * 28,
    );
    this.fillLight.intensity = lighting.fillIntensity;

    // 4. 고정 핀(앵커), 도착 깃발, 대기 트럭
    const anchors = buildAnchors3D(this.level, gridConfig.height, this.themeId);
    while (anchors.children.length > 0) {
      this.anchorGroup.add(anchors.children[0]!);
    }

    const flag = buildGoalFlag3D(
      this.level,
      gridConfig.width,
      gridConfig.height,
      this.themeId,
    );
    while (flag.children.length > 0) {
      this.flagGroup.add(flag.children[0]!);
    }

    this.truckHandle = createTruck3DGroup(this.themeId);
    const spawn = computeInitialTruckSpawn(this.level);
    this.truckHandle.group.position.set(
      spawn.worldX / gridConfig.cellSize,
      gridConfig.height - spawn.worldY / gridConfig.cellSize,
      0,
    );
    this.scene.add(this.truckHandle.group);

    this.recomputeCameraFraming(true);
  }

  private recomputeCameraFraming(immediate: boolean) {
    const grid = this.level.gridConfig;
    const aspect = Math.max(this.camera.aspect || 1.75, 0.9);
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const fitH = (grid.height + 2.8) / (2 * Math.tan(vFovRad / 2));
    const hTan = Math.tan(vFovRad / 2) * aspect;
    const fitW = (grid.width + 2.5) / (2 * hTan);
    this.baseDistance = Math.max(fitH, fitW) * 0.98;

    this.targetX = grid.width * 0.5;
    this.targetY = grid.height * 0.42;

    if (!this.userInteracted) {
      this.targetAzimuth = -0.32;
      this.targetElevation = 0.24;
      this.targetDistance = this.baseDistance;
    }

    if (immediate) {
      this.azimuth = this.targetAzimuth;
      this.elevation = this.targetElevation;
      this.distance = this.targetDistance;
      this.applyCamera();
    }
  }

  private applyCamera() {
    const cosEl = Math.cos(this.elevation);
    const ox = this.distance * cosEl * Math.sin(this.azimuth);
    const oy = this.distance * Math.sin(this.elevation);
    const oz = this.distance * cosEl * Math.cos(this.azimuth);

    const minCamY = (this.envHandle?.waterY ?? -2) + 0.75;
    const camY = Math.max(minCamY, this.targetY + oy);

    this.camera.position.set(this.targetX + ox, camY, oz);
    this.camera.lookAt(this.targetX, this.targetY, 0);
  }

  private startLoop() {
    const tick = (nowMs: number) => {
      if (this.isDestroyed) return;
      const deltaSec = Math.min(
        0.05,
        Math.max(0.001, (nowMs - this.lastFrameMs) / 1000),
      );
      const elapsedSec = (nowMs - this.clockStartMs) / 1000;
      this.lastFrameMs = nowMs;

      if (!this.userInteracted) {
        this.targetAzimuth = -0.32 + Math.sin(elapsedSec * 0.42) * 0.09;
      }

      const k = 1 - Math.exp(-8 * deltaSec);
      this.azimuth += (this.targetAzimuth - this.azimuth) * k;
      this.elevation += (this.targetElevation - this.elevation) * k;
      this.distance += (this.targetDistance - this.distance) * k;
      this.applyCamera();

      this.envHandle?.update(elapsedSec, deltaSec, this.camera.position);
      this.renderer?.render(this.scene, this.camera);

      this.animFrameId = requestAnimationFrame(tick);
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  private setupInput(domElement: HTMLElement) {
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      this.isDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.userInteracted = true;

      this.targetAzimuth -= dx * 0.009;
      this.targetElevation = THREE.MathUtils.clamp(
        this.targetElevation + dy * 0.006,
        0.02,
        1.32,
      );
    };

    const onPointerUp = () => {
      this.isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.userInteracted = true;
      const factor = 1 + Math.sign(e.deltaY) * 0.08;
      this.targetDistance = THREE.MathUtils.clamp(
        this.targetDistance * factor,
        this.baseDistance * 0.55,
        this.baseDistance * 1.65,
      );
    };

    const onDblClick = () => {
      this.userInteracted = false;
      this.targetAzimuth = -0.32;
      this.targetElevation = 0.24;
      this.targetDistance = this.baseDistance;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });
    domElement.addEventListener('dblclick', onDblClick);
    domElement.addEventListener('contextmenu', onContextMenu);

    this.cleanupListeners.push(() => {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      domElement.removeEventListener('dblclick', onDblClick);
      domElement.removeEventListener('contextmenu', onContextMenu);
    });
  }

  private setupResizeObserver(parent: HTMLElement) {
    const handleResize = () => {
      if (!this.renderer || !this.container) return;
      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.recomputeCameraFraming(false);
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
}
