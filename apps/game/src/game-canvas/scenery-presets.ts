import type { ThemeId } from '../styles/design-tokens';

export type SceneryCategory = 'countryside' | 'city' | 'nature' | 'coastal';

export type FloorType =
  | 'brook'
  | 'river'
  | 'canal'
  | 'lake'
  | 'harbor'
  | 'dry_road'
  | 'dry_railway'
  | 'dry_canyon'
  | 'cloud_sea'
  | 'frozen_river'
  | 'waterfall';

export type RoadStyle =
  | 'country_dirt'
  | 'country_lane'
  | 'farm_paved'
  | 'city_avenue'
  | 'city_brick'
  | 'city_overpass'
  | 'forest_timber'
  | 'desert_sandstone'
  | 'park_promenade'
  | 'harbor_concrete'
  | 'snow_plowed'
  | 'highland_stone';

export type GuardStyle =
  | 'wood_fence'
  | 'stone_curb'
  | 'city_lamppost'
  | 'brick_iron'
  | 'highway_barrier'
  | 'timber_log'
  | 'park_lamp'
  | 'harbor_bollard'
  | 'snow_pole'
  | 'lookout_rail'
  | 'bridge_arch';

export type BackdropType =
  | 'rolling_meadow'
  | 'country_hills'
  | 'city_skyline'
  | 'european_oldtown'
  | 'pine_forest'
  | 'autumn_ridge'
  | 'red_mesa'
  | 'limestone_gorge'
  | 'cherry_park'
  | 'basalt_waterfall'
  | 'harbor_horizon'
  | 'nordic_snow_hills'
  | 'cloud_peaks'
  | 'industrial_port'
  | 'bay_metropolis';

export type PropStyle =
  | 'farm_homestead'
  | 'willow_village'
  | 'rice_terrace'
  | 'ranch_windmill'
  | 'flower_meadow'
  | 'urban_canal'
  | 'riverfront_park'
  | 'brick_oldtown'
  | 'hillside_suburb'
  | 'urban_rail_corridor'
  | 'modern_waterfront'
  | 'lumber_camp'
  | 'autumn_pavilion'
  | 'desert_cactus'
  | 'gorge_conifers'
  | 'sakura_lakeside'
  | 'mossy_waterfall'
  | 'fishing_lighthouse'
  | 'nordic_cabins'
  | 'highland_observatory'
  | 'container_terminal'
  | 'harbor_gateway';

export type AmbientMotion =
  | 'birds'
  | 'traffic'
  | 'train'
  | 'boats'
  | 'leaves'
  | 'snow'
  | 'clouds'
  | 'mist'
  | 'none';

export interface SceneryPalette {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  cloudColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fillIntensity: number;
  grassTop: number;
  grassDeep: number;
  cliffMain: number;
  cliffDark: number;
  shoreColor: number;
  waterColor: number;
  waterSunColor: number;
  backdropMain: number;
  backdropSecondary: number;
  backdropAccent: number;
  roadBase: number;
  roadCurb: number;
  abutmentColor: number;
  /** 4색 팔레트 스와치 (UI 카드/시안 표시용) */
  swatchHex: readonly [string, string, string, string];
}

export interface SceneryPreset {
  readonly id: string;
  readonly stepNumber: number;
  readonly levelId: string;
  readonly name: string;
  readonly category: SceneryCategory;
  readonly categoryLabel: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly floorType: FloorType;
  readonly roadStyle: RoadStyle;
  readonly guardStyle: GuardStyle;
  readonly backdropType: BackdropType;
  readonly propStyle: PropStyle;
  readonly ambientMotion: AmbientMotion;
  readonly accentBuildingColor: number;
  readonly palette: SceneryPalette;
}

export const SCENERY_CATEGORY_LABELS: Record<SceneryCategory, string> = {
  countryside: '시골·전원',
  city: '도시·도심',
  nature: '자연·계절',
  coastal: '해안·특수',
};

/**
 * 22개 캠페인 스테이지(1~22단계)에 1:1 매칭되는 일관된 3D 풍경 프리셋 22종
 * - 눈부심 없는 저반사 색조 & 대기 그라데이션 기반
 * - 산/바다/도로가 쌩뚱맞게 섞이지 않도록 지형·바닥·도로·소품·원경을 하나의 테마로 통일
 */
