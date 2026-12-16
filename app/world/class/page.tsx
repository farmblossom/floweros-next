"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import dynamic from "next/dynamic";
import * as THREE from "three";
import Link from "next/link";
import MetaDock from "@/components/world/MetaDock";
import GuideBubble from "@/components/world/GuideBubble";
import ClassInfoModal from "@/components/world/ClassInfoModal";
import InquiryBoard from "@/components/world/InquiryBoard";
import PhotoStudio, { playShutter } from "@/components/world/PhotoStudio";
import {
  AVATAR_TYPES,
  DEFAULT_LOOK,
  safeLook,
  safePose,
  type VisitorLook,
  type VisitorPose,
} from "@/components/world/VisitorAvatar";
import { CLASS_GUIDE_LINES, CLASS_META, CLASS_PHOTO } from "@/components/world/class-content";
import { parseTeamCode } from "@/components/world/world-meta";
import { useStampQuest } from "@/components/world/useStampQuest";
import type { InquiryCategory } from "@/components/world/inquiry-store";

const ClassScene = dynamic(() => import("@/components/world/ClassScene"), { ssr: false });
const PhotoCamera = dynamic(() => import("@/components/world/PhotoCamera"), { ssr: false });
const CaptureBridge = dynamic(() => import("@/components/world/PhotoCamera").then((m) => m.CaptureBridge), {
  ssr: false,
});
const VisitorSetup = dynamic(() => import("@/components/world/VisitorSetup"), { ssr: false });

const LOOK_STORAGE_KEY = "floweros:visitor-look";
const POSE_STORAGE_KEY = "floweros:visitor-pose";

