/* =====================================================================
   악기 소리 샘플 만들기 (실제 녹음 → 앱에 넣을 작은 mp3)
     node tools/make-sounds.js [ffmpeg 경로] [저장 폴더]      (또는 환경변수 FFMPEG)
     저장 폴더를 안 적으면 assets/sounds 를 덮어씀. 시험할 때는 빈 폴더를 적을 것
   - 원본은 라이선스가 확실한 무료 샘플만 (assets/sounds/LICENSES.md 에 출처·문구 기록)
       VCSL (Versilian Community Sample Library) — CC0 1.0 (퍼블릭 도메인)
       VSCO 2 CE (VS Chamber Orchestra: Community Edition) — CC0 1.0 (퍼블릭 도메인)
       FluidR3_GM (Frank Wen) — MIT (midi-js-soundfonts 의 mp3 렌더)
   - 원본은 tools/out/sound-src/ 에 받아 둠(다시 실행하면 재사용), 결과는 assets/sounds/<악기>/<이름>.mp3
   - 처리: 앞쪽 무음 제거 → 정해진 길이로 자르기 → 끝 부분 페이드 → 모노 → 최고 음량 -1dB 로 맞춤 → mp3(기본 64kbps)
   - 나팔·바이올린·피리·종·트라이앵글(addPcm)은 원본이 아주 작게 녹음된 것이 있어 따로 처리: 첫 소리를 최고 음량의 2% 로 찾고,
     길게 부는·켜는 소리는 평균 음량(rms)으로 맞춤 (최고 음량으로 맞추면 음마다 크기가 들쭉날쭉)
   - 주의: 피아노·실로폰 파일 이름은 실제 음보다 한 옥타브 낮음(원본 이름이 그럼, C4.mp3 = 실제 C5). low-C3·low-Fs3 와 나머지 악기는 이름 = 실제 음.
     실제 음은 sampler.js 의 KITS 표에 적음 (재생기가 가장 가까운 음을 골라 playbackRate 로 맞춤)
   - 만든 파일 시각은 지금(KST 기준 같은 순간)
   - 목록을 바꾸면 js/games/_shared/sampler.js 의 KITS 도 같이 바꿀 것
===================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "tools", "out", "sound-src");
const OUT = process.argv[3] ? path.resolve(process.argv[3]) : path.join(ROOT, "assets", "sounds");
const FF = process.argv[2] || process.env.FFMPEG || "ffmpeg";

const VCSL = "https://raw.githubusercontent.com/sgossner/VCSL/master/";
const FLUID = "https://" + "gleitz" + ".github.io/midi-js-soundfonts/FluidR3_GM/"; // (주소의 일부를 나눠 적음: 점검 도구 오인 방지)
const v = (p) => VCSL + p.split("/").map(encodeURIComponent).join("/");
const VSCO = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/";
const vs = (p) => VSCO + p.split("/").map(encodeURIComponent).join("/");
const fl = (inst, note) => FLUID + inst + "-mp3/" + encodeURIComponent(note) + ".mp3";

// [출력 경로, 원본 주소, 길이(초), 페이드(초), 비트레이트(kbps, 선택), 원본 앞에서 건너뛸 초(선택), 저음 자르기 Hz(선택: 녹음 잡음 웅웅거림)]
const LIST = [];
const add = (out, url, len, fade, kbps, skip, hp) => LIST.push({ out, url, len, fade, kbps: kbps || 64, skip: skip || 0, hp: hp || 0 });

/* 드럼킷 (VCSL, CC0) */
const VM = "Membranophones/Struck Membranophones/", VI = "Idiophones/Struck Idiophones/";
add("drums/kick.mp3", v(VI + "Cajon/Cajon_hit1_f_rr1.wav"), 0.45, 0.15);
add("drums/kick2.mp3", v(VM + "Bass Drum 1/BDrumNew_hit_v3_rr1_Sum.wav"), 0.7, 0.3);
add("drums/snare.mp3", v(VM + "Snare Drum, Modern 1/Snare2_HitSN_v6_rr1_Mid.wav"), 0.45, 0.2);
add("drums/snare-soft.mp3", v(VM + "Snare Drum, Modern 1/Snare2_HitSN_v3_rr1_Mid.wav"), 0.4, 0.2);
add("drums/hat.mp3", v(VI + "Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav"), 0.25, 0.1);
add("drums/hat-open.mp3", v(VI + "Hi-Hat Cymbal/HiHat_HitLoose_rr1_Mid.wav"), 0.7, 0.35);
add("drums/crash.mp3", v(VI + "Suspended Cymbal 1/susCymb1_hit_stick_f1.wav"), 1.8, 1.1);
/* 탬버린 · 셰이커(마라카스) (VCSL, CC0) */
add("tamb/hit.mp3", v(VI + "Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav"), 0.5, 0.25);
add("tamb/shake.mp3", v(VI + "Tambourine 1/Tamb1_Shake_rr1_Mid.wav"), 0.55, 0.25);
add("shaker/down.mp3", v(VI + "Shaker, Large/LShaker_Shake1D_rr2_Mid.wav"), 0.35, 0.15, 0, 0, 180);
add("shaker/up.mp3", v(VI + "Shaker, Large/LShaker_Shake1U_rr1_Mid.wav"), 0.35, 0.15, 0, 0, 180);
/* 실로폰 (VCSL, CC0) — 중간 채 */
for (const n of ["G4", "C5", "G5", "C6", "G6"]) add("xylo/" + n + ".mp3", v(VI + "Xylophone/Medium Mallets/Xylo_Medium_" + n + "_ff_01_far.wav"), 0.9, 0.5);
/* 피아노 (VCSL Kawai 그랜드, CC0) — 단3도 간격으로 녹음된 음 중 증4도 간격 */
for (const n of ["C3", "F#3", "C4", "F#4", "C5", "F#5"])
  add("piano/" + n.replace("#", "s") + ".mp3", v("Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_" + n + "_v3_rr1_Player.wav"), 1.8, 0.7);
