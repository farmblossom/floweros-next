"use client";
import { useCallback, useEffect, useState } from "react";
import {
  INQUIRY_CATEGORIES,
  SPACE_LABEL,
  boardMode,
  dateLabel,
  loadGuestbook,
  postGuestbook,
  postInquiry,
  type BoardMode,
  type BoardSpace,
  type GuestbookEntry,
  type InquiryCategory,
} from "./inquiry-store";

const FM_IMAGE = "/assets/brand/chars/fm-jjeongi.png";

const FM_LINES = [
  "어서 오세요! 궁금한 건 저한테 물어보세요 🌱",
  "체험·농산물·협업, 무엇이든 남겨 주세요.",
  "남긴 글은 제가 확인하고 꼭 답장드릴게요!",
];

type BoardTab = "inquiry" | "guestbook";

interface InquiryBoardProps {
  open: boolean;
  initialTab?: BoardTab;
  space: BoardSpace;
  team: string | null;
  initialCategory?: InquiryCategory;
  /** 단체사진을 찍은 뒤 방명록으로 넘어올 때 한 줄을 미리 채워 둔다 */
  initialMessage?: string;
  onClose: () => void;
}

/**
 * FM 쩡이에게 문의하기 — 문의 접수와 방명록을 한 게시판에서 받는다.
 * Supabase `world_inquiries` 테이블이 준비되면 실제 접수, 아니면 이 기기 저장(미리보기).
 */
