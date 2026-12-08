import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LEVELS } from '@cozybridge/content';
import { ThemeProvider } from '../styles/ThemeContext';
import { StageSelectScreen } from '../screens/StageSelectScreen';
import {
  SCENERY_PRESETS_22,
  getSceneryPresetForLevel,
} from '../game-canvas';
import { buildLowPolyEnvironment } from '../game-canvas/lowpoly-environment';

describe('22종 스테이지 맞춤형 3D 풍경 프리셋 & 시안 도감 검증', () => {
  it('LEVELS 22개 전체가 22종의 고유 풍경 프리셋에 1:1 매칭되고 4개 카테고리를 포함한다', () => {
    expect(LEVELS).toHaveLength(22);
    expect(SCENERY_PRESETS_22).toHaveLength(22);

    const presetLevelIds = new Set(SCENERY_PRESETS_22.map((p) => p.levelId));
    const presetNames = new Set(SCENERY_PRESETS_22.map((p) => p.name));
    expect(presetLevelIds.size).toBe(22);
    expect(presetNames.size).toBe(22);

    for (const level of LEVELS) {
      const matched = getSceneryPresetForLevel(level.id);
      expect(matched.levelId).toBe(level.id);
    }

    const categories = new Set(SCENERY_PRESETS_22.map((p) => p.category));
    expect(categories).toEqual(
      new Set(['countryside', 'city', 'nature', 'coastal']),
    );
  });

  it('22개 스테이지 전부 주간(craft)과 야간(night) 3D 환경이 오류 없이 생성·업데이트·정리된다', () => {
    for (const level of LEVELS) {
      for (const themeId of ['craft', 'night'] as const) {
        const handle = buildLowPolyEnvironment(
          level,
          level.gridConfig,
          themeId,
          false,
        );
        expect(handle.preset.levelId).toBe(level.id);
        expect(handle.lighting.sunIntensity).toBeLessThanOrEqual(1.8);
        expect(handle.lighting.ambientIntensity).toBeGreaterThanOrEqual(0.35);
        expect(handle.group.children.length).toBeGreaterThan(0);

        handle.update(1.2, 0.016);
        const envScene = handle.createEnvScene();
        expect(envScene.children.length).toBeGreaterThan(0);

        handle.dispose();
      }
    }
  });

  it('StageSelectScreen: [풍경 시안 22종] 도감 모달이 열리고 카테고리 필터 및 카드 선택이 동작한다', async () => {
    render(
      <ThemeProvider>
        <StageSelectScreen onSelectLevel={vi.fn()} onBack={vi.fn()} />
      </ThemeProvider>,
    );

    const galleryBtn = await screen.findByText('풍경 시안 22종');
    fireEvent.click(galleryBtn);

    expect(
      await screen.findByText('22단계 맞춤형 3D 풍경 시안 도감'),
    ).toBeDefined();
    expect(screen.getByText('도시·도심 (6)')).toBeDefined();
    expect(screen.getByText('시골·전원 (5)')).toBeDefined();

    // 도시 탭으로 전환 후 도심 철도 고가 구간 카드 클릭
    fireEvent.click(screen.getByText('도시·도심 (6)'));
    const railCardTitle = await screen.findByText('도심 철도 고가 구간');
    fireEvent.click(railCardTitle);

    // 모달이 닫히고 우측 상세 카드가 10단계(도심 철도 고가 구간)로 전환됨
    expect(screen.getByText('10단계')).toBeDefined();
    expect(screen.getAllByText('바위섬 오르막 강').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('도심 철도 고가 구간').length).toBeGreaterThanOrEqual(1);
  });
});
