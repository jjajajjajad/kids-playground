// 캐릭터 목소리 만들기: 자연 음성을 빠르게(=높게) 돌려 wav 로 (동화책 설탕 벌레 등, 2026-12-06 차장이 "C 높은 목소리" 선택)
// node tools/voice-pitch.js 입력.mp3 assets/voice/출력.wav 1.35   (rate 여러 개 "1.3,1.42,1.55" 면 겹쳐 합창)
// 출력 파일 이름은 영문·숫자만(build.js 검사). 그 뒤 tools/voice-clips.tsv 에 "문장<TAB>pitch1.35-from-<job><TAB>assets/voice/출력.wav"
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const [inp, out, rs] = process.argv.slice(2);
  const rates = String(rs || "")
    .split(",")
    .map(Number);
  if (
    !inp ||
    !out ||
    !rates.length ||
    !rates.every((r) => Number.isFinite(r) && r > 0)
  ) {
    console.error(
      "쓰는 법: node tools/voice-pitch.js 입력.mp3 출력.wav 1.35  (배속은 0보다 큰 수, 여러 개면 쉼표)",
    );
    process.exit(1);
  }
  const b64 = fs.readFileSync(inp).toString("base64");
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    const wav = await p.evaluate(
      async ({ b64, rates }) => {
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
        const tmp = new OfflineAudioContext(1, 1, 44100);
        const buf = await tmp.decodeAudioData(bin);
        const len = Math.ceil(
          (Math.max(...rates.map((r, i) => i * 0.035 + buf.duration / r)) +
            0.1) *
            44100,
        );
        const ctx = new OfflineAudioContext(1, len, 44100);
        rates.forEach((r, i) => {
          const s = ctx.createBufferSource();
          s.buffer = buf;
          s.playbackRate.value = r;
          const g = ctx.createGain();
          g.gain.value = 1 / Math.sqrt(rates.length);
          s.connect(g).connect(ctx.destination);
          s.start(i * 0.035);
        });
        const res = await ctx.startRendering();
        const d = res.getChannelData(0);
        const ab = new ArrayBuffer(44 + d.length * 2),
          v = new DataView(ab);
        const w = (o, s) =>
          [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
        w(0, "RIFF");
        v.setUint32(4, 36 + d.length * 2, true);
        w(8, "WAVEfmt ");
        v.setUint32(16, 16, true);
        v.setUint16(20, 1, true);
        v.setUint16(22, 1, true);
        v.setUint32(24, 44100, true);
        v.setUint32(28, 88200, true);
        v.setUint16(32, 2, true);
        v.setUint16(34, 16, true);
        w(36, "data");
        v.setUint32(40, d.length * 2, true);
        for (let i = 0; i < d.length; i++)
          v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
        let s = "";
        const u = new Uint8Array(ab);
        for (let i = 0; i < u.length; i += 8192)
          s += String.fromCharCode(...u.subarray(i, i + 8192));
        return btoa(s);
      },
      { b64, rates },
    );
    fs.writeFileSync(out, Buffer.from(wav, "base64"));
    console.log(out, fs.statSync(out).size);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