export default function InquiryBoard({
  open,
  initialTab = "inquiry",
  space,
  team,
  initialCategory = "체험 문의",
  initialMessage = "",
  onClose,
}: InquiryBoardProps) {
  const [tab, setTab] = useState<BoardTab>(initialTab);
  const [lineIdx, setLineIdx] = useState(0);

  // 문의
  const [category, setCategory] = useState<InquiryCategory>(initialCategory);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [mode, setMode] = useState<BoardMode>("demo");

  // 방명록
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [gbName, setGbName] = useState("");
  const [gbBody, setGbBody] = useState("");
  const [gbSpace, setGbSpace] = useState<BoardSpace>(space);
  const [gbBusy, setGbBusy] = useState(false);
  const [gbDone, setGbDone] = useState(false);
  const [gbNote, setGbNote] = useState<string | null>(null);

  useEffect(() => {
    setMode(boardMode());
  }, []);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setCategory(initialCategory);
    if (initialMessage) {
      setGbBody(initialMessage);
      setTab("guestbook");
      setGbSpace(space);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, initialCategory, initialMessage]);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setLineIdx((v) => (v + 1) % FM_LINES.length), 6200);
    return () => window.clearInterval(id);
  }, [open]);

  const refreshGuestbook = useCallback(async () => {
    const res = await loadGuestbook();
    setEntries(res.entries);
    setMode(res.mode);
  }, []);

  useEffect(() => {
    if (open && tab === "guestbook") void refreshGuestbook();
  }, [open, tab, refreshGuestbook]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submitInquiry = async () => {
    setError(null);
    if (name.trim().length < 2) return setError("이름(닉네임)을 2자 이상 적어 주세요.");
    if (title.trim().length < 2) return setError("제목을 적어 주세요.");
    if (body.trim().length < 5) return setError("문의 내용을 5자 이상 적어 주세요.");
    if (contact.trim() && !/^[0-9+\-\s@._a-zA-Z]{5,80}$/.test(contact.trim()))
      return setError("연락처는 전화번호나 이메일 형식으로 적어 주세요.");
    if (!agree) return setError("답변을 위한 개인정보 수집에 동의해 주세요.");

    setSending(true);
    const res = await postInquiry({
      category,
      name,
      contact,
      title,
      body,
      space,
    });
    setSending(false);
    if (!res.ok) {
      setError(
        res.mode === "live"
          ? "지금은 접수가 잠시 막혀 있어요. 조금 뒤 다시 시도하거나 네이버 메일(farm_blossom@naver.com)로 보내 주세요."
          : "접수하지 못했어요. 잠시 뒤 다시 시도해 주세요."
      );
      return;
    }
    setReceipt(`문의-${String(res.id ?? "").slice(0, 8)}`);
    setTitle("");
    setBody("");
    setAgree(false);
  };

  const submitGuestbook = async () => {
    setGbNote(null);
    if (gbName.trim().length < 2) return setGbNote("이름(팀 이름)을 2자 이상 적어 주세요.");
    if (gbBody.trim().length < 2) return setGbNote("한 줄 남겨 주세요.");
    setGbBusy(true);
    const res = await postGuestbook({ name: gbName, body: gbBody, space: gbSpace });
    setGbBusy(false);
    if (!res.ok) {
      setGbNote("등록하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      return;
    }
    setMode(res.mode);
    setGbDone(true);
    setGbBody("");
    await refreshGuestbook();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-[#fffaf2] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="FM 쩡이에게 문의하기"
      >
        {/* 머리 */}
        <div className="relative overflow-hidden bg-[#2f4a2a] px-4 pb-3 pt-3.5 text-white">
          <span aria-hidden className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#8cbd57]/25 blur-xl" />
          <div className="relative flex items-start gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={FM_IMAGE}
              alt="FM 쩡이"
              className="h-12 w-12 rounded-full border-2 border-[#8cbd57]/70 bg-white/85 object-contain p-0.5"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[10.5px] font-bold text-[#d6ecbd]">
                총괄 농장관리자
                <span className="rounded-full bg-white/15 px-1.5 py-[1px] text-[8.5px] font-extrabold text-white">
                  FM 쩡이
                </span>
              </p>
              <h2 className="mt-0.5 text-[16px] font-extrabold leading-tight">FM 쩡이에게 문의하기</h2>
              <p className="mt-0.5 text-[10px] leading-snug text-white/75" style={{ wordBreak: "keep-all" }}>
                {FM_LINES[lineIdx]}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-white/80 hover:bg-white/15"
              aria-label="문의 게시판 닫기"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* 탭 */}
          <div className="relative mt-2.5 flex gap-1 rounded-full bg-black/25 p-0.5">
            {(
              [
                { id: "inquiry" as BoardTab, label: "문의 남기기", icon: "edit_note" },
                { id: "guestbook" as BoardTab, label: "방명록", icon: "auto_stories" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                aria-pressed={tab === t.id}
                className={`flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-bold transition-colors ${
                  tab === t.id ? "bg-white text-[#26401f]" : "text-white/85 hover:bg-white/10"
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "demo" ? (
          <div className="flex items-start gap-1 bg-[#f6efdc] px-4 py-1.5 text-[9.5px] leading-snug text-[#7a6a45]">
            <span className="material-symbols-outlined text-[12px]">info</span>
            <span style={{ wordBreak: "keep-all" }}>
              미리보기 모드 — 게시판 서버(Supabase)가 연결되기 전이라 남긴 글은 이 기기에만 저장됩니다.
            </span>
          </div>
        ) : null}

        {/* 내용 */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {tab === "inquiry" ? (
            receipt ? (
              <div className="rounded-2xl border border-[#cfe3b8] bg-[#f2f9ea] p-4 text-center">
                <span className="text-[26px]">🌱</span>
                <p className="mt-1 text-[14px] font-extrabold text-[#2f4a2a]">문의를 접수했어요</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4a5a3c]" style={{ wordBreak: "keep-all" }}>
                  접수번호 <b>{receipt}</b>
                  <br />
                  FM 쩡이가 확인하고 남겨 주신 연락처로 답장드려요.
                </p>
                <button
                  onClick={() => setReceipt(null)}
                  className="mt-3 rounded-xl bg-[#2f4a2a] px-3 py-2 text-[11px] font-bold text-white"
                >
                  다른 문의 남기기
                </button>
              </div>
            ) : (
              <>
                <p className="text-[10.5px] font-bold text-[#4a4638]">무엇을 문의하시나요?</p>
                <div className="mt-1 flex flex-col gap-1">
                  {INQUIRY_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCategory(c.id)}
                      aria-pressed={category === c.id}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                        category === c.id
                          ? "border-[#7fb04d] bg-[#eef6e3]"
                          : "border-[#e4dcc8] bg-white hover:bg-[#faf6ec]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px] text-[#3d6b32]">{c.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11.5px] font-bold text-[#33372a]">{c.label}</span>
                        <span className="block truncate text-[9px] text-[#8a8574]">{c.hint}</span>
                      </span>
                      <span
                        className={`material-symbols-outlined text-[14px] ${
                          category === c.id ? "text-[#4a8a2f]" : "text-[#c9c3b2]"
                        }`}
                      >
                        {category === c.id ? "check_circle" : "radio_button_unchecked"}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <label className="block">
                    <span className="text-[9.5px] font-bold text-[#6e6a5a]">이름 · 닉네임 *</span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="예: 초동초 5학년 1팀"
                      maxLength={24}
                      className="mt-0.5 w-full rounded-lg border border-[#e4dcc8] bg-white px-2 py-1.5 text-[11px] text-[#33372a] outline-none focus:border-[#7fb04d]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[9.5px] font-bold text-[#6e6a5a]">연락처 (선택)</span>
                    <input
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="전화 · 이메일"
                      maxLength={80}
                      className="mt-0.5 w-full rounded-lg border border-[#e4dcc8] bg-white px-2 py-1.5 text-[11px] text-[#33372a] outline-none focus:border-[#7fb04d]"
                    />
                  </label>
                </div>

                <label className="mt-1.5 block">
                  <span className="text-[9.5px] font-bold text-[#6e6a5a]">제목 *</span>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="예: 12월 20일 체험교실 단체 방문 문의"
                    maxLength={80}
                    className="mt-0.5 w-full rounded-lg border border-[#e4dcc8] bg-white px-2 py-1.5 text-[11px] text-[#33372a] outline-none focus:border-[#7fb04d]"
                  />
                </label>

                <label className="mt-1.5 block">
                  <span className="text-[9.5px] font-bold text-[#6e6a5a]">문의 내용 *</span>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="인원·희망 날짜·학년 등 알려 주시면 더 정확히 답변드릴 수 있어요."
                    maxLength={1200}
                    rows={4}
                    className="mt-0.5 w-full resize-none rounded-lg border border-[#e4dcc8] bg-white px-2 py-1.5 text-[11px] leading-relaxed text-[#33372a] outline-none focus:border-[#7fb04d]"
                  />
                </label>

                <label className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-[#f6f2e6] px-2 py-1.5">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    className="mt-[2px] h-3.5 w-3.5 accent-[#4a8a2f]"
                  />
                  <span className="text-[9px] leading-snug text-[#6e6a5a]" style={{ wordBreak: "keep-all" }}>
                    답변을 위해 이름·연락처를 수집하는 데 동의합니다. 답변이 끝나면 파기하며, 다른 곳에 쓰지
                    않습니다.
                  </span>
                </label>

                {error ? (
                  <p className="mt-1.5 rounded-lg bg-[#fdecea] px-2 py-1.5 text-[10px] text-[#b3261e]">{error}</p>
                ) : null}

                <button
                  onClick={submitInquiry}
                  disabled={sending}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fb04d] px-3 py-2.5 text-[12px] font-extrabold text-[#12200c] disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[15px]">send</span>
                  {sending ? "보내는 중…" : "FM 쩡이에게 문의 보내기"}
                </button>
                <p className="mt-1 text-center text-[8.5px] text-[#a49e8c]">
                  {SPACE_LABEL[space]}
                  {team ? ` · ${team} 팀` : ""}에서 남기는 글
                </p>
              </>
            )
          ) : (
            <>
              {gbDone ? (
                <div className="mb-2 flex items-center gap-1.5 rounded-xl bg-[#f2f9ea] px-2.5 py-2 text-[10.5px] font-bold text-[#2f4a2a]">
                  <span className="material-symbols-outlined text-[15px]">check_circle</span>
                  방명록에 남았어요. 고마워요!
                </div>
              ) : null}

              {/* 방명록 쓰기 */}
              <div className="rounded-2xl border border-[#e4dcc8] bg-white p-2">
                <div className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-[#3d6b32]">edit</span>
                  <span className="text-[10.5px] font-bold text-[#33372a]">한 줄 방명록</span>
                  <div className="ml-auto flex gap-0.5">
                    {(["sinwol", "deoksan", "class"] as BoardSpace[]).map((s) => (
                      <button
                        key={s}
                        onClick={() => setGbSpace(s)}
                        aria-pressed={gbSpace === s}
                        className={`rounded-full px-1.5 py-0.5 text-[8.5px] font-bold ${
                          gbSpace === s
                            ? "bg-[#2f4a2a] text-white"
                            : "bg-[#f1ecdd] text-[#7a7565] hover:bg-[#e8e1cf]"
                        }`}
                      >
                        {SPACE_LABEL[s].replace(" 농장", "").replace("AI·농업 ", "")}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-1 grid grid-cols-[70px_1fr] gap-1">
                  <input
                    value={gbName}
                    onChange={(e) => setGbName(e.target.value)}
                    placeholder="이름·팀"
                    maxLength={24}
                    className="w-full rounded-lg border border-[#e4dcc8] px-1.5 py-1.5 text-[10.5px] outline-none focus:border-[#7fb04d]"
                  />
                  <input
                    value={gbBody}
                    onChange={(e) => setGbBody(e.target.value)}
                    placeholder="오늘 어떤 장면이 좋았나요?"
                    maxLength={120}
                    className="w-full rounded-lg border border-[#e4dcc8] px-1.5 py-1.5 text-[10.5px] outline-none focus:border-[#7fb04d]"
                  />
                </div>
                {gbNote ? <p className="mt-1 text-[9.5px] text-[#b3261e]">{gbNote}</p> : null}
                <button
                  onClick={submitGuestbook}
                  disabled={gbBusy}
                  className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg bg-[#3d6b32] px-2 py-1.5 text-[10.5px] font-extrabold text-white disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[13px]">post_add</span>
                  {gbBusy ? "남기는 중…" : "방명록 남기기"}
                </button>
              </div>

              {/* 방명록 목록 */}
              <div className="mt-2 flex flex-col gap-1.5">
                {entries.length === 0 ? (
                  <p className="rounded-xl bg-[#f6f2e6] px-2.5 py-3 text-center text-[10.5px] text-[#8a8574]">
                    아직 방명록이 비어 있어요. 첫 글을 남겨 보세요!
                  </p>
                ) : (
                  entries.map((e) => (
                    <div key={e.id} className="rounded-xl border border-[#ece3d0] bg-white px-2.5 py-1.5">
                      <div className="flex items-center gap-1">
                        <span className="text-[10.5px] font-extrabold text-[#3a372c]">{e.name}</span>
                        <span className="rounded-full bg-[#eef4e4] px-1.5 py-[1px] text-[8px] font-bold text-[#4a6b3c]">
                          {e.space}
                        </span>
                        <span className="ml-auto text-[8.5px] text-[#a49e8c]">{dateLabel(e.created_at)}</span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] leading-snug text-[#4a4638]" style={{ wordBreak: "keep-all" }}>
                        {e.body}
                      </p>
                    </div>
                  ))
                )}
              </div>
              <p className="mt-2 text-center text-[8.5px] leading-snug text-[#a49e8c]">
                방명록은 이름과 한 줄만 공개됩니다. 연락처가 필요한 이야기는 [문의 남기기] 탭을 써 주세요.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
