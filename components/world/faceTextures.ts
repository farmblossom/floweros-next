"use client";
import * as THREE from "three";

export type FaceStyle = "potato" | "dangoma" | "kkuloma" | "jjongoma" | "fm";

const cache = new Map<FaceStyle, THREE.CanvasTexture>();

/**
 * 원본 일러스트의 얼굴(큰 눈 + 흰 하이라이트 + 홍조 + 입)을
 * 캔버스에 그려 투명 텍스처로 만든다. 3D 얼굴 앞에 얹어 원본 느낌을 살린다.
 */
export function getFaceTexture(style: FaceStyle): THREE.CanvasTexture {
  const cached = cache.get(style);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const empty = new THREE.CanvasTexture(canvas);
    cache.set(style, empty);
    return empty;
  }

  ctx.clearRect(0, 0, size, size);

  if (style === "fm") {
    drawFmFace(ctx, size);
    const fm = new THREE.CanvasTexture(canvas);
    fm.colorSpace = THREE.SRGBColorSpace;
    fm.anisotropy = 4;
    fm.needsUpdate = true;
    cache.set(style, fm);
    return fm;
  }

  const ink = "#2b2118";
  const eyeY = 206;
  const gap = style === "potato" ? 102 : 92;
  // 퍼뜨기·쑤담이는 정면에서 또렷한 동그란 눈 (가로·세로 반지름 동일)
  const round = style === "potato";
  const eyeRx = round ? 41 : 32;
  const eyeRy = round ? 41 : 40;

  // 눈 — 큰 검은 타원 + 흰 하이라이트
  [-1, 1].forEach((dir) => {
    const cx = 256 + dir * gap;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(cx, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.ellipse(cx + eyeRx * 0.32, eyeY - eyeRy * 0.36, eyeRx * 0.3, eyeRy * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // 볼터치
  ctx.fillStyle = style === "dangoma" ? "rgba(226,142,150,0.55)" : "rgba(244,166,166,0.5)";
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.ellipse(256 + dir * (gap + 62), 268, 40, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 입
  ctx.strokeStyle = ink;
  ctx.lineCap = "round";
  if (style === "kkuloma" || style === "jjongoma") {
    // 벌린 웃는 입 + 분홍 혀
    ctx.fillStyle = "#4a2a20";
    ctx.beginPath();
    ctx.ellipse(256, 300, 44, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f19a9a";
    ctx.beginPath();
    ctx.ellipse(256, 316, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(216, 288);
    ctx.quadraticCurveTo(256, 326, 296, 288);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  cache.set(style, texture);
  return texture;
}

/**
 * FM 쩡이 얼굴 — 원본 일러스트(public/assets/brand/fm-jeong-i.jpg)의 인상.
 * 부드러운 일자 눈썹 · 초롱한 눈(흰 하이라이트) · 자연스러운 코와 볼터치 · 치아가 보이는 환한 미소.
 * 캔버스 한 장을 머리 곡면(FaceDecal)에 그대로 감싸 붙이므로, 좌우 대칭을 정확히 맞춘다.
 */
function drawFmFace(ctx: CanvasRenderingContext2D, size: number) {
  const cx = size / 2;
  const gap = 112; // 눈 중심 간격
  const eyeY = 228;
  const brow = "#6d4a33";
  const ink = "#2c1d15";

  // 눈썹 — 부드럽게 살짝 올라간 일자 눈썹
  ctx.strokeStyle = brow;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(cx + dir * (gap + 44), 182);
    ctx.quadraticCurveTo(cx + dir * gap, 170, cx + dir * (gap - 40), 180);
    ctx.stroke();
  });

  // 볼터치 (눈 아래 — 먼저 깔고 눈을 얹는다)
  ctx.fillStyle = "rgba(240,150,140,0.34)";
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.ellipse(cx + dir * 152, 280, 38, 21, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 코 — 콧등 그림자와 콧방울만 아주 옅게
  ctx.strokeStyle = "rgba(201,138,107,0.55)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, 252);
  ctx.quadraticCurveTo(cx + 3, 270, cx - 12, 274);
  ctx.stroke();
  ctx.fillStyle = "rgba(201,138,107,0.4)";
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.ellipse(cx + dir * 15, 278, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 눈 — 흰자 + 갈색 홍채 + 흰 하이라이트
  [-1, 1].forEach((dir) => {
    const ex = cx + dir * gap;
    ctx.fillStyle = "#fdfaf5";
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 40, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    const iris = ctx.createRadialGradient(ex - 6, eyeY - 8, 2, ex, eyeY, 26);
    iris.addColorStop(0, "#7b5232");
    iris.addColorStop(0.65, "#4d2f1b");
    iris.addColorStop(1, "#33200f");
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 2, 24, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1b110b";
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 3, 11, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.ellipse(ex - 9, eyeY - 8, 8.5, 9.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.beginPath();
    ctx.arc(ex + 10, eyeY + 12, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // 눈두덩 라인 — 눈매를 또렷하게
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 40, 30, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    // 속눈썹 끝
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ex + dir * 39, eyeY - 9);
    ctx.lineTo(ex + dir * 48, eyeY - 17);
    ctx.stroke();
  });

  // 입 — 치아가 보이는 환한 미소
  const mouth = new Path2D();
  mouth.moveTo(cx - 70, 300);
  mouth.quadraticCurveTo(cx, 316, cx + 70, 300);
  mouth.quadraticCurveTo(cx + 58, 362, cx, 366);
  mouth.quadraticCurveTo(cx - 58, 362, cx - 70, 300);
  mouth.closePath();

  ctx.save();
  ctx.fillStyle = "#6a2b2b";
  ctx.fill(mouth);
  ctx.clip(mouth);
  // 윗니
  ctx.fillStyle = "#fffdf7";
  ctx.beginPath();
  ctx.ellipse(cx, 308, 66, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // 아래 잇몸·혀
  ctx.fillStyle = "#d08480";
  ctx.beginPath();
  ctx.ellipse(cx, 358, 34, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 입술 테두리
  ctx.strokeStyle = "#b4534c";
  ctx.lineWidth = 6;
  ctx.stroke(mouth);
}
