"use client";
import { useEffect, useMemo, useState } from "react";
import { withLivePhase, type WeatherNow } from "@/lib/weather";

/** 클라이언트에서 주기적으로 /api/weather 를 읽어오고, 낮/밤은 지금 시각으로 다시 판정하는 훅 */
export function useWeather(): { weather: WeatherNow | null; loading: boolean } {
  const [weather, setWeather] = useState<WeatherNow | null>(null);
  // 서버/CDN 캐시가 오래된 응답을 물고 있어도 화면은 지금 시각 기준으로 그리기 위한 틱
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const res = await fetch("/api/weather", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as WeatherNow;
        if (alive) setWeather(data);
      } catch {
        // 네트워크 실패 시 마지막 값을 유지 (없으면 표시만 비움)
      }
    };

    load();
    const id = window.setInterval(load, 5 * 60 * 1000);
    // 낮/밤 경계를 놓치지 않게 1분마다 현재 시각으로 다시 판정
    const tickId = window.setInterval(() => setTick((v) => v + 1), 60 * 1000);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.clearInterval(tickId);
    };
  }, []);

  const weatherNow = useMemo(() => (weather ? withLivePhase(weather) : null), [weather, tick]);

  return { weather: weatherNow, loading: weatherNow === null };
}
