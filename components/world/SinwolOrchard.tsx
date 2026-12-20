"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { sinwolHeight, terrainPatchGeometry } from "./terrain";
import { FARM_NPCS } from "./farm-npcs";

/* ────────────────────────────────────────────────────────────────
   신월리 98번지 · 2026-12-20 최종 실식재 반영
   기준도: documents/sinwol98_final_planted_1220.png
           scripts/sinwol98_final_planted_1220.py

   · 경작지 RyePaddock(x -9~5, z -3.8~8.8) 안에 기준도 배치를 그대로 옮겼다.
     -z = 북쪽 입구, +z = 남쪽, -x = 서쪽 도로.
   · 동양자두 24주(4열 × 6주) + 서양자두 서3 8주(5·6열) + 동쪽 띠 8주 = 40주
   · 밭 테두리 쥐똥나무 120주 (12/19 식재) — InstancedMesh 생울타리
   · 북측 경사지 방아(배초향) 군락 · 남측 경사지 맥문동 꽃길 (2027년 3월 예정)
──────────────────────────────────────────────────────────────── */

type PlumCode = "왕1" | "추1" | "머1" | "추3" | "왕3" | "피1" | "서3";

interface PlumVariety {
  name: string;
  age: 1 | 3;
  /** 기준도 범례 색 */
  color: string;
  /** 3D 수관에 맺히는 꽃·열매 점 색 */
  blossom: string;
}

const PLUM_VARIETY: Record<PlumCode, PlumVariety> = {
  왕1: { name: "왕자두", age: 1, color: "#e87702", blossom: "#f59a23" },
  왕3: { name: "왕자두", age: 3, color: "#e87702", blossom: "#f59a23" },
  추1: { name: "추희", age: 1, color: "#cf4a10", blossom: "#ea6322" },
  추3: { name: "추희", age: 3, color: "#cf4a10", blossom: "#ea6322" },
  머1: { name: "머큐리", age: 1, color: "#c2265d", blossom: "#e04a86" },
  피1: { name: "피자두", age: 1, color: "#6841dc", blossom: "#8a66f0" },
  서3: { name: "서양자두", age: 3, color: "#7a29c6", blossom: "#b884f2" },
};

/** 기준도 열 좌표(4.0m 간격) — 경작지 안으로 좌표 변환 */
const COL_X = [-6.59, -4.68, -2.75, -0.81];
/** 기준도 1~6번째 주(위=북 → 아래=남) */
const ROW_Z = [-0.4, 1.24, 2.88, 4.51, 6.15, 7.79];
const X5 = 1.04;
const X6 = 2.48;

/** 본밭 4열 × 6주 = 24주 (위 북 → 아래 남) */
const PLUM_GRID: PlumCode[][] = [
  ["왕1", "추1", "머1", "추3", "왕1", "추1"], // 서쪽 1열 (1년생 5주 현장 혼식 가능)
  ["추3", "왕1", "머1", "추1", "왕3", "머1"], // 본밭 2열
  ["머1", "추1", "왕3", "피1", "머1", "왕1"], // 본밭 3열
  ["왕3", "머1", "추1", "왕1", "추3", "머1"], // 본밭 4열
];
/** 서양자두 서3 8주 — 5열 상단 3 · 6열 상단 3 · 5열 하단 2 */
const COL5_TOP: PlumCode[] = ["서3", "서3", "서3"];
const COL6_TOP: PlumCode[] = ["서3", "서3", "서3"];
const COL5_BOT: PlumCode[] = ["서3", "서3"];

/** 동쪽 띠 8주 (고정 · 12/20 이식 대상 아님) — 위 북 → 아래 남 */
const EAST_BAND: { species: "포포" | "마가목" | "돌배" | "왕매실"; x: number; z: number }[] = [
  { species: "포포", x: 3.47, z: 1.17 }, // 3년생
  { species: "포포", x: 4.62, z: 1.17 },
  { species: "포포", x: 3.36, z: 2.32 },
  { species: "마가목", x: 4.73, z: 2.65 },
  { species: "마가목", x: 4.73, z: 3.66 },
  { species: "돌배", x: 3.47, z: 4.71 },
  { species: "돌배", x: 4.62, z: 4.71 },
  { species: "왕매실", x: 4.04, z: 5.92 },
];

