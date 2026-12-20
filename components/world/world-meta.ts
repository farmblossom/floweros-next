/**
 * 꽃폈네 메타버스 — 공간 이동 · 안내판 · 스탬프 퀘스트의 공통 데이터.
 * 3D 씬과 HUD가 같은 문구를 쓰도록 한곳에 모아 둔다.
 */

export type SpaceId = "sinwol" | "deoksan" | "class";

export interface WorldSpace {
  id: SpaceId;
  href: string;
  short: string;
  full: string;
  emoji: string;
  blurb: string;
  accent: string;
  /** 외부 공개 목록(선택 화면·공간 이동·스탬프)에서 감춘 공간 — 링크를 아는 사람만 드나든다 */
  hidden?: boolean;
}

export const WORLD_SPACES: WorldSpace[] = [
  {
    id: "sinwol",
    href: "/world/sinwol",
    short: "신월리",
    full: "신월리 농장",
    emoji: "🌾",
    blurb: "자두 40주 · 호밀밭",
    accent: "#8fbf6a",
  },
  {
    id: "deoksan",
    href: "/world/deoksan",
    short: "덕산리",
    full: "덕산 농장",
    emoji: "🥔",
    blurb: "2027 봄감자 40구획",
    accent: "#d9a86a",
  },
  {
    id: "class",
    href: "/world/class",
    short: "체험교실",
    full: "AI·농업 체험교실",
    emoji: "🤖",
    blurb: "찾아가는 진로체험",
    accent: "#7fb04d",
    hidden: true,
  },
];

/** 외부에 노출하는 공간 — `hidden` 표시가 없는 곳만 선택 화면·공간 이동·스탬프에 나온다 */
export const PUBLIC_SPACES: WorldSpace[] = WORLD_SPACES.filter((s) => !s.hidden);

/** 팀 이름표(NFC)가 붙은 링크 — 공간을 옮겨 다녀도 팀 표시가 따라간다 */
export function spaceHref(space: WorldSpace, team: string | null) {
  return team ? `${space.href}?team=${encodeURIComponent(team)}` : space.href;
}

/** `?team=01` 같은 값 — 숫자·영문·한글 1~10자만 받는다 */
export function parseTeamCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^[0-9A-Za-z가-힣-]{1,10}$/.test(trimmed)) return null;
  return trimmed;
}

/** '01' → '01번 팀 구역', 'A' → 'A 팀 구역' */
export function teamLabel(code: string) {
  return /^[0-9]+$/.test(code) ? `${code}번 팀 구역` : `${code} 팀 구역`;
}

/* ─────────────────────────── 안내판 내용 ─────────────────────────── */

export type InfoTab = "intro" | "storybox" | "experience";

export const INFO_TABS: { id: InfoTab; label: string; icon: string }[] = [
  { id: "intro", label: "농장 소개", icon: "landscape" },
  { id: "storybox", label: "스토리박스", icon: "inventory_2" },
  { id: "experience", label: "체험 안내", icon: "school" },
];

export interface SpaceInfo {
  title: string;
  subtitle: string;
  intro: string[];
  storybox: string[];
  experience: string[];
  /** 안내판을 여는 지기 */
  guideName: string;
  guideImage: string;
}

const CHARS = "/assets/brand/chars";

