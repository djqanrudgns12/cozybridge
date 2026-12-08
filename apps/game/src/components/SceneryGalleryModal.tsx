import { useState } from 'react';
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Tab,
  TabGroup,
  TabList,
  TabPanel,
  TabPanels,
} from '@headlessui/react';
import {
  SCENERY_PRESETS_22,
  type SceneryCategory,
  type SceneryPreset,
} from '../game-canvas';
import { CloseIcon } from './ui/Icons';

interface SceneryGalleryModalProps {
  isOpen: boolean;
  selectedLevelId?: string;
  onSelectPresetLevel?: (levelId: string) => void;
  onClose: () => void;
}

const GALLERY_TABS: Array<{
  id: 'all' | SceneryCategory;
  label: string;
}> = [
  { id: 'all', label: '전체 22종' },
  { id: 'countryside', label: '시골·전원 (5)' },
  { id: 'city', label: '도시·도심 (6)' },
  { id: 'nature', label: '자연·계절 (6)' },
  { id: 'coastal', label: '해안·특수 (5)' },
];

function toHex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/**
 * 각 22종 풍경의 하늘·원경·건물/수목·다리·하부 바닥을 표현하는 2D 일러스트 시안 SVG
 */
export function SceneryIllustrationSvg({ preset }: { preset: SceneryPreset }) {
  const pal = preset.palette;
  const skyTop = toHex(pal.skyTop);
  const skyHorizon = toHex(pal.skyHorizon);
  const backMain = toHex(pal.backdropMain);
  const backAcc = toHex(pal.backdropAccent);
  const grass = toHex(pal.grassTop);
  const cliff = toHex(pal.cliffMain);
  const floor = toHex(pal.waterColor);
  const road = toHex(pal.roadBase);
  const accent = toHex(preset.accentBuildingColor);
  const gradId = `sc-${preset.id}`;

  const isCity = preset.category === 'city';
  const isCountry = preset.category === 'countryside';
  const isDryRoad = preset.floorType === 'dry_road';
  const isDryRail = preset.floorType === 'dry_railway';
  const isCloudSea = preset.floorType === 'cloud_sea';
  const isWaterfall = preset.floorType === 'waterfall';
  const isDesert = preset.floorType === 'dry_canyon';

  return (
    <svg viewBox="0 0 240 120" className="w-full h-28 rounded-[12px] block">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyHorizon} />
        </linearGradient>
      </defs>

      <rect width="240" height="120" fill={`url(#${gradId})`} />

      {/* 원경: 도시 스카이라인 vs 자연 구릉/산맥 */}
      {isCity || preset.backdropType === 'industrial_port' || preset.backdropType === 'bay_metropolis' ? (
        <g opacity="0.88">
          <rect x="14" y="34" width="16" height="50" fill={backMain} rx="1" />
          <rect x="34" y="24" width="18" height="60" fill={backAcc} rx="1" />
          <rect x="56" y="40" width="14" height="44" fill={backMain} rx="1" />
          <rect x="168" y="32" width="18" height="52" fill={backMain} rx="1" />
          <rect x="190" y="20" width="20" height="64" fill={backAcc} rx="1" />
          <rect x="214" y="38" width="14" height="46" fill={backMain} rx="1" />
        </g>
      ) : (
        <path
          d={`M0,84 L28,${isDesert ? 48 : 54} L62,64 L96,${isDesert ? 44 : 40} L134,58 L174,42 L210,56 L240,84 Z`}
          fill={backMain}
          opacity="0.82"
        />
      )}

      {/* 하부 바닥 */}
      <rect x="0" y="84" width="240" height="36" fill={floor} />
      {isDryRoad && (
        <g>
          <rect x="108" y="84" width="24" height="36" fill="#434851" />
          <line x1="120" y1="86" x2="120" y2="118" stroke="#eab308" strokeWidth="1.5" strokeDasharray="4 3" />
        </g>
      )}
      {isDryRail && (
        <g>
          <rect x="106" y="84" width="28" height="36" fill="#78716c" />
          <line x1="114" y1="84" x2="114" y2="120" stroke="#334155" strokeWidth="1.6" />
          <line x1="126" y1="84" x2="126" y2="120" stroke="#334155" strokeWidth="1.6" />
        </g>
      )}
      {isCloudSea && (
        <g fill="#f1f5f9" opacity="0.85">
          <ellipse cx="64" cy="96" rx="48" ry="12" />
          <ellipse cx="132" cy="100" rx="58" ry="14" />
          <ellipse cx="192" cy="95" rx="42" ry="11" />
        </g>
      )}
      {isWaterfall && (
        <g>
          <rect x="108" y="64" width="18" height="34" fill="#bae6fd" opacity="0.8" />
          <ellipse cx="117" cy="98" rx="18" ry="5" fill="#e0f2fe" opacity="0.7" />
        </g>
      )}

      {/* 좌/우 언덕 및 도로 */}
      <polygon points="0,70 68,70 74,120 0,120" fill={cliff} />
      <polygon points="172,70 240,70 240,120 166,120" fill={cliff} />
      <rect x="0" y="68" width="68" height="6" fill={grass} />
      <rect x="172" y="68" width="68" height="6" fill={grass} />
      <rect x="0" y="66" width="66" height="4" fill={road} />
      <rect x="174" y="66" width="66" height="4" fill={road} />

      {/* 테마별 대표 소품 */}
      {isCountry && (
        <g>
          <rect x="18" y="51" width="18" height="15" fill="#eae4d7" />
          <polygon points="16,51 27,42 38,51" fill={accent} />
          <circle cx="204" cy="56" r="8" fill={backAcc} />
          <rect x="202.5" y="62" width="3" height="6" fill="#5c4033" />
        </g>
      )}
      {isCity && (
        <g>
          <rect x="16" y="42" width="18" height="24" fill={accent} rx="1" />
          <rect x="38" y="48" width="14" height="18" fill={backMain} rx="1" />
          <rect x="188" y="44" width="18" height="22" fill={accent} rx="1" />
          <rect x="210" y="38" width="16" height="28" fill={backMain} rx="1" />
        </g>
      )}
      {!isCountry && !isCity && (
        <g>
          {isDesert ? (
            <rect x="24" y="50" width="4" height="16" rx="2" fill="#4e7a4b" />
          ) : preset.propStyle === 'fishing_lighthouse' ? (
            <g>
              <rect x="22" y="44" width="7" height="22" fill="#f8fafc" />
              <rect x="22" y="50" width="7" height="5" fill={accent} />
              <circle cx="25.5" cy="42" r="2.5" fill="#fde047" />
            </g>
          ) : (
            <g>
              <polygon points="24,44 16,66 32,66" fill={accent} />
              <polygon points="204,46 196,66 212,66" fill={backAcc} />
            </g>
          )}
        </g>
      )}

      {/* 트러스 다리 실루엣 */}
      <g stroke="#334155" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <line x1="66" y1="68" x2="174" y2="68" />
        <polyline points="66,68 93,54 120,68 147,54 174,68" strokeWidth="1.6" />
        <line x1="93" y1="54" x2="147" y2="54" strokeWidth="1.6" />
      </g>
    </svg>
  );
}