/** 밭 테두리 쥐똥나무 생울타리 120주 (기준도 HEDGE 폴리곤) */
const HEDGE_POLY: [number, number][] = [
  [-8.62, -3.77],
  [4.96, -3.8],
  [5.0, 4.94],
  [4.62, 8.7],
  [-8.23, 8.8],
  [-8.62, 4.94],
  [-9.0, 1.67],
];
const HEDGE_COUNT = 120;

/** 2027년 3월 식재 예정 구역 (실제 식재한 자두·쥐똥나무와 구분되는 은은한 표시) */
export const SINWOL_PLANNED_ZONES = {
  north: { x0: -7.6, x1: 3.4, z0: -8.4, z1: -4.25, color: "#4fd08a" },
  south: { x0: -7.6, x1: 1.9, z0: 9.15, z1: 12.3, color: "#a394ee" },
} as const;

/** 구역 핫스팟 앵커 좌표 (x, z) */
export const SINWOL_ORCHARD_ANCHORS = {
  orientalPlums: [-3.7, 4.1] as [number, number],
  westernPlums: [1.76, 3.2] as [number, number],
  eastBand: [4.05, 5.6] as [number, number],
  hedge: [-5.6, 8.8] as [number, number],
  northZone: [-6.0, -6.0] as [number, number],
  southZone: [-2.85, 10.7] as [number, number],
};

export const SINWOL_PLANTING = {
  date: "2026-12-20",
  hedgeDate: "2026-12-19",
  total: 40,
  oriental: 24,
  western: 8,
  eastBand: 8,
  hedge: 120,
  varieties: "추희 8(추3 3·추1 5) · 왕자두 8(왕3 3·왕1 5) · 머큐리 7 · 피자두 1 · 서양자두 서3 8 · 동쪽 띠 8",
};

type TreeForm = "young" | "mature" | "popo" | "rowan" | "pear";

interface FormLook {
  trunkH: number;
  trunkW: number;
  mainR: number;
  mainRY: number;
  mainY: number;
  sideR: number;
  sideRY: number;
  sideY: number;
  sideOff: number;
  sides: 0 | 2;
}

/** 1년생은 아담한 유목, 3년생은 키가 크고 가지·수관이 풍성한 수형 */
const FORM_LOOK: Record<TreeForm, FormLook> = {
  young: { trunkH: 0.62, trunkW: 0.8, mainR: 0.24, mainRY: 0.29, mainY: 0.88, sideR: 0, sideRY: 0, sideY: 0, sideOff: 0, sides: 0 },
  mature: { trunkH: 1.02, trunkW: 1.28, mainR: 0.44, mainRY: 0.47, mainY: 1.43, sideR: 0.3, sideRY: 0.27, sideY: 1.19, sideOff: 0.31, sides: 2 },
  popo: { trunkH: 1.06, trunkW: 1.32, mainR: 0.5, mainRY: 0.45, mainY: 1.5, sideR: 0.33, sideRY: 0.29, sideY: 1.22, sideOff: 0.36, sides: 2 },
  rowan: { trunkH: 1.0, trunkW: 1.05, mainR: 0.3, mainRY: 0.54, mainY: 1.58, sideR: 0.21, sideRY: 0.24, sideY: 1.16, sideOff: 0.21, sides: 2 },
  pear: { trunkH: 1.0, trunkW: 1.24, mainR: 0.46, mainRY: 0.45, mainY: 1.42, sideR: 0.3, sideRY: 0.27, sideY: 1.17, sideOff: 0.32, sides: 2 },
};

interface OrchardTree {
  id: string;
  x: number;
  z: number;
  form: TreeForm;
  age: 1 | 3;
  canopy: string;
  canopyAlt: string;
  accent: string;
  dotCount: number;
  /** 금테 = 3년생 */
  goldRing: boolean;
  /** 서양자두 보라 테두리 */
  purpleRing: boolean;
  trunk: string;
}

