import { useEffect, useId, useRef, useState } from 'react';
import type { BridgeDesign } from '@cozybridge/domain';
import type { LevelDefinition } from '@cozybridge/content';
import {
  getSceneryPresetForLevel,
  StagePreview3D,
} from '../../game-canvas';
import { useTheme } from '../../styles/ThemeContext';

/**
 * 스테이지 / 다리 교실 지형 프리뷰 (실사 3D 라이브 디오라마 + WebGL 미지원 환경용 실사풍 SVG 폴백)
 */
export function StageTerrainPreviewSvg({
  level,
  className = '',
}: {
  level: LevelDefinition;
  className?: string;
}) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<StagePreview3D | null>(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const gradId = useId().replace(/:/g, '');

  const { width, height } = level.gridConfig;
  const pad = 1.5;
  const vbW = (width + pad * 2) * 10;
  const vbH = (height + pad * 2) * 10;

  const toX = (gx: number) => (gx + pad) * 10;
  const toY = (gy: number) => (gy + pad) * 10;

  const sortedAnchors = [...level.anchors].sort((a, b) => a.x - b.x);
  const leftAnchor = sortedAnchors[0];
  const rightAnchor = sortedAnchors[sortedAnchors.length - 1] ?? leftAnchor;
  const gapCells =
    leftAnchor && rightAnchor ? Math.abs(rightAnchor.x - leftAnchor.x) : 0;

  useEffect(() => {
    if (!containerRef.current) return;
    const controller = new StagePreview3D(level, theme);
    const ok = controller.mount(containerRef.current);
    if (!ok) {
      setHasWebGL(false);
      controller.destroy();
      return;
    }
    setHasWebGL(true);
    previewRef.current = controller;

    return () => {
      controller.destroy();
      previewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    previewRef.current?.setLevel(level);
  }, [level]);

  useEffect(() => {
    previewRef.current?.setTheme(theme);
  }, [theme]);

  // WebGL 폴백 SVG용 계곡 수면 높이 & 풍경 팔레트 계산
  const preset = getSceneryPresetForLevel(level.id);
  const maxTerrainY = level.terrain.reduce(
    (acc, t) => Math.max(acc, t.y),
    height,
  );
  const waterScreenY = toY(maxTerrainY - 0.55);
  const isNight = theme === 'night';
  const toCssHex = (num: number) => `#${num.toString(16).padStart(6, '0')}`;
  const skyTopHex = isNight ? '#070e1f' : toCssHex(preset.palette.skyTop);
  const skyMidHex = isNight ? '#16294b' : toCssHex(preset.palette.skyMid);
  const skyHorizonHex = isNight ? '#223863' : toCssHex(preset.palette.skyHorizon);
  const floorHex = isNight ? '#10243a' : toCssHex(preset.palette.waterColor);
  const backdropHex = isNight ? '#1d2d44' : toCssHex(preset.palette.backdropMain);
  const cliffHex = isNight ? '#2a313d' : toCssHex(preset.palette.cliffMain);
  const grassHex = isNight ? '#283c2a' : toCssHex(preset.palette.grassTop);

  return (
    <div
      className={`relative rounded-[14px] border border-craft-border overflow-hidden bg-slate-900/10 ${className}`}
    >
      {/* 실사 3D WebGL 캔버스 마운트 영역 */}
      <div
        ref={containerRef}
        className={`h-full w-full select-none ${hasWebGL ? 'cursor-grab active:cursor-grabbing' : 'hidden'}`}
      />

      {/* WebGL 미지원 환경(jsdom 테스트 등)용 실사풍 SVG 폴백 */}
      {!hasWebGL && (
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id={`sky-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTopHex} />
              <stop offset="65%" stopColor={skyMidHex} />
              <stop offset="100%" stopColor={skyHorizonHex} />
            </linearGradient>
            <linearGradient id={`water-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={floorHex} />
              <stop offset="100%" stopColor={isNight ? '#0b192b' : floorHex} />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width={vbW} height={vbH} fill={`url(#sky-${gradId})`} />

          {/* 원경 실루엣 */}
          <polygon
            points={`0,${waterScreenY} ${vbW * 0.18},${vbH * 0.34} ${vbW * 0.36},${vbH * 0.48} ${vbW * 0.54},${vbH * 0.24} ${vbW * 0.72},${vbH * 0.42} ${vbW * 0.88},${vbH * 0.30} ${vbW},${waterScreenY}`}
            fill={backdropHex}
            opacity="0.72"
          />

          {/* 하부 수면 / 도로 / 철로 / 협곡 바닥 */}
          <rect
            x="0"
            y={waterScreenY}
            width={vbW}
            height={vbH - waterScreenY}
            fill={`url(#water-${gradId})`}
          />

          {/* 지형 단면 */}
          {level.terrain.map((tile, idx) => (
            <g key={`tile-${idx}`}>
              <rect
                x={toX(tile.x) - 5}
                y={toY(tile.y)}
                width={10.4}
                height={vbH - toY(tile.y)}
                fill={cliffHex}
              />
              <rect
                x={toX(tile.x) - 5}
                y={toY(tile.y)}
                width={10.4}
                height={3.2}
                fill={grassHex}
              />
              <line
                x1={toX(tile.x) - 5}
                y1={toY(tile.y)}
                x2={toX(tile.x) + 5.2}
                y2={toY(tile.y)}
                stroke="#334155"
                strokeWidth={2.2}
              />
            </g>
          ))}

          {/* 출발 미니 트럭 & 도착 깃발 */}
          {leftAnchor && (
            <g
              transform={`translate(${toX(Math.max(1.5, leftAnchor.x - 2.6))}, ${toY(leftAnchor.y) - 6.5})`}
            >
              <rect x="0" y="0" width="9" height="5.5" rx="1" fill="#f4f5f7" />
              <rect x="9" y="-2.5" width="5" height="8" rx="1" fill="var(--cb-primary)" />
              <circle cx="3.5" cy="6.5" r="1.8" fill="#1e293b" />
              <circle cx="11" cy="6.5" r="1.8" fill="#1e293b" />
            </g>
          )}

          {rightAnchor && (
            <g
              transform={`translate(${toX(Math.min(width - 1.5, rightAnchor.x + 2.2))}, ${toY(rightAnchor.y) - 13})`}
            >
              <line x1="0" y1="0" x2="0" y2="13" stroke="#334155" strokeWidth="1.4" />
              <polygon points="0,0 10,3.5 0,7" fill="var(--cb-sage)" />
            </g>
          )}

          {/* 고정 핀 */}
          {level.anchors.map((anchor) => (
            <circle
              key={anchor.id}
              cx={toX(anchor.x)}
              cy={toY(anchor.y)}
              r={3.8}
              fill="var(--cb-amber)"
              stroke="#ffffff"
              strokeWidth={1.3}
            />
          ))}
        </svg>
      )}

      {/* 좌상단 풍경 테마 배지 */}
      <div className="pointer-events-none absolute top-3 left-3 rounded-full bg-craft-surface/90 border border-craft-border px-2.5 py-1 text-[11px] font-extrabold text-craft-ink shadow-xs backdrop-blur-xs">
        {String(preset.stepNumber).padStart(2, '0')} · {preset.name}
      </div>

      {/* 좌하단 거리 안내 캡슐 */}
      {gapCells > 0 && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-craft-surface/92 border border-craft-border px-3 py-1 text-xs font-bold text-craft-ink shadow-xs backdrop-blur-xs">
          연결 거리 {gapCells}칸 · 고정 핀 {level.anchors.length}곳
        </div>
      )}

      {/* 우하단 360° 미리보기 힌트 캡슐 */}
      {hasWebGL && (
        <div className="pointer-events-none hidden sm:block absolute bottom-3 right-3 rounded-full bg-craft-surface/85 border border-craft-border px-2.5 py-1 text-[11px] font-semibold text-craft-muted shadow-xs backdrop-blur-xs">
          드래그: 360° 미리보기 · 더블클릭: 초기화
        </div>
      )}
    </div>
  );
}

/**
 * 저장된 다리 도면 미니 썸네일 (현실 하늘·산맥 배경 + 강철 트러스 도면)
 */
export function MiniBridgeThumbSvg({
  design,
  className = '',
}: {
  design: Pick<BridgeDesign, 'nodes' | 'members'>;
  className?: string;
}) {
  const { theme } = useTheme();
  const gradId = useId().replace(/:/g, '');
  const nodes = Array.from(design.nodes?.values?.() ?? []);
  const members = Array.from(design.members?.values?.() ?? []);

  if (nodes.length === 0 || members.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-[10px] border border-craft-border bg-craft-paper text-xs font-semibold text-craft-muted ${className}`}
      >
        빈 도면
      </div>
    );
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }

  const spanX = Math.max(maxX - minX, 4);
  const spanY = Math.max(maxY - minY, 3);
  const pad = 1.6;
  const vbW = (spanX + pad * 2) * 10;
  const vbH = (spanY + pad * 2) * 10;

  const mapX = (x: number) => (x - minX + pad) * 10;
  const mapY = (y: number) => (y - minY + pad) * 10;
  const isNight = theme === 'night';

  return (
    <div
      className={`rounded-[10px] border border-craft-border overflow-hidden ${className}`}
    >
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={`thumb-sky-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isNight ? '#0a1326' : '#73b2e8'} />
            <stop offset="72%" stopColor={isNight ? '#1a2d4f' : '#d6eaf8'} />
            <stop offset="100%" stopColor={isNight ? '#102740' : '#42768f'} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width={vbW} height={vbH} fill={`url(#thumb-sky-${gradId})`} />
        <polygon
          points={`0,${vbH * 0.78} ${vbW * 0.25},${vbH * 0.42} ${vbW * 0.55},${vbH * 0.62} ${vbW * 0.8},${vbH * 0.36} ${vbW},${vbH * 0.78}`}
          fill={isNight ? '#1f2e47' : '#6f859c'}
          opacity="0.45"
        />

        {members.map((m) => {
          const s = design.nodes.get(m.startNodeId);
          const e = design.nodes.get(m.endNodeId);
          if (!s || !e) return null;
          return (
            <line
              key={m.id}
              x1={mapX(s.x)}
              y1={mapY(s.y)}
              x2={mapX(e.x)}
              y2={mapY(e.y)}
              stroke={isNight ? '#cbd5e1' : '#334155'}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
          );
        })}
        {nodes.map((n) => (
          <circle
            key={n.id}
            cx={mapX(n.x)}
            cy={mapY(n.y)}
            r={n.nodeType === 'anchor' ? 3.1 : 2.1}
            fill={n.nodeType === 'anchor' ? '#f59e0b' : '#475569'}
            stroke="#ffffff"
            strokeWidth={0.7}
          />
        ))}
      </svg>
    </div>
  );
}
