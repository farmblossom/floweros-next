"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getFaceTexture, type FaceStyle } from "./faceTextures";
import { HeartLeafTopper, PotatoFlowerTopper } from "./Decorations";

export type NpcKind = "putteogi" | "ssudami" | "dangoma" | "kkuloma" | "jjongoma" | "fm";

/** 모델 기본 키 (NpcFigure 가 height/기본키로 배율을 잡는다) */
export const NPC_NATURAL_HEIGHT: Record<NpcKind, number> = {
  putteogi: 1.3,
  ssudami: 1.36,
  dangoma: 1.4,
  kkuloma: 1.4,
  jjongoma: 1.4,
  fm: 1.9,
};

export interface GatherTarget {
  /** 부모 그룹(농장지기 위치) 기준 상대 좌표 */
  x: number;
  z: number;
  /** 지면 높이 차이 (부모 그룹 기준 상대값) */
  y?: number;
  /** 바라볼 방향 */
  yaw: number;
}

interface NpcCharacterProps {
  kind: NpcKind;
  scale?: number;
  waving?: boolean;
  walkAxis?: "x" | "z";
  /** 포토존 단체사진 — 지정한 자리로 모여 선다 */
  gather?: GatherTarget | null;
}

export default function NpcCharacter({ kind, scale = 1, waving = false, walkAxis = "x", gather = null }: NpcCharacterProps) {
  return (
    <group scale={[scale, scale, scale]}>
      {kind === "putteogi" || kind === "ssudami" ? (
        <PotatoMascot variant={kind} waving={waving} walkAxis={walkAxis} gather={gather} />
      ) : kind === "fm" ? (
        <FmManager waving={waving} walkAxis={walkAxis} gather={gather} />
      ) : (
        <SweetPotatoMascot variant={kind} waving={waving} walkAxis={walkAxis} gather={gather} />
      )}
    </group>
  );
}

/* ── 애니메이션 ─────────────────────────────────────────────── */
type Action = "water" | "soil" | "walk" | "wave" | "stretch" | "visit";

/**
 * 몇 초마다 행동을 바꿔 가며 일하는 루틴.
 * 밭일(soil) → 물 주기(water) → 다른 곳으로 이동(walk) → 기지개(stretch) → 손 흔들기(wave) 순환.
 */