export default function ClassWorldPage() {
  const [look, setLook] = useState<VisitorLook>(DEFAULT_LOOK);
  const [pose, setPose] = useState<VisitorPose>("stand");
  const [team, setTeam] = useState<string | null>(null);
  const [portrait, setPortrait] = useState(false);
  const [info, setInfo] = useState<"curriculum" | "intro" | null>(null);
  const [photoMode, setPhotoMode] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [homeTick, setHomeTick] = useState(0);
  const [setupMode, setSetupMode] = useState<"entry" | "edit" | null>(null);
  const [inquiry, setInquiry] = useState<{
    open: boolean;
    tab: "inquiry" | "guestbook";
    category?: InquiryCategory;
    message?: string;
  }>({ open: false, tab: "inquiry" });
  const [activeNpc, setActiveNpc] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const captureRef = useRef<(() => string | null) | null>(null);
  const playerRef = useRef({ x: 0, y: 0, z: 0 });
  const quest = useStampQuest();

  // 팀 이름표(?team=01) — NFC 태그로 들어온 단체
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setTeam(parseTeamCode(params.get("team")));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 700px)");
    const on = () => setPortrait(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // 농장에서 고른 내 모습 그대로 교실에 들어온다
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LOOK_STORAGE_KEY);
      if (raw) setLook(safeLook(JSON.parse(raw)));
      const savedPose = window.localStorage.getItem(POSE_STORAGE_KEY);
      if (savedPose) setPose(safePose(savedPose));
    } catch {
      /* 저장된 값이 깨졌으면 기본값으로 */
    }
  }, []);

  // 처음 온 방문객에겐 닉네임·아바타를 묻는다
  useEffect(() => {
    let configured = false;
    try {
      configured = window.localStorage.getItem("floweros:visitor-configured") === "1";
    } catch {
      /* 무시 */
    }
    if (configured) return;
    const id = window.setTimeout(() => setSetupMode("entry"), 700);
    return () => window.clearTimeout(id);
  }, []);

  const saveLook = useCallback((next: VisitorLook) => {
    setLook(next);
    setSetupMode(null);
    try {
      window.localStorage.setItem(LOOK_STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem("floweros:visitor-configured", "1");
    } catch {
      /* 저장 못 해도 이번 방문은 그대로 */
    }
  }, []);

  const takePhoto = useCallback(() => {
    if (!captureRef.current) return;
    playShutter();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 220);
    const raw = captureRef.current();
    if (raw) setShot(raw);
  }, []);

  const openInquiry = useCallback(
    (tab: "inquiry" | "guestbook" = "inquiry", category?: InquiryCategory, message?: string) => {
      setInquiry({ open: true, tab, category, message });
    },
    []
  );

  const handleTalk = useCallback(
    (id: string | null) => {
      setActiveNpc(id);
      if (id) quest.collectCharacter(id);
    },
    [quest]
  );

  const view = photoMode ? CLASS_PHOTO.view : CLASS_PHOTO.home;
  const requestId = photoMode ? `class-photo-${homeTick}` : `class-home-${homeTick}`;

  return (
    <div className="fixed inset-0 bg-[#eef2e4]">
      <Canvas
        shadows="soft"
        dpr={[1, 1.8]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          preserveDrawingBuffer: true,
        }}
        className="h-full w-full"
      >
        <Suspense fallback={null}>
          <ClassScene
            onBoardOpen={setInfo}
            activeId={activeNpc}
            onTalk={handleTalk}
            photoMode={photoMode}
            look={look}
            pose={pose}
            portrait={portrait}
            playerRef={playerRef}
          />
          <PhotoCamera view={view} requestId={requestId} onAnimating={setCameraBusy} />
          <CaptureBridge captureRef={captureRef} />
        </Suspense>
      </Canvas>

      {/* ── 상단 바 ── */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-20">
        <div className="bg-gradient-to-b from-black/75 via-black/40 to-transparent pb-2.5">
          <div className="flex items-center gap-1.5 px-2 pt-2">
            <Link
              href="/world"
              aria-label="농장 선택으로 이동"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
            >
              <span className="material-symbols-outlined text-[17px]">arrow_back</span>
            </Link>
            <Link
              href="/"
              aria-label="처음 화면으로 이동"
              className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
            >
              <span className="material-symbols-outlined text-[16px]">home</span>
            </Link>

            <div className="pointer-events-auto ml-0.5 flex min-w-0 items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1.5 text-white backdrop-blur-sm">
              <span className="text-[13px]">🤖</span>
              <span className="truncate text-[11px] font-bold">{CLASS_META.title}</span>
              <span className="hidden text-[9.5px] text-white/55 sm:inline">· 3D 체험교실</span>
            </div>

            <div className="flex-1" />

            {team ? (
              <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-[#8cbd57]/85 px-2 py-1 text-[10px] font-extrabold text-[#16250e]">
                <span className="material-symbols-outlined text-[12px]">badge</span>
                {team} 팀
              </div>
            ) : null}

            <button
              onClick={() => setInfo("curriculum")}
              className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1.5 text-[10.5px] font-bold text-[#26401f] backdrop-blur-sm hover:bg-white"
            >
              <span className="material-symbols-outlined text-[14px]">menu_book</span>
              수업 안내
            </button>
          </div>
        </div>
      </div>

      {/* ── 좌측 아이콘 메뉴 ── */}
      <MetaDock
        space="class"
        team={team}
        quest={quest}
        onOutfit={() => setSetupMode("edit")}
        onInquiry={(tab, category) => openInquiry(tab, category)}
      />

      {/* ── 지기 안내 말풍선 ── */}
      <GuideBubble
        name="쑤담이"
        role="체험교실 안내 지기"
        image="/assets/brand/chars/ssudami.png"
        accent="#4a6243"
        lines={CLASS_GUIDE_LINES}
        hidden={photoMode || shot !== null}
        onOpenInfo={() => setInfo("curriculum")}
        onInquiry={() => openInquiry("inquiry")}
      />

      {/* ── 사진 · 단체사진 ── */}
      <div className="absolute right-3 bottom-16 z-20 flex flex-col items-end gap-1.5 sm:right-4 sm:bottom-20">
        <div className="flex items-center gap-1.5">
          <button
            onClick={takePhoto}
            disabled={cameraBusy}
            className="flex items-center gap-1.5 rounded-full bg-[#7fb04d] px-3.5 py-2.5 text-[13px] font-extrabold text-[#12200c] shadow-lg hover:bg-[#8cbd57] disabled:opacity-70"
            aria-label="기념사진 찍기"
          >
            <span className="material-symbols-outlined text-[17px]">photo_camera</span>
            사진 찍기
          </button>
          <button
            onClick={() => {
              setPhotoMode((v) => !v);
              setHomeTick((v) => v + 1);
            }}
            className={`flex items-center gap-1 rounded-full px-3 py-2.5 text-[12px] backdrop-blur-sm transition-colors ${
              photoMode ? "bg-white font-bold text-[#23301d]" : "bg-black/55 text-white hover:bg-black/75"
            }`}
            aria-pressed={photoMode}
          >
            <span className="material-symbols-outlined text-[16px]">groups</span>
            단체사진
          </button>
          <button
            onClick={() => {
              setPhotoMode(false);
              setHomeTick((v) => v + 1);
            }}
            className="flex items-center gap-1 rounded-full bg-black/55 px-3 py-2.5 text-[12px] text-white backdrop-blur-sm hover:bg-black/75"
            aria-label="교실 전체 보기"
          >
            <span className="material-symbols-outlined text-[16px]">fit_screen</span>
            <span className="hidden sm:inline">전체</span>
          </button>
        </div>
      </div>

      {/* ── 내 캐릭터 ── */}
      <button
        onClick={() => setSetupMode("edit")}
        aria-label="내 캐릭터 닉네임·아바타 꾸미기"
        className="absolute right-3 bottom-[112px] z-20 flex items-center gap-1.5 rounded-full bg-black/55 py-1 pl-1 pr-2.5 text-white backdrop-blur-sm hover:bg-black/75 sm:right-4"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7fb04d] text-[12px]">
          {AVATAR_TYPES.find((t) => t.id === look.type)?.emoji ?? "👩"}
        </span>
        <span className="max-w-[88px] truncate text-[11px] font-bold">
          {look.name?.trim() ? look.name.trim().slice(0, 12) : "방문객"}
        </span>
        <span className="material-symbols-outlined text-[14px] text-white/80">palette</span>
      </button>

      {/* ── 방명록 바로가기 ── */}
      <button
        onClick={() => openInquiry("guestbook")}
        className="absolute left-2 bottom-[64px] z-20 flex items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1.5 text-[10.5px] font-bold text-[#33472c] shadow-lg backdrop-blur-sm hover:bg-white sm:left-4 sm:bottom-[170px]"
      >
        <span className="material-symbols-outlined text-[14px]">auto_stories</span>
        방명록
      </button>

      {toast ? (
        <div className="pointer-events-none absolute bottom-[190px] left-1/2 z-30 -translate-x-1/2 rounded-full bg-black/75 px-3 py-1.5 text-[10.5px] font-bold text-white">
          {toast}
        </div>
      ) : null}

      {/* 셔터 플래시 */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 z-40 bg-white transition-opacity duration-300 ${
          flash ? "opacity-80" : "opacity-0"
        }`}
      />

      {/* 팝업들 */}
      <ClassInfoModal
        open={info}
        team={team}
        onClose={() => setInfo(null)}
        onInquiry={(category) => {
          setInfo(null);
          openInquiry("inquiry", category);
        }}
      />

      <InquiryBoard
        open={inquiry.open}
        initialTab={inquiry.tab}
        space="class"
        team={team}
        initialCategory={inquiry.category}
        initialMessage={inquiry.message}
        onClose={() => setInquiry((v) => ({ ...v, open: false }))}
      />

      {shot ? (
        <PhotoStudio
          raw={shot}
          farmName="AI·농업 체험교실"
          spotLabel={photoMode ? CLASS_PHOTO.label : null}
          onClose={() => setShot(null)}
          onRetake={() => {
            setShot(null);
            window.setTimeout(takePhoto, 140);
          }}
          onGuestbook={() => {
            setShot(null);
            openInquiry("guestbook", undefined, "체험교실 칠판 앞에서 단체사진 찍었어요!");
            setToast("방명록에 한 줄 남겨 보세요");
            window.setTimeout(() => setToast(null), 2600);
          }}
        />
      ) : null}

      <VisitorSetup
        open={setupMode !== null}
        mode={setupMode ?? "edit"}
        initial={look}
        onSave={saveLook}
        onClose={() => {
          if (setupMode === "entry") saveLook(look);
          else setSetupMode(null);
        }}
      />
    </div>
  );
}