export const SCENERY_PRESETS_22: readonly SceneryPreset[] = [
  // ─── 1~5단계: 시골 · 전원 (5종) ───
  {
    id: 'scenery-01',
    stepNumber: 1,
    levelId: 'level-001',
    name: '햇살 시골 농장 개울',
    category: 'countryside',
    categoryLabel: '시골·전원',
    subtitle: '흙길 · 목재 울타리 · 붉은 헛간과 개울',
    summary:
      '완만한 풀밭 언덕 사이로 맑은 시골 개울이 흐르고, 나무 울타리를 따라 붉은 지붕 헛간과 풍차가 놓인 전원 풍경.',
    floorType: 'brook',
    roadStyle: 'country_dirt',
    guardStyle: 'wood_fence',
    backdropType: 'rolling_meadow',
    propStyle: 'farm_homestead',
    ambientMotion: 'birds',
    accentBuildingColor: 0xb54b38,
    palette: {
      skyTop: 0x5c96c8,
      skyMid: 0x9ec4e2,
      skyHorizon: 0xd9e8f2,
      cloudColor: 0xf4f7fa,
      fogColor: 0xd2e1ec,
      fogNear: 58,
      fogFar: 195,
      sunColor: 0xfff0d4,
      sunIntensity: 1.42,
      ambientColor: 0xf7efe4,
      ambientIntensity: 0.28,
      hemiSky: 0x9fc4e3,
      hemiGround: 0x574e3d,
      hemiIntensity: 0.54,
      fillIntensity: 0.24,
      grassTop: 0x5d7f46,
      grassDeep: 0x456333,
      cliffMain: 0x6f604d,
      cliffDark: 0x4d4133,
      shoreColor: 0x8d7d64,
      waterColor: 0x2d6d7a,
      waterSunColor: 0xeedfc4,
      backdropMain: 0x5a7948,
      backdropSecondary: 0x4b6840,
      backdropAccent: 0x738e58,
      roadBase: 0x8f7758,
      roadCurb: 0x6f5b43,
      abutmentColor: 0x746c60,
      swatchHex: ['#9EC4E2', '#5D7F46', '#B54B38', '#2D6D7A'],
    },
  },
  {
    id: 'scenery-02',
    stepNumber: 2,
    levelId: 'level-013',
    name: '버드나무 시골 마을천',
    category: 'countryside',
    categoryLabel: '시골·전원',
    subtitle: '마을 1차선 길 · 나무 난간 · 버드나무 시냇물',
    summary:
      '수양버들이 물가에 드리워진 아담한 시골 마을. 기와·박공 지붕 집들과 돌담, 작은 정자가 개울을 감싸고 있습니다.',
    floorType: 'brook',
    roadStyle: 'country_lane',
    guardStyle: 'wood_fence',
    backdropType: 'country_hills',
    propStyle: 'willow_village',
    ambientMotion: 'birds',
    accentBuildingColor: 0x8c5a3c,
    palette: {
      skyTop: 0x6398c4,
      skyMid: 0xa6c7df,
      skyHorizon: 0xdde8ed,
      cloudColor: 0xf3f6f8,
      fogColor: 0xd5e2e8,
      fogNear: 56,
      fogFar: 190,
      sunColor: 0xfff1d9,
      sunIntensity: 1.38,
      ambientColor: 0xf4eee5,
      ambientIntensity: 0.28,
      hemiSky: 0xa3c6df,
      hemiGround: 0x564e3f,
      hemiIntensity: 0.54,
      fillIntensity: 0.23,
      grassTop: 0x5a7b49,
      grassDeep: 0x446036,
      cliffMain: 0x6c6559,
      cliffDark: 0x4b463e,
      shoreColor: 0x8c816d,
      waterColor: 0x316d75,
      waterSunColor: 0xeee1c9,
      backdropMain: 0x55714c,
      backdropSecondary: 0x486244,
      backdropAccent: 0x718b5d,
      roadBase: 0x6f6c64,
      roadCurb: 0x8a8376,
      abutmentColor: 0x6e695f,
      swatchHex: ['#A6C7DF', '#5A7B49', '#8C5A3C', '#316D75'],
    },
  },
  {
    id: 'scenery-03',
    stepNumber: 3,
    levelId: 'level-014',
    name: '논두렁 시골 저수지',
    category: 'countryside',
    categoryLabel: '시골·전원',
    subtitle: '농로 · 석축 교대 · 계단식 논과 연못',
    summary:
      '잔잔한 저수지 한가운데 디딤돌이 놓이고, 뒤편 완만한 언덕에 계단식 논과 농기계 창고, 갈대밭이 펼쳐진 들녘.',
    floorType: 'lake',
    roadStyle: 'country_dirt',
    guardStyle: 'stone_curb',
    backdropType: 'rolling_meadow',
    propStyle: 'rice_terrace',
    ambientMotion: 'birds',
    accentBuildingColor: 0x4a7558,
    palette: {
      skyTop: 0x6497bf,
      skyMid: 0xa8c9df,
      skyHorizon: 0xdee8ea,
      cloudColor: 0xf2f5f7,
      fogColor: 0xd6e2e5,
      fogNear: 58,
      fogFar: 195,
      sunColor: 0xfff0d0,
      sunIntensity: 1.4,
      ambientColor: 0xf5efe2,
      ambientIntensity: 0.28,
      hemiSky: 0xa2c5de,
      hemiGround: 0x58523f,
      hemiIntensity: 0.54,
      fillIntensity: 0.24,
      grassTop: 0x688446,
      grassDeep: 0x4e6734,
      cliffMain: 0x6a6355,
      cliffDark: 0x4a453b,
      shoreColor: 0x887d65,
      waterColor: 0x2c686e,
      waterSunColor: 0xebdfc6,
      backdropMain: 0x647d4a,
      backdropSecondary: 0x52693e,
      backdropAccent: 0x839655,
      roadBase: 0x8c7a5b,
      roadCurb: 0x736c60,
      abutmentColor: 0x6d685e,
      swatchHex: ['#A8C9DF', '#688446', '#8C7A5B', '#2C686E'],
    },
  },
  {
    id: 'scenery-04',
    stepNumber: 4,
    levelId: 'level-002',
    name: '목장 초원 구릉',
    category: 'countryside',
    categoryLabel: '시골·전원',
    subtitle: '목장 포장길 · 하얀 목책 · 사일로와 풍차',
    summary:
      '넓은 목초지 하천을 건너는 구간. 하얀 목책을 따라 목장 헛간과 곡물 사일로, 둥근 건초 더미가 이어집니다.',
    floorType: 'river',
    roadStyle: 'farm_paved',
    guardStyle: 'wood_fence',
    backdropType: 'rolling_meadow',
    propStyle: 'ranch_windmill',
    ambientMotion: 'birds',
    accentBuildingColor: 0xc2543f,
    palette: {
      skyTop: 0x588fc2,
      skyMid: 0x9bc2e0,
      skyHorizon: 0xd9e8f1,
      cloudColor: 0xf4f7fa,
      fogColor: 0xd0e0eb,
      fogNear: 60,
      fogFar: 205,
      sunColor: 0xfff2d8,
      sunIntensity: 1.44,
      ambientColor: 0xf6f0e6,
      ambientIntensity: 0.28,
      hemiSky: 0x9cc3e2,
      hemiGround: 0x56503e,
      hemiIntensity: 0.54,
      fillIntensity: 0.24,
      grassTop: 0x628547,
      grassDeep: 0x496734,
      cliffMain: 0x6d614f,
      cliffDark: 0x4c4337,
      shoreColor: 0x8e8068,
      waterColor: 0x266376,
      waterSunColor: 0xf0e3ca,
      backdropMain: 0x5c7c4a,
      backdropSecondary: 0x4d6a3f,
      backdropAccent: 0x769458,
      roadBase: 0x5a5e63,
      roadCurb: 0x9b9588,
      abutmentColor: 0x726a5e,
      swatchHex: ['#9BC2E0', '#628547', '#C2543F', '#266376'],
    },
  },
  {
    id: 'scenery-05',
    stepNumber: 5,
    levelId: 'level-015',
    name: '유채꽃 언덕 시골길',
    category: 'countryside',
    categoryLabel: '시골·전원',
    subtitle: '석재 연석 길 · 꽃밭 구릉 · 파스텔 전원주택',
    summary:
      '완만한 내리막 언덕을 따라 노란 유채꽃과 연보라 라벤더 밭이 펼쳐지고, 파스텔 지붕 시골집과 사이프러스 나무가 어우러진 들판.',
    floorType: 'brook',
    roadStyle: 'country_lane',
    guardStyle: 'stone_curb',
    backdropType: 'country_hills',
    propStyle: 'flower_meadow',
    ambientMotion: 'birds',
    accentBuildingColor: 0xd49642,
    palette: {
      skyTop: 0x6194c4,
      skyMid: 0xa4c6e2,
      skyHorizon: 0xe3eaf0,
      cloudColor: 0xf5f7f9,
      fogColor: 0xd9e3ec,
      fogNear: 58,
      fogFar: 195,
      sunColor: 0xfff0d2,
      sunIntensity: 1.4,
      ambientColor: 0xf7efe4,
      ambientIntensity: 0.29,
      hemiSky: 0xa5c7e3,
      hemiGround: 0x5b513d,
      hemiIntensity: 0.54,
      fillIntensity: 0.24,
      grassTop: 0x678548,
      grassDeep: 0x4d6836,
      cliffMain: 0x72695b,
      cliffDark: 0x514a40,
      shoreColor: 0x92856f,
      waterColor: 0x2e6b78,
      waterSunColor: 0xf0e1c4,
      backdropMain: 0x627c4b,
      backdropSecondary: 0x536b43,
      backdropAccent: 0xc9a841,
      roadBase: 0x66686c,
      roadCurb: 0x918a7d,
      abutmentColor: 0x766e62,
      swatchHex: ['#A4C6E2', '#678548', '#D49642', '#2E6B78'],
    },
  },

  // ─── 6~11단계: 도시 · 도심 (6종) ───
  {
    id: 'scenery-06',
    stepNumber: 6,
    levelId: 'level-003',
    name: '도심 운하 대로',
    category: 'city',
    categoryLabel: '도시·도심',
    subtitle: '2차선 시내 도로 · 가로등 · 직선 석축 운하',
    summary:
      '단정한 석축 호안을 갖춘 도심 운하 위를 건너는 시내 구간. 보행자 인도, 가로등, 상가와 아파트 건물이 정갈하게 늘어서 있습니다.',
    floorType: 'canal',
    roadStyle: 'city_avenue',
    guardStyle: 'city_lamppost',
    backdropType: 'city_skyline',
    propStyle: 'urban_canal',
    ambientMotion: 'boats',
    accentBuildingColor: 0x526b84,
    palette: {
      skyTop: 0x5c8ab8,
      skyMid: 0x9cb9d6,
      skyHorizon: 0xd4dfe9,
      cloudColor: 0xf1f4f8,
      fogColor: 0xcad6e2,
      fogNear: 62,
      fogFar: 205,
      sunColor: 0xfff3de,
      sunIntensity: 1.38,
      ambientColor: 0xf1f4f8,
      ambientIntensity: 0.27,
      hemiSky: 0x9ebcd8,
      hemiGround: 0x4b4e54,
      hemiIntensity: 0.52,
      fillIntensity: 0.25,
      grassTop: 0x597352,
      grassDeep: 0x455a40,
      cliffMain: 0x676d75,
      cliffDark: 0x474c54,
      shoreColor: 0x797e86,
      waterColor: 0x28566b,
      waterSunColor: 0xe6decb,
      backdropMain: 0x6c7a89,
      backdropSecondary: 0x566270,
      backdropAccent: 0x8493a3,
      roadBase: 0x434851,
      roadCurb: 0x8e959e,
      abutmentColor: 0x646a73,
      swatchHex: ['#9CB9D6', '#526B84', '#434851', '#28566B'],
    },
  },
  {
    id: 'scenery-07',
    stepNumber: 7,
    levelId: 'level-004',
    name: '강변 도심 공원대로',
    category: 'city',
    categoryLabel: '도시·도심',
    subtitle: '강변 2차선 · 가로등 · 중앙 공원섬과 오피스 타워',
    summary:
      '도시 중심을 흐르는 큰 강과 중앙 공원섬을 잇는 강변대로. 강변 산책로와 가로수 뒤로 오피스 빌딩 스카이라인이 펼쳐집니다.',
    floorType: 'river',
    roadStyle: 'city_avenue',
    guardStyle: 'city_lamppost',
    backdropType: 'city_skyline',
    propStyle: 'riverfront_park',
    ambientMotion: 'boats',
    accentBuildingColor: 0x45698c,
    palette: {
      skyTop: 0x5788ba,
      skyMid: 0x9abbd9,
      skyHorizon: 0xd5e2ec,
      cloudColor: 0xf2f5f8,
      fogColor: 0xcbd8e4,
      fogNear: 64,
      fogFar: 210,
      sunColor: 0xfff4e0,
      sunIntensity: 1.4,
      ambientColor: 0xf2f5f8,
      ambientIntensity: 0.27,
      hemiSky: 0x9ebed9,
      hemiGround: 0x4b5055,
      hemiIntensity: 0.52,
      fillIntensity: 0.25,
      grassTop: 0x56774d,
      grassDeep: 0x425e3c,
      cliffMain: 0x646a72,
      cliffDark: 0x454a52,
      shoreColor: 0x7a8088,
      waterColor: 0x22556c,
      waterSunColor: 0xeae0cc,
      backdropMain: 0x667687,
      backdropSecondary: 0x505f6f,
      backdropAccent: 0x7e90a3,
      roadBase: 0x41464f,
      roadCurb: 0x9097a0,
      abutmentColor: 0x626870,
      swatchHex: ['#9ABBD9', '#56774D', '#45698C', '#22556C'],
    },
  },
  {
    id: 'scenery-08',
    stepNumber: 8,
    levelId: 'level-016',
    name: '구도심 벽돌 운하 지구',
    category: 'city',
    categoryLabel: '도시·도심',
    subtitle: '조약돌 혼합 도로 · 주철 가로등 · 벽돌 타운하우스',
    summary:
      '유럽풍 벽돌 건물과 시계탑, 노천 카페가 늘어선 클래식 구도심 운하. 주철 가로등과 조약돌 포장이 아늑한 도시 분위기를 만듭니다.',
    floorType: 'canal',
    roadStyle: 'city_brick',
    guardStyle: 'brick_iron',
    backdropType: 'european_oldtown',
    propStyle: 'brick_oldtown',
    ambientMotion: 'boats',
    accentBuildingColor: 0xa34d3a,
    palette: {
      skyTop: 0x618cb6,
      skyMid: 0xa2bed8,
      skyHorizon: 0xdde3e8,
      cloudColor: 0xf2f3f5,
      fogColor: 0xd2d9e0,
      fogNear: 58,
      fogFar: 195,
      sunColor: 0xffe8c6,
      sunIntensity: 1.36,
      ambientColor: 0xf5ede3,
      ambientIntensity: 0.28,
      hemiSky: 0xa3bfd8,
      hemiGround: 0x544b43,
      hemiIntensity: 0.52,
      fillIntensity: 0.24,
      grassTop: 0x597049,
      grassDeep: 0x445738,
      cliffMain: 0x6c5b52,
      cliffDark: 0x4c403a,
      shoreColor: 0x7f756d,
      waterColor: 0x2c5966,
      waterSunColor: 0xecd9bc,
      backdropMain: 0x7b6054,
      backdropSecondary: 0x614c44,
      backdropAccent: 0xa66b4c,
      roadBase: 0x5c5552,
      roadCurb: 0x8f857b,
      abutmentColor: 0x72594e,
      swatchHex: ['#A2BED8', '#A34D3A', '#5C5552', '#2C5966'],
    },
  },
  {
    id: 'scenery-09',
    stepNumber: 9,
    levelId: 'level-005',
    name: '언덕배기 주택가 육교',
    category: 'city',
    categoryLabel: '도시·도심',
    subtitle: '도심 육교 · 물 없는 하부 차도 · 다세대 주택가',
    summary:
      '물 대신 아래쪽에 번화한 시내 차도가 지나가는 도심 육교! 좌우 주택가와 상점, 전봇대, 육교 아래를 달리는 자동차가 어우러집니다.',
    floorType: 'dry_road',
    roadStyle: 'city_overpass',
    guardStyle: 'highway_barrier',
    backdropType: 'city_skyline',
    propStyle: 'hillside_suburb',
    ambientMotion: 'traffic',
    accentBuildingColor: 0xc27b48,
    palette: {
      skyTop: 0x628fb8,
      skyMid: 0xa2bfd8,
      skyHorizon: 0xdbe2e8,
      cloudColor: 0xf2f4f7,
      fogColor: 0xd0d9e2,
      fogNear: 60,
      fogFar: 200,
      sunColor: 0xfff1d8,
      sunIntensity: 1.38,
      ambientColor: 0xf4f1eb,
      ambientIntensity: 0.28,
      hemiSky: 0xa3bfd8,
      hemiGround: 0x52504c,
      hemiIntensity: 0.52,
      fillIntensity: 0.24,
      grassTop: 0x5b724d,
      grassDeep: 0x45583a,
      cliffMain: 0x696d73,
      cliffDark: 0x494d52,
      shoreColor: 0x7c8086,
      waterColor: 0x42474f,
      waterSunColor: 0xebe1cf,
      backdropMain: 0x6e7884,
      backdropSecondary: 0x58616c,
      backdropAccent: 0x86929f,
      roadBase: 0x454952,
      roadCurb: 0x9197a0,
      abutmentColor: 0x6d7279,
      swatchHex: ['#A2BFD8', '#C27B48', '#454952', '#6D7279'],
    },
  },
  {
    id: 'scenery-10',
    stepNumber: 10,
    levelId: 'level-017',
    name: '도심 철도 고가 구간',
    category: 'city',
    categoryLabel: '도시·도심',
    subtitle: '고가 도로 · 물 없는 복선 철도 · 지나가는 통근 열차',
    summary:
      '물 대신 복선 철도가 아래를 통과하는 도심 철도 고가교. 플랫폼, 전철주, 물류창고, 아파트 단지와 천천히 달리는 통근 열차가 보입니다.',
    floorType: 'dry_railway',
    roadStyle: 'city_overpass',
    guardStyle: 'highway_barrier',
    backdropType: 'city_skyline',
    propStyle: 'urban_rail_corridor',
    ambientMotion: 'train',
    accentBuildingColor: 0x3b768f,
    palette: {
      skyTop: 0x5d89b4,
      skyMid: 0x9db8d4,
      skyHorizon: 0xd6dfe7,
      cloudColor: 0xf0f3f6,
      fogColor: 0xcbd5df,
      fogNear: 60,
      fogFar: 200,
      sunColor: 0xfff0d6,
      sunIntensity: 1.38,
      ambientColor: 0xf0f2f5,
      ambientIntensity: 0.28,
      hemiSky: 0x9ebad6,
      hemiGround: 0x4d4c49,
      hemiIntensity: 0.52,
      fillIntensity: 0.24,
      grassTop: 0x566c4b,
      grassDeep: 0x415439,
      cliffMain: 0x656970,
      cliffDark: 0x464a50,
      shoreColor: 0x73706b,
      waterColor: 0x5b5852,
      waterSunColor: 0xe6dcc8,
      backdropMain: 0x677280,
      backdropSecondary: 0x515b67,
      backdropAccent: 0x7d8a99,
      roadBase: 0x444952,
      roadCurb: 0x8e949d,
      abutmentColor: 0x646971,
      swatchHex: ['#9DB8D4', '#3B768F', '#73706B', '#444952'],
    },
  },
  {
    id: 'scenery-11',
    stepNumber: 11,
    levelId: 'level-018',
    name: '신도시 수변 지구',
    category: 'city',
    categoryLabel: '도시·도심',
    subtitle: '현대 수변 도로 · LED 가로등 · 유리 빌딩과 호수',
    summary:
      '깔끔한 신도시 수변 공원과 커튼월 고층 빌딩, 현대식 문화센터가 어우러진 워터프론트 지구. 수면 데크와 산책로가 정돈되어 있습니다.',
    floorType: 'lake',
    roadStyle: 'city_avenue',
    guardStyle: 'city_lamppost',
    backdropType: 'city_skyline',
    propStyle: 'modern_waterfront',
    ambientMotion: 'boats',
    accentBuildingColor: 0x4d7e9e,
    palette: {
      skyTop: 0x5588bd,
      skyMid: 0x98bddf,
      skyHorizon: 0xd6e5f0,
      cloudColor: 0xf2f6fa,
      fogColor: 0xcbdbe8,
      fogNear: 64,
      fogFar: 210,
      sunColor: 0xfff6e5,
      sunIntensity: 1.4,
      ambientColor: 0xf1f6fa,
      ambientIntensity: 0.27,
      hemiSky: 0x9cc2e3,
      hemiGround: 0x494f56,
      hemiIntensity: 0.52,
      fillIntensity: 0.25,
      grassTop: 0x52784e,
      grassDeep: 0x3e5d3b,
      cliffMain: 0x656c75,
      cliffDark: 0x474d55,
      shoreColor: 0x808790,
      waterColor: 0x205b73,
      waterSunColor: 0xede5d4,
      backdropMain: 0x62778c,
      backdropSecondary: 0x4c5f73,
      backdropAccent: 0x7b93ab,
      roadBase: 0x40464f,
      roadCurb: 0x949ba4,
      abutmentColor: 0x626973,
      swatchHex: ['#98BDDF', '#4D7E9E', '#52784E', '#205B73'],
    },
  },

  // ─── 12~17단계: 자연 · 계절 (6종) ───
  {
    id: 'scenery-12',
    stepNumber: 12,
    levelId: 'level-006',
    name: '피톤치드 소나무 숲길',
    category: 'nature',
    categoryLabel: '자연·계절',
    subtitle: '숲속 임도 · 통나무 난간 · 통나무 산장과 맑은 계류',
    summary:
      '울창한 전나무·소나무 숲속을 통과하는 임도. 통나무 난간과 산장, 장작 더미 옆으로 차가운 숲속 계류가 흐릅니다.',
    floorType: 'brook',
    roadStyle: 'forest_timber',
    guardStyle: 'timber_log',
    backdropType: 'pine_forest',
    propStyle: 'lumber_camp',
    ambientMotion: 'birds',
    accentBuildingColor: 0x7a5136,
    palette: {
      skyTop: 0x5888b0,
      skyMid: 0x9abdd6,
      skyHorizon: 0xd4e2e6,
      cloudColor: 0xf0f4f5,
      fogColor: 0xc9d8dc,
      fogNear: 54,
      fogFar: 185,
      sunColor: 0xfff0d4,
      sunIntensity: 1.34,
      ambientColor: 0xedf2ec,
      ambientIntensity: 0.27,
      hemiSky: 0x97bdd4,
      hemiGround: 0x424b3a,
      hemiIntensity: 0.52,
      fillIntensity: 0.22,
      grassTop: 0x43663a,
      grassDeep: 0x314e2b,
      cliffMain: 0x5c574d,
      cliffDark: 0x403c35,
      shoreColor: 0x7a7467,
      waterColor: 0x265e67,
      waterSunColor: 0xe6dac2,
      backdropMain: 0x3b583c,
      backdropSecondary: 0x2d4530,
      backdropAccent: 0x4f6d4a,
      roadBase: 0x735b43,
      roadCurb: 0x5a4532,
      abutmentColor: 0x5e5346,
      swatchHex: ['#9ABDD6', '#43663A', '#7A5136', '#265E67'],
    },
  },
  {
    id: 'scenery-13',
    stepNumber: 13,
    levelId: 'level-019',
    name: '붉은 단풍 가을 계곡',
    category: 'nature',
    categoryLabel: '자연·계절',
    subtitle: '가을 산길 · 나무 난간 · 오색 단풍과 가을 계곡',
    summary:
      '따뜻한 가을 오후 햇살 아래 주홍빛·황금빛 단풍나무가 능선을 물들이고, 물가 정자 옆으로 낙엽이 흩날리는 단풍 계곡.',
    floorType: 'brook',
    roadStyle: 'country_lane',
    guardStyle: 'wood_fence',
    backdropType: 'autumn_ridge',
    propStyle: 'autumn_pavilion',
    ambientMotion: 'leaves',
    accentBuildingColor: 0xb85231,
    palette: {
      skyTop: 0x678cb5,
      skyMid: 0xb4c2d4,
      skyHorizon: 0xeadcd0,
      cloudColor: 0xf7efe6,
      fogColor: 0xded3c8,
      fogNear: 56,
      fogFar: 190,
      sunColor: 0xffe0b2,
      sunIntensity: 1.38,
      ambientColor: 0xf7eadc,
      ambientIntensity: 0.29,
      hemiSky: 0xb4c2d4,
      hemiGround: 0x5e4936,
      hemiIntensity: 0.52,
      fillIntensity: 0.23,
      grassTop: 0x7a733e,
      grassDeep: 0x5e562e,
      cliffMain: 0x6b5c50,
      cliffDark: 0x4b4037,
      shoreColor: 0x8c7b67,
      waterColor: 0x2f6069,
      waterSunColor: 0xf0d5ae,
      backdropMain: 0x8f5539,
      backdropSecondary: 0x734431,
      backdropAccent: 0xc27f38,
      roadBase: 0x68615b,
      roadCurb: 0x8a7e72,
      abutmentColor: 0x6b5d52,
      swatchHex: ['#B4C2D4', '#B85231', '#C27F38', '#2F6069'],
    },
  },
  {
    id: 'scenery-14',
    stepNumber: 14,
    levelId: 'level-020',
    name: '붉은 사암 사막 협곡',
    category: 'nature',
    categoryLabel: '자연·계절',
    subtitle: '사막 도로 · 물 없는 마른 협곡 · 테라코타 메사와 선인장',
    summary:
      '물 한 방울 없는 건조한 붉은 사암 협곡! 층진 테라코타 메사 바위와 사막 선인장, 모래바람 자국이 그려진 황야를 건넙니다.',
    floorType: 'dry_canyon',
    roadStyle: 'desert_sandstone',
    guardStyle: 'stone_curb',
    backdropType: 'red_mesa',
    propStyle: 'desert_cactus',
    ambientMotion: 'none',
    accentBuildingColor: 0xa65337,
    palette: {
      skyTop: 0x5f8db8,
      skyMid: 0xaec2d4,
      skyHorizon: 0xebd7c3,
      cloudColor: 0xf5ece2,
      fogColor: 0xe3cfbc,
      fogNear: 62,
      fogFar: 205,
      sunColor: 0xffe4bc,
      sunIntensity: 1.42,
      ambientColor: 0xf7ead8,
      ambientIntensity: 0.28,
      hemiSky: 0xafc3d4,
      hemiGround: 0x6e4d37,
      hemiIntensity: 0.5,
      fillIntensity: 0.22,
      grassTop: 0xa87650,
      grassDeep: 0x8c5e3e,
      cliffMain: 0x99583e,
      cliffDark: 0x6d3c2b,
      shoreColor: 0xb38764,
      waterColor: 0x9f6b49,
      waterSunColor: 0xedd3b2,
      backdropMain: 0x995a40,
      backdropSecondary: 0x7c4732,
      backdropAccent: 0xb67752,
      roadBase: 0x7d6d5d,
      roadCurb: 0xa88f75,
      abutmentColor: 0x875842,
      swatchHex: ['#AEC2D4', '#A65337', '#B67752', '#4E7A4B'],
    },
  },
  {
    id: 'scenery-15',
    stepNumber: 15,
    levelId: 'level-007',
    name: '에메랄드 석회암 협곡',
    category: 'nature',
    categoryLabel: '자연·계절',
    subtitle: '산간 도로 · 석축 교대 · 깊은 에메랄드빛 협곡 강물',
    summary:
      '눈부시지 않은 깊은 회갈색 석회암 절벽과 에메랄드빛 협곡수가 어우러진 대협곡. 절벽 턱에서 아치 교량을 뻗어 건너는 명소입니다.',
    floorType: 'river',
    roadStyle: 'country_lane',
    guardStyle: 'stone_curb',
    backdropType: 'limestone_gorge',
    propStyle: 'gorge_conifers',
    ambientMotion: 'birds',
    accentBuildingColor: 0x526b5c,
    palette: {
      skyTop: 0x5b89b5,
      skyMid: 0x9dbdd8,
      skyHorizon: 0xd8e4ea,
      cloudColor: 0xf1f5f7,
      fogColor: 0xcfdbe0,
      fogNear: 58,
      fogFar: 195,
      sunColor: 0xfff1d6,
      sunIntensity: 1.36,
      ambientColor: 0xf0f2ee,
      ambientIntensity: 0.27,
      hemiSky: 0x9ebed8,
      hemiGround: 0x4d4a44,
      hemiIntensity: 0.5,
      fillIntensity: 0.22,
      grassTop: 0x4f6d43,
      grassDeep: 0x3c5433,
      cliffMain: 0x62605b,
      cliffDark: 0x42403c,
      shoreColor: 0x79756d,
      waterColor: 0x1e6061,
      waterSunColor: 0xe6dcc4,
      backdropMain: 0x5c6260,
      backdropSecondary: 0x464b4a,
      backdropAccent: 0x4b634b,
      roadBase: 0x5a5e63,
      roadCurb: 0x85837c,
      abutmentColor: 0x5f5c56,
      swatchHex: ['#9DBDD8', '#4F6D43', '#62605B', '#1E6061'],
    },
  },
  {
    id: 'scenery-16',
    stepNumber: 16,
    levelId: 'level-008',
    name: '벚꽃 호수 공원',
    category: 'nature',
    categoryLabel: '자연·계절',
    subtitle: '산책 공원길 · 공원 가로등 · 분홍 벚꽃과 쌍둥이 교각',
    summary:
      '잔잔한 호수 위에 두 개의 돌기둥 교각이 서 있고, 양쪽 호숫가 산책로를 따라 화사한 분홍 벚꽃나무와 정자가 늘어선 봄날의 호수 공원.',
    floorType: 'lake',
    roadStyle: 'park_promenade',
    guardStyle: 'park_lamp',
    backdropType: 'cherry_park',
    propStyle: 'sakura_lakeside',
    ambientMotion: 'boats',
    accentBuildingColor: 0xc97b8e,
    palette: {
      skyTop: 0x679ac9,
      skyMid: 0xabcae6,
      skyHorizon: 0xe5ebf2,
      cloudColor: 0xf7f8fa,
      fogColor: 0xdbe5ef,
      fogNear: 60,
      fogFar: 200,
      sunColor: 0xfff3e0,
      sunIntensity: 1.38,
      ambientColor: 0xf8f1f3,
      ambientIntensity: 0.29,
      hemiSky: 0xaccbe6,
      hemiGround: 0x555246,
      hemiIntensity: 0.54,
      fillIntensity: 0.24,
      grassTop: 0x5c804b,
      grassDeep: 0x466639,
      cliffMain: 0x6b6762,
      cliffDark: 0x4b4844,
      shoreColor: 0x88837b,
      waterColor: 0x2b6a82,
      waterSunColor: 0xf0e3d1,
      backdropMain: 0x5c7852,
      backdropSecondary: 0x4b6345,
      backdropAccent: 0xd696a6,
      roadBase: 0x686568,
      roadCurb: 0x99928d,
      abutmentColor: 0x726d68,
      swatchHex: ['#ABCAE6', '#D696A6', '#5C804B', '#2B6A82'],
    },
  },
  {
    id: 'scenery-17',
    stepNumber: 17,
    levelId: 'level-021',
    name: '계단식 바위 폭포 계곡',
    category: 'nature',
    categoryLabel: '자연·계절',
    subtitle: '산간 진입로 · 석축 옹벽 · 2단 폭포수와 물안개',
    summary:
      '상류 절벽에서 2단 현무암 단차를 타고 시원하게 떨어지는 폭포 계곡. 짙은 이끼 바위와 은은한 물안개가 어우러집니다.',
    floorType: 'waterfall',
    roadStyle: 'country_lane',
    guardStyle: 'stone_curb',
    backdropType: 'basalt_waterfall',
    propStyle: 'mossy_waterfall',
    ambientMotion: 'mist',
    accentBuildingColor: 0x4c6e5c,
    palette: {
      skyTop: 0x5988b3,
      skyMid: 0x9ebed7,
      skyHorizon: 0xd9e5ea,
      cloudColor: 0xf1f5f7,
      fogColor: 0xd0dde3,
      fogNear: 56,
      fogFar: 190,
      sunColor: 0xfff2dc,
      sunIntensity: 1.36,
      ambientColor: 0xeef3f4,
      ambientIntensity: 0.28,
      hemiSky: 0x9ebed7,
      hemiGround: 0x454a42,
      hemiIntensity: 0.52,
      fillIntensity: 0.23,
      grassTop: 0x4b6b42,
      grassDeep: 0x375230,
      cliffMain: 0x52565c,
      cliffDark: 0x373a3f,
      shoreColor: 0x6d7074,
      waterColor: 0x246273,
      waterSunColor: 0xe8e0cf,
      backdropMain: 0x485852,
      backdropSecondary: 0x384541,
      backdropAccent: 0x577058,
      roadBase: 0x585c61,
      roadCurb: 0x808387,
      abutmentColor: 0x56595f,
      swatchHex: ['#9EBED7', '#4B6B42', '#52565C', '#246273'],
    },
  },

  // ─── 18~22단계: 해안 · 특수 (5종) ───
  {
    id: 'scenery-18',
    stepNumber: 18,
    levelId: 'level-009',
    name: '석양 어촌 항구',
    category: 'coastal',
    categoryLabel: '해안·특수',
    subtitle: '부두 콘크리트 길 · 방파제 · 빨간 등대와 어선',
    summary:
      '노을빛이 감도는 잔잔한 어촌 항만. 빨간 등대와 방파제, 알록달록한 어촌 창고, 닻을 내린 어선들이 포근한 항구 정취를 전합니다.',
    floorType: 'harbor',
    roadStyle: 'harbor_concrete',
    guardStyle: 'harbor_bollard',
    backdropType: 'harbor_horizon',
    propStyle: 'fishing_lighthouse',
    ambientMotion: 'boats',
    accentBuildingColor: 0xc24b3d,
    palette: {
      skyTop: 0x58769e,
      skyMid: 0xa69db3,
      skyHorizon: 0xebc7a8,
      cloudColor: 0xf5e2d0,
      fogColor: 0xdec4ae,
      fogNear: 64,
      fogFar: 215,
      sunColor: 0xffd7a8,
      sunIntensity: 1.38,
      ambientColor: 0xf5e6d6,
      ambientIntensity: 0.28,
      hemiSky: 0xafa6ba,
      hemiGround: 0x52483e,
      hemiIntensity: 0.5,
      fillIntensity: 0.23,
      grassTop: 0x5c704c,
      grassDeep: 0x46573b,
      cliffMain: 0x676563,
      cliffDark: 0x474645,
      shoreColor: 0x877e71,
      waterColor: 0x265269,
      waterSunColor: 0xf2c99b,
      backdropMain: 0x586678,
      backdropSecondary: 0x465261,
      backdropAccent: 0x766c75,
      roadBase: 0x6e7175,
      roadCurb: 0x96999c,
      abutmentColor: 0x696c70,
      swatchHex: ['#EBC7A8', '#C24B3D', '#6E7175', '#265269'],
    },
  },
  {
    id: 'scenery-19',
    stepNumber: 19,
    levelId: 'level-010',
    name: '북유럽 겨울 설원 마을',
    category: 'coastal',
    categoryLabel: '해안·특수',
    subtitle: '제설 도로 · 붉은 제설 폴 · 눈 쌓인 오두막과 빙판 강',
    summary:
      '차분한 설원 위에 따뜻한 불빛이 켜진 북유럽 목조 오두막과 눈 덮인 전나무가 자리하고, 아래에는 눈부시지 않은 무광 빙판 강이 놓인 겨울 풍경.',
    floorType: 'frozen_river',
    roadStyle: 'snow_plowed',
    guardStyle: 'snow_pole',
    backdropType: 'nordic_snow_hills',
    propStyle: 'nordic_cabins',
    ambientMotion: 'snow',
    accentBuildingColor: 0xa84438,
    palette: {
      skyTop: 0x5d7ea3,
      skyMid: 0x9bb3cc,
      skyHorizon: 0xd5dfe8,
      cloudColor: 0xe6edf2,
      fogColor: 0xcbd7e2,
      fogNear: 58,
      fogFar: 195,
      sunColor: 0xffeccf,
      sunIntensity: 1.24,
      ambientColor: 0xe8eff5,
      ambientIntensity: 0.26,
      hemiSky: 0x9fb8d1,
      hemiGround: 0x4f5661,
      hemiIntensity: 0.5,
      fillIntensity: 0.22,
      grassTop: 0xc2ccd6,
      grassDeep: 0x9fabb8,
      cliffMain: 0x5a616b,
      cliffDark: 0x3e444d,
      shoreColor: 0x98a4b0,
      waterColor: 0x8ea9bd,
      waterSunColor: 0xded9cf,
      backdropMain: 0x738291,
      backdropSecondary: 0x5b6878,
      backdropAccent: 0xb7c3cf,
      roadBase: 0x535a63,
      roadCurb: 0xb6c0ca,
      abutmentColor: 0x5f6670,
      swatchHex: ['#9BB3CC', '#C2CCD6', '#A84438', '#8EA9BD'],
    },
  },
  {
    id: 'scenery-20',
    stepNumber: 20,
    levelId: 'level-011',
    name: '구름바다 고원 전망대',
    category: 'coastal',
    categoryLabel: '해안·특수',
    subtitle: '고원 석재 도로 · 전망 난간 · 바다 대신 운해(구름바다)',
    summary:
      '해발 높은 고원 위 전망대. 아래 협곡은 물이나 바다가 아닌 부드러운 구름바다가 천천히 흐르고, 고원 정자와 암봉이 솟아 있습니다.',
    floorType: 'cloud_sea',
    roadStyle: 'highland_stone',
    guardStyle: 'lookout_rail',
    backdropType: 'cloud_peaks',
    propStyle: 'highland_observatory',
    ambientMotion: 'clouds',
    accentBuildingColor: 0x59738c,
    palette: {
      skyTop: 0x4e7fb3,
      skyMid: 0x91b6d9,
      skyHorizon: 0xd9e6f0,
      cloudColor: 0xeef3f7,
      fogColor: 0xd0dfeb,
      fogNear: 64,
      fogFar: 215,
      sunColor: 0xfff1d6,
      sunIntensity: 1.35,
      ambientColor: 0xf0f4f8,
      ambientIntensity: 0.27,
      hemiSky: 0x96b9d9,
      hemiGround: 0x52524f,
      hemiIntensity: 0.52,
      fillIntensity: 0.23,
      grassTop: 0x57704c,
      grassDeep: 0x42573a,
      cliffMain: 0x5e626b,
      cliffDark: 0x41454d,
      shoreColor: 0x7e838c,
      waterColor: 0xcad6e2,
      waterSunColor: 0xeae5dc,
      backdropMain: 0x5c6a78,
      backdropSecondary: 0x485461,
      backdropAccent: 0x9db0c2,
      roadBase: 0x62666e,
      roadCurb: 0x94989e,
      abutmentColor: 0x5d6169,
      swatchHex: ['#91B6D9', '#5E626B', '#CAD6E2', '#57704C'],
    },
  },
  {
    id: 'scenery-21',
    stepNumber: 21,
    levelId: 'level-022',
    name: '산업단지 컨테이너 항만',
    category: 'coastal',
    categoryLabel: '해안·특수',
    subtitle: '산업 콘크리트 도로 · 노란 볼라드 · 갠트리 크레인과 컨테이너',
    summary:
      '항만 물류 단지 수로 위로 갠트리 크레인과 컬러풀한 적재 컨테이너, 대형 물류창고가 배치된 현대 항만 산업지구.',
    floorType: 'harbor',
    roadStyle: 'harbor_concrete',
    guardStyle: 'harbor_bollard',
    backdropType: 'industrial_port',
    propStyle: 'container_terminal',
    ambientMotion: 'boats',
    accentBuildingColor: 0xc96838,
    palette: {
      skyTop: 0x5b86b0,
      skyMid: 0x9eb8d1,
      skyHorizon: 0xd8e0e8,
      cloudColor: 0xf0f3f6,
      fogColor: 0xced7e0,
      fogNear: 64,
      fogFar: 215,
      sunColor: 0xfff2dc,
      sunIntensity: 1.38,
      ambientColor: 0xf1f3f5,
      ambientIntensity: 0.27,
      hemiSky: 0x9eb9d1,
      hemiGround: 0x4c4e52,
      hemiIntensity: 0.5,
      fillIntensity: 0.24,
      grassTop: 0x5c6b53,
      grassDeep: 0x475440,
      cliffMain: 0x666a70,
      cliffDark: 0x484c52,
      shoreColor: 0x7c8085,
      waterColor: 0x224e66,
      waterSunColor: 0xe6decb,
      backdropMain: 0x5c6875,
      backdropSecondary: 0x47525e,
      backdropAccent: 0xb86d3d,
      roadBase: 0x61656b,
      roadCurb: 0x93979c,
      abutmentColor: 0x61656c,
      swatchHex: ['#9EB8D1', '#C96838', '#61656B', '#224E66'],
    },
  },
  {
    id: 'scenery-22',
    stepNumber: 22,
    levelId: 'level-012',
    name: '황혼의 대도시 해협 대교',
    category: 'coastal',
    categoryLabel: '해안·특수',
    subtitle: '대교 진입로 · 교문 아치와 가로등 · 황혼 해협과 양안 도시',
    summary:
      '최종 22단계 대협곡을 장식하는 황혼빛 해협 대도시. 양안 도시 스카이라인과 교문 아치, 은은하게 물든 해협 수면 위로 페리가 지나갑니다.',
    floorType: 'harbor',
    roadStyle: 'city_avenue',
    guardStyle: 'bridge_arch',
    backdropType: 'bay_metropolis',
    propStyle: 'harbor_gateway',
    ambientMotion: 'boats',
    accentBuildingColor: 0xd4844a,
    palette: {
      skyTop: 0x445c85,
      skyMid: 0x8984a8,
      skyHorizon: 0xe2b699,
      cloudColor: 0xf0d5c2,
      fogColor: 0xcfb2a4,
      fogNear: 68,
      fogFar: 225,
      sunColor: 0xffd09e,
      sunIntensity: 1.4,
      ambientColor: 0xf0e2d8,
      ambientIntensity: 0.28,
      hemiSky: 0x988eb0,
      hemiGround: 0x48454c,
      hemiIntensity: 0.5,
      fillIntensity: 0.24,
      grassTop: 0x4e664b,
      grassDeep: 0x3b4e39,
      cliffMain: 0x5d616b,
      cliffDark: 0x40444d,
      shoreColor: 0x777880,
      waterColor: 0x22445e,
      waterSunColor: 0xf0be8e,
      backdropMain: 0x4c5870,
      backdropSecondary: 0x3a4459,
      backdropAccent: 0xd48e59,
      roadBase: 0x3f454f,
      roadCurb: 0x8e939c,
      abutmentColor: 0x5b616b,
      swatchHex: ['#8984A8', '#E2B699', '#4C5870', '#22445E'],
    },
  },
];