const BAND_LOOK: Record<
  "포포" | "마가목" | "돌배" | "왕매실",
  { form: TreeForm; age: 1 | 3; canopy: string; canopyAlt: string; accent: string; dotCount: number; goldRing: boolean; trunk: string }
> = {
  포포: { form: "popo", age: 3, canopy: "#3b8f4d", canopyAlt: "#4a9f5a", accent: "#d7d85c", dotCount: 8, goldRing: true, trunk: "#7a5a3c" },
  마가목: { form: "rowan", age: 3, canopy: "#3f7c5c", canopyAlt: "#4b8a68", accent: "#e2522e", dotCount: 12, goldRing: false, trunk: "#6b4b34" },
  돌배: { form: "pear", age: 3, canopy: "#4e8a4f", canopyAlt: "#5d975a", accent: "#f3f5e8", dotCount: 10, goldRing: false, trunk: "#5f4632" },
  왕매실: { form: "mature", age: 3, canopy: "#5a8f39", canopyAlt: "#689c44", accent: "#f7d83e", dotCount: 9, goldRing: false, trunk: "#6b4a30" },
};

function buildTrees(): OrchardTree[] {
  const out: OrchardTree[] = [];
  const plum = (id: string, code: PlumCode, x: number, z: number, western = false): OrchardTree => {
    const v = PLUM_VARIETY[code];
    const young = v.age === 1;
    return {
      id,
      x,
      z,
      age: v.age,
      form: young ? "young" : "mature",
      canopy: young ? "#5f9c44" : "#447f35",
      canopyAlt: young ? "#6aa94c" : "#508e3d",
      accent: v.blossom,
      dotCount: young ? 5 : 9,
      goldRing: v.age === 3,
      purpleRing: western,
      trunk: "#6f4f34",
    };
  };

  PLUM_GRID.forEach((col, ci) =>
    col.forEach((code, ri) => out.push(plum(`c${ci + 1}-r${ri + 1}`, code, COL_X[ci], ROW_Z[ri])))
  );
  COL5_TOP.forEach((code, ri) => out.push(plum(`c5-top${ri + 1}`, code, X5, ROW_Z[ri], true)));
  COL6_TOP.forEach((code, ri) => out.push(plum(`c6-top${ri + 1}`, code, X6, ROW_Z[ri], true)));
  COL5_BOT.forEach((code, ri) => out.push(plum(`c5-bot${ri + 1}`, code, X5, ROW_Z[ri + 3], true)));

  EAST_BAND.forEach((b, i) => {
    const look = BAND_LOOK[b.species];
    out.push({
      id: `band-${i + 1}`,
      x: b.x,
      z: b.z,
      form: look.form,
      age: look.age,
      canopy: look.canopy,
      canopyAlt: look.canopyAlt,
      accent: look.accent,
      dotCount: look.dotCount,
      goldRing: look.goldRing,
      purpleRing: false,
      trunk: look.trunk,
    });
  });
  return out;
}

const TREES = buildTrees();

/** 결정적 난수 (매번 같은 배치 — 새로고침해도 수관 모양이 그대로) */
function rand(i: number, salt: number): number {
  const v = Math.sin(i * 127.1 + salt * 311.7 + 17.3) * 43758.5453;
  return v - Math.floor(v);
}

function hedgePoints(): [number, number][] {
  const segs = HEDGE_POLY.map((p, i) => {
    const q = HEDGE_POLY[(i + 1) % HEDGE_POLY.length];
    return { p, q, len: Math.hypot(q[0] - p[0], q[1] - p[1]) };
  });
  const total = segs.reduce((s, e) => s + e.len, 0);
  const npcs = FARM_NPCS.sinwol.map((n) => n.xz);
  const pts: [number, number][] = [];
  for (let i = 0; i < HEDGE_COUNT; i++) {
    let d = ((i + 0.5) / HEDGE_COUNT) * total;
    for (const e of segs) {
      if (d <= e.len) {
        const t = d / e.len;
        let x = e.p[0] + (e.q[0] - e.p[0]) * t;
        let z = e.p[1] + (e.q[1] - e.p[1]) * t;
        // 선을 살짝 벗어나게 흔들어 자연스러운 생울타리로
        const nx = -(e.q[1] - e.p[1]) / e.len;
        const nz = (e.q[0] - e.p[0]) / e.len;
        const j = (rand(i, 21) - 0.5) * 0.1;
        x += nx * j;
        z += nz * j;
        // 농장지기가 선 자리와 겹치면 비켜 심는다 (120주 수는 그대로)
        for (const [px, pz] of npcs) {
          const dx = x - px;
          const dz = z - pz;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.62 && dist > 1e-4) {
            const k = (0.62 - dist) / dist;
            x += dx * k;
            z += dz * k;
          }
        }
        pts.push([x, z]);
        break;
      }
      d -= e.len;
    }
  }
  return pts;
}