export const SPACE_INFO: Record<SpaceId, SpaceInfo> = {
  sinwol: {
    title: "신월리 농장",
    subtitle: "밀양시 초동면 신월리 98번지 · 541평(0.18ha) · 실식재 완료",
    guideName: "퍼뜨기",
    guideImage: `${CHARS}/putteogi.png`,
    intro: [
      "남서향 10~15도 경사, 임지생산능력 Ⅱ급지 — 해가 잘 드는 과수 자리입니다.",
      "2026년 12월 20일 최종 실식재를 마쳤어요. 동양자두 24주(추희 8·왕자두 8·머큐리 7·피자두 1)와 서양자두 서3 8주, 동쪽 띠 8주(포포 3·마가목 2·돌배 2·왕매실 1)까지 모두 40주입니다.",
      "밭 테두리에는 12월 19일 쥐똥나무 120주를 심어 생울타리를 만들었어요. 밭 안에는 호밀을 파종해 땅심을 올리고, 사이갈이로 흙에 되돌립니다.",
      "북쪽 경사지에는 방아(배초향) 군락, 남쪽 경사지에는 맥문동 꽃길을 2027년 3월에 심을 예정입니다. 남동쪽 큰 팽나무 아래는 그늘 쉼터로 쓰고 있습니다.",
    ],
    storybox: [
      "꽃폈네 스토리박스에는 꽃폈네 농장에서 생산되는 농작물의 생장 이야기들이 스토리로 구성되어 들어갑니다.",
      "신월리 밭의 호밀·자두 이야기를 엽서로 함께 넣습니다.",
      "2027 봄 수확분은 조풍·수미를 반반으로 골라 담을 수 있어요.",
    ],
    experience: [
      "자두밭 산책 · 자두 유목 40주 관찰 · 팽나무 그늘 쉼터",
      "지기 6종(퍼뜨기·쑤담이·당고매·꿀고매·쫀고매·FM 쩡이) 만나기",
      "방문체험 1인 10,000원 · 씨감자 500g 증정",
    ],
  },
  deoksan: {
    title: "덕산 농장",
    subtitle: "밀양시 초동면 덕산리 756번지 · 585평 감자밭",
    guideName: "쑤담이",
    guideImage: `${CHARS}/ssudami.png`,
    intro: [
      "2027년 봄 수미·조풍 품종 실증을 준비하는 참여형 감자밭입니다.",
      "고랑 A-01부터 A-40까지 40구획을 팀별로 나눠 가꿉니다.",
      "창고와 헛간 옆 개집에는 밭을 지키는 이오와 이륙이가 살아요.",
    ],
    storybox: [
      "내 팀 고랑에서 난 감자를 스토리박스에 담아 받는 방식이에요.",
      "박스에는 팀 이름표와 그 계절 밭 사진 엽서가 함께 들어갑니다.",
      "조풍·수미를 반반으로 고를 수 있고, 2회 이상 나눠 받을 수도 있어요.",
    ],
    experience: [
      "감자 심기·캐기 체험과 생육 관찰 일지 쓰기",
      "이오·이륙이 만나기 (이오는 두더지를 쫓는 지킴이, 이륙이는 순박한 지킴이)",
      "방문체험 1인 10,000원 · 씨감자 500g 증정",
    ],
  },
  class: {
    title: "AI·농업 체험교실",
    subtitle: "찾아가는 AI·농업 진로체험 · 신월리·덕산리 밭과 이어진 교실",
    guideName: "쑤담이",
    guideImage: `${CHARS}/ssudami.png`,
    intro: [
      "학교나 기관으로 찾아가는 AI·농업 진로체험 수업을 3D 교실로 옮겨 봤어요.",
      "칠판에는 오늘의 수업 주제가, 책상에는 팀별 활동 자리가 있습니다.",
      "수업은 밭에서 찍은 사진과 센서 숫자로 시작해, AI로 밭을 읽는 활동으로 이어집니다.",
    ],
    storybox: [
      "수업을 마치면 우리 팀 이름표와 스탬프를 담은 체험 키트로 이어집니다.",
      "키트에는 씨감자 500g과 꽃폈네 지기 엽서가 들어갑니다.",
      "단체 신청은 FM 쩡이에게 문의하면 일정과 커리큘럼을 함께 맞춰 드려요.",
    ],
    experience: [
      "초등 3~6학년 · 중학생 대상 90분 수업 (2차시로 나눠 운영 가능)",
      "AI로 우리 밭 읽기 · 작물 생육 관찰 · 팀별 미션",
      "학교·기관 단체 신청은 문의 게시판으로 받습니다",
    ],
  },
};

/* ─────────────────────────── 스탬프 퀘스트 ─────────────────────────── */

export interface MissionOption {
  id: string;
  label: string;
}

export interface SpaceMission {
  space: SpaceId;
  title: string;
  hint: string;
  question: string;
  options: MissionOption[];
  answer: string;
  success: string;
  wrong: string;
}

