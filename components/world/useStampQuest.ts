"use client";
import { useCallback, useEffect, useState } from "react";
import { STAMP_ORDER, type SpaceId } from "./world-meta";

/**
 * 투어 스탬프 퀘스트 · 농장 도감 — 로그인 없이 이 기기(localStorage)에만 저장한다.
 * 공개된 신월리·덕산리 농장을 옮겨 다니며 미션을 풀어도 값이 유지되도록
 * window 이벤트로 같은 탭의 다른 컴포넌트와도 맞춘다.
 * (감춘 공간의 스탬프는 STAMP_ORDER에 없어 읽을 때 걸러진다.)
 */

const KEY_STAMPS = "floweros:stamp-quest";
const KEY_COLLECTION = "floweros:collection";
const KEY_REWARD = "floweros:stamp-reward-seen";
const EVT = "floweros:meta-change";

function readStamps(): SpaceId[] {
  try {
    const raw = window.localStorage.getItem(KEY_STAMPS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is SpaceId => STAMP_ORDER.includes(v as SpaceId));
  } catch {
    return [];
  }
}

function readCollection(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY_COLLECTION);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function readRewardSeen(): boolean {
  try {
    return window.localStorage.getItem(KEY_REWARD) === "1";
  } catch {
    return false;
  }
}

function announce() {
  try {
    window.dispatchEvent(new Event(EVT));
  } catch {
    /* 이벤트를 못 쏴도 저장은 그대로 */
  }
}

export interface StampQuestApi {
  stamps: SpaceId[];
  hasStamp: (space: SpaceId) => boolean;
  /** 미션 정답을 맞혔을 때 — 새로 얻었으면 true */
  awardStamp: (space: SpaceId) => boolean;
  allDone: boolean;
  rewardSeen: boolean;
  markRewardSeen: () => void;
  collection: string[];
  hasCharacter: (id: string) => boolean;
  collectCharacter: (id: string) => void;
  reset: () => void;
}

export function useStampQuest(): StampQuestApi {
  const [stamps, setStamps] = useState<SpaceId[]>([]);
  const [collection, setCollection] = useState<string[]>([]);
  const [rewardSeen, setRewardSeen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setStamps(readStamps());
      setCollection(readCollection());
      setRewardSeen(readRewardSeen());
    };
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const awardStamp = useCallback((space: SpaceId) => {
    const prev = readStamps();
    if (prev.includes(space)) return false;
    const next = [...prev, space];
    try {
      window.localStorage.setItem(KEY_STAMPS, JSON.stringify(next));
      window.localStorage.setItem(KEY_REWARD, "0");
    } catch {
      /* 저장하지 못하면 이번 화면에서만 반영 */
    }
    setStamps(next);
    setRewardSeen(false);
    announce();
    return true;
  }, []);

  const collectCharacter = useCallback((id: string) => {
    const prev = readCollection();
    if (prev.includes(id)) return;
    const next = [...prev, id];
    try {
      window.localStorage.setItem(KEY_COLLECTION, JSON.stringify(next));
    } catch {
      /* 저장 실패는 조용히 */
    }
    setCollection(next);
    announce();
  }, []);

  const markRewardSeen = useCallback(() => {
    try {
      window.localStorage.setItem(KEY_REWARD, "1");
    } catch {
      /* 저장 실패는 조용히 */
    }
    setRewardSeen(true);
    announce();
  }, []);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(KEY_STAMPS);
      window.localStorage.removeItem(KEY_REWARD);
      window.localStorage.removeItem(KEY_COLLECTION);
    } catch {
      /* 저장 실패는 조용히 */
    }
    setStamps([]);
    setCollection([]);
    setRewardSeen(false);
    announce();
  }, []);

  return {
    stamps,
    hasStamp: (space) => stamps.includes(space),
    awardStamp,
    allDone: STAMP_ORDER.every((s) => stamps.includes(s)),
    rewardSeen,
    markRewardSeen,
    collection,
    hasCharacter: (id) => collection.includes(id),
    collectCharacter,
    reset,
  };
}
