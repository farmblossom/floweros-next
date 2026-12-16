"use client";
import { useEffect } from "react";
import { CLASS_CURRICULUM, CLASS_INTRO, CLASS_META } from "./class-content";
import type { InquiryCategory } from "./inquiry-store";

interface ClassInfoModalProps {
  open: "curriculum" | "intro" | null;
  team: string | null;
  onClose: () => void;
  onInquiry: (category?: InquiryCategory) => void;
}

/**
 * 체험교실 칠판(수업 안내) · 교탁(꽃폈네 소개)을 눌렀을 때 열리는 팝업.
 */
export default function ClassInfoModal({ open, team, onClose, onInquiry }: ClassInfoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isCurriculum = open === "curriculum";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-[#fffaf2] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isCurriculum ? "수업 커리큘럼" : "꽃폈네 소개"}
      >
        <div
          className="relative px-4 pb-3 pt-3.5 text-white"
          style={{ background: isCurriculum ? "#26402f" : "#2f4a2a" }}
        >
          <span aria-hidden className="absolute -right-4 -top-6 text-[76px] opacity-20">
            {isCurriculum ? "🖍️" : "🌱"}
          </span>
          <div className="relative flex items-start gap-2">
            <span className="mt-0.5 text-[22px]">{isCurriculum ? "📚" : "🌱"}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/60">
                {isCurriculum ? "칠판 · 수업 안내" : "교탁 · 꽃폈네 소개"}
              </p>
              <h2 className="mt-0.5 text-[16.5px] font-extrabold leading-tight">
                {isCurriculum ? CLASS_CURRICULUM.title : CLASS_INTRO.title}
              </h2>
              <p className="mt-0.5 text-[10px] leading-snug text-white/75" style={{ wordBreak: "keep-all" }}>
                {isCurriculum ? CLASS_CURRICULUM.summary : CLASS_INTRO.subtitle}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-white/80 hover:bg-white/15"
              aria-label="닫기"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          {team ? (
            <div className="relative mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold">
              <span className="material-symbols-outlined text-[12px]">badge</span>
              {team} 팀으로 접속 중
            </div>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {isCurriculum ? (
            <div className="flex flex-col gap-1.5">
              {CLASS_CURRICULUM.blocks.map((b) => (
                <div key={b.no} className="rounded-xl border border-[#e4dcc8] bg-white p-2">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eef4e4] text-[10px] font-extrabold text-[#3d6b32]">
                      {b.no}
                    </span>
                    <span className="flex-1 text-[12px] font-extrabold text-[#2c2a22]">{b.title}</span>
                    <span className="rounded-full bg-[#f6efdc] px-1.5 py-0.5 text-[9px] font-bold text-[#8a6d1f]">
                      {b.minutes}분
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-[#55513f]" style={{ wordBreak: "keep-all" }}>
                    {b.desc}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[9px] text-[#8a8574]">
                    <span className="material-symbols-outlined text-[12px]">build</span>
                    {b.tools}
                  </p>
                </div>
              ))}
              <p className="mt-1 text-[9px] leading-snug text-[#9a9584]" style={{ wordBreak: "keep-all" }}>
                실제 수업은 학교 일정·학년에 맞춰 조정합니다. 아래 버튼으로 FM 쩡이에게 일정을 문의해 보세요.
              </p>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-3 gap-1.5">
                {CLASS_INTRO.facts.map((f) => (
                  <div key={f.label} className="rounded-xl bg-[#f4f0e2] px-2 py-1.5 text-center">
                    <p className="text-[8.5px] font-bold text-[#8a8574]">{f.label}</p>
                    <p className="mt-0.5 text-[9.5px] font-extrabold leading-tight text-[#33372a]">{f.value}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-2 flex flex-col gap-1.5">
                {CLASS_INTRO.lines.map((line) => (
                  <li key={line} className="flex gap-1.5">
                    <span className="mt-[5px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#7fb04d]" />
                    <span className="text-[11.5px] leading-[1.7] text-[#3a372c]" style={{ wordBreak: "keep-all" }}>
                      {line}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2.5 rounded-xl bg-[#eef4e4] px-2.5 py-2 text-[10px] leading-relaxed text-[#3d553f]">
                <b>{CLASS_META.title}</b> — 이 교실은 체험 수업을 미리 둘러보는 3D 시안입니다. 칠판 앞에서
                단체사진을 찍고 방명록에 한 줄 남겨 보세요.
              </div>
            </div>
          )}
        </div>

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