export const SPACE_MISSIONS: Record<SpaceId, SpaceMission> = {
  sinwol: {
    space: "sinwol",
    title: "자두 유목 힌트 찾기",
    hint: "퍼뜨기에게 자두 유목 이야기를 물어보세요",
    question: "신월리 자두 유목은 몇 년 뒤 첫 열매를 목표로 자라고 있을까요?",
    options: [
      { id: "1", label: "1년 뒤" },
      { id: "2", label: "2~3년 뒤" },
      { id: "5", label: "5년 뒤" },
    ],
    answer: "2",
    success: "정답! 2~3년 뒤 첫 열매를 목표로 자라는 중이에요.",
    wrong: "조금 더 있어요. 퍼뜨기에게 자두 유목 이야기를 다시 물어보세요.",
  },
  deoksan: {
    space: "deoksan",
    title: "이오·이륙이 미션",
    hint: "개집 앞에서 두 강아지 이름을 확인해요",
    question: "덕산리 밭을 지키는 강아지 두 마리 이름은?",
    options: [
      { id: "a", label: "이오 · 이륙이" },
      { id: "b", label: "보리 · 콩이" },
      { id: "c", label: "당고매 · 꿀고매" },
    ],
    answer: "a",
    success: "정답! 이오는 두더지를 쫓는 지킴이, 이륙이는 순박한 지킴이예요.",
    wrong: "아쉬워요. 개집 앞 이름표를 다시 살펴보세요.",
  },
  class: {
    space: "class",
    title: "칠판 퀴즈",
    hint: "칠판의 오늘 수업 주제를 읽어 보세요",
    question: "오늘 체험교실에서 함께 하는 수업은?",
    options: [
      { id: "ai", label: "AI로 우리 밭 읽기" },
      { id: "cook", label: "감자 요리 대회" },
      { id: "race", label: "밭 갈기 시합" },
    ],
    answer: "ai",
    success: "정답! 오늘은 AI로 우리 밭을 읽는 수업이에요.",
    wrong: "칠판을 한 번 더 읽어 보세요. AI와 밭이 오늘의 주제예요.",
  },
};

/** 공개된 두 농장만 스탬프 대상 — 감춘 공간은 미션·스탬프에서 빠진다 */
export const STAMP_ORDER: SpaceId[] = PUBLIC_SPACES.map((s) => s.id);

/** 스탬프를 모두 모았을 때 — 비밀 엽서·체험 혜택 안내 */
export const STAMP_TOTAL = STAMP_ORDER.length;

export const STAMP_REWARD = {
  title: `스탬프 ${STAMP_TOTAL}개 완성!`,
  subtitle: "꽃폈네 비밀 엽서를 받을 자격을 얻었어요 🌱",
  lines: [
    "신월리·덕산리 농장에서 스탬프 엽서와 씨감자 500g을 드려요 (방문체험 1인 10,000원 기준)",
    "2027 봄감자 스토리박스에 손편지 엽서를 함께 넣어 드려요",
    `FM 쩡이에게 "스탬프 ${STAMP_TOTAL}개"라고 말하면 비밀 엽서를 바로 받을 수 있어요`,
  ],
  footnote: "혜택 내용은 농장 사정에 따라 조정될 수 있어요.",
};

/* ─────────────────────────── 농장 도감 ─────────────────────────── */

export interface CollectionItem {
  id: string;
  name: string;
  role: string;
  image: string;
}

export const COLLECTION_ITEMS: CollectionItem[] = [
  { id: "putteogi", name: "퍼뜨기", role: "메인 지기", image: `${CHARS}/putteogi.png` },
  { id: "ssudami", name: "쑤담이", role: "안내 지기", image: `${CHARS}/ssudami.png` },
  { id: "dangoma", name: "당고매", role: "원물 지기", image: `${CHARS}/dangoma.png` },
  { id: "kkuloma", name: "꿀고매", role: "찐·군 지기", image: `${CHARS}/kkuloma.png` },
  { id: "jjongoma", name: "쫀고매", role: "말랭이 지기", image: `${CHARS}/jjongoma.png` },
  { id: "fm-jjeongi", name: "FM 쩡이", role: "총괄 관리자", image: `${CHARS}/fm-jjeongi.png` },
];