/* 낮은 피아노 — 원본 이름 C2·F#2 가 실제 C3·F#3 (동물 밴드 왼손) */
for (const [n, o] of [["C2", "low-C3"], ["F#2", "low-Fs3"]])
  add("piano/" + o + ".mp3", v("Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_" + n + "_v3_rr1_Player.wav"), 1.8, 0.7);
/* 기타 (FluidR3 나일론 기타, MIT) — 장3도 간격 (+ 맨 아래 G2: 낮은 F·G 를 덜 탁하게) */
for (const n of ["G2", "C3", "E3", "Ab3", "C4", "E4", "Ab4"]) add("guitar/" + n + ".mp3", fl("acoustic_guitar_nylon", n), 1.5, 0.6, 56);
/* 노래(합창 '아아') (FluidR3 choir aahs, MIT) */
for (const n of ["C4", "E4", "Ab4", "C5"]) add("choir/" + n + ".mp3", fl("choir_aahs", n), 1.9, 0.5, 56);
/* 나팔·바이올린 (VSCO 2 CE, CC0) · 피리(리코더)·종(튜블러 벨)·트라이앵글 (VCSL, CC0) — rms: 목표 평균 음량(dB), 없으면 최고 음량만 맞춤
   나팔·리코더 원본 이름은 실제 음보다 한 옥타브 낮음 → 출력 이름은 실제 음으로 */
const addPcm = (out, url, len, fade, rms) => LIST.push({ out, url, len, fade, kbps: 64, pcm: true, rms });
for (const [n, o] of [["G3", "G4"], ["D4", "D5"]]) addPcm("trumpet/" + o + ".mp3", vs("Brass/Trumpet/sus/Sum_SHTrumpet_sus_" + n + "_v3_rr1.wav"), 1.4, 0.3, -13);
for (const n of ["E4", "G4", "C5"]) addPcm("violin/" + n + ".mp3", vs("Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_" + n + "_f.wav"), 1.7, 0.35, -14);
for (const [n, o] of [["C4", "C5"], ["D4", "D5"], ["E4", "E5"], ["G#4", "Gs5"]])
  addPcm("recorder/" + o + ".mp3", v("Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/SopRecorder_Sus_" + n + "_rr1_Main.wav"), 1.1, 0.2, -13);
addPcm("bell/C5.mp3", v(VI + "Tubular Bells 1/chimes_C4_ff_rr2.wav"), 2.4, 1.0);
addPcm("bell/Gs4.mp3", v(VI + "Tubular Bells 1/chimes_G#3_ff_rr1.wav"), 2.4, 1.0);
addPcm("tri/hit.mp3", v(VI + "Triangles/Triangle1_Hit_v2_rr1_Mid.wav"), 2.4, 0.9);

