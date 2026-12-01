"use client";
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { PlayerPosition } from "./terrain";
import { playDogBark } from "@/lib/dog-bark";

/** 클릭할 때마다 돌아가며 띄우는 짖는 소리 말풍선 */
const BARKS = ["왈왈!", "멍멍!", "반가워멍!", "왈! 왈!", "멍멍멍!", "왈왈왈!"];

/** 기둥 2개 사이 와이어(트롤리 라인) — 개는 목줄이 연결된 trolley 를 따라 왕복한다 */
export interface TrolleyLine {
  from: [number, number];
  to: [number, number];
  /** 와이어 높이 */
  height?: number;
  /** 긴 와이어 중간에 세우는 지지 기둥 수 */
  supports?: number;
}

interface FarmDogProps {
  id: string;
  activeId: string | null;
  onTalk: (id: string | null) => void;
  name: string;
  role: string;
  coat: string;
  socks?: string;
  size?: number;
  line: TrolleyLine;
  speed?: number;
  /** 겁 많은 아이라 자주 멈추고 두리번거림 */
  timid?: boolean;
  lines: string[];
  playerRef?: React.RefObject<PlayerPosition>;
  accent?: string;
}

/**
 * 덕산리 농장 지킴이 — 이오 · 이륙이.
 * 양끝 기둥 사이에 걸린 와이어에 trolley 가 달리고, 그 trolley 에서 내려온 목줄이
 * 목걸이에 연결되어 와이어를 따라 길게 왕복한다.
 */
