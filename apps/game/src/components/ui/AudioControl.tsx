import {
  Popover,
  PopoverButton,
  PopoverPanel,
  Switch,
} from '@headlessui/react';
import { BGM_TRACKS, type BgmMode } from '../../audio/bgm-engine';
import { useAudio } from '../../audio/AudioContext';
import {
  MusicNoteIcon,
  VolumeMuteIcon,
  VolumeOnIcon,
} from './Icons';

interface AudioControlProps {
  compact?: boolean;
}

/**
 * 배경 음악(BGM) 켜기/끄기, 음량 조절, 곡 선택 팝오버 (Headless UI Popover + Switch)
 */
export function AudioControl({ compact = false }: AudioControlProps) {
  const {
    muted,
    sfxMuted,
    volume,
    mode,
    activeTrackId,
    isPlaying,
    setMuted,
    setSfxMuted,
    setVolume,
    setMode,
    unlockAudio,
  } = useAudio();

  const currentTrack =
    BGM_TRACKS.find((t) => t.id === activeTrackId) ?? BGM_TRACKS[0];
  const volumePercent = Math.round(volume * 100);

  return (
    <Popover className="relative">
      <PopoverButton
        title="배경 음악 설정"
        aria-label="배경 음악 설정"
        onClick={unlockAudio}
        className={`
          flex items-center gap-1.5 rounded-[12px] bg-craft-surface border-[1.5px] border-craft-border-strong
          text-craft-ink hover:bg-craft-subtle/70 transition-colors cursor-pointer focus:outline-none
          ${compact ? 'px-2 py-1.5 text-xs font-semibold' : 'px-3 py-2 text-xs font-bold shadow-xs'}
        `}
      >
        <span className="relative flex items-center justify-center shrink-0">
          {muted ? (
            <VolumeMuteIcon size={compact ? 15 : 16} className="text-craft-muted" />
          ) : (
            <VolumeOnIcon size={compact ? 15 : 16} className="text-craft-primary" />
          )}
          {compact && !muted && isPlaying && (
            <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-craft-sage" />
          )}
        </span>
        {!compact && <span>{muted ? '음소거' : '음악'}</span>}
      </PopoverButton>

      <PopoverPanel
        anchor="bottom end"
        className="z-50 mt-2 w-80 rounded-[18px] bg-craft-surface border-[1.5px] border-craft-border p-3.5 shadow-xl focus:outline-none"
      >
        <div className="flex flex-col gap-3">
          {/* 상단 헤더 + 켜기/끄기 Switch */}
          <div className="flex items-center justify-between gap-3 pb-2 border-b border-craft-border">
            <div className="flex items-center gap-2 min-w-0">
              <MusicNoteIcon size={15} className="text-craft-primary shrink-0" />
              <span className="text-xs font-extrabold text-craft-ink truncate">
                배경 음악 (BGM)
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-craft-muted">
                {muted ? '꺼짐' : '켜짐'}
              </span>
              <Switch
                checked={!muted}
                onChange={(enabled) => setMuted(!enabled)}
                aria-label="배경 음악 켜기/끄기"
                className={`
                  relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-transparent
                  transition-colors duration-200 focus:outline-none
                  ${!muted ? 'bg-craft-primary' : 'bg-craft-border-strong'}
                `}
              >
                <span
                  aria-hidden="true"
                  className={`
                    pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 mt-[1px]
                    ${!muted ? 'translate-x-4 ml-[1px]' : 'translate-x-0 ml-[1px]'}
                  `}
                />
              </Switch>
            </div>
          </div>

          {/* 효과음 (SFX) 켜기/끄기 */}
          <div className="flex items-center justify-between gap-3 rounded-[12px] bg-craft-subtle/50 border border-craft-border px-3 py-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-craft-ink">효과음 (SFX)</div>
              <div className="text-[11px] text-craft-muted truncate">
                나무 블록·트럭·성공 팡파레 소리
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-craft-muted">
                {sfxMuted ? '꺼짐' : '켜짐'}
              </span>
              <Switch
                checked={!sfxMuted}
                onChange={(enabled) => setSfxMuted(!enabled)}
                aria-label="효과음 켜기/끄기"
                className={`
                  relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border border-transparent
                  transition-colors duration-200 focus:outline-none
                  ${!sfxMuted ? 'bg-craft-primary' : 'bg-craft-border-strong'}
                `}
              >
                <span
                  aria-hidden="true"
                  className={`
                    pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 mt-[1px]
                    ${!sfxMuted ? 'translate-x-4 ml-[1px]' : 'translate-x-0 ml-[1px]'}
                  `}
                />
              </Switch>
            </div>
          </div>

          {/* 음량 슬라이더 */}
          <div className="flex items-center gap-2.5 rounded-[12px] bg-craft-subtle/50 border border-craft-border px-3 py-2">
            <span className="text-xs font-bold text-craft-ink shrink-0">음량</span>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volumePercent}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              aria-label="배경 음악 음량"
              className="flex-1 accent-craft-primary cursor-pointer"
            />
            <span className="w-9 text-right text-xs font-extrabold tabular-nums text-craft-ink">
              {muted ? '0%' : `${volumePercent}%`}
            </span>
          </div>

          {/* 곡 선택 리스트 */}
          <div className="flex flex-col gap-1.5">
            {renderModeButton({
              optionMode: 'auto',
              title: '자동 전환 (추천)',
              subtitle: '상황 맞춤',
              desc: '테마와 트럭 시험에 맞춰 자동 변경',
              currentMode: mode,
              activeTrackId,
              onSelect: setMode,
            })}

            {BGM_TRACKS.map((track) =>
              renderModeButton({
                optionMode: track.id,
                title: track.title,
                subtitle: track.subtitle,
                desc: track.desc,
                currentMode: mode,
                activeTrackId,
                onSelect: setMode,
              }),
            )}
          </div>

          {/* 하단 현재 재생 상태 표시 */}
          <div className="flex items-center gap-2 pt-2 border-t border-craft-border text-xs text-craft-muted">
            {muted ? (
              <span>배경 음악이 꺼져 있어요</span>
            ) : isPlaying ? (
              <>
                <span className="h-2 w-2 rounded-full bg-craft-sage shrink-0" />
                <span className="truncate font-semibold text-craft-ink">
                  재생 중 · {currentTrack.title}
                </span>
              </>
            ) : (
              <span>화면을 클릭하면 음악이 시작돼요</span>
            )}
          </div>
        </div>
      </PopoverPanel>
    </Popover>
  );
}

