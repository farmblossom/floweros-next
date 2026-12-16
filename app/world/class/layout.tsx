import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI·농업 체험교실 — 3D 교실",
  description:
    "꽃폈네 찾아가는 AI·농업 진로체험 수업을 3D 교실로 미리 둘러보세요. 칠판 앞 단체사진과 방명록, 스탬프 미션까지.",
  alternates: { canonical: "/world/class" },
  openGraph: {
    title: "꽃폈네 AI·농업 체험교실",
    description: "칠판을 누르면 오늘 수업이 열리는 3D 체험교실.",
    url: "/world/class",
    images: [
      {
        url: "/assets/og/og-world.jpg",
        width: 1200,
        height: 630,
        alt: "꽃폈네 AI·농업 체험교실",
      },
    ],
  },
};

export default function ClassLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
