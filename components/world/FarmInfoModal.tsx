"use client";
import { useEffect, useState } from "react";
import { INFO_TABS, SPACE_INFO, WORLD_SPACES, teamLabel, type InfoTab, type SpaceId } from "./world-meta";

interface FarmInfoModalProps {
  open: boolean;
  space: SpaceId;
  team: string | null;
  initialTab?: InfoTab;
  onClose: () => void;
  onInquiry: (category?: "체험 문의" | "농산물·스토리박스 문의" | "협업 문의") => void;
}

/**
 * 칠판·안내판을 눌렀을 때 — 농장 소개 / 스토리박스 / 체험 안내를 탭으로 보여 준다.
 */
export default function FarmInfoModal({
  open,
  space,
  team,
  initialTab = "intro",
  onClose,
  onInquiry,
}: FarmInfoModalProps) {
  const [tab, setTab] = useState<InfoTab>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const info = SPACE_INFO[space];
  const meta = WORLD_SPACES.find((s) => s.id === space);
  const accent = meta?.accent ?? "#7fb04d";
  const body =
    tab === "intro" ? info.intro : tab === "storybox" ? info.storybox : info.experience;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[88dvh] w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#fffaf2] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${info.title} 안내판`}
      >
        {/* 머리 — 지기 인사 */}
        <div className="relative overflow-hidden px-4 pb-3 pt-3.5" style={{ background: `${accent}1f` }}>
          <span aria-hidden className="absolute -right-6 -top-8 text-[86px] opacity-15">
            {meta?.emoji}
          </span>
          <div className="relative flex items-start gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={info.guideImage}
              alt={info.guideName}
              className="h-11 w-11 rounded-full bg-white/70 object-contain p-0.5"
              style={{ border: `1.5px solid ${accent}` }}
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[10px] font-bold" style={{ color: "#4a4638" }}>
                <span
                  className="rounded-full px-1.5 py-[1px] text-[8.5px] font-extrabold text-white"
                  style={{ background: accent }}
                >
                  {info.guideName}
                </span>
                <span className="material-symbols-outlined text-[12px]">waving_hand</span>
                안내판
              </p>
              <h2 className="mt-0.5 text-[17px] font-extrabold leading-tight text-[#24261c]">
                {info.title}
              </h2>
              <p className="mt-0.5 text-[9.5px] leading-snug text-[#6e6a5a]" style={{ wordBreak: "keep-all" }}>
                {info.subtitle}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-[#6e6a5a] hover:bg-black/10"
              aria-label="안내판 닫기"
            >
              <span className="material-symbols-outlined text-[17px]">close</span>
            </button>
          </div>

          {team ? (
            <div className="relative mt-2 inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[9.5px] font-bold text-[#3d553f]">
              <span className="material-symbols-outlined text-[12px]">badge</span>
              {teamLabel(team)} · NFC 이름표
            </div>
          ) : null}
        </div>

        {/* 탭 */}
        <div className="flex gap-1 border-b border-[#e6ddc9] bg-[#fffaf2] px-3 pt-2">
          {INFO_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`flex items-center gap-1 rounded-t-lg px-2 py-1.5 text-[11px] font-bold transition-colors ${
                tab === t.id
                  ? "border-b-2 border-[#2f4a2a] text-[#2f4a2a]"
                  : "border-b-2 border-transparent text-[#8a8574] hover:text-[#4a4638]"
              }`}
            >
              <span className="material-symbols-outlined text-[13px]">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* 내용 */}
        <div className="max-h-[40dvh] overflow-y-auto px-4 py-3">
          <ul className="flex flex-col gap-1.5">
            {body.map((line) => (
              <li key={line} className="flex gap-1.5">
                <span
                  className="mt-[5px] h-1.5 w-1.5 flex-shrink-0 rounded-full"
                  style={{ background: accent }}
                />
                <span
                  className="text-[11.5px] leading-[1.7] text-[#3a372c]"
                  style={{ wordBreak: "keep-all" }}
                >
                  {line}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[9px] leading-snug text-[#9a9584]" style={{ wordBreak: "keep-all" }}>
            안내판 내용은 준비 중인 시안입니다. 확정된 일정·가격은 FM 쩡이에게 확인해 주세요.
          </p>
        </div>

        {/* 버튼 */}
        <div className="flex items-center gap-1.5 border-t border-[#e6ddc9] px-3 py-2.5">
          <button
            onClick={onClose}
            className="rounded-xl bg-[#efe8d8] px-3 py-2.5 text-[11.5px] font-bold text-[#4a4638]"
          >
            닫기
          </button>
          <button
            onClick={() => onInquiry("체험 문의")}
            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#7fb04d] px-3 py-2.5 text-[11.5px] font-extrabold text-[#12200c]"
          >
            <span className="material-symbols-outlined text-[14px]">support_agent</span>
            FM 쩡이에게 체험 문의
          </button>
        </div>
      </div>
    </div>
  );
}
