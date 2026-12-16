"use client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/**
 * FM 쩡이에게 문의하기 / 방명록 — Supabase `world_inquiries` 테이블을 쓴다.
 * 환경변수나 테이블이 아직 없으면(미리보기 배포) 조용히 이 기기 저장 모드로 내려가고,
 * 화면에는 '미리보기'라고 분명히 적는다. (기존 useFarmPresence 와 같은 방식)
 */

export type InquiryCategory = "체험 문의" | "농산물·스토리박스 문의" | "협업 문의";
export type BoardSpace = "sinwol" | "deoksan" | "class";

export const INQUIRY_CATEGORIES: {
  id: InquiryCategory;
  label: string;
  icon: string;
  hint: string;
}[] = [
  { id: "체험 문의", label: "체험 문의", icon: "school", hint: "방문체험·찾아가는 수업" },
  { id: "농산물·스토리박스 문의", label: "농산물·스토리박스", icon: "inventory_2", hint: "감자·고구마·선물 상자" },
  { id: "협업 문의", label: "협업 문의", icon: "handshake", hint: "기관·학교·브랜드 제안" },
];

export const SPACE_LABEL: Record<BoardSpace, string> = {
  sinwol: "신월리 농장",
  deoksan: "덕산 농장",
  class: "AI·농업 체험교실",
};

export interface GuestbookEntry {
  id: string;
  name: string;
  body: string;
  space: string;
  created_at: string;
  demo?: boolean;
}

export interface InquiryDraft {
  category: InquiryCategory;
  name: string;
  contact: string;
  title: string;
  body: string;
  space: BoardSpace;
}

export interface MyInquiry extends InquiryDraft {
  id: string;
  created_at: string;
  /** 미리보기 모드에서 이 기기에만 남은 글 */
  demo?: boolean;
}

export type BoardMode = "live" | "demo";

const KEY_LOCAL_GUESTBOOK = "floweros:guestbook-local";
const KEY_MY_INQUIRIES = "floweros:my-inquiries";
const TABLE = "world_inquiries";

export function boardMode(): BoardMode {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("YOUR_PROJECT_REF")) return "demo";
  return "live";
}

function client(): SupabaseClient | null {
  if (boardMode() === "demo") return null;
  try {
    return createClient();
  } catch {
    return null;
  }
}

function nowIso() {
  return new Date().toISOString();
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장하지 못해도 화면은 그대로 */
  }
}

/** 게시판에는 팀·학교 이름만 보이도록 — 연락처가 붙은 문의는 방명록에 올리지 않는다 */
function dateLabel(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

export { dateLabel };

/** 미리보기용 방명록 — 실제 접수 전 화면을 보여 주기 위한 예시 글 */
const DEMO_GUESTBOOK: GuestbookEntry[] = [
  {
    id: "demo-1",
    name: "초동초 5학년 1팀",
    body: "칠판 앞에서 단체사진 찍고 스탬프 3개 다 모았어요! 밭에서 만나요 🌱",
    space: "AI·농업 체험교실",
    created_at: "2026-12-14T10:20:00.000Z",
    demo: true,
  },
  {
    id: "demo-2",
    name: "01번 팀",
    body: "신월리 호밀밭 초록 물결이 진짜였어요. 자두 유목 빨리 자라라!",
    space: "신월리 농장",
    created_at: "2026-12-13T05:40:00.000Z",
    demo: true,
  },
  {
    id: "demo-3",
    name: "덕산 12팀",
    body: "이오가 두더지 쫓는 것 봤어요ㅋㅋ 이륙이는 낮잠 중이었지만요.",
    space: "덕산 농장",
    created_at: "2026-12-12T09:05:00.000Z",
    demo: true,
  },
];

export async function loadGuestbook(space?: BoardSpace): Promise<{
  mode: BoardMode;
  entries: GuestbookEntry[];
  error?: string;
}> {
  const mode = boardMode();
  const sb = client();
  if (!sb) {
    const local = readLocal<GuestbookEntry[]>(KEY_LOCAL_GUESTBOOK, []);
    const label = space ? SPACE_LABEL[space] : null;
    const all = [...local.map((e) => ({ ...e, demo: true })), ...DEMO_GUESTBOOK];
    return { mode, entries: label ? all.filter((e) => e.space === label) : all };
  }

  try {
    let query = sb
      .from(TABLE)
      .select("id, author_name, body, space, created_at")
      .eq("kind", "guestbook")
      .neq("status", "hidden")
      .order("created_at", { ascending: false })
      .limit(30);
    if (space) query = query.eq("space", SPACE_LABEL[space]);
    const { data, error } = await query;
    if (error) throw error;
    const entries: GuestbookEntry[] = (data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.author_name ?? "방문객"),
      body: String(row.body ?? ""),
      space: String(row.space ?? ""),
      created_at: String(row.created_at ?? nowIso()),
    }));
    return { mode, entries };
  } catch (e) {
    // 테이블이 아직 없을 때 — 화면이 깨지지 않도록 미리보기 글로 내려간다
    const local = readLocal<GuestbookEntry[]>(KEY_LOCAL_GUESTBOOK, []);
    return {
      mode: "demo",
      entries: [...local.map((x) => ({ ...x, demo: true })), ...DEMO_GUESTBOOK],
      error: e instanceof Error ? e.message : "게시판을 불러오지 못했어요",
    };
  }
}

