"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  COLLECTION_ITEMS,
  PUBLIC_SPACES,
  SPACE_MISSIONS,
  STAMP_ORDER,
  STAMP_REWARD,
  STAMP_TOTAL,
  WORLD_SPACES,
  spaceHref,
  teamLabel,
  type SpaceId,
} from "./world-meta";
import type { StampQuestApi } from "./useStampQuest";
import type { InquiryCategory } from "./inquiry-store";

type PanelId = "spaces" | "stamps" | null;

interface MetaDockProps {
  space: SpaceId;
  team: string | null;
  quest: StampQuestApi;
  onOutfit: () => void;
  onInquiry: (tab: "inquiry" | "guestbook", category?: InquiryCategory) => void;
  className?: string;
}

/**
 * 좌측 상단 둥근 아이콘 메뉴 — 옷/모자 · 공간 이동 · 스탬프/도감 · 문의.
 * 웅진씽크빅 메타버스류 화면처럼 아이콘 하나로 기능을 열고 닫는다.
 */
export default function MetaDock({
  space,
  team,
  quest,
  onOutfit,
  onInquiry,
  className = "",
}: MetaDockProps) {
  const [panel, setPanel] = useState<PanelId>(null);
  const [openMission, setOpenMission] = useState<SpaceId | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);

  const stampCount = quest.stamps.length;

  // 스탬프를 3개 다 모으면 비밀 엽서 안내를 한 번 띄운다
  useEffect(() => {
    if (quest.allDone && !quest.rewardSeen) setRewardOpen(true);
  }, [quest.allDone, quest.rewardSeen]);

  const toggle = (id: Exclude<PanelId, null>) => {
    setPanel((p) => (p === id ? null : id));
    setOpenMission(null);
    setPicked(null);
    setFeedback(null);
  };

  const answer = (missionSpace: SpaceId, optionId: string) => {
    const mission = SPACE_MISSIONS[missionSpace];
    if (optionId === mission.answer) {
      const fresh = quest.awardStamp(missionSpace);
      setFeedback({ ok: true, text: fresh ? mission.success : "이미 받은 스탬프예요." });
      setPicked(optionId);
      setOpenMission(null);
    } else {
      setFeedback({ ok: false, text: mission.wrong });
      setPicked(optionId);
    }
  };

  return (
    <>
      {/* ── 둥근 아이콘 메뉴 ── */}
      <div
        className={`absolute left-2 top-[100px] z-30 flex flex-col items-center gap-2 sm:left-4 sm:top-[92px] ${className}`}
      >
        <DockButton icon="checkroom" label="옷·모자" onClick={onOutfit} />
        <DockButton
          icon="travel_explore"
          label="공간 이동"
          active={panel === "spaces"}
          onClick={() => toggle("spaces")}
        />
        <DockButton
          icon="military_tech"
          label="스탬프"
          active={panel === "stamps"}
          badge={`${stampCount}/${STAMP_TOTAL}`}
          highlight={quest.allDone && !quest.rewardSeen}
          onClick={() => toggle("stamps")}
        />
        <DockButton icon="forum" label="문의" onClick={() => onInquiry("inquiry")} />
      </div>

      {/* ── 공간 이동 패널 ── */}
      {panel === "spaces" ? (
        <div className="absolute left-[58px] top-[100px] z-30 w-[min(272px,calc(100vw-72px))] rounded-2xl border border-white/15 bg-[#1b2018]/94 p-2 text-white shadow-2xl backdrop-blur-md sm:left-[74px] sm:top-[92px]">
          <div className="flex items-center gap-1 px-1.5 py-1">
            <span className="material-symbols-outlined text-[14px] text-[#b8e08a]">travel_explore</span>
            <span className="flex-1 text-[11.5px] font-bold">농장 공간 이동</span>
            <button
              onClick={() => setPanel(null)}
              className="rounded-full p-0.5 text-white/60 hover:bg-white/15"
              aria-label="공간 이동 닫기"
            >
              <span className="material-symbols-outlined text-[14px]">close</span>
            </button>
          </div>

          {team ? (
            <div className="mx-1 mb-1.5 flex items-center gap-1 rounded-lg bg-[#8cbd57]/18 px-2 py-1 text-[10px] text-[#d6ecbd]">
              <span className="material-symbols-outlined text-[12px]">badge</span>
              <span className="truncate">NFC 이름표 · {teamLabel(team)}</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-1">
            {PUBLIC_SPACES.map((s) => {
              const here = s.id === space;
              return (
                <Link
                  key={s.id}
                  href={spaceHref(s, team)}
                  className={`flex items-center gap-2 rounded-xl px-2 py-2 transition-colors ${
                    here ? "bg-white/15" : "hover:bg-white/10"
                  }`}
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[15px]"
                    style={{ background: `${s.accent}26`, border: `1px solid ${s.accent}55` }}
                  >
                    {s.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold">{s.full}</span>
                    <span className="block truncate text-[9.5px] text-white/55">{s.blurb}</span>
                  </span>
                  <span className="material-symbols-outlined text-[14px] text-white/50">
                    {here ? "radio_button_checked" : "chevron_right"}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-1 border-t border-white/10 pt-1">
            <button
              onClick={() => onInquiry("inquiry")}
              className="flex w-full items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] text-white/80 hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-[13px] text-[#b8e08a]">support_agent</span>
              FM 쩡이에게 문의하기
            </button>
          </div>
        </div>
      ) : null}

      {/* ── 스탬프·도감 패널 ── */}
      {panel === "stamps" ? (
        <div className="absolute left-[58px] top-[100px] z-30 max-h-[calc(100dvh-150px)] w-[min(292px,calc(100vw-72px))] overflow-y-auto rounded-2xl border border-white/15 bg-[#1b2018]/94 p-2 text-white shadow-2xl backdrop-blur-md sm:left-[74px] sm:top-[92px]">
          <div className="flex items-center gap-1 px-1.5 py-1">
            <span className="material-symbols-outlined text-[14px] text-[#f4d06f]">military_tech</span>
            <span className="flex-1 text-[11.5px] font-bold">{STAMP_TOTAL}곳 투어 스탬프</span>
            <span className="rounded-full bg-white/12 px-1.5 py-0.5 text-[9.5px] font-bold text-[#f4d06f]">
              {stampCount}/{STAMP_TOTAL}
            </span>
            <button
              onClick={() => setPanel(null)}
              className="ml-1 rounded-full p-0.5 text-white/60 hover:bg-white/15"
              aria-label="스탬프 닫기"
            >
              <span className="material-symbols-outlined text-[14px]">close</span>
            </button>
          </div>

          <div className="mb-1.5 flex items-center justify-center gap-1.5 px-1 py-1">
            {STAMP_ORDER.map((id) => {
              const got = quest.hasStamp(id);
              const s = WORLD_SPACES.find((w) => w.id === id);
              return (
                <span
                  key={id}
                  title={`${s?.full ?? id}${got ? " · 스탬프 완료" : ""}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-[15px] transition-colors ${
                    got ? "border-[#f4d06f] bg-[#f4d06f]/20" : "border-white/20 bg-white/5 opacity-60"
                  }`}
                >
                  {got ? "★" : s?.emoji}
                </span>
              );
            })}
          </div>

          <div className="flex flex-col gap-1">
            {STAMP_ORDER.map((id) => {
              const mission = SPACE_MISSIONS[id];
              const s = WORLD_SPACES.find((w) => w.id === id);
              const got = quest.hasStamp(id);
              const opened = openMission === id;
              return (
                <div
                  key={id}
                  className={`rounded-xl border px-2 py-1.5 ${
                    got ? "border-[#8cbd57]/40 bg-[#8cbd57]/12" : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px]">{s?.emoji}</span>
                    <span className="min-w-0 flex-1 truncate text-[11.5px] font-bold">{mission.title}</span>
                    {got ? (
                      <span className="rounded-full bg-[#f4d06f] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#3a2c07]">
                        완료
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setOpenMission(opened ? null : id);
                          setPicked(null);
                          setFeedback(null);
                        }}
                        className="rounded-full bg-[#7fb04d] px-2 py-0.5 text-[10px] font-extrabold text-[#12200c]"
                      >
                        {opened ? "닫기" : "미션"}
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 pl-[18px] text-[9.5px] leading-snug text-white/55">{mission.hint}</p>

                  {opened ? (
                    <div className="mt-1.5 rounded-lg bg-black/25 p-1.5">
                      <p className="text-[10.5px] leading-snug text-white/90">{mission.question}</p>
                      <div className="mt-1 flex flex-col gap-1">
                        {mission.options.map((o) => (
                          <button
                            key={o.id}
                            onClick={() => answer(id, o.id)}
                            className={`rounded-lg border px-2 py-1 text-left text-[10.5px] transition-colors ${
                              picked === o.id
                                ? "border-[#f4d06f] bg-[#f4d06f]/20"
                                : "border-white/12 bg-white/5 hover:bg-white/12"
                            }`}
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                      {feedback ? (
                        <p
                          className={`mt-1 text-[9.5px] leading-snug ${
                            feedback.ok ? "text-[#c7e79d]" : "text-[#f0b4a6]"
                          }`}
                        >
                          {feedback.text}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {quest.allDone ? (
            <button
              onClick={() => setRewardOpen(true)}
              className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-xl bg-[#f4d06f] px-2 py-1.5 text-[11px] font-extrabold text-[#3a2c07]"
            >
              <span className="material-symbols-outlined text-[14px]">mail</span>
              비밀 엽서 보기
            </button>
          ) : null}

          {/* 농장 도감 */}
          <div className="mt-1.5 border-t border-white/10 pt-1.5">
            <button
              onClick={() => setCollectionOpen((v) => !v)}
              className="flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-bold text-white/85 hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-[13px] text-[#b8e08a]">auto_stories</span>
              농장 도감
              <span className="rounded-full bg-white/12 px-1.5 text-[9px] font-bold text-white/70">
                {quest.collection.length}/{COLLECTION_ITEMS.length}
              </span>
              <span className="material-symbols-outlined ml-auto text-[14px] text-white/50">
                {collectionOpen ? "expand_less" : "expand_more"}
              </span>
            </button>
            {collectionOpen ? (
              <div className="mt-1 grid grid-cols-3 gap-1">
                {COLLECTION_ITEMS.map((c) => {
                  const met = quest.hasCharacter(c.id);
                  return (
                    <div
                      key={c.id}
                      className={`flex flex-col items-center rounded-lg px-1 py-1 ${
                        met ? "bg-white/10" : "bg-white/4 opacity-55"
                      }`}
                      title={met ? `${c.name} · ${c.role}` : "아직 만나지 못한 지기"}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.image}
                        alt={c.name}
                        className="h-8 w-8 object-contain"
                        style={{ filter: met ? "none" : "grayscale(1)" }}
                      />
                      <span className="mt-0.5 text-[9px] font-bold text-white/85">
                        {met ? c.name : "???"}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null}
            <p className="px-1.5 pt-1 text-[8.5px] leading-snug text-white/40">
              도감은 지기를 눌러 이야기를 들으면 채워져요 · 이 기기에만 저장됩니다
            </p>
          </div>
        </div>
      ) : null}

      {/* ── 스탬프 3개 완성 — 비밀 엽서 안내 ── */}
      {rewardOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[380px] overflow-hidden rounded-3xl border border-[#f4d06f]/40 bg-[#fffaf0] shadow-2xl">
            <div className="relative bg-[#2f4a2a] px-5 py-4 text-white">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 18% 30%, #f4d06f 0, transparent 42%), radial-gradient(circle at 82% 70%, #8cbd57 0, transparent 46%)",
                }}
              />
              <div className="relative flex items-center gap-2">
                <span className="text-[20px]">🌱</span>
                <div>
                  <p className="text-[15px] font-extrabold leading-tight">{STAMP_REWARD.title}</p>
                  <p className="mt-0.5 text-[10.5px] text-white/75">{STAMP_REWARD.subtitle}</p>
                </div>
              </div>
            </div>
            <div className="px-5 py-4">
              <ul className="flex flex-col gap-1.5">
                {STAMP_REWARD.lines.map((line) => (
                  <li key={line} className="flex gap-1.5 text-[11.5px] leading-relaxed text-[#3d3a2c]">
                    <span className="mt-[3px] text-[10px] text-[#b08422]">✿</span>
                    <span style={{ wordBreak: "keep-all" }}>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 text-[9.5px] text-[#8a8574]">{STAMP_REWARD.footnote}</p>
              <div className="mt-3 flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setRewardOpen(false);
                    quest.markRewardSeen();
                  }}
                  className="flex-1 rounded-xl bg-[#eae3d2] px-3 py-2.5 text-[11.5px] font-bold text-[#4a4638]"
                >
                  나중에 볼게요
                </button>
                <button
                  onClick={() => {
                    setRewardOpen(false);
                    quest.markRewardSeen();
                    onInquiry("inquiry", "체험 문의");
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#7fb04d] px-3 py-2.5 text-[11.5px] font-extrabold text-[#12200c]"
                >
                  <span className="material-symbols-outlined text-[14px]">support_agent</span>
                  엽서 신청
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function DockButton({
  icon,
  label,
  onClick,
  active = false,
  badge,
  highlight = false,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  active?: boolean;
  badge?: string;
  highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="group flex flex-col items-center gap-0.5"
    >
      <span
        className={`relative flex h-10 w-10 items-center justify-center rounded-full border shadow-lg backdrop-blur-sm transition-all sm:h-11 sm:w-11 ${
          active
            ? "border-[#8cbd57] bg-[#8cbd57] text-[#16250e]"
            : "border-white/45 bg-white/92 text-[#33472c] hover:bg-white"
        }`}
      >
        <span className="material-symbols-outlined text-[18px]">{icon}</span>
        {badge ? (
          <span
            className={`absolute -right-1 -top-1 rounded-full px-1 py-[1px] text-[8px] font-extrabold ${
              highlight ? "animate-pulse bg-[#f4d06f] text-[#3a2c07]" : "bg-[#2f4a2a] text-white"
            }`}
          >
            {badge}
          </span>
        ) : null}
      </span>
      <span
        className={`rounded-full bg-black/40 px-1.5 text-[8.5px] font-bold leading-[13px] text-white/90 ${
          active ? "bg-[#2f4a2a]/85 text-white" : ""
        }`}
      >
        {label}
      </span>
    </button>
  );
}