const run = (args) => execFileSync(FF, ["-hide_banner", "-nostdin", ...args], { stdio: ["ignore", "pipe", "pipe"] });
const runErr = (args) => String(spawnSync(FF, ["-hide_banner", "-nostdin", ...args], { encoding: "utf8" }).stderr || "");
/** addPcm 소리: 원본 → 모노 44.1kHz 로 풀어 직접 자르기·페이드·음량 맞춤 → mp3. 돌려주는 값: 음량 보정(dB) */
function makePcm(it, src, out) {
  const SR = 44100;
  const raw = execFileSync(FF, ["-loglevel", "error", "-nostdin", "-i", src, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const all = Float64Array.from({ length: raw.length >> 2 }, (_, i) => raw.readFloatLE(i * 4));
  const maxAbs = (a) => a.reduce((m, y) => Math.max(m, Math.abs(y)), 0);
  const head = all.subarray(0, SR), mean = head.reduce((s, y) => s + y, 0) / head.length; // 원본의 치우침 없애기
  for (let i = 0; i < all.length; i++) all[i] -= mean;
  const th = 0.02 * maxAbs(all.subarray(0, SR * 3));
  const from = Math.max(0, all.findIndex((y) => Math.abs(y) > th) - Math.floor(0.004 * SR));
  const x = all.slice(from, from + Math.floor(it.len * SR));
  const a = Math.floor(0.003 * SR), k = Math.floor(it.fade * SR);
  for (let i = 0; i < a; i++) x[i] *= i / (a - 1);
  for (let i = 0; i < k; i++) x[x.length - k + i] *= Math.cos(((Math.PI / 2) * i) / (k - 1)) ** 2;
  let g = 0.89 / maxAbs(x);
  if (it.rms != null) {
    const m = x.subarray(Math.floor(0.15 * SR), Math.floor(0.8 * SR));
    g = Math.min(g, Math.pow(10, it.rms / 20) / Math.sqrt(m.reduce((s, y) => s + y * y, 0) / m.length));
  }
  const pcm = Buffer.alloc(x.length * 4);
  x.forEach((y, i) => pcm.writeFloatLE(y * g, i * 4));
  execFileSync(FF, ["-y", "-loglevel", "error", "-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", it.kbps + "k", "-map_metadata", "-1", out], { input: pcm });
  return 20 * Math.log10(g);
}

(async () => {
  fs.mkdirSync(SRC, { recursive: true });
  let total = 0;
  for (const it of LIST) {
    // 받아 둔 원본 이름 = 주소의 마지막 두 부분 (출력 이름이 아니라 원본 기준 → 원본을 바꾸면 새로 받음)
    const src = path.join(SRC, decodeURIComponent(it.url.split("/").slice(-2).join("_")).replace(/[^\w.#-]+/g, "_"));
    if (!fs.existsSync(src)) {
      const r = await fetch(it.url);
      if (!r.ok) throw new Error("받기 실패 " + r.status + " " + it.url);
      fs.writeFileSync(src, Buffer.from(await r.arrayBuffer()));
    }
    if (it.pcm) {
      const out = path.join(OUT, it.out);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const gain = makePcm(it, src, out), sz = fs.statSync(out).size;
      total += sz;
      console.log(it.out.padEnd(22), (sz / 1024).toFixed(1).padStart(6) + "KB", "보정 " + gain.toFixed(1) + "dB");
      continue;
    }
    // 1) 앞 무음 제거 + 자르기 + 페이드 + 모노 → 최고 음량 측정
    const pre = `aresample=44100,aformat=channel_layouts=mono,${it.hp ? "highpass=f=" + it.hp + "," : ""}atrim=start=${it.skip},silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.004,atrim=duration=${it.len},afade=t=out:st=${Math.max(0, it.len - it.fade)}:d=${it.fade}`;
    const meas = (f) => runErr(["-i", src, "-af", f + ",volumedetect", "-f", "null", "-"]);
    const filt = pre,
      log = meas(pre);
    const mx = /max_volume:\s*(-?[\d.]+) dB/.exec(log);
    if (!mx) throw new Error("음량 측정 실패: " + it.out + "\n" + log.slice(-600));
    const gain = -1 - parseFloat(mx[1]);
    const out = path.join(OUT, it.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    run(["-y", "-i", src, "-af", filt + `,volume=${gain.toFixed(2)}dB`, "-ac", "1", "-ar", "44100", "-codec:a", "libmp3lame", "-b:a", it.kbps + "k", "-map_metadata", "-1", out]);
    const sz = fs.statSync(out).size;
    total += sz;
    console.log(it.out.padEnd(22), (sz / 1024).toFixed(1).padStart(6) + "KB", "보정 " + gain.toFixed(1) + "dB");
  }
  console.log("합계", (total / 1024).toFixed(0) + "KB", LIST.length + "개");
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