export async function postGuestbook(input: {
  name: string;
  body: string;
  space: BoardSpace;
}): Promise<{ ok: boolean; mode: BoardMode; entry?: GuestbookEntry; error?: string }> {
  const entry: GuestbookEntry = {
    id: `local-${Date.now()}`,
    name: input.name.trim().slice(0, 24),
    body: input.body.trim().slice(0, 120),
    space: SPACE_LABEL[input.space],
    created_at: nowIso(),
    demo: true,
  };
  const sb = client();
  if (!sb) {
    const local = readLocal<GuestbookEntry[]>(KEY_LOCAL_GUESTBOOK, []);
    writeLocal(KEY_LOCAL_GUESTBOOK, [entry, ...local].slice(0, 30));
    return { ok: true, mode: "demo", entry };
  }

  try {
    const { data, error } = await sb
      .from(TABLE)
      .insert({
        kind: "guestbook",
        category: "방명록",
        author_name: entry.name,
        contact: null,
        title: null,
        body: entry.body,
        space: entry.space,
        consented_at: nowIso(),
      })
      .select("id, author_name, body, space, created_at")
      .single();
    if (error) throw error;
    return {
      ok: true,
      mode: "live",
      entry: {
        id: String(data.id),
        name: String(data.author_name),
        body: String(data.body),
        space: String(data.space),
        created_at: String(data.created_at),
      },
    };
  } catch (e) {
    return { ok: false, mode: "live", error: e instanceof Error ? e.message : "등록하지 못했어요" };
  }
}

export async function postInquiry(
  draft: InquiryDraft
): Promise<{ ok: boolean; mode: BoardMode; id?: string; error?: string }> {
  const localRow: MyInquiry = {
    ...draft,
    id: `local-${Date.now()}`,
    created_at: nowIso(),
    demo: true,
  };
  const sb = client();
  if (!sb) {
    const mine = readLocal<MyInquiry[]>(KEY_MY_INQUIRIES, []);
    writeLocal(KEY_MY_INQUIRIES, [localRow, ...mine].slice(0, 20));
    return { ok: true, mode: "demo", id: localRow.id };
  }

  try {
    const { data, error } = await sb
      .from(TABLE)
      .insert({
        kind: "inquiry",
        category: draft.category,
        author_name: draft.name.trim().slice(0, 24),
        contact: draft.contact.trim().slice(0, 80) || null,
        title: draft.title.trim().slice(0, 80),
        body: draft.body.trim().slice(0, 1200),
        space: SPACE_LABEL[draft.space],
        consented_at: nowIso(),
      })
      .select("id")
      .single();
    if (error) throw error;
    return { ok: true, mode: "live", id: String(data.id) };
  } catch (e) {
    return { ok: false, mode: "live", error: e instanceof Error ? e.message : "접수하지 못했어요" };
  }
}

export function loadMyInquiries(): MyInquiry[] {
  return readLocal<MyInquiry[]>(KEY_MY_INQUIRIES, []);
}
