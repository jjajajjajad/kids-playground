/* =====================================================================
   홈 화면에 보이는 놀이 순서 (카테고리 안에서 이 순서대로)
   여기에 없는 놀이는 각 카테고리 맨 뒤에 붙는다.
===================================================================== */
"use strict";
(function (KP) {
  KP.ORDER_HINT = [
    // 신나는 놀이: 누르면 바로 반응 → 움직이는 것 잡기 → 색·신호·규칙
    "firework", "balloon", "bubble", "egg", "peekaboo", "roulette", "hospital", "candle", "bath", "handwash", "brush", "potty", "mole", "fish", "fruit", "rocket", "race", "croc", "colorpop", "light", "rps",
    // 만들기
    "zoo", "blocks", "domino", "marbles", "caketower", "sand", "snow", "zoopaint", "paintlab", "decal", "draw", "wipe", "paintbook", "face", "robot", "icecream", "pizza", "burger", "grow",
    // 음악 (진짜 피아노는 실제 피아노가 있어야 해서 맨 뒤)
    "piano", "xylo", "drum", "band", "musicbox", "inst", "simon", "realpiano",
    // 똑똑 놀이: 보고·듣고 고르기 (색·모양·소리 → 기억·마음)
    "storybook", "color", "shape", "animals", "listen", "feed", "floatsink", "size", "mix", "odd", "shadow", "seasons", "memory", "missing", "emotion", "candy",
    // 공부 놀이: 숫자·글자 익히기 → 쓰기 공책은 뒤에
    "numbers", "count", "dots", "train", "more", "add", "hangul", "hmerge", "abc", "n100", "nwrite", "hwrite", "myname", "awrite",
    // 도전 놀이 (이름을 넣으면 "동훈이 도전"): 끌어 놓기·길 따라가기 → 기호·순서·추론
    "sorter", "jigsaw", "sort", "spatial", "dress", "trace", "maze", "connect", "dotdot", "pattern", "sequence", "colororder",
  ];
  /* 탭 안 칸 나누기 (2026-11-28 차장 요청: 공부 탭에 숫자·한글·영어가 섞여 헷갈림)
     탭 id → [{id, name(화면·음성), txt(제목 동그라미 글자), color(칸 제목 띠 색), games}] — 목록에 없는 놀이는 맨 끝 '그 밖에' 칸 */
  KP.SUBS = {
    study: [
      { id: "num", name: "숫자", txt: "123", color: "#ffd36b", games: ["numbers", "count", "dots", "train", "more", "add", "n100", "nwrite"] },
      { id: "han", name: "한글", txt: "가", color: "#ffb0c8", games: ["hangul", "hmerge", "hwrite", "myname"] },
      { id: "eng", name: "영어", txt: "ABC", color: "#a9d8ff", games: ["abc", "awrite"] },
    ],
  };
  /* 단계 내리기 기준: 한 판에 이만큼 틀리면 '힘들었던 판' (기본 2, ui.js win). 한 판에 여러 번 답하는 놀이는 조금 넉넉하게.
     놀이 파일에 hardMiss 를 적으면 그쪽이 우선 */
  const HARD_MISS = { dots: 4, rocket: 4, light: 4, connect: 3, sequence: 3, sort: 3, sorter: 3, train: 3, icecream: 3, candy: 3, feed: 3, seasons: 3, dress: 3, hospital: 3, bath: 3, brush: 3, handwash: 3 };
  KP.sortGames = function () {
    for (const id in HARD_MISS) if (KP.GAMES[id] && KP.GAMES[id].hardMiss == null) KP.GAMES[id].hardMiss = HARD_MISS[id];
    const idx = (id) => {
      const i = KP.ORDER_HINT.indexOf(id);
      return i < 0 ? 9999 : i;
    };
    KP.ORDER.sort((a, b) => idx(a) - idx(b));
  };
})(window.KP);