export default function FarmDog({
  id,
  activeId,
  onTalk,
  name,
  role,
  coat,
  socks = "#f6f2ea",
  size = 1,
  line,
  speed = 1.3,
  timid = false,
  lines,
  playerRef,
  accent = "#7a5a2a",
}: FarmDogProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const [hint, setHint] = useState(false);
  const [bark, setBark] = useState<{ key: number; text: string } | null>(null);
  const active = activeId === id;

  const rootRef = useRef<THREE.Group>(null);
  const trolleyRef = useRef<THREE.Group>(null);
  const legRefs = useRef<(THREE.Group | null)[]>([]);
  const tailRef = useRef<THREE.Group>(null);
  const leashGeomRef = useRef<THREE.BufferGeometry>(null);
  // 클릭 반응 — 폴짝 뛰기·꼬리 흔들기·말풍선
  const barkIdxRef = useRef(Math.floor(Math.random() * BARKS.length));
  const barkTimerRef = useRef<number | null>(null);
  const hopRef = useRef(0);
  const wagRef = useRef(0);

  useEffect(() => {
    return () => {
      if (barkTimerRef.current) window.clearTimeout(barkTimerRef.current);
      document.body.style.cursor = "";
    };
  }, []);

  const wireHeight = line.height ?? 2.5;
  const A = useMemo(() => new THREE.Vector3(line.from[0], 0, line.from[1]), [line]);
  const B = useMemo(() => new THREE.Vector3(line.to[0], 0, line.to[1]), [line]);
  const length = useMemo(() => A.distanceTo(B), [A, B]);
  const dirV = useMemo(() => B.clone().sub(A).normalize(), [A, B]);

  const tRef = useRef(0);
  const dirRef = useRef(1);
  const stateRef = useRef<"walk" | "pause">("walk");
  const pauseRef = useRef(0);
  const pauseDurRef = useRef(1.6 + Math.random() * 1.6);
  const phaseRef = useRef(Math.random() * 6);
  const nearRef = useRef(false);
  const posRef = useRef(A.clone());

  // 와이어 기둥 방향(실린더 축 정렬)
  const wireTransform = useMemo(() => {
    const mid = A.clone().add(B).multiplyScalar(0.5);
    mid.y = wireHeight;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirV);
    return { mid, q };
  }, [A, B, dirV, wireHeight]);

  // 중간 지지 기둥 — 긴 한 줄이 처지지 않게 일정 간격으로
  const supportPoints = useMemo(() => {
    const n = line.supports ?? 0;
    const out: THREE.Vector3[] = [];
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      out.push(A.clone().lerp(B, t));
    }
    return out;
  }, [A, B, line.supports]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.06);
    const root = rootRef.current;
    if (!root) return;

    if (stateRef.current === "pause") {
      pauseRef.current += dt;
      if (pauseRef.current >= pauseDurRef.current) {
        pauseRef.current = 0;
        pauseDurRef.current = (timid ? 1.8 : 1.0) + Math.random() * 1.8;
        stateRef.current = "walk";
      }
    } else {
      const p = playerRef?.current;
      const nearPlayer = p ? Math.hypot(p.x - posRef.current.x, p.z - posRef.current.z) < 2.4 : false;
      const factor = nearPlayer && timid ? 0.15 : nearPlayer ? 0.6 : 1;
      tRef.current += (dirRef.current * speed * factor * dt) / Math.max(length, 0.001);

      if (tRef.current >= 1) {
        tRef.current = 1;
        dirRef.current = -1;
        stateRef.current = "pause";
        pauseRef.current = 0;
      } else if (tRef.current <= 0) {
        tRef.current = 0;
        dirRef.current = 1;
        stateRef.current = "pause";
        pauseRef.current = 0;
      }
    }

    posRef.current.copy(A).lerp(B, tRef.current);

    // 클릭 반응 — 살짝 폴짝 뛰기 (0.7초)
    let hopY = 0;
    if (hopRef.current > 0) {
      hopRef.current = Math.max(0, hopRef.current - dt);
      const p = 1 - hopRef.current / 0.7;
      hopY = Math.sin(Math.PI * Math.min(1, p)) * 0.38 * size;
    }
    if (wagRef.current > 0) wagRef.current = Math.max(0, wagRef.current - dt);

    root.position.set(posRef.current.x, hopY, posRef.current.z);

    // 진행 방향으로 몸 돌리기
    const heading = Math.atan2(dirV.x * dirRef.current, dirV.z * dirRef.current);
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, heading, Math.min(1, dt * 6));

    const walking = stateRef.current === "walk";
    phaseRef.current += dt * (walking ? 9 * speed : 2.2);
    legRefs.current.forEach((leg, i) => {
      if (!leg) return;
      const offset = i === 0 || i === 3 ? 0 : Math.PI;
      leg.rotation.x = walking ? Math.sin(phaseRef.current + offset) * 0.5 : 0;
    });

    if (tailRef.current) {
      const excited = wagRef.current > 0;
      const wagSpeed = (timid ? 3 : 7) * (excited ? 2.6 : 1);
      const wagSize = (timid ? 0.18 : 0.4) * (excited ? 1.7 : 1);
      tailRef.current.rotation.z = Math.sin(state.clock.elapsedTime * wagSpeed) * wagSize;
      tailRef.current.rotation.x = (timid ? 0.9 : 0.4) - (excited ? 0.25 : 0);
    }

    // trolley 위치 = 와이어 위, 개 머리 바로 위
    if (trolleyRef.current) {
      trolleyRef.current.position.set(posRef.current.x, wireHeight, posRef.current.z);
      trolleyRef.current.rotation.y = Math.atan2(dirV.x, dirV.z);
    }

    // 목줄 — trolley 에서 목걸이까지
    const leash = leashGeomRef.current;
    if (leash) {
      const attr = leash.getAttribute("position") as THREE.BufferAttribute | undefined;
      if (attr) {
        const arr = attr.array as Float32Array;
        arr[0] = posRef.current.x;
        arr[1] = wireHeight - 0.12;
        arr[2] = posRef.current.z;
        arr[3] = posRef.current.x;
        arr[4] = 0.55 * size;
        arr[5] = posRef.current.z - 0.22 * size;
        attr.needsUpdate = true;
        leash.computeBoundingSphere();
      }
    }

    // 근접 반응
    const p = playerRef?.current;
    if (p) {
      const dist = Math.hypot(p.x - posRef.current.x, p.z - posRef.current.z);
      const near = dist < 3.6;
      if (near !== nearRef.current) {
        nearRef.current = near;
        setHint(near && !active);
      }
    }
  });

  /** 눌렀을 때 반응 — "왈왈!/멍멍!" 말풍선 + 폴짝 + 짖는 소리 */
  const reactBark = () => {
    const text = BARKS[barkIdxRef.current % BARKS.length];
    barkIdxRef.current += 1;
    setBark({ key: Date.now(), text });
    hopRef.current = 0.7;
    wagRef.current = 1.8;
    if (barkTimerRef.current) window.clearTimeout(barkTimerRef.current);
    barkTimerRef.current = window.setTimeout(() => setBark(null), 2200);
    playDogBark();
  };

  /** 말풍선 대사 진행 — 3D 몸통과 이름표가 함께 쓴다 */
  const advanceTalk = () => {
    if (!active) {
      onTalk(id);
      setLineIdx(0);
    } else {
      const next = lineIdx + 1;
      if (next >= lines.length) {
        onTalk(null);
        setLineIdx(0);
      } else {
        setLineIdx(next);
      }
    }
    setHint(false);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    advanceTalk();
    reactBark();
  };

  /** 이름표를 눌러도 같은 반응 — 밭 전체가 보이는 화면에선 이름표가 강아지를 덮고 있다 */
  const handleLabelClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    advanceTalk();
    reactBark();
  };

  // 커서를 손가락으로 — 눌러서 인사할 수 있는 장난감임을 알린다
  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const handleOut = () => {
    document.body.style.cursor = "";
  };

  const s = size;

  return (
    <group>
      {/* 양끝 기둥 */}
      {[A, B].map((point, i) => (
        <group key={`post-${i}`} position={[point.x, 0, point.z]}>
          <mesh position={[0, wireHeight / 2, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, wireHeight + 0.2, 10]} />
            <meshStandardMaterial color="#c8a86a" roughness={0.85} />
          </mesh>
          <mesh position={[0, wireHeight + 0.14, 0]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshStandardMaterial color="#8a6a34" roughness={0.8} />
          </mesh>
          {/* 버팀대 */}
          <mesh position={[0.18, wireHeight * 0.42, 0]} rotation={[0, 0, -0.5]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.7, 6]} />
            <meshStandardMaterial color="#a8865a" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 공중 와이어 */}
      <mesh position={wireTransform.mid} quaternion={wireTransform.q} castShadow>
        <cylinderGeometry args={[0.03, 0.03, Math.max(length, 0.1), 6]} />
        <meshStandardMaterial color="#9c948a" metalness={0.5} roughness={0.45} />
      </mesh>

      {/* 중간 지지 기둥 — 기둥이 길수록 한 줄이 축 처지지 않게 */}
      {supportPoints.map((point, i) => (
        <group key={`support-${i}`} position={[point.x, 0, point.z]}>
          <mesh position={[0, wireHeight / 2, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.08, wireHeight, 8]} />
            <meshStandardMaterial color="#c2a575" roughness={0.87} />
          </mesh>
          <mesh position={[0, wireHeight - 0.04, 0]}>
            <sphereGeometry args={[0.055, 8, 6]} />
            <meshStandardMaterial color="#8a6a34" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* trolley + 목줄 */}
      <group ref={trolleyRef} position={[A.x, wireHeight, A.z]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.1, 10]} />
          <meshStandardMaterial color="#8f8f96" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#6b6b72" metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
      <line>
        <bufferGeometry ref={leashGeomRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array([A.x, wireHeight - 0.12, A.z, A.x, 0.66 * s, A.z]), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#3a2e22" transparent opacity={0.95} />
      </line>

      <group ref={rootRef} position={[A.x, 0, A.z]}>
        <group
          scale={[s, s, s]}
          onClick={handleClick}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
        >
          {/* 넓은 터치 영역 — 밭 전체가 보이는 화면에서도 강아지를 손가락으로 누를 수 있게 */}
          <mesh position={[0, 0.42, 0]}>
            <sphereGeometry args={[1.05, 8, 6]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
          {/* 그림자 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[0.62, 16]} />
            <meshBasicMaterial color="#141a10" transparent opacity={0.24} depthWrite={false} />
          </mesh>

          <mesh position={[0, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.21, 0.38, 6, 12]} />
            <meshStandardMaterial color={coat} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.42, 0.22]} castShadow>
            <sphereGeometry args={[0.2, 10, 9]} />
            <meshStandardMaterial color={coat} roughness={0.85} />
          </mesh>

          {/* 목걸이 */}
          <mesh position={[0, 0.55, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.15, 0.018, 6, 14]} />
            <meshStandardMaterial color="#b03030" roughness={0.6} />
          </mesh>

          {/* 머리 */}
          <group position={[0, 0.66, 0.3]}>
            <mesh castShadow>
              <sphereGeometry args={[0.22, 14, 12]} />
              <meshStandardMaterial color={coat} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.06, 0.2]} castShadow>
              <capsuleGeometry args={[0.09, 0.12, 4, 10]} />
              <meshStandardMaterial color="#e8d8c4" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.04, 0.31]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial color="#2a211c" roughness={0.5} />
            </mesh>
            <mesh position={[-0.09, 0.06, 0.19]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#201a16" />
            </mesh>
            <mesh position={[0.09, 0.06, 0.19]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#201a16" />
            </mesh>
            <mesh position={[-0.17, 0.14, 0]} rotation={[0, 0, 0.5]} castShadow>
              <coneGeometry args={[0.085, 0.2, 6]} />
              <meshStandardMaterial color={coat} roughness={0.9} />
            </mesh>
            <mesh position={[0.17, 0.14, 0]} rotation={[0, 0, -0.5]} castShadow>
              <coneGeometry args={[0.085, 0.2, 6]} />
              <meshStandardMaterial color={coat} roughness={0.9} />
            </mesh>
          </group>

          {[
            [-0.13, 0.22, -0.18],
            [0.13, 0.22, -0.18],
            [-0.13, 0.22, 0.2],
            [0.13, 0.22, 0.2],
          ].map((p, i) => (
            <group
              key={i}
              ref={(el) => {
                legRefs.current[i] = el;
              }}
              position={[p[0], p[1], p[2]]}
            >
              <mesh position={[0, -0.1, 0]} castShadow>
                <capsuleGeometry args={[0.055, 0.16, 4, 8]} />
                <meshStandardMaterial color={coat} roughness={0.9} />
              </mesh>
              <mesh position={[0, -0.19, 0.01]}>
                <sphereGeometry args={[0.062, 8, 6]} />
                <meshStandardMaterial color={socks} roughness={0.85} />
              </mesh>
            </group>
          ))}

          <group ref={tailRef} position={[0, 0.48, -0.34]}>
            <mesh position={[0, 0.15, -0.05]} rotation={[0.5, 0, 0]} castShadow>
              <capsuleGeometry args={[0.055, 0.3, 4, 8]} />
              <meshStandardMaterial color={coat} roughness={0.9} />
            </mesh>
          </group>
        </group>

        <Html position={[0, 1.35 * s, 0]} center zIndexRange={[6, 16]}>
          <div
            onClick={handleLabelClick}
            role="button"
            aria-label={`${name} 쓰다듬기`}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 1,
              pointerEvents: "auto",
              cursor: "pointer",
              whiteSpace: "nowrap",
              fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
            }}
          >
            <span
              style={{
                background: "rgba(255,255,255,0.94)",
                border: `1.5px solid ${accent}`,
                borderRadius: 999,
                padding: "1px 8px",
                fontSize: 11,
                fontWeight: 700,
                color: "#2b241c",
                boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
              }}
            >
              🐕 {name}
            </span>
            <span style={{ fontSize: 8.5, color: "#fff", background: "rgba(40,32,20,0.6)", borderRadius: 999, padding: "0 6px" }}>
              {role}
            </span>
          </div>
        </Html>

        {bark ? (
          <Html
            key={bark.key}
            position={[0, 2.15 * s, 0]}
            center
            pointerEvents="none"
            zIndexRange={[9, 22]}
            style={{ pointerEvents: "none" }}
          >
            {/* 이름표·대사창 위로 띄운다 — 밭 전체가 보이는 화면에선 그것들이 강아지를 덮는다 */}
            <div style={{ transform: "translateY(-58px)", pointerEvents: "none" }}>
              <div
                className="animate-bounce"
                style={{
                  background: "#fffdf5",
                  border: `2px solid ${accent}`,
                  borderRadius: 12,
                  padding: "3px 10px 4px",
                  fontSize: 13,
                  fontWeight: 800,
                  color: "#2b241c",
                  whiteSpace: "nowrap",
                  boxShadow: "0 3px 10px rgba(0,0,0,0.22)",
                  pointerEvents: "none",
                  fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
                }}
              >
                🐾 {bark.text}
              </div>
            </div>
          </Html>
        ) : null}

        {active ? (
          <Html position={[0, 1.9 * s, 0]} center pointerEvents="none" zIndexRange={[8, 20]} style={{ pointerEvents: "none" }}>
            <div
              style={{
                background: "rgba(255,255,255,0.97)",
                border: `2px solid ${accent}`,
                borderRadius: 14,
                padding: "7px 11px",
                width: 190,
                boxSizing: "border-box",
                fontSize: 11,
                lineHeight: 1.5,
                color: "#1e1b18",
                textAlign: "center",
                whiteSpace: "pre-wrap",
                wordBreak: "keep-all",
                boxShadow: "0 4px 14px rgba(0,0,0,0.2)",
                pointerEvents: "none",
                fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
              }}
            >
              {lines[lineIdx]}
              <div style={{ fontSize: 8.5, color: "#8a8a8a", marginTop: 3 }}>
                {lineIdx + 1}/{lines.length} · 클릭해서 다음
              </div>
            </div>
          </Html>
        ) : null}

        {hint && !active ? (
          <Html position={[0, 1.05 * s, 0]} center pointerEvents="none" zIndexRange={[5, 14]} style={{ pointerEvents: "none" }}>
            <div
              style={{
                background: "rgba(255,255,255,0.9)",
                color: "#5a4525",
                borderRadius: 999,
                padding: "2px 8px",
                fontSize: 9.5,
                whiteSpace: "nowrap",
                pointerEvents: "none",
              }}
            >
              멍! 클릭해봐요
            </div>
          </Html>
        ) : null}
      </group>
    </group>
  );
}
