import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  BgmEngine,
  resolveAutoTrack,
} from '../audio/bgm-engine';
import { SfxEngine, type SfxId } from '../audio/sfx-engine';
import { AudioProvider, useAudio } from '../audio/AudioContext';
import { AudioControl } from '../components/ui/AudioControl';
import { ThemeProvider } from '../styles/ThemeContext';

function AudioTestProbe() {
  const { activeTrackId, mode, muted, sfxMuted, setSimulating } = useAudio();
  return (
    <div>
      <AudioControl />
      <div data-testid="audio-state">
        {`${mode}|${activeTrackId}|${muted ? 'muted' : 'on'}|${sfxMuted ? 'sfx-muted' : 'sfx-on'}`}
      </div>
      <button type="button" onClick={() => setSimulating(true)}>
        시뮬레이션 시작
      </button>
      <button type="button" onClick={() => setSimulating(false)}>
        시뮬레이션 정지
      </button>
    </div>
  );
}

describe('Cozybridge BGM 오디오 엔진 및 컨트롤 UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('resolveAutoTrack은 테마와 트럭 시뮬레이션 상태에 맞는 곡을 선택한다', () => {
    expect(resolveAutoTrack('craft', false)).toBe('craft-morning');
    expect(resolveAutoTrack('tactile', false)).toBe('craft-morning');
    expect(resolveAutoTrack('architect', false)).toBe('grid-lofi');
    expect(resolveAutoTrack('night', false)).toBe('grid-lofi');

    expect(resolveAutoTrack('craft', true)).toBe('truck-march');
    expect(resolveAutoTrack('night', true)).toBe('truck-march');
  });

  it('BgmEngine은 AudioContext가 없는 환경에서도 예외 없이 안전하게 동작한다', () => {
    const engine = new BgmEngine({ trackId: 'craft-morning', volume: 0.5 });
    expect(engine.isActivelyPlaying()).toBe(false);

    expect(() => {
      engine.unlock();
      engine.setTrack('grid-lofi');
      engine.setVolume(0.8);
      engine.setMuted(true);
      engine.setMuted(false);
      engine.setHiddenPaused(true);
      engine.setHiddenPaused(false);
      engine.dispose();
    }).not.toThrow();

    expect(engine.isActivelyPlaying()).toBe(false);
  });

  it('AudioControl 팝오버에서 음소거 스위치 토글 시 상태와 로컬 저장소에 반영된다', () => {
    render(
      <ThemeProvider>
        <AudioProvider>
          <AudioTestProbe />
        </AudioProvider>
      </ThemeProvider>,
    );

    expect(screen.getByTestId('audio-state').textContent).toBe(
      'auto|craft-morning|on|sfx-on',
    );

    // 팝오버 열기
    fireEvent.click(screen.getByTitle('배경 음악 설정'));

    const toggle = screen.getByRole('switch', { name: '배경 음악 켜기/끄기' });
    fireEvent.click(toggle);

    expect(screen.getByTestId('audio-state').textContent).toBe(
      'auto|craft-morning|muted|sfx-on',
    );
    expect(screen.getByText('음소거')).toBeDefined();

    const saved = JSON.parse(
      window.localStorage.getItem('cozybridge-bgm-settings') ?? '{}',
    ) as { muted?: boolean; sfxMuted?: boolean; mode?: string };
    expect(saved.muted).toBe(true);
    expect(saved.sfxMuted).toBe(false);
    expect(saved.mode).toBe('auto');
  });

  it('곡 선택과 자동 전환(트럭 시뮬레이션 포함)이 정상적으로 동작한다', () => {
    render(
      <ThemeProvider>
        <AudioProvider>
          <AudioTestProbe />
        </AudioProvider>
      </ThemeProvider>,
    );

    // 팝오버 열기 후 시안 2 선택
    fireEvent.click(screen.getByTitle('배경 음악 설정'));
    fireEvent.click(screen.getByText('모눈 스케치북 로파이'));

    expect(screen.getByTestId('audio-state').textContent).toBe(
      'grid-lofi|grid-lofi|on|sfx-on',
    );

    // 다시 자동 전환(추천)으로 복귀
    fireEvent.click(screen.getByText('자동 전환 (추천)'));
    expect(screen.getByTestId('audio-state').textContent).toBe(
      'auto|craft-morning|on|sfx-on',
    );

    // 시뮬레이션 시작 시 트럭 행진곡으로 자동 전환
    fireEvent.click(screen.getByText('시뮬레이션 시작'));
    expect(screen.getByTestId('audio-state').textContent).toBe(
      'auto|truck-march|on|sfx-on',
    );

    // 시뮬레이션 정지 시 원래 테마 곡으로 복귀
    fireEvent.click(screen.getByText('시뮬레이션 정지'));
    expect(screen.getByTestId('audio-state').textContent).toBe(
      'auto|craft-morning|on|sfx-on',
    );
  });

  it('SfxEngine은 9종 효과음 재생 및 제어 메서드를 예외 없이 수행한다', () => {
    const sfx = new SfxEngine({ volume: 0.7, muted: false });
    const allIds: SfxId[] = [
      'place',
      'delete',
      'undo',
      'clear',
      'truck-start',
      'snap',
      'success',
      'failure',
      'notice',
    ];

    expect(() => {
      for (const id of allIds) {
        sfx.play(id);
      }
      sfx.setVolume(0.4);
      sfx.setMuted(true);
      sfx.play('place');
      sfx.setMuted(false);
      sfx.dispose();
    }).not.toThrow();
  });

  it('AudioControl 팝오버에서 효과음 스위치를 토글하면 상태와 로컬 저장소에 반영된다', () => {
    render(
      <ThemeProvider>
        <AudioProvider>
          <AudioTestProbe />
        </AudioProvider>
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByTitle('배경 음악 설정'));

    const sfxToggle = screen.getByRole('switch', { name: '효과음 켜기/끄기' });
    fireEvent.click(sfxToggle);

    expect(screen.getByTestId('audio-state').textContent).toBe(
      'auto|craft-morning|on|sfx-muted',
    );

    const saved = JSON.parse(
      window.localStorage.getItem('cozybridge-bgm-settings') ?? '{}',
    ) as { sfxMuted?: boolean };
    expect(saved.sfxMuted).toBe(true);
  });
});