function rectOutline(x0: number, x1: number, z0: number, z1: number, lift: number, step = 0.5): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const push = (x: number, z: number) => pts.push([x, sinwolHeight(x, z) + lift, z]);
  const nx = Math.max(2, Math.round((x1 - x0) / step));
  const nz = Math.max(2, Math.round((z1 - z0) / step));
  for (let i = 0; i < nx; i++) push(x0 + ((x1 - x0) * i) / nx, z0);
  for (let i = 0; i < nz; i++) push(x1, z0 + ((z1 - z0) * i) / nz);
  for (let i = 0; i < nx; i++) push(x1 - ((x1 - x0) * i) / nx, z1);
  for (let i = 0; i < nz; i++) push(x0, z1 - ((z1 - z0) * i) / nz);
  push(x0, z0);
  return pts;
}

/* ── 예정 구역 팻말 (2027년 3월 식재 예정) ─────────────────────── */

function makeZoneSignTexture(title: string, sub: string, accent: string) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 184;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // 나무판 바탕
  ctx.fillStyle = "#f7f1e0";
  ctx.fillRect(0, 0, 512, 184);
  // 은은한 가로 결
  for (let i = 0; i < 14; i += 1) {
    ctx.strokeStyle = `rgba(150,120,80,${0.04 + (i % 3) * 0.015})`;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(0, 8 + i * 13);
    ctx.bezierCurveTo(160, 5 + i * 13, 340, 12 + i * 13, 512, 7 + i * 13);
    ctx.stroke();
  }
  // "예정" 점선 테두리
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.setLineDash([22, 12]);
  ctx.strokeRect(10, 10, 492, 164);
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#22301c";
  ctx.font = "bold 58px 'Malgun Gothic', 'Apple SD Gothic Neo', system-ui, sans-serif";
  ctx.fillText(title, 256, 88);

  ctx.fillStyle = accent;
  ctx.font = "bold 40px 'Malgun Gothic', 'Apple SD Gothic Neo', system-ui, sans-serif";
  ctx.fillText(sub, 256, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function ZoneSign({
  x,
  z,
  rotY,
  title,
  sub,
  accent,
}: {
  x: number;
  z: number;
  rotY: number;
  title: string;
  sub: string;
  accent: string;
}) {
  const tex = useMemo(() => makeZoneSignTexture(title, sub, accent), [title, sub, accent]);
  return (
    <group position={[x, sinwolHeight(x, z), z]} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.84, 6]} />
        <meshStandardMaterial color="#8a6640" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[1.42, 0.54, 0.05]} />
        <meshStandardMaterial color="#a5825a" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.9, 0.031]}>
        <planeGeometry args={[1.36, 0.49]} />
        <meshStandardMaterial map={tex ?? undefined} roughness={0.75} />
      </mesh>
    </group>
  );
}

