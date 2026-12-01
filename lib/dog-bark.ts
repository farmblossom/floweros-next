"use client";

/**
 * 강아지 짖는 소리 — 외부 mp3 없이 Web Audio 로 합성한다.
 * 사용자가 강아지를 클릭한 이벤트 안에서 호출해야 브라우저가 소리를 허락한다.
 * 오디오를 못 쓰는 환경(무음 모드·미지원)에서는 조용히 아무 일도 하지 않는다.
 */

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx || ctx.state === "closed") ctx = new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** "멍!" 한 번 — 톤(성대) + 노이즈(숨) 합성 */
function woof(ac: AudioContext, at: number, base: number, loud = 1) {
  const dur = 0.13;

  // 성대: 살짝 높게 시작해 빠르게 떨어지는 톱니파 → 밴드패스로 개 목소리 느낌
  const osc = ac.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(base * 2.05, at);
  osc.frequency.exponentialRampToValueAtTime(base, at + 0.045);
  osc.frequency.exponentialRampToValueAtTime(base * 0.6, at + dur);

  const formant = ac.createBiquadFilter();
  formant.type = "bandpass";
  formant.frequency.setValueAtTime(1050, at);
  formant.Q.value = 1.5;

  const toneGain = ac.createGain();
  toneGain.gain.setValueAtTime(0.0001, at);
  toneGain.gain.exponentialRampToValueAtTime(0.2 * loud, at + 0.012);
  toneGain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

  osc.connect(formant).connect(toneGain).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.03);

  // 숨결: 짧은 노이즈 버스트
  const len = Math.max(1, Math.floor(ac.sampleRate * 0.08));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);

  const noise = ac.createBufferSource();
  noise.buffer = buffer;

  const noiseFilter = ac.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.setValueAtTime(1500, at);
  noiseFilter.Q.value = 0.9;

  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.075 * loud, at);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);

  noise.connect(noiseFilter).connect(noiseGain).connect(ac.destination);
  noise.start(at);
}

/** "멍! 멍!" 두 번 — 이오·이륙이를 클릭했을 때 */
export function playDogBark() {
  const ac = audioContext();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + 0.01;
    woof(ac, t0, 320, 1);
    woof(ac, t0 + 0.17, 280, 0.82);
  } catch {
    /* 소리는 실패해도 화면은 그대로 */
  }
}
