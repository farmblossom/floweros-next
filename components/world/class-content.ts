/**
 * AI·농업 체험교실(/world/class) — 칠판·교탁을 눌렀을 때 보이는 수업 안내와 꽃폈네 소개.
 * 실제 운영 중인 '찾아가는 AI·농업 진로체험' 수업을 기준으로 잡은 시안 문구다.
 */

export const CLASS_META = {
  title: "찾아가는 AI·농업 체험교실",
  subtitle: "밀양 초동면 농장과 이어진 3D 교실 · 학교·기관 단체 수업",
  emoji: "🤖",
};

export interface ClassBlock {
  no: string;
  minutes: number;
  title: string;
  desc: string;
  tools: string;
}

export const CLASS_CURRICULUM = {
  title: "찾아가는 AI·농업 진로체험",
  summary: "90분 · 초등 3~6학년 / 중학생 · 2차시로 나눠 운영 가능",
  blocks: [
    {
      no: "01",
      minutes: 10,
      title: "밭에서 온 사진 읽기",
      desc: "오늘의 밭 사진을 함께 보며 무엇이 보이는지, 무엇이 궁금한지 이야기해요.",
      tools: "신월리·덕산리 현장 사진",
    },
    {
      no: "02",
      minutes: 25,
      title: "AI로 우리 밭 읽기",
      desc: "잎 색·잡초·병해 흔적을 사진으로 분류해 보며 AI가 무엇을 보고 무엇을 놓치는지 확인해요.",
      tools: "이미지 분류 · 태블릿",
    },
    {
      no: "03",
      minutes: 25,
      title: "센서와 숫자, 3D 농장",
      desc: "토양 수분·온도 숫자가 3D 농장 화면에 어떻게 반영되는지 직접 바꿔 봐요.",
      tools: "센서 데이터 · 3D 가상농장",
    },
    {
      no: "04",
      minutes: 30,
      title: "우리 구획 이름표 만들기",
      desc: "팀별로 이름표를 만들고 3D 농장 속 우리 구획에 붙여 발표해요. 스탬프 3개도 여기서 모아요.",
      tools: "NFC 이름표 · 스탬프 퀘스트",
    },
  ] satisfies ClassBlock[],
} as const;

export const CLASS_BOARD = {
  subject: "찾아가는 AI·농업 진로체험",
  today: "오늘의 수업",
  topic: "AI로 우리 밭 읽기",
  lines: [
    "① 밭 사진 관찰 → ② AI 분류 → ③ 팀 미션",
    "수분·온도 숫자가 3D 농장에 어떻게 들어올까?",
    "우리 구획 이름표 만들고 스탬프 3개 모으기",
  ],
};

export const CLASS_INTRO = {
  title: "꽃폈네 소개",
  subtitle: "밀양 초동면의 청년 농업인 브랜드 · 꽃폈네",
  lines: [
    "밀양시 초동면에서 신월리 98번지 541평(0.18ha) 과원 조성지와 덕산리 756번지 감자밭을 가꾸고 있습니다.",
    "퍼뜨기·쑤담이와 고구마 삼총사(당고매·꿀고매·쫀고매), 관리자 FM 쩡이가 농장을 함께 안내해요.",
    "농장의 계절을 3D로 옮겨 두고, 학교로 찾아가는 AI·농업 수업과 이어 붙이는 중입니다.",
    "체험·협업 문의는 FM 쩡이에게 남겨 주세요.",
  ],
  facts: [
    { label: "농장", value: "신월리 98 · 덕산리 756" },
    { label: "수업", value: "90분 · 2차시 가능" },
    { label: "문의", value: "FM 쩡이 게시판" },
  ],
};

/** 칠판 앞 단체 포토존 — 포토존 모드에서 카메라가 옮겨 갈 자리 */
export const CLASS_PHOTO = {
  id: "class-board",
  label: "칠판 앞 단체사진",
  hint: "칠판을 배경으로 지기들과 방문객이 나란히 서요",
  view: {
    eye: [0, 1.62, 1.15] as [number, number, number],
    target: [0, 1.18, -2.55] as [number, number, number],
  },
  /** 기본(조감) 시점 */
  home: {
    eye: [6.6, 5.0, 8.4] as [number, number, number],
    target: [0, 1.1, -1.2] as [number, number, number],
  },
};

/** 교실에서 쑤담이가 건네는 안내 */
export const CLASS_GUIDE_LINES = [
  "여기가 3D 체험교실이에요. 칠판을 누르면 오늘 수업이 열려요 🤖",
  "교탁을 누르면 꽃폈네가 어떤 농장인지 소개해 드려요.",
  "칠판 앞에서 지기들과 단체사진도 찍고, 방명록에 한 줄도 남겨 보세요!",
  "스탬프 미션은 왼쪽 위 [스탬프] 단추에서 도전할 수 있어요.",
];