function PlantingZone({
  zone,
  title,
  sub,
  sign,
}: {
  zone: { x0: number; x1: number; z0: number; z1: number; color: string };
  title: string;
  sub: string;
  sign: { x: number; z: number; rotY: number };
}) {
  const { x0, x1, z0, z1, color } = zone;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const w = x1 - x0;
  const d = z1 - z0;
  const patch = useMemo(() => terrainPatchGeometry(w, d, cx, cz, 0.09, 14), [w, d, cx, cz]);
  const outline = useMemo(() => rectOutline(x0, x1, z0, z1, 0.13), [x0, x1, z0, z1]);
  return (
    <group>
      {/* 은은한 구역 바탕 */}
      <mesh geometry={patch} rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, cz]}>
        <meshStandardMaterial color={color} transparent opacity={0.34} roughness={0.95} depthWrite={false} />
      </mesh>
      {/* 점선 경계 */}
      <Line points={outline} color={color} lineWidth={2.6} dashed dashSize={0.45} gapSize={0.3} transparent opacity={0.95} />
      <ZoneSign x={sign.x} z={sign.z} rotY={sign.rotY} title={title} sub={sub} accent={color} />
    </group>
  );
}

/* ── 실식재 반영 본체 ─────────────────────────────────────────── */

export default function SinwolOrchard() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const blobRef = useRef<THREE.InstancedMesh>(null);
  const dotRef = useRef<THREE.InstancedMesh>(null);
  const soilRef = useRef<THREE.InstancedMesh>(null);
  const goldRef = useRef<THREE.InstancedMesh>(null);
  const purpleRef = useRef<THREE.InstancedMesh>(null);
  const hedgeRef = useRef<THREE.InstancedMesh>(null);

  const geo = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.028, 0.05, 1, 6);
    trunk.translate(0, 0.5, 0);
    return {
      trunk,
      blob: new THREE.IcosahedronGeometry(1, 1),
      dot: new THREE.IcosahedronGeometry(1, 0),
      soil: new THREE.CircleGeometry(1, 14),
      gold: new THREE.RingGeometry(0.37, 0.45, 26),
      purple: new THREE.RingGeometry(0.54, 0.6, 26),
      shrub: new THREE.IcosahedronGeometry(1, 1),
    };
  }, []);

  const counts = useMemo(() => {
    let blobs = 0;
    let dots = 0;
    let gold = 0;
    let purple = 0;
    for (const t of TREES) {
      const look = FORM_LOOK[t.form];
      blobs += 1 + look.sides;
      dots += t.dotCount;
      if (t.goldRing) gold += 1;
      if (t.purpleRing) purple += 1;
    }
    return { trees: TREES.length, blobs, dots, gold, purple, hedge: HEDGE_COUNT };
  }, []);

  const hedges = useMemo(() => hedgePoints(), []);

  const westBoxes = useMemo(
    () => [
      { x0: X5 - 0.42, x1: X5 + 0.42, z0: ROW_Z[0] - 0.42, z1: ROW_Z[2] + 0.42 },
      { x0: X6 - 0.42, x1: X6 + 0.42, z0: ROW_Z[0] - 0.42, z1: ROW_Z[2] + 0.42 },
      { x0: X5 - 0.42, x1: X5 + 0.42, z0: ROW_Z[3] - 0.42, z1: ROW_Z[4] + 0.42 },
    ].map((b) => rectOutline(b.x0, b.x1, b.z0, b.z1, 0.15, 0.35)),
    []
  );

  useLayoutEffect(() => {
    const trunks = trunkRef.current;
    const blobs = blobRef.current;
    const dots = dotRef.current;
    const soils = soilRef.current;
    const golds = goldRef.current;
    const purples = purpleRef.current;
    const hedge = hedgeRef.current;
    if (!trunks || !blobs || !dots || !soils || !golds || !purples || !hedge) return;

    const dummy = new THREE.Object3D();
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);

    let bi = 0;
    let di = 0;
    let gi = 0;
    let pi = 0;

    TREES.forEach((t, ti) => {
      const h = sinwolHeight(t.x, t.z);
      const look = FORM_LOOK[t.form];
      const sc = 0.94 + rand(ti, 2) * 0.12;
      const yaw = rand(ti, 1) * Math.PI * 2;

      // ── 줄기
      dummy.position.set(t.x, h, t.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(look.trunkW * sc, look.trunkH * sc, look.trunkW * sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(ti, dummy.matrix);
      c.set(t.trunk).offsetHSL(0, 0, (rand(ti, 3) - 0.5) * 0.07);
      trunks.setColorAt(ti, c);

      // ── 밑동 흙 자리
      dummy.position.set(t.x, h + 0.13, t.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      const soilR = t.age === 1 ? 0.24 : 0.34;
      dummy.scale.set(soilR, soilR, 1);
      dummy.updateMatrix();
      soils.setMatrixAt(ti, dummy.matrix);
      c.set("#67482b").offsetHSL(0, 0, (rand(ti, 4) - 0.5) * 0.05);
      soils.setColorAt(ti, c);

      // ── 금테 = 3년생 / 서양자두 보라 테두리
      if (t.goldRing) {
        dummy.position.set(t.x, h + 0.14, t.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        golds.setMatrixAt(gi, dummy.matrix);
        c.set("#f4c53f");
        golds.setColorAt(gi, c);
        gi += 1;
      }
      if (t.purpleRing) {
        dummy.position.set(t.x, h + 0.145, t.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        purples.setMatrixAt(pi, dummy.matrix);
        c.set("#b07ae8");
        purples.setColorAt(pi, c);
        pi += 1;
      }

      // ── 수관 (3년생은 큰 수관 + 곁가지 2개, 1년생은 작은 수관 1개)
      const mainY = h + look.mainY * sc;
      dummy.position.set(t.x, mainY, t.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(look.mainR * sc, look.mainRY * sc, look.mainR * sc);
      dummy.updateMatrix();
      blobs.setMatrixAt(bi, dummy.matrix);
      c.set(t.canopy).offsetHSL(0, 0, (rand(ti, 5) - 0.5) * 0.05);
      blobs.setColorAt(bi, c);
      bi += 1;

      if (look.sides === 2) {
        for (let s = 0; s < 2; s++) {
          const a = yaw + (s === 0 ? 0 : Math.PI * 0.82) + (rand(ti * 3 + s, 6) - 0.5) * 0.7;
          const off = look.sideOff * sc * (0.85 + rand(ti * 5 + s, 7) * 0.35);
          dummy.position.set(t.x + Math.cos(a) * off, h + look.sideY * sc + (rand(ti * 7 + s, 8) - 0.5) * 0.08, t.z + Math.sin(a) * off);
          dummy.rotation.set(rand(ti * 11 + s, 9) * 0.4, yaw + s, rand(ti * 13 + s, 10) * 0.4);
          dummy.scale.set(look.sideR * sc * 1.05, look.sideRY * sc, look.sideR * sc);
          dummy.updateMatrix();
          blobs.setMatrixAt(bi, dummy.matrix);
          c.set(t.canopyAlt).offsetHSL(0, 0, (rand(ti * 17 + s, 11) - 0.5) * 0.06);
          blobs.setColorAt(bi, c);
          bi += 1;
        }
      }

      // ── 꽃·열매 점 (서양자두는 보라빛, 품종마다 색이 다르다)
      const dotR = t.age === 1 ? 0.045 : 0.06;
      for (let j = 0; j < t.dotCount; j++) {
        const a = rand(ti * 31 + j, 12) * Math.PI * 2;
        const dy = (rand(ti * 37 + j, 13) - 0.5) * 1.35;
        const ringK = Math.sqrt(Math.max(0.05, 1 - Math.min(0.92, dy * dy)));
        const rr = look.mainR * sc * ringK * 1.02;
        const y = mainY + dy * look.mainRY * sc;
        dummy.position.set(t.x + Math.cos(a) * rr, y, t.z + Math.sin(a) * rr);
        dummy.rotation.set(rand(ti * 41 + j, 14) * 3, rand(ti * 43 + j, 15) * 3, 0);
        const ds = dotR * (0.8 + rand(ti * 47 + j, 16) * 0.5);
        dummy.scale.set(ds, ds, ds);
        dummy.updateMatrix();
        dots.setMatrixAt(di, dummy.matrix);
        c.set(t.accent).offsetHSL(0, 0, (rand(ti * 53 + j, 17) - 0.5) * 0.08);
        dots.setColorAt(di, c);
        di += 1;
      }
    });

    trunks.instanceMatrix.needsUpdate = true;
    blobs.instanceMatrix.needsUpdate = true;
    dots.instanceMatrix.needsUpdate = true;
    soils.instanceMatrix.needsUpdate = true;
    golds.instanceMatrix.needsUpdate = true;
    purples.instanceMatrix.needsUpdate = true;
    if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true;
    if (blobs.instanceColor) blobs.instanceColor.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    if (soils.instanceColor) soils.instanceColor.needsUpdate = true;
    if (golds.instanceColor) golds.instanceColor.needsUpdate = true;
    if (purples.instanceColor) purples.instanceColor.needsUpdate = true;

    // ── 쥐똥나무 생울타리 120주
    const greens = ["#357a33", "#3f8a3a", "#4c9844"];
    hedges.forEach(([x, z], i) => {
      const rx = 0.17 + rand(i, 25) * 0.06;
      const ry = 0.24 + rand(i, 26) * 0.1;
      dummy.position.set(x + (rand(i, 22) - 0.5) * 0.06, sinwolHeight(x, z) + ry * 0.72, z + (rand(i, 23) - 0.5) * 0.06);
      dummy.quaternion.setFromAxisAngle(up, rand(i, 24) * Math.PI * 2);
      dummy.scale.set(rx, ry, rx * (0.9 + rand(i, 28) * 0.2));
      dummy.updateMatrix();
      hedge.setMatrixAt(i, dummy.matrix);
      c.set(greens[i % 3]).offsetHSL(0, 0, (rand(i, 27) - 0.5) * 0.07);
      hedge.setColorAt(i, c);
    });
    hedge.instanceMatrix.needsUpdate = true;
    if (hedge.instanceColor) hedge.instanceColor.needsUpdate = true;
  }, [hedges]);

  const { north, south } = SINWOL_PLANNED_ZONES;

  return (
    <group name="sinwol-orchard-2026-12-20">
      {/* ── 자두 40주 (동양 24 · 서양 8 · 동쪽 띠 8) */}
      <instancedMesh ref={trunkRef} args={[geo.trunk, undefined, counts.trees]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.92} />
      </instancedMesh>

      <instancedMesh ref={blobRef} args={[geo.blob, undefined, counts.blobs]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.88} flatShading />
      </instancedMesh>

      <instancedMesh ref={dotRef} args={[geo.dot, undefined, counts.dots]}>
        <meshStandardMaterial color="#ffffff" roughness={0.55} emissive="#1c1c1c" emissiveIntensity={0.25} flatShading />
      </instancedMesh>

      <instancedMesh ref={soilRef} args={[geo.soil, undefined, counts.trees]} receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.97} />
      </instancedMesh>

      {/* 금테 = 3년생 (추3 3 · 왕3 3 · 서3 8 · 포포 3) */}
      <instancedMesh ref={goldRef} args={[geo.gold, undefined, counts.gold]}>
        <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>

      {/* 서양자두 서3 보라 테두리 */}
      <instancedMesh ref={purpleRef} args={[geo.purple, undefined, counts.purple]}>
        <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>

      {/* 서양자두 5·6열 그룹 점선 (기준도 보라 점선 박스) */}
      {westBoxes.map((pts, i) => (
        <Line
          key={`west-box-${i}`}
          points={pts}
          color="#b884f2"
          lineWidth={1.6}
          dashed
          dashSize={0.22}
          gapSize={0.16}
          transparent
          opacity={0.9}
        />
      ))}

      {/* ── 밭 테두리 쥐똥나무 생울타리 120주 (12/19 식재) */}
      <instancedMesh ref={hedgeRef} args={[geo.shrub, undefined, counts.hedge]} castShadow receiveShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.9} flatShading />
      </instancedMesh>

      {/* ── 경사지 예정 구역 (2027년 3월 식재 예정) */}
      <PlantingZone
        zone={north}
        title="방아(배초향) 군락"
        sub="2027년 3월 식재 예정"
        sign={{ x: -6.8, z: -4.6, rotY: 0.62 }}
      />
      <PlantingZone
        zone={south}
        title="맥문동 꽃길"
        sub="2027년 3월 식재 예정"
        sign={{ x: 0.9, z: 9.35, rotY: 0.78 }}
      />
    </group>
  );
}
