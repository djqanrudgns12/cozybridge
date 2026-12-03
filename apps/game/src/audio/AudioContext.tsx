import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTheme } from '../styles/ThemeContext';
import {
  BGM_TRACKS,
  BgmEngine,
  resolveAutoTrack,
  type BgmMode,
  type BgmTrackId,
} from './bgm-engine';
import { SfxEngine, type SfxId } from './sfx-engine';

const STORAGE_KEY = 'cozybridge-bgm-settings';

interface PersistedBgmSettings {
  muted: boolean;
  sfxMuted: boolean;
  volume: number;
  mode: BgmMode;
}

const DEFAULT_SETTINGS: PersistedBgmSettings = {
  muted: false,
  sfxMuted: false,
  volume: 0.65,
  mode: 'auto',
};

function isValidTrackId(value: unknown): value is BgmTrackId {
  return typeof value === 'string' && BGM_TRACKS.some((t) => t.id === value);
}

function readSavedSettings(): PersistedBgmSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;

    const record = parsed as Record<string, unknown>;
    const muted =
      typeof record.muted === 'boolean' ? record.muted : DEFAULT_SETTINGS.muted;
    const sfxMuted =
      typeof record.sfxMuted === 'boolean'
        ? record.sfxMuted
        : DEFAULT_SETTINGS.sfxMuted;
    const volume =
      typeof record.volume === 'number' && Number.isFinite(record.volume)
        ? Math.max(0, Math.min(1, record.volume))
        : DEFAULT_SETTINGS.volume;
    const mode: BgmMode =
      record.mode === 'auto' || isValidTrackId(record.mode)
        ? record.mode
        : DEFAULT_SETTINGS.mode;

    return { muted, sfxMuted, volume, mode };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export interface AudioContextValue {
  muted: boolean;
  sfxMuted: boolean;
  volume: number;
  mode: BgmMode;
  activeTrackId: BgmTrackId;
  isPlaying: boolean;
  setMuted: (muted: boolean) => void;
  setSfxMuted: (muted: boolean) => void;
  toggleMuted: () => void;
  setVolume: (volume: number) => void;
  setMode: (mode: BgmMode) => void;
  setSimulating: (simulating: boolean) => void;
  playSfx: (id: SfxId) => void;
  unlockAudio: () => void;
}

const NOOP = () => {};

const DEFAULT_CONTEXT_VALUE: AudioContextValue = {
  muted: false,
  sfxMuted: false,
  volume: DEFAULT_SETTINGS.volume,
  mode: 'auto',
  activeTrackId: 'craft-morning',
  isPlaying: false,
  setMuted: NOOP,
  setSfxMuted: NOOP,
  toggleMuted: NOOP,
  setVolume: NOOP,
  setMode: NOOP,
  setSimulating: NOOP,
  playSfx: NOOP,
  unlockAudio: NOOP,
};

const AudioContext = createContext<AudioContextValue>(DEFAULT_CONTEXT_VALUE);

export function AudioProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const [settings, setSettings] = useState<PersistedBgmSettings>(readSavedSettings);
  const [isSimulating, setSimulating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const engineRef = useRef<BgmEngine | null>(null);
  const sfxEngineRef = useRef<SfxEngine | null>(null);
  const activeTrackId = useMemo(
    () =>
      settings.mode === 'auto'
        ? resolveAutoTrack(theme, isSimulating)
        : settings.mode,
    [isSimulating, settings.mode, theme],
  );

  // 설정 로컬 저장
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  // 오디오 엔진 수명주기 관리 (StrictMode 이중 마운트 안전)
  useEffect(() => {
    const engine = new BgmEngine({
      trackId: activeTrackId,
      volume: settings.volume,
      muted: settings.muted,
      onStateChange: setIsPlaying,
    });
    engineRef.current = engine;

    const sfxEngine = new SfxEngine({
      volume: settings.volume,
      muted: settings.sfxMuted,
    });
    sfxEngineRef.current = sfxEngine;

    const handleFirstGesture = () => {
      engine.unlock();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };

    const handleVisibilityChange = () => {
      engine.setHiddenPaused(document.hidden);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      engine.dispose();
      sfxEngine.dispose();
      if (engineRef.current === engine) {
        engineRef.current = null;
      }
      if (sfxEngineRef.current === sfxEngine) {
        sfxEngineRef.current = null;
      }
      setIsPlaying(false);
    };
    // 마운트 시 1회 생성하고 이후 변경은 아래 동기화 effect에서 반영합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setTrack(activeTrackId);
  }, [activeTrackId]);

  useEffect(() => {
    engineRef.current?.setVolume(settings.volume);
    sfxEngineRef.current?.setVolume(settings.volume);
  }, [settings.volume]);

  useEffect(() => {
    engineRef.current?.setMuted(settings.muted);
  }, [settings.muted]);

  useEffect(() => {
    sfxEngineRef.current?.setMuted(settings.sfxMuted);
  }, [settings.sfxMuted]);

  const unlockAudio = useCallback(() => {
    engineRef.current?.unlock();
  }, []);

  const playSfx = useCallback((id: SfxId) => {
    sfxEngineRef.current?.play(id);
  }, []);

  const setMuted = useCallback((muted: boolean) => {
    setSettings((prev) => ({ ...prev, muted }));
    if (!muted) {
      engineRef.current?.setMuted(false);
      engineRef.current?.unlock();
    }
  }, []);

  const setSfxMuted = useCallback((sfxMuted: boolean) => {
    setSettings((prev) => ({ ...prev, sfxMuted }));
    sfxEngineRef.current?.setMuted(sfxMuted);
    if (!sfxMuted) {
      sfxEngineRef.current?.play('place');
    }
  }, []);

  const toggleMuted = useCallback(() => {
    setSettings((prev) => {
      const nextMuted = !prev.muted;
      if (!nextMuted) {
        engineRef.current?.setMuted(false);
        engineRef.current?.unlock();
      }
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const setVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setSettings((prev) => {
      const nextMuted = clamped > 0 && prev.muted ? false : prev.muted;
      if (!nextMuted) {
        engineRef.current?.setMuted(false);
        engineRef.current?.unlock();
      }
      return { ...prev, volume: clamped, muted: nextMuted };
    });
  }, []);

  const setMode = useCallback((mode: BgmMode) => {
    setSettings((prev) => ({ ...prev, mode }));
    engineRef.current?.unlock();
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({
      muted: settings.muted,
      sfxMuted: settings.sfxMuted,
      volume: settings.volume,
      mode: settings.mode,
      activeTrackId,
      isPlaying,
      setMuted,
      setSfxMuted,
      toggleMuted,
      setVolume,
      setMode,
      setSimulating,
      playSfx,
      unlockAudio,
    }),
    [
      activeTrackId,
      isPlaying,
      playSfx,
      setMode,
      setMuted,
      setSfxMuted,
      setVolume,
      settings.mode,
      settings.muted,
      settings.sfxMuted,
      settings.volume,
      toggleMuted,
      unlockAudio,
    ],
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio(): AudioContextValue {
  return useContext(AudioContext);
}
