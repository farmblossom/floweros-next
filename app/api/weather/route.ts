import { NextResponse } from "next/server";
import { getMilyangWeather } from "@/lib/weather";

// 실시간성이 중요한 응답 — 오래된 하늘·낮/밤 화면이 남지 않게 CDN 캐시도 3분으로 짧게
export async function GET() {
  const weather = await getMilyangWeather();
  return NextResponse.json(weather, {
    headers: {
      "cache-control": "public, s-maxage=180, stale-while-revalidate=300",
    },
  });
}
