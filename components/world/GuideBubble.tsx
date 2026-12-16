"use client";
import { useEffect, useState } from "react";
import type { InfoTab } from "./world-meta";

interface GuideBubbleProps {
  name: string;
  role: string;
  image: string;
  accent: string;
  lines: string[];
  onOpenInfo: (tab?: InfoTab) => void;
  onInquiry?: () => void;
  /** 포토존·단체사진 모드에서는 자리를 비켜 준다 */
  hidden?: boolean;
}

/**
 * 구역별 지기 안내 말풍선 — 퍼뜨기·쑤담이가 화면 아래에서 농장 이야기를 한 줄씩 건넨다.
 * 말풍선을 누르면 안내판(농장 소개·스토리박스·체험 안내)이 열린다.
 */
export default function GuideBubble({
  name,
  role,
  image,
  accent,
  lines,
  onOpenInfo,
  onInquiry,
  hidden = false,
}: GuideBubbleProps) {
  const [idx, setIdx] = useState(0);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (hidden || closed) return;
    const id = window.setInterval(() => setIdx((v) => (v + 1) % lines.length), 7600);
    return () => window.clearInterval(id);
  }, [hidden, closed, lines.length]);

  if (hidden || closed) return null;

  return (
    <div className="absolute bottom-[64px] left-2 z-20 w-[228px] sm:bottom-[212px] sm:left-4 sm:w-[240px]">
      <div
        className="relative rounded-2xl border bg-white/95 p-2 shadow-xl backdrop-blur-sm"
        style={{ borderColor: accent }}
      >
        {/* 꼬리 */}
        <span
          aria-hidden
          className="absolute -bottom-[7px] left-6 h-3 w-3 rotate-45 border-b border-r bg-white/95"
          style={{ borderColor: accent }}
        />
        <div className="flex items-start gap-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={name}
            className="h-9 w-9 flex-shrink-0 rounded-full object-contain p-0.5"
            style={{ background: `${accent}22`, border: `1px solid ${accent}55` }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span
                className="rounded-full px-1.5 py-[1px] text-[9px] font-extrabold text-white"
                style={{ background: accent }}
              >
                {name}
              </span>
              <span className="truncate text-[8.5px] text-[#8a8574]">{role}</span>
            </div>
            <p
              className="mt-0.5 text-[10.5px] font-semibold leading-[1.5] text-[#2c2a22]"
              style={{ wordBreak: "keep-all" }}
            >
              {lines[idx]}
            </p>
          </div>
          <button
            onClick={() => setClosed(true)}
            aria-label="안내 말풍선 닫기"
            className="-mr-0.5 -mt-0.5 rounded-full p-0.5 text-[#9a9584] hover:bg-[#f0ece0]"
          >
            <span className="material-symbols-outlined text-[13px]">close</span>
          </button>
        </div>

        <div className="mt-1.5 flex items-center gap-1">
          <button
            onClick={() => onOpenInfo("intro")}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#2f4a2a] px-1.5 py-1 text-[9.5px] font-bold text-white"
          >
            <span className="material-symbols-outlined text-[12px]">menu_book</span>
            안내판 열기
          </button>
          {onInquiry ? (
            <button
              onClick={onInquiry}
              className="flex items-center justify-center gap-1 rounded-lg border border-[#dcd5c2] bg-[#f6f2e6] px-1.5 py-1 text-[9.5px] font-bold text-[#4a4638]"
            >
              <span className="material-symbols-outlined text-[12px]">support_agent</span>
              문의
            </button>
          ) : null}
          <button
            onClick={() => setIdx((v) => (v + 1) % lines.length)}
            aria-label="다음 안내"
            className="flex h-[22px] w-[22px] items-center justify-center rounded-lg border border-[#dcd5c2] bg-[#f6f2e6] text-[#4a4638]"
          >
            <span className="material-symbols-outlined text-[12px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
}