interface ModeButtonParams {
  optionMode: BgmMode;
  title: string;
  subtitle: string;
  desc: string;
  currentMode: BgmMode;
  activeTrackId: string;
  onSelect: (mode: BgmMode) => void;
}

function renderModeButton({
  optionMode,
  title,
  subtitle,
  desc,
  currentMode,
  activeTrackId,
  onSelect,
}: ModeButtonParams) {
  const isSelected = currentMode === optionMode;
  const isActiveAutoTrack =
    currentMode === 'auto' && optionMode === activeTrackId;

  return (
    <button
      key={optionMode}
      type="button"
      onClick={() => onSelect(optionMode)}
      className={`
        flex items-center justify-between gap-2.5 rounded-[12px] px-2.5 py-2 text-left transition-all cursor-pointer border
        ${
          isSelected
            ? 'bg-craft-subtle/80 border-craft-primary ring-1 ring-craft-primary/30'
            : 'bg-craft-surface border-craft-border hover:bg-craft-subtle/50'
        }
      `}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-craft-ink truncate">
            {title}
          </span>
          <span className="text-[11px] font-semibold text-craft-muted shrink-0">
            {subtitle}
          </span>
        </div>
        <div className="text-[11px] text-craft-muted truncate mt-0.5">
          {desc}
        </div>
      </div>

      {isSelected ? (
        <span className="text-xs font-extrabold text-craft-primary shrink-0">
          사용 중
        </span>
      ) : isActiveAutoTrack ? (
        <span className="text-[11px] font-bold text-craft-sage shrink-0">
          재생 중
        </span>
      ) : null}
    </button>
  );
}