const PRESET_BY_LEVEL_ID = new Map<string, SceneryPreset>(
  SCENERY_PRESETS_22.map((preset) => [preset.levelId, preset]),
);

const LESSON_TO_PRESET_INDEX: Record<string, number> = {
  'lesson-001': 0, // 시골 농장
  'lesson-002': 1, // 버드나무 시골천
  'lesson-003': 3, // 목장 초원
  'lesson-004': 5, // 도심 운하
  'lesson-005': 6, // 강변 공원대로
  'lesson-006': 11, // 소나무 숲길
  'lesson-007': 15, // 벚꽃 호수 공원
  'lesson-008': 17, // 석양 어촌 항구
};

export function getSceneryPresetForLevel(levelId?: string): SceneryPreset {
  if (levelId) {
    const exact = PRESET_BY_LEVEL_ID.get(levelId);
    if (exact) return exact;
    const lessonIdx = LESSON_TO_PRESET_INDEX[levelId];
    if (lessonIdx !== undefined && SCENERY_PRESETS_22[lessonIdx]) {
      return SCENERY_PRESETS_22[lessonIdx]!;
    }
  }
  return SCENERY_PRESETS_22[0]!;
}

/**
 * 선택된 앱 테마(craft/tactile/architect/night)를 현재 풍경 프리셋 조명에 자연스럽게 블렌딩
 */
