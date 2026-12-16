"use client";
import { useMemo, useRef, useState } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const FONT = "'Noto Sans KR', 'Noto Sans CJK KR', 'Malgun Gothic', sans-serif";

/** 안내판 앞면 — 나무 판에 적은 농장 안내 문구 */
function boardTexture(title: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // 나무 결
  ctx.fillStyle = "#f6efdd";
  ctx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 26; i += 1) {
    ctx.strokeStyle = `rgba(150,120,80,${0.05 + (i % 3) * 0.02})`;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(0, 12 + i * 12);
    ctx.bezierCurveTo(160, 8 + i * 12, 340, 18 + i * 12, 512, 10 + i * 12);
    ctx.stroke();
  }
  // 테두리
  ctx.strokeStyle = "#8a6b45";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  ctx.fillStyle = "#2f4a2a";
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText("꽃폈네 안내판", 34, 62);

  ctx.fillStyle = "#4a4638";
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(title, 34, 108);

  ctx.fillStyle = "#6e6a5a";
  ctx.font = `22px ${FONT}`;
  ctx.fillText("농장 소개 · 스토리박스 · 체험 안내", 34, 152);

  ctx.fillStyle = "#3d6b32";
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText("▶ 눌러서 열어 보세요", 34, 200);

  // 작은 스탬프 그림
  ctx.strokeStyle = "#b08422";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(430, 168, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#b08422";
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText("★", 410, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface InfoBoardProps {
  position: [number, number, number];
  rotationY?: number;
  title: string;
  onSelect: () => void;
  /** 포토존·단체사진 모드에서는 숨긴다 */
  hidden?: boolean;
}

/**
 * 농장 안내판 — 눌러서 농장 소개·스토리박스·체험 안내를 연다.
 * 기존 지형·캐릭터는 건드리지 않고, 빈 자리에 세우는 추가 오브젝트다.
 */
export default function InfoBoard({
  position,
  rotationY = 0,
  title,
  onSelect,
  hidden = false,
}: InfoBoardProps) {
  const tex = useMemo(() => boardTexture(title), [title]);
  const groupRef = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);

  useFrame((state) => {
    if (!groupRef.current) return;
    // 살랑살랑 — 눌러야 한다는 걸 알아채기 쉽게
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = Math.sin(t * 1.1) * 0.018;
  });

  if (hidden) return null;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group
        ref={groupRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        {/* 기둥 2개 */}
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]} castShadow>
            <boxGeometry args={[0.1, 1.1, 0.1]} />
            <meshStandardMaterial color="#8a6b45" roughness={0.9} />
          </mesh>
        ))}
        {/* 판 */}
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[1.65, 1.04, 0.07]} />
          <meshStandardMaterial color="#a5825a" roughness={0.85} />
        </mesh>
        {/* 앞면 인쇄 */}
        <mesh position={[0, 1.15, 0.041]}>
          <planeGeometry args={[1.52, 0.95]} />
          <meshStandardMaterial
            map={tex ?? undefined}
            roughness={0.7}
            emissive={hover ? new THREE.Color("#5b7a3f") : new THREE.Color("#000000")}
            emissiveIntensity={hover ? 0.18 : 0}
          />
        </mesh>
        {/* 지붕 */}
        <mesh position={[0, 1.76, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 0.5, 1]} castShadow>
          <boxGeometry args={[1.3, 1.3, 0.9]} />
          <meshStandardMaterial color="#55704a" roughness={0.85} />
        </mesh>
      </group>

      <Html position={[0, 2.15, 0]} center pointerEvents="none" zIndexRange={[6, 16]}>
        <div
          style={{
            background: "rgba(255,255,255,0.94)",
            border: "1.5px solid #3f6b34",
            color: "#26331f",
            borderRadius: 999,
            padding: "1px 7px",
            fontSize: 9.5,
            fontWeight: 700,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
            fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
          }}
        >
          📋 눌러서 안내판 열기
        </div>
      </Html>
    </group>
  );
}
