"use client";
import { useMemo, useRef } from "react";
import { Html, OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import NpcFigure from "./NpcFigure";
import VisitorAvatar, { type VisitorLook, type VisitorPose } from "./VisitorAvatar";
import { FARM_NPCS, type FarmNpc } from "./farm-npcs";
import type { PlayerPosition } from "./terrain";
import { CLASS_BOARD, CLASS_PHOTO } from "./class-content";

const FONT = "'Noto Sans KR', 'Noto Sans CJK KR', 'Malgun Gothic', sans-serif";

/* ─────────────────── 칠판 · 배너 그림 (캔버스 텍스처) ─────────────────── */

function chalkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#26402f";
  ctx.fillRect(0, 0, 1024, 420);

  // 분필 자국
  for (let i = 0; i < 90; i += 1) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.random() * 0.045})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 420;
    ctx.beginPath();
    ctx.moveTo(Math.random() * 1024, y);
    ctx.lineTo(Math.random() * 1024, y + Math.random() * 6 - 3);
    ctx.stroke();
  }

  ctx.fillStyle = "#f6f3e6";
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(CLASS_BOARD.subject, 52, 92);

  ctx.strokeStyle = "rgba(246,243,230,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(52, 118);
  ctx.lineTo(972, 118);
  ctx.stroke();

  ctx.fillStyle = "#f4d06f";
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`✎ ${CLASS_BOARD.today}`, 52, 172);

  ctx.fillStyle = "#f6f3e6";
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(CLASS_BOARD.topic, 52, 232);

  ctx.font = `26px ${FONT}`;
  ctx.fillStyle = "rgba(246,243,230,0.9)";
  CLASS_BOARD.lines.forEach((line, i) => {
    ctx.fillText(line, 56, 292 + i * 40);
  });

  // 낙서 — 작은 화분
  ctx.strokeStyle = "rgba(246,243,230,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(930, 330, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(930, 304);
  ctx.lineTo(930, 268);
  ctx.moveTo(930, 292);
  ctx.lineTo(952, 276);
  ctx.moveTo(930, 296);
  ctx.lineTo(910, 280);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function bannerTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const gradient = ctx.createLinearGradient(0, 0, 1024, 0);
  gradient.addColorStop(0, "#2f4a2a");
  gradient.addColorStop(0.55, "#3d6b32");
  gradient.addColorStop(1, "#2f4a2a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = "#f4d06f";
  ctx.font = `bold 46px ${FONT}`;
  ctx.fillText("🌱", 34, 82);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 54px ${FONT}`;
  ctx.fillText("찾아가는 AI·농업 진로체험", 110, 84);
  ctx.fillStyle = "#d6ecbd";
  ctx.font = `26px ${FONT}`;
  ctx.fillText("꽃폈네", 830, 80);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function posterTexture(title: string, lines: string[], accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, 320, 420);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 320, 78);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(title, 20, 50);
  ctx.fillStyle = "#4a4638";
  ctx.font = `22px ${FONT}`;
  lines.forEach((l, i) => ctx.fillText(l, 22, 130 + i * 38));
  ctx.strokeStyle = "#e4dcc8";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 314, 414);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ─────────────────────────── 오브젝트 ─────────────────────────── */

function Desk({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 상판 */}
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.06, 0.62]} />
        <meshStandardMaterial color="#e0bf8f" roughness={0.75} />
      </mesh>
      {/* 다리 */}
      {[
        [-0.48, -0.24],
        [0.48, -0.24],
        [-0.48, 0.24],
        [0.48, 0.24],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.33, z]} castShadow>
          <boxGeometry args={[0.06, 0.66, 0.06]} />
          <meshStandardMaterial color="#9c7b52" roughness={0.85} />
        </mesh>
      ))}
      {/* 태블릿 */}
      <mesh position={[0, 0.7, -0.06]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[0.4, 0.02, 0.28]} />
        <meshStandardMaterial color="#2b3a44" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* 필통 */}
      <mesh position={[0.4, 0.73, 0.16]}>
        <cylinderGeometry args={[0.05, 0.05, 0.12, 12]} />
        <meshStandardMaterial color="#d9714f" roughness={0.6} />
      </mesh>
      {/* 의자 */}
      <group position={[0, 0, 0.62]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.5, 0.05, 0.48]} />
          <meshStandardMaterial color="#7fa06a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.66, 0.22]} castShadow>
          <boxGeometry args={[0.5, 0.42, 0.05]} />
          <meshStandardMaterial color="#7fa06a" roughness={0.8} />
        </mesh>
        {[
          [-0.2, -0.18],
          [0.2, -0.18],
          [-0.2, 0.18],
          [0.2, 0.18],
        ].map(([x, z]) => (
          <mesh key={`lc-${x}-${z}`} position={[x, 0.21, z]} castShadow>
            <boxGeometry args={[0.045, 0.42, 0.045]} />
            <meshStandardMaterial color="#5c7a4c" roughness={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function PottedPlant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.13, 0.28, 14]} />
        <meshStandardMaterial color="#c07a53" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.4, 0]} castShadow>
        <sphereGeometry args={[0.24, 12, 10]} />
        <meshStandardMaterial color="#4e7a3b" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.13, 0.52, 0.05]} castShadow>
        <sphereGeometry args={[0.15, 10, 8]} />
        <meshStandardMaterial color="#5f8f47" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

function DesktopRobot({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.35;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.14, 16]} />
        <meshStandardMaterial color="#e9e4d6" roughness={0.5} metalness={0.15} />
      </mesh>
      <group ref={ref} position={[0, 0.22, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.11, 16, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.005, 0.1]}>
          <circleGeometry args={[0.045, 16]} />
          <meshStandardMaterial color="#2b3a44" emissive="#7fd0ff" emissiveIntensity={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function TabletCart({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.62, 0.06, 0.44]} />
        <meshStandardMaterial color="#8d9c86" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.62, 0.06, 0.44]} />
        <meshStandardMaterial color="#8d9c86" roughness={0.7} metalness={0.2} />
      </mesh>
      {[-0.26, 0.26].map((x) =>
        [-0.18, 0.18].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.42, z]}>
            <cylinderGeometry args={[0.035, 0.035, 0.06, 10]} />
            <meshStandardMaterial color="#3c4a3a" roughness={0.6} />
          </mesh>
        ))
      )}
      {[-0.26, 0.26].map((x) => (
        <mesh key={`leg-${x}`} position={[x, 0.22, 0]} castShadow>
          <boxGeometry args={[0.05, 0.45, 0.05]} />
          <meshStandardMaterial color="#3c4a3a" roughness={0.7} />
        </mesh>
      ))}
      {/* 태블릿 4대 */}
      {[-0.18, 0.02, 0.22].map((x, i) => (
        <mesh key={`tab-${x}`} position={[x, 0.52 + i * 0.005, 0]} rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[0.26, 0.015, 0.19]} />
          <meshStandardMaterial color="#2b3a44" roughness={0.4} />
        </mesh>
      ))}
      <DesktopRobot position={[0, 0.81, 0.04]} />
    </group>
  );
}

function Pendant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.0, 6]} />
        <meshStandardMaterial color="#4a4638" />
      </mesh>
      <mesh position={[0, 0, 0]} castShadow>
        <coneGeometry args={[0.3, 0.24, 18, 1, true]} />
        <meshStandardMaterial color="#e7dcc4" side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshStandardMaterial color="#fff6d8" emissive="#fff1c4" emissiveIntensity={1.4} />
      </mesh>
      <pointLight position={[0, -0.15, 0]} intensity={7} distance={9} color="#fff3d6" decay={2} />
    </group>
  );
}

/* ─────────────────────────── 씬 ─────────────────────────── */

interface ClassSceneProps {
  onBoardOpen: (topic: "curriculum" | "intro") => void;
  activeId: string | null;
  onTalk: (id: string | null) => void;
  photoMode: boolean;
  look: VisitorLook;
  pose: VisitorPose;
  portrait: boolean;
  playerRef: React.RefObject<PlayerPosition>;
}

const ROOM_W = 12;
const ROOM_D = 9;
const WALL_H = 3.4;

/** 3D 교실 — 칠판·교탁·책상·지기를 로우폴리로 배치한다. */
export default function ClassScene({
  onBoardOpen,
  activeId,
  onTalk,
  photoMode,
  look,
  pose,
  portrait,
  playerRef,
}: ClassSceneProps) {
  const chalk = useMemo(() => chalkTexture(), []);
  const banner = useMemo(() => bannerTexture(), []);
  const posterA = useMemo(
    () => posterTexture("꽃폈네 지기", ["퍼뜨기 · 쑤담이", "당고매 · 꿀고매", "쫀고매 · FM 쩡이"], "#3d6b32"),
    []
  );
  const posterB = useMemo(
    () => posterTexture("관찰 일지", ["잎 색 · 잎 수", "잡초 · 병해 흔적", "수분 · 온도 숫자"], "#b08422"),
    []
  );
  const movingState = useRef({ moving: false });

  const npcs: FarmNpc[] = useMemo(() => {
    const sinwol = FARM_NPCS.sinwol;
    const pick = (id: string) => sinwol.find((n) => n.id === id);
    return [pick("putteogi"), pick("ssudami"), pick("fm-jjeongi")].filter(
      (n): n is FarmNpc => Boolean(n)
    );
  }, []);

  // 사진 모드에서는 칠판 앞에 나란히 선다
  const stands: Record<string, [number, number]> = {
    putteogi: photoMode ? [-1.55, -2.55] : [-2.85, -2.5],
    ssudami: photoMode ? [0, -2.55] : [2.85, -2.15],
    "fm-jjeongi": photoMode ? [1.55, -2.55] : [1.55, -2.1],
  };

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={portrait ? [9.4, 6.8, 12.6] : [7.4, 5.7, 10.4]}
        fov={portrait ? 58 : 50}
      />
      <color attach="background" args={["#eef2e4"]} />
      <ambientLight intensity={0.85} color="#fff6e8" />
      <directionalLight
        position={[7, 9, 6]}
        intensity={1.5}
        color="#fff3dc"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <hemisphereLight args={["#eaf4ff", "#c9b89a", 0.6]} />

      {/* ── 바닥 ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_W + 1.5, ROOM_D + 1.5]} />
        <meshStandardMaterial color="#caa97f" roughness={0.92} />
      </mesh>
      {/* 마루 결 */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={`plank-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -4 + i]}>
          <planeGeometry args={[ROOM_W, 0.035]} />
          <meshStandardMaterial color="#b89a71" roughness={0.95} />
        </mesh>
      ))}
      {/* 앞쪽 러그 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -1.9]} receiveShadow>
        <planeGeometry args={[7.4, 3.2]} />
        <meshStandardMaterial color="#9db888" roughness={0.95} />
      </mesh>

      {/* ── 벽 ── */}
      {/* 뒤벽 */}
      <mesh position={[0, WALL_H / 2, -ROOM_D / 2]} receiveShadow>
        <boxGeometry args={[ROOM_W, WALL_H, 0.18]} />
        <meshStandardMaterial color="#f3e9d6" roughness={0.95} />
      </mesh>
      {/* 왼벽 */}
      <mesh position={[-ROOM_W / 2, WALL_H / 2, 0]} receiveShadow>
        <boxGeometry args={[0.18, WALL_H, ROOM_D]} />
        <meshStandardMaterial color="#efe4cf" roughness={0.95} />
      </mesh>
      {/* 오른쪽 낮은 벽 — 카메라가 들여다볼 수 있게 */}
      <mesh position={[ROOM_W / 2, 0.55, 0]} receiveShadow>
        <boxGeometry args={[0.22, 1.1, ROOM_D]} />
        <meshStandardMaterial color="#e9dcc4" roughness={0.95} />
      </mesh>

      {/* 뒤벽 창문 2개 */}
      {[-4.15, 4.15].map((x) => (
        <group key={`win-${x}`} position={[x, 2.05, -ROOM_D / 2 + 0.12]}>
          <mesh>
            <planeGeometry args={[1.9, 1.25]} />
            <meshStandardMaterial color="#cfe6f2" emissive="#dcefFA" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[2.0, 0.06, 0.04]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.06, 1.32, 0.04]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0.66, 0.03]}>
            <boxGeometry args={[2.08, 0.08, 0.09]} />
            <meshStandardMaterial color="#f7f1e4" />
          </mesh>
        </group>
      ))}

      {/* ── 칠판 ── */}
      <group position={[0, 1.82, -ROOM_D / 2 + 0.14]}>
        <mesh castShadow>
          <boxGeometry args={[5.6, 2.0, 0.12]} />
          <meshStandardMaterial color="#8a6b45" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.075]}>
          <planeGeometry args={[5.3, 1.75]} />
          <meshStandardMaterial map={chalk ?? undefined} roughness={0.65} />
        </mesh>
        {/* 분필 받침 */}
        <mesh position={[0, -1.02, 0.16]} castShadow>
          <boxGeometry args={[5.5, 0.12, 0.2]} />
          <meshStandardMaterial color="#a5825a" roughness={0.85} />
        </mesh>
        {[-2.1, -1.9, 1.9].map((x, i) => (
          <mesh key={`chalk-${x}`} position={[x, -0.94, 0.2]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 0.16, 8]} />
            <meshStandardMaterial color={i === 1 ? "#f4d06f" : "#fbf8ef"} roughness={0.9} />
          </mesh>
        ))}
        {/* 칠판 누르기 */}
        <mesh
          position={[0, 0, 0.16]}
          onClick={(e) => {
            e.stopPropagation();
            onBoardOpen("curriculum");
          }}
          onPointerOver={(e) => e.stopPropagation()}
        >
          <planeGeometry args={[5.3, 1.75]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      </group>

      {/* 칠판 위 배너 */}
      <mesh position={[0, WALL_H - 0.36, -ROOM_D / 2 + 0.14]}>
        <planeGeometry args={[5.6, 0.7]} />
        <meshStandardMaterial map={banner ?? undefined} roughness={0.8} />
      </mesh>

      <Html position={[-1.9, 0.5, -3.95]} center pointerEvents="none" zIndexRange={[6, 16]}>
        <div
          style={{
            background: "rgba(255,255,255,0.94)",
            border: "1.5px solid #2f4a2a",
            color: "#26331f",
            borderRadius: 999,
            padding: "1px 8px",
            fontSize: 9.5,
            fontWeight: 700,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
            fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
          }}
        >
          🖐️ 칠판을 누르면 오늘 수업이 열려요
        </div>
      </Html>

      {/* ── 교탁 (누르면 꽃폈네 소개) ── */}
      <group
        position={[3.35, 0, -3.1]}
        onClick={(e) => {
          e.stopPropagation();
          onBoardOpen("intro");
        }}
      >
        <mesh position={[0, 0.78, 0]} castShadow>
          <boxGeometry args={[1.5, 0.08, 0.68]} />
          <meshStandardMaterial color="#c99b66" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[1.36, 0.72, 0.56]} />
          <meshStandardMaterial color="#b98653" roughness={0.85} />
        </mesh>
        {/* 노트북 */}
        <mesh position={[-0.2, 0.86, 0.05]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.42, 0.02, 0.28]} />
          <meshStandardMaterial color="#40474d" roughness={0.5} metalness={0.25} />
        </mesh>
        <mesh position={[-0.2, 0.98, -0.09]} rotation={[0.35, 0.2, 0]} castShadow>
          <boxGeometry args={[0.42, 0.26, 0.02]} />
          <meshStandardMaterial color="#2b3138" roughness={0.5} />
        </mesh>
        <PottedPlant position={[0.5, 0.82, 0]} scale={0.55} />
        <DesktopRobot position={[0.05, 0.82, 0.02]} />
      </group>

      <Html position={[3.35, 1.15, -3.0]} center pointerEvents="none" zIndexRange={[6, 16]}>
        <div
          style={{
            background: "rgba(255,255,255,0.94)",
            border: "1.5px solid #b08422",
            color: "#26331f",
            borderRadius: 999,
            padding: "1px 8px",
            fontSize: 9.5,
            fontWeight: 700,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
            fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
          }}
        >
          🖐️ 교탁을 누르면 꽃폈네 소개
        </div>
      </Html>

      {/* ── 책상 6개 (사진 모드에서는 비켜 준다) ── */}
      {!photoMode ? (
        <group>
          {[-2.9, 0, 2.9].map((x) =>
            [-1.5, 1.5].map((z) => (
              <Desk key={`desk-${x}-${z}`} position={[x, 0, z]} />
            ))
          )}
        </group>
      ) : null}

      {/* ── 벽면 포스터 ── */}
      <mesh position={[-ROOM_W / 2 + 0.12, 2.0, -1.1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.5, 1.95]} />
        <meshStandardMaterial map={posterA ?? undefined} roughness={0.85} />
      </mesh>
      <mesh position={[-ROOM_W / 2 + 0.12, 2.0, 1.35]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.5, 1.95]} />
        <meshStandardMaterial map={posterB ?? undefined} roughness={0.85} />
      </mesh>

      {/* 문 */}
      <mesh position={[-ROOM_W / 2 + 0.14, 1.06, 3.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.95, 2.12]} />
        <meshStandardMaterial color="#a5825a" roughness={0.85} />
      </mesh>
      <mesh position={[-ROOM_W / 2 + 0.2, 1.06, 3.38]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.05, 12]} />
        <meshStandardMaterial color="#e8d68a" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* ── 소품 ── */}
      <PottedPlant position={[4.85, 0, -2.6]} />
      <PottedPlant position={[-4.9, 0, -3.35]} scale={1.15} />
      <TabletCart position={[3.9, 0, 2.6]} />
      <Pendant position={[-1.9, 3.05, -1.2]} />
      <Pendant position={[1.9, 3.05, -1.2]} />
      <Pendant position={[0, 3.05, 2.4]} />

      {/* ── 지기 3명 ── */}
      {npcs.map((npc) => {
        const stand = stands[npc.id] ?? [0, -2.4];
        return (
          <NpcFigure
            key={npc.id}
            id={npc.id}
            activeId={activeId}
            onTalk={onTalk}
            kind={npc.kind}
            name={npc.name}
            role={npc.role}
            textureUrl={npc.textureUrl}
            position={[stand[0], 0, stand[1]]}
            lines={npc.lines}
            playerRef={playerRef}
            height={npc.height}
            greetRadius={0}
            accent={npc.accent}
            greetEnabled={false}
            walkAxis="x"
            gatherTo={null}
          />
        );
      })}

      {/* ── 방문자 아바타 — 사진 모드에서 칠판 앞 가운데 ── */}
      <group position={[0.05, 0, photoMode ? -1.15 : 0.6]} rotation={[0, 0, 0]}>
        <VisitorAvatar look={look} pose={photoMode ? "stand" : pose} movingState={movingState} />
      </group>
      <Html position={[0.05, 1.95, photoMode ? -1.15 : 0.6]} center pointerEvents="none" zIndexRange={[7, 17]}>
        <div
          style={{
            background: "rgba(47,74,42,0.82)",
            color: "#f2f7ee",
            borderRadius: 999,
            padding: "1px 7px",
            fontSize: 9,
            fontWeight: 700,
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          {look.name?.trim() ? look.name.trim().slice(0, 12) : "방문객"} · 나
        </div>
      </Html>

      <OrbitControls
        makeDefault
        enabled
        maxPolarAngle={Math.PI / 2.1}
        minDistance={portrait ? 3.2 : 3.6}
        maxDistance={portrait ? 26 : 22}
        enablePan
        target={CLASS_PHOTO.home.target}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}