function useMascotMotion(
  waving: boolean,
  actions: Action[] = ["soil", "walk", "wave"],
  walkAxis: "x" | "z" = "x",
  gather: GatherTarget | null = null
) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const armLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const seed = useRef(Math.random() * 8);
  const waveRef = useRef(0);
  const actionIdxRef = useRef(0);
  const actionStartRef = useRef(0);
  const actionDurRef = useRef(5);
  const offsetRef = useRef(new THREE.Vector3(0, 0, 0));
  const startedRef = useRef(false);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + seed.current;
    const dt = Math.min(delta, 0.05);

    if (!startedRef.current) {
      startedRef.current = true;
      actionStartRef.current = t;
      actionDurRef.current = 4 + Math.random() * 3;
    }
    if (t - actionStartRef.current > actionDurRef.current) {
      actionStartRef.current = t;
      actionIdxRef.current = (actionIdxRef.current + 1) % actions.length;
      actionDurRef.current = 4.5 + Math.random() * 4;
    }

    const action: Action = waving || gather ? "wave" : actions[actionIdxRef.current];
    const local = t - actionStartRef.current;

    let bend = 0;
    let armX = 0;
    let targetX = 0;
    let targetZ = 0;

    switch (action) {
      case "water":
        bend = 0.24 + Math.sin(local * 3) * 0.07;
        armX = -0.95;
        break;
      case "soil":
        bend = 0.28 + Math.max(0, Math.sin(local * 2.4)) * 0.18;
        armX = -0.45 + Math.sin(local * 4) * 0.3;
        break;
      case "walk":
        // 작물을 밟지 않도록 통로 방향으로만 오간다
        if (walkAxis === "x") {
          targetX = Math.sin(local * 0.55) * 1.4;
        } else {
          targetZ = Math.sin(local * 0.5) * 1.4;
        }
        break;
      case "stretch":
        bend = -0.07;
        armX = -1.15 + Math.sin(local * 1.6) * 0.15;
        break;
      case "visit":
        targetX = 1.9;
        targetZ = -1.9;
        bend = local > 2.6 ? 0.42 : 0.05;
        armX = local > 2.6 ? -0.75 : 0;
        break;
      case "wave":
      default:
        bend = 0;
        armX = -0.2;
        break;
    }

    offsetRef.current.x = THREE.MathUtils.lerp(offsetRef.current.x, targetX, Math.min(1, dt * 0.8));
    offsetRef.current.z = THREE.MathUtils.lerp(offsetRef.current.z, targetZ, Math.min(1, dt * 0.8));
    const moving = action === "walk" || action === "visit";

    if (rootRef.current) {
      const destX = gather ? gather.x : offsetRef.current.x;
      const destZ = gather ? gather.z : offsetRef.current.z;
      const posK = Math.min(1, dt * (gather ? 1.9 : 3.4));
      rootRef.current.position.x += (destX - rootRef.current.position.x) * posK;
      rootRef.current.position.z += (destZ - rootRef.current.position.z) * posK;
      const destY = gather ? (gather.y ?? 0) : 0;
      rootRef.current.position.y += (destY - rootRef.current.position.y) * posK;

      const heading = gather
        ? gather.yaw
        : moving
          ? Math.atan2(targetX - offsetRef.current.x, targetZ - offsetRef.current.z)
          : Math.sin(t * 0.16) * 0.45;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, heading, Math.min(1, dt * 2.6));
    }

    if (bodyRef.current) {
      const breath = Math.sin(t * 2.1) * 0.028;
      // 포토존으로 걸어오는 중에는 통통 튀는 걸음
      const traveling = gather && rootRef.current
        ? Math.min(1, Math.hypot(gather.x - rootRef.current.position.x, gather.z - rootRef.current.position.z) * 0.8)
        : 0;
      bodyRef.current.scale.set(1 + breath * 0.5, 1 - breath * 0.4, 1 + breath * 0.5);
      bodyRef.current.position.y =
        Math.abs(Math.sin(t * (moving || traveling > 0.1 ? 7 : 1.25))) * (moving || traveling > 0.1 ? 0.045 * Math.max(0.4, traveling) : 0.028);
      bodyRef.current.rotation.z = Math.sin(t * 0.9) * 0.015;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, bend, Math.min(1, dt * 3));
    }
    if (headRef.current) {
      headRef.current.rotation.z = Math.sin(t * 1.05) * 0.04;
      headRef.current.rotation.x = Math.sin(t * 0.75) * 0.025;
    }

    waveRef.current += ((waving ? 1 : 0) - waveRef.current) * Math.min(1, dt * 4);
    const wave = Math.sin(t * 9) * 0.6 * waveRef.current;

    if (armRRef.current) {
      armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -0.5 * waveRef.current + wave, Math.min(1, dt * 4));
      armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, armX, Math.min(1, dt * 3));
    }
    if (armLRef.current) {
      armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 0.5 * waveRef.current - wave * 0.3, Math.min(1, dt * 4));
      armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, armX * 0.5, Math.min(1, dt * 3));
    }
  });

  return { rootRef, bodyRef, armLRef, armRRef, headRef };
}