/**
 * 22종 풍경 시안 갤러리 모달 (Tailwind CSS + Headless UI)
 */
export function SceneryGalleryModal({
  isOpen,
  selectedLevelId,
  onSelectPresetLevel,
  onClose,
}: SceneryGalleryModalProps) {
  const [tabIndex, setTabIndex] = useState(0);

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs transition-opacity" />

      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="flex max-h-[88vh] w-full max-w-5xl flex-col rounded-[22px] border-[1.5px] border-craft-border bg-craft-surface shadow-xl overflow-hidden">
          {/* 헤더 */}
          <div className="flex items-center justify-between gap-4 border-b border-craft-border bg-craft-bg px-6 py-4">
            <div>
              <DialogTitle className="text-lg font-extrabold text-craft-ink">
                22단계 맞춤형 3D 풍경 시안 도감
              </DialogTitle>
              <p className="mt-0.5 text-xs font-semibold text-craft-muted">
                시골·도시·자연·해안 22종 풍경이 각 스테이지와 1:1로 어울리게 적용됩니다. 카드를 누르면 해당 단계로 바로 이동해요.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-craft-border bg-craft-surface text-craft-ink hover:bg-craft-subtle transition-colors cursor-pointer"
            >
              <CloseIcon size={16} />
            </button>
          </div>

          {/* 탭 및 22장 카드 그리드 */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <TabGroup selectedIndex={tabIndex} onChange={setTabIndex}>
              <TabList className="flex flex-wrap gap-2 mb-5">
                {GALLERY_TABS.map((tab) => (
                  <Tab
                    key={tab.id}
                    className="rounded-full border-[1.5px] border-craft-border bg-craft-bg px-3.5 py-1.5 text-xs font-extrabold text-craft-muted transition-colors data-selected:border-craft-primary data-selected:bg-craft-primary data-selected:text-white hover:border-craft-border-strong focus:outline-none cursor-pointer"
                  >
                    {tab.label}
                  </Tab>
                ))}
              </TabList>

              <TabPanels>
                {GALLERY_TABS.map((tab) => {
                  const items =
                    tab.id === 'all'
                      ? SCENERY_PRESETS_22
                      : SCENERY_PRESETS_22.filter((p) => p.category === tab.id);

                  return (
                    <TabPanel key={tab.id} className="focus:outline-none">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {items.map((preset) => {
                          const isCurrent = preset.levelId === selectedLevelId;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                onSelectPresetLevel?.(preset.levelId);
                                onClose();
                              }}
                              className={`flex flex-col text-left rounded-[16px] border-[1.5px] p-3.5 transition-all cursor-pointer ${
                                isCurrent
                                  ? 'border-craft-primary bg-craft-bg ring-2 ring-craft-primary/20 shadow-sm'
                                  : 'border-craft-border bg-craft-surface hover:border-craft-border-strong hover:bg-craft-bg/60'
                              }`}
                            >
                              <SceneryIllustrationSvg preset={preset} />

                              <div className="mt-3 flex items-center justify-between gap-2">
                                <span className="rounded-full bg-craft-subtle px-2.5 py-0.5 text-[11px] font-extrabold text-craft-ink">
                                  {String(preset.stepNumber).padStart(2, '0')}단계 · {preset.categoryLabel}
                                </span>
                                <div className="flex items-center gap-1">
                                  {preset.palette.swatchHex.map((hex, i) => (
                                    <span
                                      key={i}
                                      className="inline-block h-3 w-3 rounded-full border border-black/15"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </div>
                              </div>

                              <div className="mt-2 text-sm font-extrabold text-craft-ink">
                                {preset.name}
                              </div>
                              <div className="mt-0.5 text-[11px] font-bold text-craft-primary">
                                {preset.subtitle}
                              </div>
                              <p className="mt-1.5 text-xs text-craft-muted leading-relaxed line-clamp-2">
                                {preset.summary}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </TabPanel>
                  );
                })}
              </TabPanels>
            </TabGroup>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
