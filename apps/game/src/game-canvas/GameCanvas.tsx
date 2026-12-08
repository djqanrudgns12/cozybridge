import {
  useRef,
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { Button, Radio, RadioGroup, Switch } from '@headlessui/react';
import type { LessonGuideSegment, LevelDefinition } from '@cozybridge/content';
import { useTheme } from '../styles/ThemeContext';
import { getSceneryPresetForLevel } from './scenery-presets';
import {
  createGameCanvas,
  BuildScene,
  type CameraMode,
  type GameCanvasController,
  type PreviewOverlayInfo,
} from './build-scene';
import type { MemberData } from './command-history';

export interface GameCanvasHandle {
  getScene: () => BuildScene | null;
  loadDesignData: (
    nodes: Array<{ x: number; y: number }>,
    members: MemberData[],
  ) => void;
  setActiveTool: (tool: 'build' | 'delete') => void;
  setLessonGuide: (guides: readonly LessonGuideSegment[], show: boolean) => void;
  setLockedMemberIds: (ids: ReadonlySet<string>) => void;
}

interface GameCanvasProps {
  level?: LevelDefinition;
  gridConfig?: {
    width: number;
    height: number;
    cellSize: number;
  };
  isSimulating?: boolean;
  initialMembers?: MemberData[];
  lockedMemberIds?: ReadonlySet<string>;
  lessonGuides?: readonly LessonGuideSegment[];
  showLessonGuide?: boolean;
  initialTool?: 'build' | 'delete';
  onMemberCreated?: (member: MemberData, cost: number) => void;
  onMemberDeleted?: (member: MemberData, cost: number) => void;
}

const CAMERA_MODE_OPTIONS: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'build', label: '정면 뷰' },
  { id: 'iso3d', label: '3D 쿼터뷰' },
];

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  function GameCanvas(
    {
      level,
      gridConfig = { width: 20, height: 12, cellSize: 40 },
      isSimulating = false,
      initialMembers,
      lockedMemberIds,
      lessonGuides,
      showLessonGuide = true,
      initialTool = 'build',
      onMemberCreated,
      onMemberDeleted,
    },
    ref,
  ) {
    const { theme } = useTheme();
    const containerRef = useRef<HTMLDivElement>(null);
    const controllerRef = useRef<GameCanvasController | null>(null);

    const [preview, setPreview] = useState<PreviewOverlayInfo | null>(null);
    const [warningMsg, setWarningMsg] = useState<string | null>(null);
    const [cameraMode, setCameraMode] = useState<CameraMode>('build');
    const [showGrid, setShowGrid] = useState<boolean>(true);
    const [orbitLockMode, setOrbitLockMode] = useState<boolean>(false);

    // 최신 콜백 참조 유지 (씬 재생성 방지)
    const callbacksRef = useRef({ onMemberCreated, onMemberDeleted });
    callbacksRef.current = { onMemberCreated, onMemberDeleted };

    useImperativeHandle(ref, () => ({
      getScene: () => controllerRef.current?.scene ?? null,
      loadDesignData: (nodes, members) => {
        controllerRef.current?.scene.loadDesignData(nodes, members);
      },
      setActiveTool: (tool) => {
        controllerRef.current?.scene.setActiveTool(tool);
      },
      setLessonGuide: (guides, show) => {
        controllerRef.current?.scene.setLessonGuide(guides, show);
      },
      setLockedMemberIds: (ids) => {
        controllerRef.current?.scene.setLockedMemberIds(ids);
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      if (controllerRef.current) {
        controllerRef.current.destroy();
        controllerRef.current = null;
      }

      const controller = createGameCanvas({
        parent: containerRef.current,
        level,
        theme,
        grid: gridConfig,
        initialMembers,
        lockedMemberIds,
        lessonGuides,
        showLessonGuide,
        initialTool,
        onMemberCreated: (member, cost) =>
          callbacksRef.current.onMemberCreated?.(member, cost),
        onMemberDeleted: (member, cost) =>
          callbacksRef.current.onMemberDeleted?.(member, cost),
        onPreviewChange: (info) => setPreview(info),
        onBuildWarning: (msg) => {
          setWarningMsg(msg);
          window.setTimeout(() => {
            setWarningMsg((prev) => (prev === msg ? null : prev));
          }, 2200);
        },
        onCameraModeChange: (mode) => setCameraMode(mode),
        onGridVisibilityChange: (visible) => setShowGrid(visible),
        onOrbitLockModeChange: (enabled) => setOrbitLockMode(enabled),
      });

      controllerRef.current = controller;
      setCameraMode('build');
      setShowGrid(true);
      setOrbitLockMode(false);

      return () => {
        controller.destroy();
        controllerRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [level?.id, gridConfig.width, gridConfig.height, gridConfig.cellSize]);

    // 테마 전환 시 기존 건설 데이터를 잃지 않고 3D 환경/색상 즉시 변경
    useEffect(() => {
      controllerRef.current?.scene.setTheme(theme);
    }, [theme]);

    // 수업 모드 가이드 표시 토글 즉시 반영
    useEffect(() => {
      controllerRef.current?.scene.setLessonGuide(
        lessonGuides ?? [],
        showLessonGuide,
      );
    }, [lessonGuides, showLessonGuide]);

    useEffect(() => {
      if (!lockedMemberIds) return;
      controllerRef.current?.scene.setLockedMemberIds(lockedMemberIds);
    }, [lockedMemberIds]);

    const handleCameraModeChange = (mode: CameraMode) => {
      setCameraMode(mode);
      controllerRef.current?.scene.setCameraMode(mode);
    };

    const handleResetCamera = () => {
      controllerRef.current?.scene.resetCamera();
    };

    const handleToggleGrid = (next: boolean) => {
      setShowGrid(next);
      controllerRef.current?.scene.setShowGrid(next);
    };

    const handleToggleOrbitLock = (next: boolean) => {
      setOrbitLockMode(next);
      controllerRef.current?.scene.setOrbitLockMode(next);
    };

    const handleStepRotate = (deltaDeg: number) => {
      controllerRef.current?.scene.rotateBy((deltaDeg * Math.PI) / 180, 0);
    };

    return (
      <div className="relative h-full w-full overflow-hidden bg-craft-paper">
        {/* Three.js 3D 캔버스 마운트 영역 */}
        <div
          ref={containerRef}
          className="absolute inset-0 select-none"
          style={{
            cursor: isSimulating || orbitLockMode ? 'grab' : 'crosshair',
          }}
        />

        {/* 깨짐 없는 HTML 플로팅 길이 · 비용 미리보기 배지 */}
        {preview?.visible && !isSimulating && (
          <div
            className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-full border px-3 py-1 text-xs font-extrabold shadow-md whitespace-nowrap ${
              preview.isTooLong || preview.isOverBudget
                ? 'bg-craft-danger text-white border-craft-danger'
                : 'bg-craft-surface/95 text-craft-ink border-craft-border-strong'
            }`}
            style={{
              left: Math.max(80, preview.screenX),
              top: Math.max(44, preview.screenY - 14),
            }}
          >
            {preview.isTooLong
              ? `최대 ${preview.maxLength}칸까지만 이을 수 있어요`
              : preview.isOverBudget
              ? '남은 돈이 부족해요'
              : `${preview.lengthCells}칸 · ₩${preview.cost.toLocaleString()}`}
          </div>
        )}

        {/* 상단 중앙 일시 안내 캡슐 */}
        {warningMsg && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 rounded-full bg-craft-danger px-4 py-2 text-xs font-extrabold text-white shadow-lg">
            {warningMsg}
          </div>
        )}

        {/* 좌하단 풍경 배지 & 미니멀 범례 캡슐 */}
        <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex flex-col items-start gap-1.5">
          {level && (
            <div className="rounded-full bg-craft-surface/90 border border-craft-border px-3 py-1 text-[11px] font-extrabold text-craft-ink shadow-xs backdrop-blur-xs">
              {getSceneryPresetForLevel(level.id).categoryLabel} · {getSceneryPresetForLevel(level.id).name}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 rounded-full bg-craft-surface/92 border border-craft-border px-4 py-2 text-xs font-bold text-craft-muted shadow-xs backdrop-blur-xs">
            <span className="flex items-center gap-1.5 text-craft-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-craft-amber" />
              고정 핀
            </span>
            <span className="text-craft-border-strong">|</span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-craft-sage" />
              안전
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-craft-amber" />
              주의
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-craft-danger" />
              위험
            </span>
          </div>
        </div>

        {/* 우하단 3D 카메라 시점 컨트롤 & 360° 회전 조작 (Tailwind + Headless UI) */}
        <div className="absolute bottom-4 right-4 z-10 flex flex-col items-end gap-1.5">
          {/* 1행: 45° 좌/우 360° 회전 + 시점 프리셋 */}
          <div className="flex items-center gap-1 rounded-full bg-craft-surface/92 border border-craft-border p-1 shadow-sm backdrop-blur-xs">
            <Button
              type="button"
              onClick={() => handleStepRotate(-45)}
              title="왼쪽으로 45° 회전"
              aria-label="왼쪽으로 45° 회전"
              className="cursor-pointer rounded-full px-2 py-1 text-xs font-extrabold text-craft-ink hover:bg-craft-subtle/70 transition-colors focus:outline-none"
            >
              ↺
            </Button>

            <RadioGroup
              value={cameraMode}
              onChange={handleCameraModeChange}
              aria-label="3D 카메라 시점 선택"
              className="flex items-center gap-1"
            >
              {CAMERA_MODE_OPTIONS.map((opt) => (
                <Radio
                  key={opt.id}
                  value={opt.id}
                  className={({ checked }) =>
                    `cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors focus:outline-none ${
                      checked
                        ? 'bg-craft-primary text-white shadow-xs'
                        : 'text-craft-ink hover:bg-craft-subtle/70'
                    }`
                  }
                >
                  {opt.label}
                </Radio>
              ))}
            </RadioGroup>

            <Button
              type="button"
              onClick={() => handleStepRotate(45)}
              title="오른쪽으로 45° 회전"
              aria-label="오른쪽으로 45° 회전"
              className="cursor-pointer rounded-full px-2 py-1 text-xs font-extrabold text-craft-ink hover:bg-craft-subtle/70 transition-colors focus:outline-none"
            >
              ↻
            </Button>
          </div>

          {/* 2행: 360° 드래그 회전 모드 · 격자 토글 · 시점 초기화 */}
          <div className="flex items-center gap-1 rounded-full bg-craft-surface/92 border border-craft-border p-1 shadow-sm backdrop-blur-xs">
            <Switch
              checked={orbitLockMode}
              onChange={handleToggleOrbitLock}
              title="좌클릭 드래그로 편하게 360° 회전하기"
              className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold transition-colors focus:outline-none ${
                orbitLockMode
                  ? 'bg-craft-primary text-white shadow-xs'
                  : 'text-craft-ink hover:bg-craft-subtle/70'
              }`}
            >
              360° 회전
            </Switch>

            <span className="h-3.5 w-px bg-craft-border-strong" />

            <Switch
              checked={showGrid}
              onChange={handleToggleGrid}
              title="모눈 격자 켜기/끄기"
              className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold transition-colors focus:outline-none ${
                showGrid
                  ? 'bg-craft-subtle text-craft-ink'
                  : 'text-craft-muted hover:bg-craft-subtle/60 hover:text-craft-ink'
              }`}
            >
              격자
            </Switch>

            <span className="h-3.5 w-px bg-craft-border-strong" />

            <Button
              type="button"
              onClick={handleResetCamera}
              title="시점 초기화"
              className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold text-craft-muted hover:bg-craft-subtle/70 hover:text-craft-ink transition-colors focus:outline-none"
            >
              초기화
            </Button>
          </div>

          <div className="pointer-events-none hidden sm:block rounded-full bg-craft-surface/85 border border-craft-border px-3 py-1 text-[11px] font-semibold text-craft-muted shadow-xs backdrop-blur-xs">
            {orbitLockMode
              ? '좌클릭 드래그: 360° 회전 · 휠: 줌 · 다시 건설하려면 도구 선택'
              : '우클릭/빈공간 드래그 · 방향키: 360° 회전 · 휠: 줌'}
          </div>
        </div>
      </div>
    );
  },
);