export function resolveThemedSceneryPalette(
  preset: SceneryPreset,
  themeId: ThemeId,
): SceneryPalette & { isNight: boolean } {
  const base = preset.palette;
  if (themeId === 'night') {
    return {
      ...base,
      skyTop: 0x070d1c,
      skyMid: 0x101c36,
      skyHorizon: 0x1f3154,
      cloudColor: 0x33476b,
      fogColor: 0x111d36,
      sunColor: 0xbdd5f7,
      sunIntensity: 1.12,
      ambientColor: 0x6f91c2,
      ambientIntensity: 0.38,
      hemiSky: 0x2d446e,
      hemiGround: 0x181f2b,
      hemiIntensity: 0.56,
      fillIntensity: 0.28,
      grassTop: lerpHex(base.grassTop, 0x1e2e24, 0.65),
      grassDeep: lerpHex(base.grassDeep, 0x16221b, 0.7),
      cliffMain: lerpHex(base.cliffMain, 0x2a313d, 0.65),
      cliffDark: lerpHex(base.cliffDark, 0x1b2029, 0.7),
      shoreColor: lerpHex(base.shoreColor, 0x343c47, 0.65),
      waterColor: lerpHex(base.waterColor, 0x0d2238, 0.65),
      waterSunColor: 0x94b8e8,
      backdropMain: lerpHex(base.backdropMain, 0x1c273b, 0.65),
      backdropSecondary: lerpHex(base.backdropSecondary, 0x141d2e, 0.7),
      backdropAccent: lerpHex(base.backdropAccent, 0x334663, 0.6),
      roadBase: lerpHex(base.roadBase, 0x262c36, 0.5),
      roadCurb: lerpHex(base.roadCurb, 0x4f5a69, 0.55),
      abutmentColor: lerpHex(base.abutmentColor, 0x2f3745, 0.6),
      isNight: true,
    };
  }

  const lifted = {
    ...base,
    sunIntensity: base.sunIntensity * 1.14,
    ambientIntensity: base.ambientIntensity * 1.38,
    hemiIntensity: base.hemiIntensity * 1.26,
    fillIntensity: base.fillIntensity * 1.45,
    isNight: false,
  };

  if (themeId === 'architect') {
    return {
      ...lifted,
      sunIntensity: lifted.sunIntensity * 0.94,
      fogColor: lerpHex(base.fogColor, 0xd8e1ea, 0.22),
    };
  }

  if (themeId === 'tactile') {
    return {
      ...lifted,
      sunIntensity: lifted.sunIntensity * 1.03,
    };
  }

  return lifted;
}

function lerpHex(hexA: number, hexB: number, t: number): number {
  const ar = (hexA >> 16) & 0xff;
  const ag = (hexA >> 8) & 0xff;
  const ab = hexA & 0xff;
  const br = (hexB >> 16) & 0xff;
  const bg = (hexB >> 8) & 0xff;
  const bb = hexB & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const b = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | b;
}