/** 만화풍 외곽선이 있는 둥근 몸통 */
function ToonEllipsoid({
  scale,
  color,
  roughness,
  outline = 0.035,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  scale: [number, number, number];
  color: string;
  roughness: number;
  outline?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[1, 30, 24]} />
        <meshStandardMaterial color={color} roughness={roughness} metalness={0.02} />
      </mesh>
      <mesh scale={1 + outline}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshBasicMaterial color="#2f2419" side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

/** 원본 얼굴을 그린 캔버스 텍스처를 얼굴 앞에 얹는다 */
function FacePlane({ style, position, size }: { style: FaceStyle; position: [number, number, number]; size: number }) {
  const texture = getFaceTexture(style);
  return (
    <mesh position={position} renderOrder={2}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} transparent alphaTest={0.02} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * 얼굴을 머리 구체 곡면에 그대로 감싸 붙이는 데칼.
 * 평면 텍스처를 쓰면 구체가 가운데를 가려 눈이 잘리므로,
 * 같은 x·y를 유지한 채 z만 구면 위로 밀어 올려 정면에서 왜곡 없이 보이게 한다.
 */
function FaceDecal({
  style,
  position,
  radii,
  size,
  lift = 0.005,
}: {
  style: FaceStyle;
  /** 머리 중심 (회전축도 이 점이 되도록 headRef 그룹을 머리 중심에 둔다) */
  position: [number, number, number];
  radii: [number, number, number];
  size: number;
  /** 구체 표면에서 살짝 띄우는 두께 */
  lift?: number;
}) {
  const texture = getFaceTexture(style);
  const [rx, ry, rz] = radii;
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(size, size, 28, 28);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / rx;
      const ny = y / ry;
      // 구면(타원면) 밖으로 나가는 모서리는 지평선에 붙여 둔다 — 투명 영역이라 보이지 않는다
      const nz = Math.sqrt(Math.max(0.08, 1 - nx * nx - ny * ny));
      pos.setZ(i, nz * rz + lift);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, [size, rx, ry, rz, lift]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} position={position} renderOrder={2}>
      <meshBasicMaterial map={texture} transparent alphaTest={0.02} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* ── 퍼뜨기 · 쑤담이 ─────────────────────────────────────────── */
function PotatoMascot({
  variant,
  waving,
  walkAxis = "x",
  gather = null,
}: {
  variant: "putteogi" | "ssudami";
  waving: boolean;
  walkAxis?: "x" | "z";
  gather?: GatherTarget | null;
}) {
  const { rootRef, bodyRef, armLRef, armRRef, headRef } = useMascotMotion(
    waving,
    variant === "putteogi"
      ? ["water", "walk", "soil", "wave", "stretch"]
      : ["soil", "walk", "water", "wave", "stretch"],
    walkAxis,
    gather
  );

  return (
    <group ref={rootRef}>
    <group ref={bodyRef}>
      <ToonEllipsoid scale={[0.5, 0.47, 0.48]} color="#fdf6e3" roughness={0.72} position={[0, 0.6, 0]} />

      {/* 발 */}
      <ToonEllipsoid scale={[0.15, 0.11, 0.18]} color="#faf0d2" roughness={0.8} outline={0.06} position={[-0.2, 0.14, 0.2]} />
      <ToonEllipsoid scale={[0.15, 0.11, 0.18]} color="#faf0d2" roughness={0.8} outline={0.06} position={[0.2, 0.14, 0.2]} />

      {/* 머리 회전축을 머리 중심에 두어 얼굴 데칼이 곡면을 벗어나지 않게 한다 */}
      <group ref={headRef} position={[0, 0.6, 0]}>
        <FaceDecal style="potato" position={[0, 0.03, 0]} radii={[0.5, 0.47, 0.48]} size={0.8} />
      </group>

      {/* 팔 */}
      <group ref={armLRef} position={[-0.46, 0.62, 0.05]}>
        <ToonEllipsoid scale={[0.11, 0.09, 0.09]} color="#fdf6e3" roughness={0.78} outline={0.1} />
      </group>
      <group ref={armRRef} position={[0.46, 0.62, 0.05]}>
        <ToonEllipsoid scale={[0.11, 0.09, 0.09]} color="#fdf6e3" roughness={0.78} outline={0.1} />
      </group>

      {variant === "putteogi" ? (
        /* 퍼뜨기 — 정수리에 짧게 붙은 줄기 위, 앞으로 살짝 숙인 입체 하트 고구마잎 */
        <group position={[0, 1.0, 0.015]}>
          <HeartLeafTopper />
        </group>
      ) : (
        /* 쑤담이 — 오른쪽 머리 위, 뾰족한 흰색 5잎 감자꽃 + 노란 별 꽃술 */
        <group position={[0.175, 1.035, 0.045]}>
          <PotatoFlowerTopper />
        </group>
      )}

      {/* 일 도구 — 퍼뜨기는 물뿌리개, 쑤담이는 작은 호미 */}
      {variant === "putteogi" ? (
        <group position={[0.42, 0.42, 0.28]} rotation={[0, -0.5, 0.15]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.16, 12]} />
            <meshStandardMaterial color="#6e9bb5" roughness={0.6} metalness={0.25} />
          </mesh>
          <mesh position={[0.14, 0.02, 0]} rotation={[0, 0, -0.6]}>
            <cylinderGeometry args={[0.02, 0.025, 0.2, 8]} />
            <meshStandardMaterial color="#6e9bb5" roughness={0.6} metalness={0.25} />
          </mesh>
          <mesh position={[-0.12, 0.05, 0]} rotation={[0, 0, 0.5]}>
            <torusGeometry args={[0.07, 0.014, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#6e9bb5" roughness={0.6} metalness={0.25} />
          </mesh>
        </group>
      ) : (
        <group position={[0.4, 0.3, 0.3]} rotation={[0.3, -0.4, 0.35]}>
          <mesh>
            <cylinderGeometry args={[0.018, 0.022, 0.3, 8]} />
            <meshStandardMaterial color="#8a6238" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.19, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.09, 0.03, 0.16]} />
            <meshStandardMaterial color="#a9b0b6" metalness={0.55} roughness={0.45} />
          </mesh>
        </group>
      )}
    </group>
    </group>
  );
}

/* ── 고구마 3종 ─────────────────────────────────────────────── */
function SweetPotatoMascot({
  variant,
  waving,
  walkAxis = "x",
  gather = null,
}: {
  variant: "dangoma" | "kkuloma" | "jjongoma";
  waving: boolean;
  walkAxis?: "x" | "z";
  gather?: GatherTarget | null;
}) {
  const { rootRef, bodyRef, armLRef, armRRef, headRef } = useMascotMotion(waving, ["walk", "soil", "stretch", "wave"], walkAxis, gather);

  const config =
    variant === "dangoma"
      ? { body: [0.36, 0.58, 0.34] as [number, number, number], color: "#b0747f", belly: "#cf9aa4", rot: 0.18, rough: 0.9 }
      : variant === "kkuloma"
        ? { body: [0.42, 0.54, 0.38] as [number, number, number], color: "#f4c64e", belly: "#f9d979", rot: -0.12, rough: 0.34 }
        : { body: [0.28, 0.72, 0.28] as [number, number, number], color: "#eab730", belly: "#f8dc8c", rot: 0.22, rough: 0.3 };

  return (
    <group ref={rootRef}>
    <group ref={bodyRef}>
      <group position={[0, 0.72, 0]} rotation={[0, 0, config.rot]}>
        {/* 당고매: 자줏빛 껍질 + 흙 묻은 결 */}
        {variant === "dangoma" ? (
          <ToonEllipsoid scale={config.body} color={config.color} roughness={config.rough} />
        ) : null}

        {/* 꿀고매: 노릇한 껍질 테두리 위에 노란 속살 */}
        {variant === "kkuloma" ? (
          <>
            <ToonEllipsoid scale={[0.44, 0.56, 0.4]} color="#8a451a" roughness={0.7} position={[-0.05, 0, -0.03]} />
            <group position={[0, 0, 0.03]}>
              <ToonEllipsoid scale={[0.37, 0.5, 0.34]} color={config.color} roughness={config.rough} outline={0.02} />
              {/* 윤기 나는 하이라이트 */}
              <mesh position={[0.12, 0.22, 0.28]} scale={[0.1, 0.16, 0.03]} rotation={[0, 0, -0.4]}>
                <sphereGeometry args={[1, 12, 10]} />
                <meshBasicMaterial color="#fff3c4" transparent opacity={0.55} toneMapped={false} />
              </mesh>
            </group>
          </>
        ) : null}

        {/* 쫀고매: 노란 말랭이 스틱 */}
        {variant === "jjongoma" ? (
          <>
            <ToonEllipsoid scale={config.body} color={config.color} roughness={config.rough} />
            {/* 말린 결 */}
            {[-0.16, 0.02, 0.18].map((x, i) => (
              <mesh key={i} position={[x, 0.05, 0.22]} scale={[0.03, 0.34, 0.02]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshStandardMaterial color="#f8dc8c" roughness={0.4} />
              </mesh>
            ))}
            {/* 묶인 꼭지 */}
            <mesh position={[0, 0.66, 0]} scale={[0.13, 0.1, 0.13]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#c98a22" roughness={0.5} />
            </mesh>
          </>
        ) : null}

        {/* 속살 하이라이트 */}
        {(variant === "kkuloma" || variant === "jjongoma" || variant === "dangoma") ? (
          <mesh position={[0, 0.02, 0.24]} scale={[config.body[0] * 0.7, config.body[1] * 0.62, 0.06]}>
            <sphereGeometry args={[1, 18, 14]} />
            <meshStandardMaterial
              color={config.belly}
              roughness={0.5}
              transparent
              opacity={variant === "dangoma" ? 0.75 : 0.9}
            />
          </mesh>
        ) : null}

        {/* 꼭지 · 머리 장식 — 원본 고유 포인트 */}
        {variant === "dangoma" ? (
          /* 당고매: 가는 덩굴이 말려 올라가고 작은 잎이 달린 꼭지 */
          <group position={[0.04, config.body[1] * 0.96, 0]} rotation={[0.15, 0, 0.3]}>
            <mesh rotation={[0, 0, 0.2]}>
              <cylinderGeometry args={[0.014, 0.02, 0.2, 6]} />
              <meshStandardMaterial color="#5f8036" roughness={0.9} />
            </mesh>
            <mesh position={[0.07, 0.16, 0]} rotation={[0, 0, 1.2]}>
              <torusGeometry args={[0.055, 0.012, 6, 12, Math.PI * 1.4]} />
              <meshStandardMaterial color="#6b8f3a" roughness={0.85} />
            </mesh>
            <mesh position={[0.13, 0.24, 0]} rotation={[0, 0, -0.6]} scale={[0.09, 0.06, 0.03]} castShadow>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#77a040" roughness={0.8} />
            </mesh>
          </group>
        ) : null}

        {variant === "kkuloma" ? (
          /* 꿀고매: 꼬마 꼭지 + 반짝이 */
          <>
            <mesh position={[0.02, config.body[1] * 0.98, 0]} rotation={[0, 0, 0.3]}>
              <coneGeometry args={[0.05, 0.14, 8]} />
              <meshStandardMaterial color="#8f4f22" roughness={0.7} />
            </mesh>
            {[
              [0.42, 0.3, 0.12, 0.055],
              [-0.4, 0.42, 0.05, 0.045],
              [0.3, 0.6, -0.1, 0.04],
              [-0.26, -0.2, 0.24, 0.035],
            ].map(([x, y, z, size], i) => (
              <mesh key={i} position={[x, y, z]} rotation={[0, 0, Math.PI / 4]} scale={[size, size, size]}>
                <octahedronGeometry args={[1, 0]} />
                <meshBasicMaterial color="#ffe9a6" toneMapped={false} />
              </mesh>
            ))}
          </>
        ) : null}

        {variant === "jjongoma" ? (
          /* 쫀고매: 묶어 말린 꼭지 (끈) */
          <>
            <mesh position={[0, config.body[1] * 0.95, 0]} rotation={[0, 0, 0.2]}>
              <coneGeometry args={[0.07, 0.16, 10]} />
              <meshStandardMaterial color="#c98a22" roughness={0.55} />
            </mesh>
            <mesh position={[0, config.body[1] * 0.95 - 0.02, 0]} rotation={[0, 0, 0.2]}>
              <torusGeometry args={[0.062, 0.014, 6, 14]} />
              <meshStandardMaterial color="#7d4f16" roughness={0.7} />
            </mesh>
           </>
        ) : null}

        <group ref={headRef}>
          <FacePlane
            style={variant}
            position={[0, variant === "jjongoma" ? 0.12 : 0.06, config.body[2] + 0.03]}
            size={variant === "jjongoma" ? 0.5 : 0.56}
          />
        </group>
      </group>

      {/* 팔 */}
      <group ref={armLRef} position={[-0.4, 0.7, 0.05]}>
        <ToonEllipsoid scale={[0.08, 0.13, 0.08]} color={config.color} roughness={0.85} outline={0.1} />
      </group>
      <group ref={armRRef} position={[0.4, 0.7, 0.05]}>
        <ToonEllipsoid scale={[0.08, 0.13, 0.08]} color={config.color} roughness={0.85} outline={0.1} />
      </group>

      {/* 발 */}
      <ToonEllipsoid scale={[0.085, 0.06, 0.12]} color="#6b4a2c" roughness={0.9} outline={0.08} position={[-0.13, 0.07, 0.1]} />
      <ToonEllipsoid scale={[0.085, 0.06, 0.12]} color="#6b4a2c" roughness={0.9} outline={0.08} position={[0.13, 0.07, 0.1]} />
    </group>
    </group>
  );
}

/* ── FM 쩡이 ────────────────────────────────────────────────── */

/**
 * FM 전용 패브릭 — 원본 일러스트의 파란 꽃무늬(챙모자·스카프)와
 * 갈색·아이보리 체크무늬(앞치마)를 이미지 파일 없이 캔버스로 그린다.
 * 밀도(nx·ny)는 더 큰 캔버스에 같은 크기로 그린 뒤 줄여서 굽는다 —
 * 곡면마다 UV 길이가 달라도 무늬가 늘어나거나 뭉개지지 않는다.
 */
const fmTextureCache = new Map<string, THREE.CanvasTexture>();

function drawFabric(ctx: CanvasRenderingContext2D, kind: "floral" | "check", w: number, h: number) {
  if (kind === "check") {
    // 갈색·아이보리 체크무늬(gigham) — 겹치는 곳은 더 진하게
    const cell = w / 24;
    ctx.fillStyle = "#f6ecd6";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(150,100,62,0.42)";
    for (let i = 0; i < 24; i += 2) ctx.fillRect(i * cell, 0, cell, h);
    for (let j = 0; j < 24 * (h / w); j += 2) ctx.fillRect(0, j * cell, w, cell);
    ctx.fillStyle = "rgba(120,78,46,0.16)";
    for (let i = 0; i < 24; i++) ctx.fillRect(i * cell, 0, 1.5, h);
    for (let j = 0; j < 24 * (h / w); j++) ctx.fillRect(0, j * cell, w, 1.5);
    // 원단 결
    ctx.fillStyle = "rgba(255,255,255,0.045)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    return;
  }

  // 파란 바탕 + 흰·하늘색 꽃무늬
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#3f80b8");
  grad.addColorStop(0.55, "#3571a9");
  grad.addColorStop(1, "#2d6499");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  let seed = 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const flower = (x: number, y: number, r: number, petal: string, core: string) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.36, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  };
  // 이음매가 보이지 않도록 가장자리 무늬는 반대편에도 그린다
  const tiled = (fn: (dx: number, dy: number) => void) => {
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn(dx, dy);
  };

  const margin = 24;
  const big: [number, number, number][] = [];
  for (let i = 0; i < Math.round(16 * (w / 512) * (h / 512)); i++) {
    big.push([rand() * w, rand() * h, 22 + rand() * 16]);
  }
  big.forEach(([x, y, r]) =>
    tiled((dx, dy) => {
      if (Math.abs(x + dx - w / 2) > w / 2 - margin || Math.abs(y + dy - h / 2) > h / 2 - margin) return;
      flower(x + dx, y + dy, r, "rgba(247,251,255,0.94)", "#eaf3cf");
    })
  );

  const small: [number, number, number][] = [];
  for (let i = 0; i < Math.round(24 * (w / 512) * (h / 512)); i++) {
    small.push([rand() * w, rand() * h, 10 + rand() * 8]);
  }
  small.forEach(([x, y, r]) =>
    tiled((dx, dy) => {
      if (Math.abs(x + dx - w / 2) > w / 2 - margin || Math.abs(y + dy - h / 2) > h / 2 - margin) return;
      flower(x + dx, y + dy, r, "rgba(170,214,241,0.9)", "#f5f9ff");
    })
  );

  // 잔잎
  const leaves: [number, number, number][] = [];
  for (let i = 0; i < Math.round(26 * (w / 512) * (h / 512)); i++) leaves.push([rand() * w, rand() * h, rand() * Math.PI]);
  leaves.forEach(([x, y, a]) =>
    tiled((dx, dy) => {
      if (Math.abs(x + dx - w / 2) > w / 2 - margin || Math.abs(y + dy - h / 2) > h / 2 - margin) return;
      ctx.fillStyle = "rgba(31,86,128,0.5)";
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, 12, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    })
  );
}

/** 원단 텍스처. nx·ny 는 같은 무늬를 몇 배 촘촘하게 구울지. */
function fmFabric(kind: "floral" | "check", nx = 1, ny = 1): THREE.CanvasTexture {
  const key = `${kind}:${nx}x${ny}`;
  const hit = fmTextureCache.get(key);
  if (hit) return hit;

  const big = document.createElement("canvas");
  big.width = 512 * nx;
  big.height = 512 * ny;
  const bctx = big.getContext("2d");
  if (bctx) drawFabric(bctx, kind, big.width, big.height);

  let image: HTMLCanvasElement = big;
  if (nx !== 1 || ny !== 1) {
    const small = document.createElement("canvas");
    small.width = 512;
    small.height = 512;
    const sctx = small.getContext("2d");
    if (sctx) {
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(big, 0, 0, 512, 512);
      image = small;
    }
  }

  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  fmTextureCache.set(key, texture);
  return texture;
}
/**
 * FM 쩡이 — 원본 일러스트(public/assets/brand/fm-jeong-i.jpg)의 3등신 피규어.
 * 파란 꽃무늬 챙모자 + 턱 밑 스카프, 갈색 체크 앞치마, 연보라 팔토시,
 * 까만 고무장화, 그리고 한 손에 든 작은 호미(일하는 모습).
 * 전체 키는 NPC_NATURAL_HEIGHT.fm(1.9)에 맞춰 발바닥 y=0부터 머리끝까지 채운다.
 */
function FmManager({ waving, walkAxis = "x", gather = null }: { waving: boolean; walkAxis?: "x" | "z"; gather?: GatherTarget | null }) {
  const { rootRef, bodyRef, armLRef, armRRef, headRef } = useMascotMotion(waving, ["wave", "visit", "walk", "soil"], walkAxis, gather);

  const hatBrimFloral = fmFabric("floral", 5, 1);
  const hatCrownFloral = fmFabric("floral", 4, 1);
  const scarfFloral = fmFabric("floral", 3, 1);
  const rollFloral = fmFabric("floral", 3, 1);
  const check = fmFabric("check");

  // 챙모자 — 밀짚모자 대신 천으로 된 둥근 크라운 + 아래로 처진 챙 (버킷햇 실루엣)
  const hatGeo = useMemo(() => {
    const brim = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.235, 0.0),
        new THREE.Vector2(0.268, -0.018),
        new THREE.Vector2(0.298, -0.048),
        new THREE.Vector2(0.32, -0.078),
        new THREE.Vector2(0.33, -0.1),
      ],
      48
    );
    const crown = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.238, 0.0),
        new THREE.Vector2(0.245, 0.054),
        new THREE.Vector2(0.241, 0.104),
        new THREE.Vector2(0.222, 0.144),
        new THREE.Vector2(0.185, 0.177),
        new THREE.Vector2(0.112, 0.201),
        new THREE.Vector2(0.0, 0.21),
      ],
      40
    );
    return { brim, crown };
  }, []);
  useEffect(
    () => () => {
      hatGeo.brim.dispose();
      hatGeo.crown.dispose();
    },
    [hatGeo]
  );

  // 손 흔들기 — 호미를 든 오른팔은 흔들리지 않게 눌러 도구가 몸을 파고들지 않게 하고,
  // 반대쪽(왼팔)을 바깥·위로 들어 올려 흔든다.
  const armWrapL = useRef<THREE.Group>(null);
  const armWrapR = useRef<THREE.Group>(null);
  useFrame(() => {
    if (armWrapR.current && armRRef.current) armWrapR.current.rotation.z = 0.17 - 2 * armRRef.current.rotation.z;
    if (armWrapL.current && armLRef.current) armWrapL.current.rotation.z = -0.17 - armLRef.current.rotation.z;
  });

  const skin = "#f2c9a2";
  const sleeve = "#b4a8dd";
  const top = "#43406e";

  return (
    <group ref={rootRef}>
      <group ref={bodyRef}>
        {/* ── 다리 · 까만 고무장화 ── */}
        {[-0.115, 0.115].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.46, 0]} castShadow>
              <cylinderGeometry args={[0.093, 0.088, 0.32, 12]} />
              <meshStandardMaterial color="#3b3457" roughness={0.86} />
            </mesh>
            {/* 장화 목 */}
            <mesh position={[0, 0.17, 0]} castShadow>
              <cylinderGeometry args={[0.107, 0.1, 0.34, 14]} />
              <meshStandardMaterial color="#23242a" roughness={0.3} metalness={0.1} />
            </mesh>
            {/* 광택 있는 둥근 앞코 */}
            <mesh position={[0, 0.078, 0.055]} scale={[1, 0.74, 1.36]} castShadow>
              <sphereGeometry args={[0.107, 18, 14]} />
              <meshStandardMaterial color="#23242a" roughness={0.26} metalness={0.1} />
            </mesh>
            {/* 발목 테두리 */}
            <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.106, 0.013, 8, 18]} />
              <meshStandardMaterial color="#2f3037" roughness={0.42} />
            </mesh>
          </group>
        ))}

        {/* ── 몸통: 보라·네이비 상의 ── */}
        <mesh position={[0, 0.66, 0]} scale={[0.97, 0.78, 0.86]} castShadow>
          <sphereGeometry args={[0.3, 24, 18]} />
          <meshStandardMaterial color={top} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.94, 0]} castShadow>
          <cylinderGeometry args={[0.245, 0.3, 0.52, 22]} />
          <meshStandardMaterial color={top} roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.18, 0]} scale={[1, 0.42, 0.88]} castShadow>
          <sphereGeometry args={[0.245, 20, 16]} />
          <meshStandardMaterial color={top} roughness={0.85} />
        </mesh>

        {/* ── 앞치마: 갈색·아이보리 체크무늬 (치는 실루엣으로 살짝 퍼짐) ── */}
        <mesh position={[0, 0.905, 0]} castShadow>
          <cylinderGeometry args={[0.251, 0.35, 0.67, 34, 1, true, -1.35, 2.7]} />
          <meshStandardMaterial map={check} roughness={0.88} side={THREE.DoubleSide} />
        </mesh>
        {/* 허리끈 — 앞치마 곡면을 그대로 따라가는 띠 */}
        <mesh position={[0, 1.03, 0]}>
          <cylinderGeometry args={[0.29, 0.29, 0.03, 34, 1, true, -1.35, 2.7]} />
          <meshStandardMaterial color="#7c5334" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>

        {/* ── 팔: 연보라 팔토시 + 손목 고무줄 주름 + 살구색 손 ── */}
        <group ref={armLRef} position={[-0.275, 1.14, 0]}>
          <group ref={armWrapL}>
            <mesh castShadow>
              <sphereGeometry args={[0.068, 14, 12]} />
              <meshStandardMaterial color={sleeve} roughness={0.86} />
            </mesh>
            <mesh position={[0, -0.21, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.054, 0.42, 12]} />
              <meshStandardMaterial color={sleeve} roughness={0.86} />
            </mesh>
            <mesh position={[0, -0.355, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.055, 0.011, 8, 16]} />
              <meshStandardMaterial color="#a295cf" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.388, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.052, 0.011, 8, 16]} />
              <meshStandardMaterial color="#a295cf" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.448, 0.012]} scale={[0.06, 0.07, 0.056]}>
              <sphereGeometry args={[1, 14, 12]} />
              <meshStandardMaterial color={skin} roughness={0.68} />
            </mesh>

            {/* 작은 밭일용 호미 — 나무 자루 + 쇠 날 (오른손에 가볍게) */}
            <group position={[0, -0.45, 0.03]} rotation={[0.62, 0.12, -0.16]}>
              <mesh position={[0, -0.14, 0]} castShadow>
                <cylinderGeometry args={[0.021, 0.024, 0.44, 8]} />
                <meshStandardMaterial color="#b07c45" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.088, 0]}>
                <sphereGeometry args={[0.027, 10, 8]} />
                <meshStandardMaterial color="#8f6134" roughness={0.85} />
              </mesh>
              {/* 쇠 날 — 자루 끝에서 앞으로 뻗은 호미 날 */}
              <mesh position={[0, -0.35, 0.004]} rotation={[0.35, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.026, 0.06, 8]} />
                <meshStandardMaterial color="#8d949b" metalness={0.5} roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.352, 0.072]} rotation={[0.32, 0, 0]} castShadow>
                <boxGeometry args={[0.08, 0.014, 0.145]} />
                <meshStandardMaterial color="#a9b2ba" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.343, 0.157]} rotation={[0.32, 0, 0]}>
                <boxGeometry args={[0.052, 0.013, 0.05]} />
                <meshStandardMaterial color="#a9b2ba" metalness={0.5} roughness={0.4} />
              </mesh>
            </group>
          </group>
        </group>

        <group ref={armRRef} position={[0.275, 1.14, 0]}>
          <group ref={armWrapR}>
            <mesh castShadow>
              <sphereGeometry args={[0.068, 14, 12]} />
              <meshStandardMaterial color={sleeve} roughness={0.86} />
            </mesh>
            <mesh position={[0, -0.21, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.054, 0.42, 12]} />
              <meshStandardMaterial color={sleeve} roughness={0.86} />
            </mesh>
            <mesh position={[0, -0.355, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.055, 0.011, 8, 16]} />
              <meshStandardMaterial color="#a295cf" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.388, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.052, 0.011, 8, 16]} />
              <meshStandardMaterial color="#a295cf" roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.448, 0.012]} scale={[0.06, 0.07, 0.056]}>
              <sphereGeometry args={[1, 14, 12]} />
              <meshStandardMaterial color={skin} roughness={0.68} />
            </mesh>
          </group>
        </group>

        {/* ── 턱 밑 스카프 (파란 꽃무늬) ── */}
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[0.148, 0.163, 0.125, 22, 1, true]} />
          <meshStandardMaterial map={scarfFloral} roughness={0.88} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 1.358, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.146, 0.023, 8, 24]} />
          <meshStandardMaterial map={rollFloral} roughness={0.88} />
        </mesh>
        {/* 앞쪽 리본 매듭 + 두 갈래 자락 */}
        <mesh position={[0, 1.252, 0.148]} scale={[0.042, 0.034, 0.028]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial map={scarfFloral} roughness={0.88} />
        </mesh>
        {[-1, 1].map((dir) => (
          <mesh key={`loop${dir}`} position={[dir * 0.052, 1.262, 0.142]} rotation={[0, 0, dir * 0.5]} scale={[0.038, 0.022, 0.02]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial map={scarfFloral} roughness={0.88} />
          </mesh>
        ))}
        {[-1, 1].map((dir) => (
          <mesh key={dir} position={[dir * 0.056, 1.185, 0.19]} rotation={[-0.3, 0, dir * 0.38]}>
            <boxGeometry args={[0.055, 0.13, 0.011]} />
            <meshStandardMaterial map={scarfFloral} roughness={0.88} side={THREE.DoubleSide} />
          </mesh>
        ))}

        {/* ── 머리: 갈색 가르마 단발 + 얼굴 데칼 + 꽃무늬 챙모자 ── */}
        <group ref={headRef} position={[0, 1.55, 0]}>
          <mesh castShadow scale={[1, 0.99, 0.965]}>
            <sphereGeometry args={[0.255, 24, 20]} />
            <meshStandardMaterial color={skin} roughness={0.66} />
          </mesh>
          {/* 단발 헤어 — 뒷머리를 감싸고 얼굴만 열어 둔다 */}
          <mesh castShadow>
            <sphereGeometry args={[0.263, 28, 20, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.78]} />
            <meshStandardMaterial color="#5a3a26" roughness={0.82} side={THREE.DoubleSide} />
          </mesh>
          {/* 볼을 감싸는 옆머리 — 헤어 껍질의 열린 가장자리를 부드럽게 덮는다 */}
          {[-1, 1].map((dir) => (
            <mesh key={dir} position={[dir * 0.219, -0.035, 0.095]} rotation={[0, 0, dir * 0.16]} scale={[0.052, 0.132, 0.08]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#5a3a26" roughness={0.82} />
            </mesh>
          ))}
          {/* 얼굴 — 부드러운 눈썹·초롱한 눈·볼터치·치아 미소 */}
          <FaceDecal style="fm" position={[0, 0, 0]} radii={[0.255, 0.25, 0.245]} size={0.38} lift={0.006} />

          {/* 꽃무늬 챙모자 — 이마가 가리지 않도록 살짝 뒤로 젖혀 쓴다 */}
          <group position={[0, 0.14, 0]} rotation={[-0.15, 0, 0]}>
            <mesh geometry={hatGeo.brim} castShadow>
              <meshStandardMaterial map={hatBrimFloral} roughness={0.92} side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={hatGeo.crown} castShadow>
              <meshStandardMaterial map={hatCrownFloral} roughness={0.92} />
            </mesh>
            {/* 챙 끝 말림 — 종이처럼 얇아 보이지 않게 */}
            <mesh position={[0, -0.099, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.329, 0.011, 6, 40]} />
              <meshStandardMaterial map={hatBrimFloral} roughness={0.92} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
