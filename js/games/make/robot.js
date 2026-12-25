/* 변신 로봇 — 아이가 만들자고 한 놀이 (2026-11-14)
   친구 일곱: 하송(h, 비행기 — 아이가 전에 만든 캐릭터) · 삐뽀(p, 경찰차) · 소방이(f, 소방차) · 두두(c, 헬리콥터)
              쿵쿵이(d, 공룡) · 어흥이(l, 사자) · 깡총이(r, 토끼) — 동물 친구는 '로봇 ↔ 동물 모습'으로 변신(-veh = 동물 모습)
   그림은 힉스필드로 뽑아 assets/robot/*.webp 에 둠 (원본·만드는 법: tools/out/robot/hf, 굽기: hf/bake.js)
     <친구>-robot · -veh(탈것 모습) · -eat · -brush · -hello · -t-<도구> : 낱장
     <친구>-tf-veh(로봇→탈것 6칸) · <친구>-dance(춤 6칸) · h-tf-car/rocket/boat + h-car/rocket/boat(하송만 네 가지로 변신) : 3×2 시트는 칸을 차례로 넘겨 움직임
     bg-* : 배경
   ① 친구 고르기 → 도구 둘 고르기(9가지) (저장: robot:me)
   ② 시키기(집): 아침·치카·춤·인사·도구 둘·출발 단추를 누르면 로봇이 그대로 함. 곰돌이가 시킨 것을 차례로 누르면 성공
      1단계: 하나 / 2단계: 둘 / 3단계: 셋 ("아침 먹고! 치카하고! 슝 날아가요!" — 아이 주문)
      딴 단추를 눌러도 로봇은 그대로 하고 벌은 없음(두 번 넘게 딴 것을 누르면 열쇠 별만 없음)
   판이 돌아가며 나옴: 시키기 → 도구로 도와주기 → 시키기 → 출동 (2026-12-24)
   ③ 출동: 일이 생기면 알맞은 친구를 골라 보냄 — 길 잃은 오리(경찰차)·불(소방차)·나무 위 고양이(헬리콥터)·하늘 별(비행기)
      ·길 막은 바위(공룡)·당근 뽑기(토끼)·늦잠 자는 마을 깨우기(사자)
      1단계: "경찰차 친구, 출동!" 들은 친구 고르기(보기 3) / 2단계: 일을 보고 고르기(보기 4)
      3단계: 달나라·바다도 나옴 → 하송이 무엇으로 변신할지(비행기·로켓·배·자동차) 고르기
      고르는 단추는 얼굴이 아니라 탈것 모습(얼굴만 크게 자르면 날개·사다리·프로펠러가 안 보여 짐작할 수 없었음)
      틀리면 그 단추는 흐려지고 까닭을 말해 줌 → 두 번째부터는 알맞은 단추가 둥실거림
   ④ 도구로 도와주기: 내 로봇 친구가 도구 하나를 골라 써서 도와줌(우는 아기 → 풍선, 잠든 곰 → 시계 …) */
"use strict";
KP.game({
  id: "robot",
  icon: "🤖",
  name: "변신 로봇",
  cat: "make",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("robot", `
      .rb-wrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;width:100%}
      .rb-scene{position:relative;flex:1;min-height:0;border-radius:28px;overflow:hidden;box-shadow:0 0 0 5px #fff,0 8px 0 5px rgba(47,58,102,.14);background:#cfeeff;margin:5px}
      .rb-bg{position:absolute;inset:0;opacity:0;transition:opacity .45s;pointer-events:none;background-size:cover;background-repeat:no-repeat}
      .rb-bg.on{opacity:1}
      .rb-goal{position:absolute;left:0;top:0;white-space:nowrap;font-size:clamp(56px,15vmin,116px);margin:-.55em 0 0 -.5em;pointer-events:none;transition:opacity .3s,transform .5s;z-index:1}
      .rb-goal::before{content:"";position:absolute;left:50%;top:50%;width:1.8em;height:1.8em;margin:-.9em 0 0 -.9em;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.9),rgba(255,255,255,0) 68%);z-index:-1}
      .rb-goal>*{display:block;animation:rbGoal 1.2s ease-in-out infinite alternate}
      .rb-goal.got{opacity:0}
      .rb-goal.ride,.rb-goal.front{z-index:3} /* 태우거나 손에 든 것·다 된 그림은 로봇 앞에 */
      .rb-goal .rb-prop{width:1.7em;height:1.7em;object-fit:contain}
      .rb-fix[hidden],.rb-goal[hidden],.rb-bot[hidden]{display:none}
      @keyframes rbGoal{to{transform:translateY(-8%) scale(1.08)}}
      .rb-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4}
      .rb-flash.on{animation:rbFlash .5s}
      @keyframes rbFlash{15%{opacity:.95}100%{opacity:0}}
      .rb-scene.shake{animation:rbShake .3s}
      @keyframes rbShake{25%{transform:translateY(5px)}50%{transform:translateY(-3px)}75%{transform:translateY(3px)}}
      /* 로봇: 왼쪽 위(0,0)에서 px 로 옮김(가운데 기준). 이동은 transition */
      .rb-bot{position:absolute;left:0;top:0;width:var(--bs);height:var(--bs);margin:calc(var(--bs) / -2) 0 0 calc(var(--bs) / -2);transition:transform 1.7s cubic-bezier(.45,.05,.3,1);--bs:300px;touch-action:manipulation;cursor:pointer;z-index:2}
      .rb-bot.snap{transition:none}
      .rb-bob{width:100%;height:100%;animation:rbIdle 2.4s ease-in-out infinite alternate;transform-origin:50% 100%}
      @keyframes rbIdle{to{transform:translateY(-2.5%) scale(1.01,.99)}}
      .rb-bot.hop .rb-bob{animation:rbHop .5s}
      @keyframes rbHop{30%{transform:translateY(-12%) scale(.96,1.05)}60%{transform:translateY(0) scale(1.06,.94)}}
      .rb-bot.no .rb-bob{animation:rbNo .5s}
      @keyframes rbNo{20%,60%{transform:translateX(-5%) rotate(-5deg)}40%,80%{transform:translateX(5%) rotate(5deg)}}
      .rb-bot.chomp .rb-bob{animation:rbChomp .32s 4}
      @keyframes rbChomp{50%{transform:translateY(2.5%) scale(1.03,.96)}}
      .rb-bot.wob .rb-bob{animation:rbWob .3s ease-in-out 5 alternate}
      @keyframes rbWob{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
      .rb-bot.hover .rb-bob{animation:rbHover 1.5s ease-in-out}
      @keyframes rbHover{35%,65%{transform:translateY(-16%)}}
      .rb-bot.going .rb-bob{animation:rbGo .28s ease-in-out infinite alternate}
      @keyframes rbGo{from{transform:translateY(-1.5%) rotate(-1.5deg)}to{transform:translateY(1.5%) rotate(1.5deg)}}
      .rb-bot.in .rb-bob{animation:rbIn .45s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rbIn{from{transform:translateY(-60%) scale(.6);opacity:0}}
      .rb-pic{position:relative;width:100%;height:100%;background:center/contain no-repeat;pointer-events:none}
      /* 발밑 그림자: filter:drop-shadow 는 그림이 바뀔 때마다 다시 계산해 저가 기기에 무거워서(2026-11-14) 타원 하나로 바꿈. 날 때는 숨김 */
      .rb-sh{position:absolute;left:20%;right:20%;bottom:1.5%;height:8%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(20,30,70,.3),rgba(20,30,70,0) 70%);pointer-events:none;transition:opacity .25s}
      .rb-bot.going .rb-sh,.rb-bot.air .rb-sh,.rb-bot.hover .rb-sh{opacity:0}
      .rb-pic.pp{animation:rbPp .28s}
      @keyframes rbPp{0%{transform:scale(.9)}60%{transform:scale(1.05)}}
      /* 효과 그림(로봇 상자 안, % 자리) */
      .rb-fx{position:absolute;inset:0;pointer-events:none}
      .rb-f{position:absolute;font-size:calc(var(--bs) * .22);line-height:1;transform:translate(-50%,-50%);opacity:0}
      .rb-f.f-pop{animation:rbFpop var(--t,1.2s) forwards}
      @keyframes rbFpop{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}20%,75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(.3)}}
      .rb-f.f-rise{animation:rbFrise var(--t,1.6s) ease-in forwards}
      @keyframes rbFrise{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}35%{opacity:1;transform:translate(-50%,-50%) scale(1.2)}100%{opacity:0;transform:translate(-50%,-320%) scale(1.2)}}
      .rb-f.f-fly{animation:rbFfly var(--t,1s) ease-out forwards}
      @keyframes rbFfly{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(var(--s,1))}}
      .rb-f.f-in{animation:rbFin var(--t,.8s) ease-in forwards}
      @keyframes rbFin{0%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.2)}20%{opacity:1}100%{opacity:1;transform:translate(-50%,-50%) scale(.4)}}
      .rb-f.f-big{font-size:calc(var(--bs) * .5);animation:rbFpop var(--t,1.3s) forwards}
      /* 아래 단추 줄: 반짝 장난감 단추 */
      .rb-bar{display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap;flex:none;min-height:clamp(84px,14vmin,124px);padding:2px 0 6px}
      .rb-t{--k:#5aa9ff;--k2:#2f79cf;position:relative;font-size:clamp(40px,8.2vmin,68px);line-height:1;width:clamp(76px,14.5vmin,116px);height:clamp(76px,13.5vmin,108px);border-radius:26px;border:4px solid #fff;box-sizing:border-box;padding:0;display:flex;align-items:center;justify-content:center;
        background:radial-gradient(120% 90% at 50% 0%,rgba(255,255,255,.95) 0 38%,rgba(255,255,255,0) 60%),linear-gradient(var(--k),var(--k));box-shadow:0 7px 0 var(--k2),0 12px 14px rgba(20,30,70,.22)}
      .rb-t:active{transform:translateY(5px);box-shadow:0 2px 0 var(--k2),0 4px 6px rgba(20,30,70,.2)}
      .rb-t.k-eat{--k:#ffd166;--k2:#e0a92a}.rb-t.k-brush{--k:#ff9ec4;--k2:#e06a9b}.rb-t.k-dance{--k:#c4a5ff;--k2:#8e63e6}.rb-t.k-hello{--k:#8fe3a0;--k2:#49b565}
      .rb-t.k-tool{--k:#8fd0ff;--k2:#3f93d6}.rb-t.k-go{--k:#ff9d7a;--k2:#e3623a}.rb-t.k-pick{--k:#e9f1ff;--k2:#b9c8e6}
      .rb-t.right{--k:#b9f5b9;--k2:#5fc66a}
      .rb-t.sel{--k:#ffe680;--k2:#e0b62a}
      .rb-t svg{width:74%;height:74%}
      .rb-face{width:100%;height:100%;border-radius:20px;background:50% 14%/215% no-repeat}
      .rb-face.veh{background:center/94% no-repeat}
      .rb-t.off{opacity:.4}
      .rb-t.show{--k:#ffe680;--k2:#e0b62a;animation:rbShow .6s ease-in-out infinite alternate}
      @keyframes rbShow{to{transform:translateY(-7%) scale(1.06)}}
      .rb-bar[data-many] .rb-t{width:clamp(66px,10.5vmin,98px);height:clamp(66px,10.5vmin,98px);font-size:clamp(36px,6.4vmin,58px);border-radius:22px}
      .rb-bar[data-big] .rb-t{width:clamp(80px,19vmin,170px);height:clamp(80px,19vmin,170px);border-radius:30px}
      .rb-bar[data-big] .rb-t.k-tool{font-size:clamp(50px,12.5vmin,108px)}
      @media (max-width:560px){.rb-bar{gap:9px}}
      .rb-fix{position:absolute;left:10px;top:10px;width:68px;height:68px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px #fff,0 5px 0 4px rgba(47,58,102,.18);border:0;padding:0;z-index:3;overflow:visible}
      .rb-fix .rb-face{border-radius:50%}
      .rb-fix i{position:absolute;right:-6px;bottom:-6px;width:30px;height:30px;border-radius:50%;background:#ffd93d;font-size:19px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(47,58,102,.2)}
      .rb-step{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:8px;z-index:3;align-items:center;background:rgba(255,255,255,.55);border-radius:20px;padding:6px}
      .rb-step:empty{display:none}
      .rb-step b{width:48px;height:48px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;opacity:.7;box-shadow:0 3px 0 rgba(47,58,102,.12)}
      .rb-step b svg{width:80%;height:80%}
      .rb-step b.on{opacity:1;background:#d8ffd8;box-shadow:0 3px 0 #7fd67f}
      .rb-step b.now{opacity:1;outline:4px solid #ffd93d}
      @media (max-height:500px) and (min-aspect-ratio:1/1){.rb-wrap{flex-direction:row}.rb-bar{display:grid;grid-template-columns:repeat(2,auto);align-content:center;min-height:0;gap:8px;padding:0 4px}.rb-bar[data-many]{grid-template-columns:repeat(3,auto)}.rb-t,.rb-bar[data-many] .rb-t,.rb-bar[data-big] .rb-t,.rb-bar[data-big] .rb-t.k-tool{width:clamp(60px,17vh,80px);height:clamp(60px,17vh,80px);font-size:clamp(34px,10vh,50px);border-radius:20px}}
    `);
    const IMG = (ctx.IMG = (n) => (window.__RB && window.__RB[n]) || "assets/robot/" + n + ".webp");
    // 친구: [이름, 탈것 이름, 출발 단추 그림, 출발할 때 말, 날아가는지]
    ctx.CH = {
      h: { name: "하송", veh: "비행기", em: "✈️", go: "슝 날아가요!", need: "멀리 날아가는 친구가 필요해요!", fly: true },
      p: { name: "삐뽀", veh: "경찰차", em: "🚓", go: "부릉 출발해요!", need: "길을 잘 아는 친구가 필요해요!" },
      f: { name: "소방이", veh: "소방차", em: "🚒", go: "부릉 출발해요!", need: "물을 뿌리는 친구가 필요해요!" },
      c: { name: "두두", veh: "헬리콥터", em: "🚁", go: "슝 날아가요!", need: "하늘에 떠 있는 친구가 필요해요!", fly: true },
      d: { name: "쿵쿵이", veh: "공룡", em: "🦖", go: "쿵쿵 달려가요!", need: "힘이 센 친구가 필요해요!" },
      l: { name: "어흥이", veh: "사자", em: "🦁", go: "다다다 달려가요!", need: "목소리가 큰 친구가 필요해요!" },
      r: { name: "깡총이", veh: "토끼", em: "🐰", go: "깡충깡충 뛰어가요!", need: "깡충 뛰는 친구가 필요해요!" },
    };
    // 하송만 할 수 있는 변신: [단추 그림, 이름, 낱장, 시트]
    ctx.HMODE = { veh: ["✈️", "비행기", "h-veh", "h-tf-veh"], rocket: ["🚀", "로켓", "h-rocket", "h-tf-rocket"], boat: ["⛵", "배", "h-boat", "h-tf-boat"], car: ["🚗", "자동차", "h-car", "h-tf-car"] };
    // 도구: [단추 그림(null = 직접 그림), 이름, 시킬 때 말, 그림 파일 꼬리]
    ctx.TOOLS = [
      ["🔨", "망치", "망치로 쿵쿵!", "t-hammer"], ["🎈", "풍선", "풍선을 불어요!", "t-balloon"], ["⏰", "시계", "시계가 따르릉!", "t-clock"],
      ["🔫", "물총", "물총을 쏴요!", "t-water"], [null, "미사일", "미사일 발사!", "t-missile"], [null, "프로펠러", "프로펠러 빙글빙글!", "t-prop"],
      ["📷", "카메라", "사진을 찰칵!", "t-camera"], ["🛡️", "방패", "방패로 막아요!", "t-shield"], ["🧲", "자석", "자석으로 붙여요!", "t-magnet"],
    ];
    // 시키기: [단추 그림, 이어 말할 때, 끝에 말할 때]
    ctx.CMDS = { eat: ["🥣", "아침 먹고!", "아침 먹어요!"], brush: ["🪥", "치카하고!", "치카해요!"], dance: ["🎵", "춤추고!", "춤춰요!"], hello: ["👋", "인사하고!", "인사해요!"] };
    /* 배경: ax·ay = 그림을 화면에 맞출 때 기준(0~1, CSS background-position 과 같음), at = 로봇이 서는 자리
       자리: {x: 화면 가로 %} 또는 {ix: 그림 가로 비율} / {g: 그림 세로 비율(발 닿는 땅)} 또는 {iy: 그림 세로 비율(가운데)} 또는 {y: 화면 세로 %(가운데)} */
    ctx.GEO = {
      shop: { ax: 0.5, ay: 0.8, at: { x: 50, g: 0.74 } },
      home: { ax: 0.5, ay: 0.9, at: { x: 50, g: 0.86 } },
      road: { ax: 0.5, ay: 0.9, at: { x: 20, g: 0.84 } },
      sky: { ax: 0.5, ay: 0.5, at: { x: 20, g: 0.98 } },
      space: { ax: 0.5, ay: 0.8, at: { x: 20, g: 0.94 } },
      sea: { ax: 0, ay: 0.15, at: { ix: 0.085, g: 0.5 } },
      fire: { ax: 1, ay: 0.9, at: { x: 18, g: 0.84 } },
      mount: { ax: 1, ay: 0.3, at: { x: 18, g: 0.93 } },
      farm: { ax: 0.5, ay: 0.6, at: { x: 18, g: 0.64 } },
      dawn: { ax: 1, ay: 0.8, at: { x: 18, g: 0.82 } },
    };
    // 도와줄 것 그림: 이모지 → assets/robot 의 입체 그림 (파일이 없으면 이모지 그대로)
    ctx.PICS = { "😢": "x-baby-cry", "😄": "x-baby-happy", "🏚️": "x-house-broken", "🏡": "x-house-fixed", "🐻💤": "x-bear-sleep", "🐻": "x-bear-awake", "🐱": "x-cat" };
    // 태우거나 들고 오는 자리 (로봇 상자 안 %)
    ctx.CARRY = { p: [50, 8], c: [50, 92], r: [90, 48], veh: [50, 88], rocket: [92, 45], boat: [50, 10] };
    // 하송이 다른 모습을 골랐을 때 알려 줄 까닭
    ctx.NEED = { veh: "하늘 높이 가야 해요!", rocket: "우주까지 가야 해요!", boat: "바다 위로 가야 해요!", car: "길을 달려야 해요!" };
    /* 출동할 일: bg 배경, who 가야 할 친구, not 그 친구도 할 수 있을 법해서 보기에서 빼는 친구, mode(하송만) 무엇으로 변신, ask 무슨 일, q 물음(없으면 "누가 도와줄까요?"),
       prop 화면에 놓이는 것 [그림, 자리], goal 탈것이 가는 자리, how 어떻게 돕나(water 물 뿌리기·push 밀기·roar 어흥), then 다 되면 바뀌는 그림(없으면 사라짐), done 끝났을 때 말 */
    ctx.SITS = {
      duck: { bg: "road", who: "p", ask: "아기 오리가 길을 잃었어요!", prop: ["🐥", { x: 84, iy: 0.74 }], goal: { x: 66, g: 0.84 }, done: "삐뽀삐뽀! 오리를 집에 데려다줘요!" },
      dog: { bg: "dawn", who: "p", ask: "강아지가 길을 잃었어요!", prop: ["🐶", { x: 84, iy: 0.76 }], goal: { x: 64, g: 0.82 }, done: "삐뽀삐뽀! 강아지를 집에 데려다줘요!" },
      fire: { bg: "fire", who: "f", ask: "앗, 불이 났어요!", prop: ["🔥🔥", { ix: 0.86, iy: 0.2 }], goal: { x: 46, g: 0.84 }, how: "water", done: "쏴아! 불을 껐어요!" },
      field: { bg: "farm", who: "f", ask: "밭에 불이 났어요!", prop: ["🔥", { x: 80, iy: 0.56 }], goal: { x: 48, g: 0.64 }, how: "water", done: "쏴아! 불을 껐어요!" },
      flower: { bg: "mount", who: "f", not: ["r"], ask: "꽃이 목이 말라요!", prop: ["🥀", { x: 72, iy: 0.84 }], goal: { x: 42, g: 0.93 }, how: "water", then: "🌻", done: "쏴아! 꽃이 활짝 피었어요!" },
      cat: { bg: "mount", who: "c", not: ["h", "f"], ask: "고양이가 높은 나무에 올라갔어요!", prop: ["🐱", { ix: 0.86, iy: 0.17 }], goal: { ix: 0.74, iy: 0.26 }, done: "두두두! 고양이를 구했어요!" },
      sheep: { bg: "sky", who: "c", not: ["h"], ask: "아기 양이 구름 위에 있어요!", prop: ["🐑", { x: 80, y: 28 }], goal: { x: 62, y: 34 }, done: "두두두! 아기 양을 구했어요!" },
      rock: { bg: "road", who: "d", not: ["l"], ask: "큰 바위가 길을 막았어요!", prop: ["🪨", { x: 70, iy: 0.74 }], goal: { x: 50, g: 0.84 }, how: "push", done: "영차영차! 바위를 밀었어요!" },
      log: { bg: "dawn", who: "d", not: ["l"], ask: "큰 나무가 길을 막았어요!", prop: ["🪵", { x: 70, iy: 0.76 }], goal: { x: 50, g: 0.82 }, how: "push", done: "영차영차! 나무를 밀었어요!" },
      carrot: { bg: "farm", who: "r", ask: "당근을 뽑아야 해요!", prop: ["🥕", { x: 82, iy: 0.56 }], goal: { x: 62, g: 0.64 }, done: "깡충깡충! 당근을 뽑았어요!" },
      ball: { bg: "mount", who: "r", not: ["d", "l", "p"], ask: "공이 통통 튀어 가요!", prop: ["⚽", { x: 74, iy: 0.84 }], goal: { x: 58, g: 0.93 }, done: "깡충깡충! 공을 잡았어요!" },
      wake: { bg: "dawn", who: "l", not: ["p", "f", "d"], ask: "모두 늦잠을 자요!", q: "누가 깨워 줄까요?", prop: ["😴", { ix: 0.86, iy: 0.24 }], goal: { x: 42, g: 0.82 }, how: "roar", then: "😃", done: "어흥! 일어날 시간이에요!" },
      bird: { bg: "farm", who: "l", not: ["p", "f", "d"], ask: "새가 씨앗을 콕콕 먹어요!", prop: ["🐦", { x: 80, iy: 0.56 }], goal: { x: 46, g: 0.64 }, how: "roar", done: "어흥! 새가 집으로 날아갔어요!" },
      star: { bg: "sky", who: "h", not: ["c"], mode: "veh", ask: "하늘 높이 별이 떴어요!", q: "누가 가져올까요?", prop: ["⭐", { x: 80, y: 26 }], goal: { x: 72, y: 30 }, done: "슝! 별을 가져왔어요!" },
      kite: { bg: "sky", who: "h", not: ["c"], mode: "veh", ask: "연이 멀리 날아갔어요!", prop: ["🪁", { x: 82, y: 30 }], goal: { x: 72, y: 34 }, done: "슝! 연을 찾아왔어요!" },
      moon: { bg: "space", who: "h", mode: "rocket", ask: "달나라에 별이 떴어요!", prop: ["⭐", { x: 76, y: 26 }], goal: { x: 70, y: 30 }, done: "발사! 우주에서 별을 가져왔어요!" },
      alien: { bg: "space", who: "h", mode: "rocket", ask: "우주 친구가 달에서 기다려요!", prop: ["👽", { x: 82, iy: 0.84 }], goal: { x: 62, g: 0.94 }, then: "👽", done: "발사! 우주 친구를 만났어요!" },
      sea: { bg: "sea", who: "h", mode: "boat", ask: "바다 건너에 별이 있어요!", prop: ["⭐", { x: 82, g: 0.62 }], goal: { x: 72, g: 0.66 }, done: "둥실둥실! 별을 가져왔어요!" },
      whale: { bg: "sea", who: "h", mode: "boat", ask: "고래가 바다에서 기다려요!", prop: ["🐳", { x: 82, g: 0.66 }], goal: { x: 60, g: 0.7 }, then: "🐳", done: "둥실둥실! 고래를 만났어요!" },
      cake: { bg: "road", who: "h", mode: "car", ask: "친구가 생일 케이크를 기다려요!", prop: ["👦", { x: 84, iy: 0.66 }], goal: { x: 62, g: 0.84 }, then: "🥳🎂", done: "케이크를 가져다줬어요!" },
    };
    /* 도구로 도와줄 일: t 알맞은 도구(TOOLS 번호), not 그것으로도 될 법해서 보기에서 빼는 도구, how(water 물·fly 날아올라 가져오기·block 막기·pull 끌어오기·sky 불꽃놀이) */
    ctx.JOBS = {
      house: { bg: "road", t: 0, ask: "집이 망가졌어요!", prop: ["🏚️", { x: 74, iy: 0.7 }], then: "🏡", done: "집을 고쳤어요!" },
      baby: { bg: "home", t: 1, not: [2, 5, 6], ask: "아기가 울어요!", prop: ["😢", { x: 74, iy: 0.7 }], then: "😄", done: "아기가 활짝 웃어요!" },
      bear: { bg: "dawn", t: 2, not: [0, 3, 4], ask: "곰이 쿨쿨 자요!", prop: ["🐻💤", { x: 74, iy: 0.74 }], then: "🐻", done: "곰이 일어났어요!" },
      flower: { bg: "mount", t: 3, ask: "꽃이 목이 말라요!", prop: ["🥀", { x: 74, iy: 0.84 }], how: "water", then: "🌻", done: "쏴아! 꽃이 활짝 피었어요!" },
      field: { bg: "farm", t: 3, not: [7], ask: "밭에 불이 났어요!", prop: ["🔥", { x: 74, iy: 0.56 }], how: "water", done: "쏴아! 불을 껐어요!" },
      party: { bg: "dawn", t: 4, not: [1, 5], ask: "하늘에 불꽃을 만들어요!", prop: ["🎂", { x: 74, iy: 0.74 }], how: "sky", then: "🥳🎂", done: "하늘에 불꽃이 펑펑!" },
      kite: { bg: "mount", t: 5, not: [1, 4, 8], ask: "연이 나무에 걸렸어요!", prop: ["🪁", { ix: 0.86, iy: 0.17 }], how: "fly", done: "연을 찾아왔어요!" },
      cat: { bg: "mount", t: 5, not: [1, 4], ask: "고양이가 높은 나무에 올라갔어요!", prop: ["🐱", { ix: 0.86, iy: 0.17 }], how: "fly", done: "고양이를 구했어요!" },
      fly: { bg: "farm", t: 6, not: [5], ask: "나비 사진을 찍고 싶어요!", prop: ["🦋", { x: 74, iy: 0.5 }], then: "🖼️🦋", done: "멋진 사진을 찍었어요!" },
      rainbow: { bg: "sky", t: 6, not: [5], ask: "무지개 사진을 찍고 싶어요!", prop: ["🌈", { x: 72, y: 34 }], then: "🖼️🌈", done: "멋진 사진을 찍었어요!" },
      ball: { bg: "road", t: 7, not: [0, 8], ask: "공이 슝 날아와요!", prop: ["⚽", { x: 82, y: 34 }], how: "block", done: "공을 막았어요!" },
      snow: { bg: "dawn", t: 7, not: [0, 3], ask: "눈덩이가 슝 날아와요!", prop: ["❄️", { x: 82, y: 34 }], how: "block", done: "눈덩이를 막았어요!" },
      key: { bg: "road", t: 8, not: [5, 6], ask: "열쇠가 멀리 떨어졌어요!", prop: ["🔑", { x: 82, iy: 0.76 }], how: "pull", done: "열쇠를 찾았어요!" },
      bolt: { bg: "shop", t: 8, not: [0], ask: "나사가 바닥에 떨어졌어요!", prop: ["🔩🔩", { x: 80, iy: 0.74 }], how: "pull", done: "나사를 다 모았어요!" },
    };
    const w = (ctx.wrap = U.el("div", "rb-wrap"));
    const sc = (ctx.scene = U.el("div", "rb-scene"));
    ctx.bgs = {};
    Object.keys(ctx.GEO).forEach((k) => {
      const e = (ctx.bgs[k] = U.el("div", "rb-bg"));
      e.dataset.src = IMG("bg-" + k); // 처음 쓸 때 불러옴
      e.style.backgroundPosition = ctx.GEO[k].ax * 100 + "% " + ctx.GEO[k].ay * 100 + "%";
      sc.appendChild(e);
    });
    ctx.goal = U.el("div", "rb-goal");
    ctx.goal.hidden = true;
    ctx.bot = U.el("div", "rb-bot snap", '<div class="rb-sh"></div><div class="rb-bob"><div class="rb-pic"></div></div><div class="rb-fx"></div>');
    ctx.pic = ctx.bot.querySelector(".rb-pic");
    ctx.steps = U.el("div", "rb-step");
    ctx.fix = U.el("button", "rb-fix");
    ctx.fix.setAttribute("aria-label", "친구와 도구 다시 고르기");
    ctx.flash = U.el("div", "rb-flash");
    sc.append(ctx.goal, ctx.bot, ctx.steps, ctx.fix, ctx.flash);
    ctx.bar = U.el("div", "rb-bar");
    w.append(sc, ctx.bar);
    ctx.body.appendChild(w);
    ctx.loaded = {}; // 이름 → 불러오는 중/끝난 약속
    ctx.imgs = {}; // 이름 → Image (붙잡고 있어야 풀어 둔 그림이 유지됨)
    ctx.bad = {};
    ctx.seen = {}; // 이미 나온 임무 (다 나올 때까지 같은 임무가 다시 나오지 않게)
    ctx.recent = []; // 최근에 화면에 나온 친구 (그림을 붙잡아 둘 친구)
    const d = KP.store.get("robot:me", null);
    const ok = (v) => Number.isInteger(v) && v >= 0 && v < 9;
    ctx.me = d && typeof d === "object" && ctx.CH[d.c] && ok(d.t1) && ok(d.t2) && d.t1 !== d.t2 ? d : null;
    const self = this;
    ctx.fast(ctx.bot, () => !ctx.busy && self.poke(ctx));
    ctx.tap(ctx.fix, () => !ctx.busy && self.build(ctx));
    addEventListener("resize", () => ctx._active && ctx.spot && requestAnimationFrame(() => (self.place(ctx, ctx.spot, true), ctx.goalSpot && self.putGoal(ctx, ctx.goalSpot))));
  },

  /* ---------- 그림 ---------- */
  /** 그림 미리 불러오기 (움직일 때 깜빡이지 않게). 다 불러오면 resolve (실패해도 넘어감) */
  load(ctx, names) {
    return Promise.all(
      names.map(
        (n) =>
          ctx.loaded[n] ||
          (ctx.loaded[n] = new Promise((res) => {
            const im = (ctx.imgs[n] = new Image());
            // 받은 뒤 미리 풀어 둠(decode) — 큰 변신 시트를 처음 화면에 올릴 때 멈칫하지 않게
            im.onload = () => (im.decode ? im.decode().then(res, res) : res());
            im.onerror = () => ((ctx.bad[n] = 1), res()); // 그림이 없는 친구·임무는 빼고 보여 줌
            im.src = ctx.IMG(n);
          }))
      )
    );
  },
  /** 화면에 없는 친구의 그림 내려놓기 — 친구 한 명 그림이 풀면 약 33MB 라 일곱을 다 붙잡으면 저가 기기가 버거움(2026-11-14).
   *  최근 두 친구(keep)만 남기고, 얼굴 단추에 쓰는 -robot 낱장은 늘 남김 */
  drop(ctx, keep) {
    for (const n in ctx.imgs) {
      if (ctx.bad[n] || keep.includes(n.split("-")[0]) || /-robot$/.test(n)) continue;
      if (!ctx.imgs[n].complete) continue; // 받는 중인 그림은 건드리지 않음 (다음에 내려놓음)
      delete ctx.imgs[n];
      delete ctx.loaded[n];
    }
  },
  /** 아직 안 나온 임무 하나 뽑기 — 다 나왔으면 처음부터. key(k) 가 바로 앞과 같은 것(같은 친구·같은 도구)은 되도록 피함 */
  draw(ctx, box, pool, key) {
    const sv = ctx.seen[box] || (ctx.seen[box] = { did: [], last: null, lastKey: null });
    let left = pool.filter((k) => !sv.did.includes(k));
    if (!left.length) {
      sv.did = [];
      left = pool.length > 1 ? pool.filter((k) => k !== sv.last) : pool;
    }
    const other = left.filter((k) => key(k) !== sv.lastKey);
    const k = KP.u.pick(other.length ? other : left);
    sv.did.push(k);
    sv.last = k;
    sv.lastKey = key(k);
    return k;
  },
  /** 그 친구에게 필요한 그림 이름들 */
  names(ctx, c, all) {
    const a = [c + "-robot", c + "-veh", c + "-tf-veh"];
    if (all) a.push(c + "-eat", c + "-brush", c + "-hello", c + "-dance", ...(ctx.me ? [ctx.me.t1, ctx.me.t2].filter((t) => ctx.TOOLS[t]).map((t) => c + "-" + ctx.TOOLS[t][3]) : []));
    return a;
  },
  face(ctx, c) {
    return '<div class="rb-face" style="background-image:url(&quot;' + ctx.IMG(c + "-robot") + '&quot;)"></div>';
  },
  /** 탈것(동물) 모습 단추 그림 — 날개·사다리·프로펠러가 보여야 누가 갈지 짐작할 수 있음 */
  vehFace(ctx, name) {
    return '<div class="rb-face veh" style="background-image:url(&quot;' + ctx.IMG(name) + '&quot;)"></div>';
  },
  toolIcon(ctx, i) {
    const em = ctx.TOOLS[i][0];
    if (i === 4) return `<svg viewBox="-36 -36 72 72" aria-hidden="true"><g transform="rotate(45)"><path d="M-11 22v-34a11 16 0 0 1 22 0v34z" fill="#fff"/><path d="M-11 -12a11 18 0 0 1 22 0z" fill="#ff5d5d"/><path d="M-11 22l-10 8v-18zM11 22l10 8v-18z" fill="#ff5d5d"/><rect x="-11" y="2" width="22" height="7" fill="#2f79cf"/></g></svg>`;
    return em ? KP.E(em) : `<svg viewBox="-36 -36 72 72" aria-hidden="true"><ellipse rx="32" ry="8" fill="#f1b70f"/><ellipse rx="8" ry="32" fill="#f1b70f" opacity=".85"/><circle r="8" fill="#2f3a66"/></svg>`;
  },
  /** 낱장 그림으로 바꾸기 (톡) */
  show(ctx, name) {
    const p = ctx.pic;
    if (ctx.cur === name) return;
    ctx.cur = name;
    ctx.bot.classList.toggle("air", /^(h-veh|h-rocket|c-veh)$/.test(name)); // 나는 모습은 발밑 그림자 없음
    p.style.backgroundImage = 'url("' + ctx.IMG(name) + '")';
    p.style.backgroundSize = "contain";
    p.style.backgroundPosition = "center";
    KP.u.replay(p, "pp");
  },
  /** 3×2 시트의 i번째 칸(0~5) 보이기 */
  frame(ctx, sheet, i) {
    const p = ctx.pic;
    ctx.bot.classList.remove("air");
    ctx.cur = sheet + "#" + i;
    p.style.backgroundImage = 'url("' + ctx.IMG(sheet) + '")';
    p.style.backgroundSize = "300% 200%";
    p.style.backgroundPosition = (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%";
  },
  /** 변신: 시트를 차례로(back 이면 거꾸로) 넘기고 끝에 낱장 end 로. 철컥철컥 소리 */
  async morph(ctx, sheet, end, back) {
    const A = KP.audio;
    const tok = ctx.tok;
    await this.load(ctx, [sheet, end]);
    if (!ctx._active || tok !== ctx.tok) return; // 그림을 받는 사이 놀이를 나갔거나 판이 바뀜
    A.tone(back ? 620 : 260, { to: back ? 260 : 660, dur: 0.75, vol: 0.1, type: "triangle" });
    for (let k = 0; k < 6; k++) {
      this.frame(ctx, sheet, back ? 5 - k : k);
      A.sfx(k < 5 ? "snap" : "whoosh");
      await ctx.wait(k === 0 ? 160 : 125);
    }
    this.fx(ctx, "✨", 50, 50, "f-big", 600);
    this.show(ctx, end);
    return ctx.wait(260);
  },
  /* ---------- 말과 효과음이 겹치지 않게 (2026-11-15) ----------
     말하는 중에 단추를 누르면 말을 멈추고 동작 소리를, 정해진 차례에서는 말이 끝난 뒤에 소리 나는 동작을 함 */
  /** 말하기 — 끝나는 때를 기억해 둠 */
  talk(ctx, text) {
    const p = (ctx.talking = ctx.say(text));
    return p;
  },
  /** 하던 말 멈추기 (아이가 단추를 눌렀을 때) */
  quiet(ctx) {
    ctx.talking = null;
    KP.voice.stop();
  },
  /** 하던 말이 끝날 때까지 기다림 (최대 max ms). 음성 파일을 늦게 받아 말이 늦게 시작된 때를 대비해 실제로 조용해졌는지도 확인 */
  async hush(ctx, max) {
    if (!ctx.talking) return;
    const end = Date.now() + (max || 6000);
    await Promise.race([ctx.talking, ctx.wait(max || 6000)]);
    while (KP.voice.busy() && Date.now() < end) await ctx.wait(80);
  },
  /** 장면 바꾸기 */
  setScene(ctx, key) {
    ctx.scene.dataset.s = key;
    for (const k in ctx.bgs) {
      const e = ctx.bgs[k];
      if (k === key && e.dataset.src) {
        e.style.backgroundImage = 'url("' + e.dataset.src + '")';
        delete e.dataset.src;
      }
      e.classList.toggle("on", k === key);
    }
    // 지금 장면과 집(자주 돌아옴) 말고는 배경 그림을 내려놓음 — 사라지는 효과(0.45초)가 끝난 뒤에
    ctx.after(700, () => {
      const now = ctx.scene.dataset.s;
      for (const k in ctx.bgs) {
        const e = ctx.bgs[k];
        if (k === now || k === "home" || e.dataset.src) continue;
        e.dataset.src = ctx.IMG("bg-" + k);
        e.style.backgroundImage = "";
      }
    });
  },
  /** 자리 → 화면 px (로봇 가운데). 배경 그림(1280×853, cover)이 화면에 놓인 곳을 계산해 땅 높이를 맞춤 */
  xy(ctx, spot, prop) {
    const sc = ctx.scene,
      W = sc.clientWidth || 1,
      H = sc.clientHeight || 1,
      g = ctx.GEO[sc.dataset.s] || ctx.GEO.home,
      s = Math.max(W / 1280, H / 853),
      iw = 1280 * s,
      ih = 853 * s,
      ox = (W - iw) * g.ax,
      oy = (H - ih) * g.ay,
      bs = prop ? 0 : ctx.bot.offsetWidth || 200,
      half = prop ? Math.max(34, ctx.goal.offsetHeight * 0.55) : 0, // 놓인 그림이 화면 끝에서 잘리지 않게
      m = prop ? Math.max(half, ctx.goal.offsetWidth * 0.55) : bs * 0.36;
    let x = spot.ix != null ? ox + spot.ix * iw : (spot.x / 100) * W;
    x = Math.max(m, Math.min(W - m, x));
    let y = spot.g != null ? oy + spot.g * ih - bs * 0.44 : spot.iy != null ? oy + spot.iy * ih : (spot.y / 100) * H;
    if (spot.off) return [x, y]; // 화면 밖으로 나가는 자리는 그대로
    y = prop ? Math.max(half, Math.min(H - half, y)) : Math.max(bs * 0.5 + 4, Math.min(y, H - bs * 0.46)); // 머리·발이 화면 밖으로 나가지 않게
    return [x, y];
  },
  /** 로봇 크기: 화면 짧은 쪽의 52%, 장면 높이의 66% 를 넘지 않게 (가로로 넓은 화면에서 머리가 잘리지 않게) */
  size(ctx) {
    const H = ctx.scene.clientHeight || 400,
      bs = Math.round(Math.max(130, Math.min(400, Math.min(innerWidth, innerHeight) * 0.52, H * 0.66)));
    ctx.bot.style.setProperty("--bs", bs + "px");
  },
  place(ctx, spot, snap) {
    ctx.spot = spot;
    this.size(ctx);
    const [x, y] = this.xy(ctx, spot);
    ctx.bot.classList.toggle("snap", !!snap);
    ctx.bot.style.transform = "translate(" + x + "px," + y + "px)";
    if (snap) void ctx.bot.offsetWidth;
  },
  putGoal(ctx, spot) {
    ctx.goalSpot = spot;
    ctx.goal.style.margin = -ctx.goal.offsetHeight / 2 + "px 0 0 " + -ctx.goal.offsetWidth / 2 + "px"; // 그림이 둘이어도 가운데로
    const [x, y] = this.xy(ctx, spot, true);
    ctx.goal.style.transform = "translate(" + x + "px," + y + "px)";
  },
  poke(ctx) {
    // 로봇을 콕 누르면 삐리삐리 폴짝
    const A = KP.audio;
    KP.u.replay(ctx.bot, "hop");
    if (KP.voice.busy()) return; // 말하는 중에는 폴짝만
    [0, 90, 180].forEach((t, i) => ctx.after(t, () => A.note(["E5", "G5", "C6"][i], { inst: "bell", dur: 0.18, vol: 0.22 })));
  },
  /** 효과 그림 하나: 로봇 상자 안 (x%, y%) 에 cls 애니메이션으로 ms 동안 */
  fx(ctx, em, x, y, cls, ms, vars) {
    const box = ctx.bot.querySelector(".rb-fx");
    const e = KP.u.el("div", "rb-f " + cls, KP.E(em));
    e.style.left = x + "%";
    e.style.top = y + "%";
    e.style.setProperty("--t", ms / 1000 + "s");
    if (vars) for (const k in vars) e.style.setProperty(k, vars[k]);
    box.appendChild(e);
    ctx.after(ms + 60, () => e.remove());
  },
  /** 로봇에게 시키기: 동작을 보여 주고 끝나면 resolve. cmd = eat|brush|dance|hello|go|T1|T2|도구 번호(0~8) */
  async act(ctx, cmd, stay) {
    const A = KP.audio,
      U = KP.u,
      bot = ctx.bot,
      self = this,
      c = ctx.who,
      tok = ctx.tok; // 그림을 받는 사이 나갔다 다시 들어온 경우 옛 동작이 새 판의 로봇을 움직이지 않게
    const cls = (k, ms) => {
      bot.classList.add(k);
      ctx.after(ms, () => bot.classList.remove(k));
    };
    const back = () => self.show(ctx, c + "-robot");
    if (cmd === "eat") {
      self.show(ctx, c + "-eat");
      cls("chomp", 1300);
      [150, 470, 790, 1110].forEach((t) => ctx.after(t, () => A.sfx("pop")));
      await ctx.wait(1500);
      return back();
    }
    if (cmd === "brush") {
      self.show(ctx, c + "-brush");
      cls("chomp", 1300);
      [100, 400, 700, 1000].forEach((t) => ctx.after(t, () => A.sfx("rub")));
      ctx.after(1200, () => (self.fx(ctx, "✨", 50, 34, "f-pop", 500), A.sfx("sparkle")));
      await ctx.wait(1750);
      return back();
    }
    if (cmd === "dance") {
      // 춤 시트 6칸을 두 바퀴
      await self.load(ctx, [c + "-dance"]);
      if (!ctx._active || tok !== ctx.tok) return;
      A.melody([["C5", 1], ["E5", 1], ["G5", 1], ["E5", 1], ["A5", 1], ["G5", 1], ["E5", 1], ["C5", 1], ["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.2, inst: "marimba", vol: 0.3 });
      for (let k = 0; k < 12; k++) {
        self.frame(ctx, c + "-dance", k % 6);
        U.replay(ctx.pic, "pp");
        if (k % 3 === 0) self.fx(ctx, k % 2 ? "🎶" : "🎵", k % 2 ? 90 : 10, 16, "f-rise", 900);
        await ctx.wait(200);
      }
      return back();
    }
    if (cmd === "hello") {
      self.show(ctx, c + "-hello");
      cls("wob", 1500);
      ctx.after(380, () => KP.voice.say("안녕!"));
      [0, 160].forEach((t, i) => ctx.after(t, () => A.note(["G5", "C6"][i], { inst: "bell", dur: 0.2, vol: 0.2 })));
      await ctx.wait(1750);
      return back();
    }
    if (cmd === "go") {
      // 탈것으로 변신 → 화면 밖으로 출발 (stay 가 아니면 돌아와 로봇으로)
      const home = ctx.spot,
        fly = ctx.CH[c].fly;
      await self.morph(ctx, c + "-tf-veh", c + "-veh");
      if (!ctx._active || tok !== ctx.tok) return;
      bot.classList.add("going");
      A.tone(200, { to: fly ? 900 : 500, dur: 0.9, vol: 0.14, type: "triangle" });
      A.sfx("whoosh");
      self.place(ctx, fly ? { x: 120, y: -50, off: 1 } : { x: 150, g: ctx.GEO[ctx.scene.dataset.s].at.g, off: 1 });
      await ctx.wait(1600);
      if (stay) return;
      bot.classList.remove("going");
      self.place(ctx, home, true);
      U.replay(bot, "in");
      await ctx.wait(450);
      return self.morph(ctx, c + "-tf-veh", c + "-robot", true);
    }
    // 도구 (T1/T2)
    const t = typeof cmd === "number" ? cmd : cmd === "T1" ? ctx.me.t1 : ctx.me.t2,
      bs = bot.offsetWidth;
    await self.load(ctx, [c + "-" + ctx.TOOLS[t][3]]);
    if (!ctx._active || tok !== ctx.tok) return;
    self.show(ctx, c + "-" + ctx.TOOLS[t][3]);
    if (t === 0) {
      // 망치: 쿵쿵
      cls("chomp", 1000);
      [300, 640, 980].forEach((ms) => ctx.after(ms, () => (A.kick(), U.replay(ctx.scene, "shake"), self.fx(ctx, "💥", 78, 20, "f-pop", 320))));
    } else if (t === 1) {
      // 풍선: 두둥실
      cls("hover", 1500);
      A.tone(300, { to: 700, dur: 0.6, vol: 0.1, type: "sine" });
      ctx.after(650, () => A.sfx("boing"));
    } else if (t === 2) {
      // 시계: 똑딱똑딱 따르릉
      [0, 200, 400, 600].forEach((ms) => ctx.after(ms, () => A.sfx("tick")));
      ctx.after(780, () => cls("wob", 600));
      [800, 950, 1100].forEach((ms) => ctx.after(ms, () => A.note("E6", { inst: "bell", dur: 0.15, vol: 0.2 })));
    } else if (t === 3) {
      // 물총: 물방울 쭉쭉
      A.sfx("water");
      [0, 200, 400, 600].forEach((ms, i) => ctx.after(ms, () => self.fx(ctx, "💦", 92, 52, "f-fly", 700, { "--dx": bs * (0.35 + i * 0.1) + "px", "--dy": -bs * (0.02 + (i % 2) * 0.08) + "px" })));
      ctx.after(450, () => A.sfx("water"));
    } else if (t === 4) {
      // 미사일: 슝 날아가서 하늘에 불꽃놀이 (무서운 소리 없이 반짝)
      A.sfx("whoosh");
      ctx.after(760, () => {
        A.sfx("sparkle");
        A.note("C6", { inst: "bell", dur: 0.5, vol: 0.2 });
        self.fx(ctx, "🎆", 100, -24, "f-big", 900);
      });
    } else if (t === 5) {
      // 프로펠러: 둥실 떠오름
      cls("hover", 1500);
      A.sfx("whoosh");
      A.tone(180, { to: 420, dur: 1.2, vol: 0.08, type: "triangle" });
    } else if (t === 6) {
      // 카메라: 찰칵 번쩍
      ctx.after(420, () => {
        A.sfx("snap");
        U.replay(ctx.flash, "on");
      });
    } else if (t === 7) {
      // 방패: 짠!
      cls("hop", 500);
      A.sfx("sparkle");
      [0, 140, 280].forEach((ms, i) => ctx.after(ms, () => A.note(["C5", "G5", "C6"][i], { inst: "bell", dur: 0.25, vol: 0.2 })));
    } else {
      // 자석: 별이 착착 붙음
      [[-1.1, -0.5], [0.7, -0.9], [-0.4, -1.1]].forEach(([dx, dy], i) =>
        ctx.after(150 + i * 260, () => {
          self.fx(ctx, "⭐", 74, 22, "f-in", 600, { "--dx": dx * bs + "px", "--dy": dy * bs + "px" });
          ctx.after(560, () => A.sfx("pick"));
        })
      );
    }
    await ctx.wait(1600);
    return back();
  },
  /** 화면의 로봇을 그 친구로 */
  setWho(ctx, c) {
    ctx.who = c;
    ctx.recent = [c].concat(ctx.recent.filter((x) => x !== c)).slice(0, 2);
    this.drop(ctx, ctx.recent.concat(ctx.me ? [ctx.me.c] : []));
    ctx.cur = "";
    ctx.bot.hidden = false;
    // 동작하던 중에 나갔다 오면 정리 타이머가 지워져 남는 것들(움직임 표시·효과 그림)을 치움
    ctx.bot.classList.remove("going", "chomp", "hover", "wob", "hop", "no");
    ctx.bot.querySelector(".rb-fx").innerHTML = "";
    this.show(ctx, c + "-robot");
  },

  start(ctx) {
    ctx.round = 0;
    ctx.busy = false;
    ctx.last = null;
    ctx.lastSeq = "";
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    this.load(ctx, Object.keys(ctx.CH).map((c) => c + "-robot")).then(() => {
      if (tok !== ctx.tok) return;
      ctx.pals = Object.keys(ctx.CH).filter((c) => !ctx.bad[c + "-robot"]);
      if (!ctx.pals.length) ctx.pals = Object.keys(ctx.CH); // 그림을 하나도 못 받았어도 단추는 있어야 함
      if (ctx.me && ctx.pals.includes(ctx.me.c)) {
        this.setWho(ctx, ctx.me.c);
        this.next(ctx);
      } else this.build(ctx);
    });
  },

  /* ---------- ① 친구 고르기 → 도구 둘 고르기 ---------- */
  build(ctx) {
    const U = KP.u,
      self = this;
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    ctx.busy = false;
    ctx.hint(null);
    self.setScene(ctx, "shop");
    ctx.goal.hidden = true;
    ctx.goalSpot = null;
    ctx.fix.hidden = true;
    ctx.steps.innerHTML = "";
    self.setWho(ctx, (ctx.me && ctx.me.c) || "h");
    // 고르는 중인 것은 따로 둠 — 다 고른 뒤에만 ctx.me 로 (예전엔 도구를 고르기 전에 나갔다 오면 도구가 없어 오류로 멈췄음, 2026-12-24)
    const me = { c: "", t1: -1, t2: -1 };
    // 1) 누구랑 놀까요?
    ctx.say("누구랑 놀까요?");
    ctx.bar.innerHTML = "";
    ctx.bar.removeAttribute("data-big");
    ctx.bar.setAttribute("data-many", "");
    const fb = ctx.pals.map((c, i) => {
      const b = U.el("button", "item rb-t k-pick", self.face(ctx, c));
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", ctx.CH[c].name);
      ctx.tap(b, async () => {
        if (tok !== ctx.tok || ctx.busy) return;
        ctx.busy = true;
        ctx.hint(null);
        fb.forEach((x) => x.classList.toggle("sel", x === b));
        KP.audio.sfx("select");
        self.setWho(ctx, c);
        U.replay(ctx.bot, "in");
        me.c = c;
        self.talk(ctx, ctx.CH[c].veh + " 로봇! " + ctx.CH[c].name + "!");
        self.load(ctx, self.names(ctx, c, true).concat(ctx.TOOLS.map((t) => c + "-" + t[3])));
        await Promise.all([ctx.wait(1300), self.hush(ctx)]); // 이름을 다 말한 뒤에 다음 말
        if (tok !== ctx.tok) return;
        ctx.busy = false;
        tools();
      });
      ctx.bar.appendChild(b);
      return b;
    });
    self.place(ctx, ctx.GEO.shop.at, true); // 단추 줄이 놓인 뒤의 화면 크기로 자리 잡기
    ctx.hint(() => fb[0], "누구랑 놀까요?");
    // 2) 도구 둘
    const tools = () => {
      const picked = [];
      ctx.say("도구를 골라요!");
      ctx.bar.innerHTML = "";
      ctx.bar.setAttribute("data-many", "");
      const btns = ctx.TOOLS.map((t, i) => {
        const b = U.el("button", "item rb-t k-tool", self.toolIcon(ctx, i));
        b.style.setProperty("--i", i);
        b.setAttribute("aria-label", t[1]);
        ctx.tap(b, async () => {
          if (tok !== ctx.tok || ctx.busy || picked.includes(i)) return;
          ctx.busy = true;
          ctx.hint(null);
          picked.push(i);
          b.classList.add("sel");
          self.quiet(ctx);
          KP.audio.sfx("snap");
          self.talk(ctx, t[1] + "!");
          await self.hush(ctx, 2500); // 도구 이름을 말한 뒤에 써 봄
          if (tok !== ctx.tok) return;
          await self.act(ctx, i); // 고른 도구를 바로 써 봄
          if (tok !== ctx.tok) return;
          ctx.busy = false;
          if (picked.length < 2) {
            ctx.say("하나 더 골라요!");
            ctx.hint(() => btns.find((x, k) => !picked.includes(k)), "하나 더 골라요!");
          } else done(picked);
        });
        ctx.bar.appendChild(b);
        return b;
      });
      self.place(ctx, ctx.GEO.shop.at, true);
      ctx.hint(() => btns[0], "도구를 골라요!");
    };
    const done = async (picked) => {
      me.t1 = picked[0];
      me.t2 = picked[1];
      ctx.me = me;
      KP.store.set("robot:me", ctx.me);
      ctx.bar.innerHTML = "";
      ctx.bar.removeAttribute("data-many");
      self.place(ctx, ctx.GEO.shop.at, true);
      // 변신 쇼 (틀릴 수 없는 판 → 단계·열쇠 별 없음)
      ctx.busy = true;
      const c = ctx.me.c;
      self.talk(ctx, "짜잔! " + U.josa(ctx.CH[c].veh, "으로/로") + " 변신!");
      await self.hush(ctx);
      if (tok !== ctx.tok) return;
      await self.morph(ctx, c + "-tf-veh", c + "-veh");
      await ctx.wait(700);
      if (tok !== ctx.tok) return;
      await self.morph(ctx, c + "-tf-veh", c + "-robot", true);
      if (tok !== ctx.tok) return;
      const ok = await ctx.win({ noLevel: true, msg: "멋진 변신 로봇 친구!" });
      ctx.busy = false;
      if (ok && tok === ctx.tok) self.next(ctx);
    };
  },

  /* ---------- 판 고르기: 시키기 → 도구로 도와주기 → 시키기 → 출동 ---------- */
  next(ctx) {
    ctx.steps.innerHTML = "";
    ctx.bar.removeAttribute("data-big");
    ctx.fix.hidden = false;
    ctx.fix.innerHTML = this.face(ctx, ctx.me.c) + "<i>" + KP.E("🔧") + "</i>";
    ctx.goal.hidden = true;
    ctx.goalSpot = null;
    // 시키기 → 도구 → 시키기 → 출동 (시키기가 아이가 주문한 중심 판이라 절반은 시키기)
    if (ctx.round % 4 === 3) this.trip(ctx);
    else if (ctx.round % 4 === 1) this.job(ctx);
    else this.order(ctx);
  },

  /* ---------- ② 시키기 ---------- */
  order(ctx) {
    const U = KP.u,
      self = this,
      lv = ctx.level,
      d = ctx.me,
      ch = ctx.CH[d.c];
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    ctx.busy = false;
    self.setScene(ctx, "home");
    self.setWho(ctx, d.c);
    self.load(ctx, self.names(ctx, d.c, true));
    // 단추: 아침·치카·춤·인사 + 도구 둘 + 출발
    const keys = ["eat", "brush", "dance", "hello", "T1", "T2", "go"];
    const ti = (k) => (k === "T1" ? d.t1 : d.t2);
    const isT = (k) => k === "T1" || k === "T2";
    const icon = (k) => (isT(k) ? self.toolIcon(ctx, ti(k)) : KP.E(k === "go" ? ch.em : ctx.CMDS[k][0]));
    const word = (k, last) => (isT(k) ? ctx.TOOLS[ti(k)][2] : k === "go" ? ch.go : ctx.CMDS[k][last ? 2 : 1]);
    const label = (k) => (isT(k) ? ctx.TOOLS[ti(k)][1] : { eat: "아침", brush: "치카", dance: "춤", hello: "인사", go: "출발" }[k]);
    // 시킬 것: 단계 수만큼, '출발'은 맨 끝에만. 3단계 첫 판(과 가끔)은 아이 주문 '아침 먹고 치카하고 슝'
    let seq;
    const n = Math.min(lv, 3);
    for (let guard = 0; guard < 20; guard++) {
      if (lv >= 3 && (!ctx.did3 || U.rand(4) === 0)) seq = ["eat", "brush", "go"];
      else {
        seq = U.shuffle(keys.filter((k) => k !== "go")).slice(0, n);
        if (U.rand(3) === 0) seq[n - 1] = "go";
      }
      if (seq.join() !== ctx.lastSeq) break;
    }
    if (lv >= 3) ctx.did3 = true;
    ctx.lastSeq = seq.join();
    const q = "로봇아! " + seq.map((k, i) => word(k, i === seq.length - 1)).join(" ");
    ctx.say(q);
    // 2·3단계는 차례 그림을 위에 보여 줌 (세 가지를 귀로만 기억하기는 어려움)
    let idx = 0,
      wrong = 0;
    const chips = seq.length > 1 ? seq.map((k) => { const b = U.el("b", "", icon(k)); ctx.steps.appendChild(b); return b; }) : [];
    const mark = () => chips.forEach((c, i) => (c.classList.toggle("on", i < idx), c.classList.toggle("now", i === idx)));
    mark();
    ctx.bar.innerHTML = "";
    ctx.bar.setAttribute("data-many", "");
    const btns = {};
    keys.forEach((k, i) => {
      const b = (btns[k] = U.el("button", "item rb-t k-" + (isT(k) ? "tool" : k), icon(k)));
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", label(k));
      ctx.tap(b, async () => {
        if (ctx.busy || tok !== ctx.tok) return;
        KP.audio.unlock();
        ctx.busy = true;
        ctx.hint(null);
        self.quiet(ctx); // 곰돌이 말을 멈추고 로봇이 움직임
        const hit = k === seq[idx],
          fin = hit && idx === seq.length - 1;
        KP.audio.sfx(hit ? "good" : "tap");
        if (hit) {
          U.replay(b, "jump");
          idx++;
          mark();
        } else wrong++;
        await self.act(ctx, k, fin && k === "go"); // 딴 것을 눌러도 로봇은 시킨 대로 함
        if (tok !== ctx.tok) return;
        if (fin) {
          if (wrong >= 2) ctx.noStar(); // 이것저것 눌러 보다 맞힌 판은 열쇠 별만 없음
          ctx.score.add();
          ctx.round++;
          const big = ctx.round % 4 === 0;
          const ok = await ctx.win({ big, msg: big ? "{부름} 로봇 박사!" : U.pick(["말 잘 듣는 로봇!", "참 잘했어요!", "멋져요!"]) }); // 칭찬 돌려 쓰기(모두 녹음된 말)
          if (ok && tok === ctx.tok) self.next(ctx);
          return;
        }
        ctx.busy = false;
        if (!hit) ctx.say(q);
        setHint();
      });
      ctx.bar.appendChild(b);
    });
    self.place(ctx, ctx.GEO.home.at, true); // 단추 줄이 놓인 뒤의 화면 크기로 자리 잡기
    // 처음엔 곰돌이 말만 다시, 딴 것을 누른 뒤에는 눌러야 할 단추를 가리킴(그 판은 별 없음)
    const setHint = () => ctx.hint(() => (wrong ? btns[seq[idx]] : ctx.bot), q, { answer: wrong > 0 });
    setHint();
  },

  /** 도와줄 것 그림 바꾸기 (입체 그림이 있으면 그것으로) */
  goalPic(ctx, em) {
    const g = ctx.goal,
      n = ctx.PICS[em];
    ctx.goalEm = em;
    g.innerHTML = KP.E(em);
    if (n)
      this.load(ctx, [n]).then(() => {
        if (ctx.bad[n] || ctx.goalEm !== em || g.hidden) return;
        g.innerHTML = '<img class="rb-prop" src="' + ctx.IMG(n) + '" alt="" draggable="false">';
        if (ctx.goalSpot && !g.classList.contains("ride")) this.putGoal(ctx, ctx.goalSpot);
      });
  },
  /** 임무 차리기: 배경·도와줄 것(그림)을 놓음 */
  stage(ctx, st) {
    ctx.busy = false;
    this.setScene(ctx, st.bg);
    ctx.goalSpot = null;
    ctx.goal.hidden = false;
    ctx.goal.classList.remove("got", "ride", "front");
    this.goalPic(ctx, st.prop[0]);
    if (st.then && ctx.PICS[st.then]) this.load(ctx, [ctx.PICS[st.then]]);
  },
  /** 고르는 단추 줄. onPick(값, 단추) — 이미 틀린 단추(흐린 것)는 흔들리기만 함 */
  picks(ctx, st, list, cls, render, label, onPick) {
    const U = KP.u,
      tok = ctx.tok;
    ctx.bar.innerHTML = "";
    ctx.bar.removeAttribute("data-many");
    ctx.bar.toggleAttribute("data-big", cls !== "k-go");
    const btns = list.map((v, i) => {
      const b = U.el("button", "item rb-t " + cls, render(v));
      b.style.setProperty("--i", i);
      b.setAttribute("aria-label", label(v));
      ctx.tap(b, () => {
        if (ctx.busy || tok !== ctx.tok) return;
        if (b.classList.contains("off")) return U.replay(b, "wig");
        ctx.busy = true;
        this.quiet(ctx);
        onPick(v, b);
      });
      ctx.bar.appendChild(b);
      return b;
    });
    this.putGoal(ctx, st.prop[1]); // 단추 줄이 놓인 뒤의 화면 크기로
    return btns;
  },
  /** 틀렸을 때: 까닭(say)을 말하고 그 단추는 흐리게. 두 번째부터는 알맞은 단추(right)가 둥실거림 */
  wrong(ctx, b, right, say) {
    ctx.miss(b, say);
    b.classList.add("off");
    if (ctx.bar.querySelectorAll(".off").length >= 2) right.classList.add("show");
    ctx.hint(() => right, say, { answer: true });
  },
  /** 도와준 뒤: 그림이 바뀌거나(then) 사라지고 → 끝말 → 축하 → 다음 판 */
  async finish(ctx, st, fx, msg) {
    const tok = ctx.tok;
    if (st.then) {
      ctx.goal.classList.add("front");
      this.goalPic(ctx, st.then);
      this.putGoal(ctx, st.prop[1]);
    } else if (!ctx.goal.classList.contains("ride")) ctx.goal.classList.add("got");
    KP.audio.sfx("sparkle");
    this.fx(ctx, fx, 50, 10, "f-rise", 900);
    ctx.score.add();
    await ctx.wait(500);
    if (tok !== ctx.tok) return;
    this.talk(ctx, st.done); // 가는 소리·일하는 소리가 끝난 뒤에 말함
    await this.hush(ctx);
    if (tok !== ctx.tok) return;
    ctx.round++;
    const big = ctx.round % 4 === 0;
    const ok = await ctx.win({ big, msg: big ? "{부름} 출동 대장!" : U.pick([msg, msg, "참 잘했어요!", "최고예요!"]) }); // 칭찬 돌려 쓰기(모두 녹음된 말)
    if (ok && tok === ctx.tok) this.next(ctx);
  },
  /** 도와줄 그림을 로봇 상자 안 (px%, py%) 자리로 옮김 (끌어오기·막기) */
  goalToBot(ctx, px, py, ride) {
    if (ride) ctx.goal.classList.add("ride");
    const bs = ctx.bot.offsetWidth,
      [x, y] = this.xy(ctx, ctx.spot);
    ctx.goal.style.transform = "translate(" + (x + (px / 100 - 0.5) * bs) + "px," + (y + (py / 100 - 0.5) * bs) + "px)";
  },
  /** 물을 쏴아 — 도와줄 그림 쪽으로 (1.15초) */
  spray(ctx, st, px, py) {
    const bs = ctx.bot.offsetWidth,
      [x, y] = this.xy(ctx, ctx.spot),
      [gx, gy] = this.xy(ctx, st.prop[1], true),
      dx = gx - (x + (px / 100 - 0.5) * bs),
      dy = gy - (y + (py / 100 - 0.5) * bs);
    [0, 220, 440, 660, 880].forEach((t, i) => ctx.after(t, () => (KP.audio.sfx("water"), this.fx(ctx, "💦", px, py, "f-fly", 650, { "--dx": dx + ((i % 2) * 0.1 - 0.05) * bs + "px", "--dy": dy + ((i % 3) * 0.08 - 0.08) * bs + "px" }))));
    return ctx.wait(1150);
  },

  /* ---------- ③ 출동 ---------- */
  trip(ctx) {
    const U = KP.u,
      A = KP.audio,
      self = this,
      lv = ctx.level;
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    const far = (k) => /^(rocket|boat|car)$/.test(ctx.SITS[k].mode); // 하송이 특별한 모습으로 가야 하는 일은 3단계만
    const all = Object.keys(ctx.SITS).filter((k) => ctx.pals.includes(ctx.SITS[k].who) && (lv >= 3 || !far(k)));
    if (!all.length) return this.order(ctx); // 보낼 친구 그림이 하나도 없으면 시키기 판으로
    const key = self.draw(ctx, "trip", all, (k) => ctx.SITS[k].who),
      st = ctx.SITS[key],
      ch = ctx.CH[st.who];
    self.stage(ctx, st);
    ctx.bot.hidden = true; // 누가 갈지 고르면 나타남
    // 2) (3단계, 하송) 무엇으로 변신할까?
    const pickMode = (q2) => {
      ctx.busy = false;
      ctx.say(q2);
      // 답이 둘이 되지 않게: 하늘 일에는 로켓을, 바다 일에는 비행기를 보기에서 뺌 (로켓도 하늘 높이, 비행기도 바다 건너로 갈 수 있음)
      const skip = { veh: "rocket", boat: "veh" }[st.mode];
      const modes = U.shuffle(Object.keys(ctx.HMODE).filter((m) => m !== skip));
      const mb = self.picks(ctx, st, modes, "k-pick", (m) => self.vehFace(ctx, ctx.HMODE[m][2]), (m) => ctx.HMODE[m][1], async (m, b) => {
        ctx.hint(null);
        if (m !== st.mode) {
          await self.morph(ctx, ctx.HMODE[m][3], ctx.HMODE[m][2]);
          if (tok !== ctx.tok) return;
          U.replay(ctx.bot, "no");
          self.wrong(ctx, b, mb[modes.indexOf(st.mode)], ctx.HMODE[m][1] + "! 여기서는 못 가요! " + ctx.NEED[st.mode]);
          await ctx.wait(1000);
          for (let i = 0; i < 80 && KP.voice.busy(); i++) await ctx.wait(80); // 말이 끝난 뒤에 철컥철컥 돌아옴
          if (tok !== ctx.tok) return;
          await self.morph(ctx, ctx.HMODE[m][3], "h-robot", true);
          if (tok === ctx.tok) ctx.busy = false;
          return;
        }
        b.classList.add("right");
        go(m);
      });
      self.place(ctx, ctx.GEO[st.bg].at, true);
      ctx.hint(() => ctx.goal, q2);
    };
    // 3) 변신해서 출동 → 일 해결
    const go = async (mode) => {
      const c = st.who,
        sheet = c === "h" ? ctx.HMODE[mode][3] : c + "-tf-veh",
        veh = c === "h" ? ctx.HMODE[mode][2] : c + "-veh";
      await self.morph(ctx, sheet, veh);
      if (tok !== ctx.tok) return;
      ctx.bot.classList.add("going");
      if (c === "p" || c === "f") [0, 300, 600, 900].forEach((t, i) => ctx.after(t, () => A.note(i % 2 ? "A5" : "E5", { inst: "bell", dur: 0.22, vol: 0.18 }))); // 삐뽀삐뽀
      else if (ctx.CH[c].fly) A.tone(220, { to: 700, dur: 1.2, vol: 0.1, type: "triangle" });
      else [0, 280, 560, 840, 1120].forEach((t) => ctx.after(t, () => A.sfx(c === "d" ? "drop" : "boing"))); // 쿵쿵 · 깡충
      self.place(ctx, st.goal);
      await ctx.wait(1750);
      if (tok !== ctx.tok) return;
      ctx.bot.classList.remove("going");
      if (st.how === "water") await self.spray(ctx, st, 96, 30); // 물을 쏴아 → 불이 꺼짐·꽃이 핌
      else if (st.how === "push") {
        // 영차! 바위·나무가 옆으로 굴러감
        A.kick();
        U.replay(ctx.scene, "shake");
        const [gx, gy] = self.xy(ctx, st.prop[1], true);
        ctx.goal.style.transform = "translate(" + (gx + ctx.scene.clientWidth) + "px," + gy + "px) rotate(360deg)";
        await ctx.wait(650);
      } else if (st.how === "roar") {
        // 어흥! → 잠자던 얼굴이 활짝 · 새가 훨훨
        A.tone(170, { to: 110, dur: 0.6, vol: 0.16, type: "triangle" });
        U.replay(ctx.scene, "shake");
        self.fx(ctx, "💥", 100, 20, "f-pop", 500);
        await ctx.wait(650);
        if (tok !== ctx.tok) return;
        if (st.then) self.fx(ctx, "🌞", 50, -10, "f-pop", 900);
        else {
          const [gx] = self.xy(ctx, st.prop[1], true);
          ctx.goal.style.transform = "translate(" + (gx + 60) + "px,-140px)";
          A.sfx("whoosh");
          await ctx.wait(500);
        }
      }
      else if (!st.then) {
        // 구한 친구는 태우고, 찾은 것은 들고 옴
        A.sfx("pick");
        self.goalToBot(ctx, ...ctx.CARRY[c === "h" ? mode : c], true);
        await ctx.wait(550);
      }
      if (tok !== ctx.tok) return;
      self.finish(ctx, st, st.how ? "✨" : "💖", "출동 성공!");
    };
    // 1) 누가 갈까? — 1단계 3명, 2·3단계 4명
    if (far(key)) {
      // 로켓·배·자동차가 필요한 일: 비행기 모습만 보고는 짐작할 수 없으므로 하송이 먼저 나와서 무엇으로 변신할지만 물음
      self.setWho(ctx, "h");
      U.replay(ctx.bot, "in");
      return pickMode(st.ask + " 무엇으로 변신할까요?");
    }
    self.load(ctx, self.names(ctx, st.who));
    const q = lv === 1 ? ch.veh + " 친구! 출동!" : st.ask + " " + (st.q || "누가 도와줄까요?");
    ctx.say(q);
    const rest = ctx.pals.filter((c) => c !== st.who && !(st.not || []).includes(c));
    const who = U.shuffle([st.who, ...U.shuffle(rest).slice(0, lv === 1 ? 2 : 3)]);
    const fb = self.picks(ctx, st, who, "k-pick", (c) => self.vehFace(ctx, c + "-veh"), (c) => ctx.CH[c].name, async (c, b) => {
      ctx.hint(null);
      self.setWho(ctx, c);
      self.place(ctx, ctx.GEO[st.bg].at, true);
      U.replay(ctx.bot, "in");
      A.sfx("select");
      await ctx.wait(500);
      if (tok !== ctx.tok) return;
      if (c !== st.who) {
        // 다른 친구: 도리도리 하고 돌아감 (벌 없음)
        U.replay(ctx.bot, "no");
        self.wrong(ctx, b, fb[who.indexOf(st.who)], lv === 1 ? "다시 들어 봐요! " + q : ctx.CH[c].name + "! 지금은 못 도와줘요! " + ch.need);
        await ctx.wait(1000);
        if (tok !== ctx.tok) return;
        ctx.bot.hidden = true;
        ctx.busy = false;
        return;
      }
      b.classList.add("right");
      if (st.who === "h" && lv >= 3) return pickMode("무엇으로 변신할까요?");
      go(st.mode || "veh");
    });
    ctx.hint(() => ctx.goal, q);
  },

  /* ---------- ④ 도구로 도와주기: 내 로봇 친구가 도구 하나를 골라 씀 ---------- */
  job(ctx) {
    const U = KP.u,
      A = KP.audio,
      self = this,
      lv = ctx.level,
      c = ctx.me.c;
    const tok = (ctx.tok = (ctx.tok || 0) + 1);
    const st = ctx.JOBS[self.draw(ctx, "job", Object.keys(ctx.JOBS), (k) => ctx.JOBS[k].t)],
      tip = ctx.TOOLS[st.t][2], // "물총을 쏴요!"
      at = ctx.GEO[st.bg].at,
      from = { x: Math.min(at.x, 24), g: at.g }; // 도와줄 것과 겹치지 않게 왼쪽에서
    self.stage(ctx, st);
    self.setWho(ctx, c);
    // 보기: 1단계는 무엇을 쓸지 말해 주고 3개, 2단계 3개, 3단계 4개
    const list = U.shuffle([st.t, ...U.shuffle(ctx.TOOLS.map((t, i) => i).filter((i) => i !== st.t && !(st.not || []).includes(i))).slice(0, lv >= 3 ? 3 : 2)]);
    // 지난 임무에서 쓴 도구 그림은 내려놓고 이번 보기만 미리 풀어 둠 (한 장이 약 1.4MB)
    const want = list.concat([ctx.me.t1, ctx.me.t2]).map((i) => c + "-" + ctx.TOOLS[i][3]);
    for (const n in ctx.imgs) if (n.startsWith(c + "-t-") && !want.includes(n) && ctx.imgs[n].complete) delete ctx.imgs[n], delete ctx.loaded[n];
    self.load(ctx, [c + "-robot"].concat(want));
    const q = st.ask + " " + (lv === 1 ? tip : "무엇으로 도와줄까요?");
    ctx.say(q);
    const btns = self.picks(ctx, st, list, "k-tool", (i) => self.toolIcon(ctx, i), (i) => ctx.TOOLS[i][1], async (i, b) => {
      ctx.hint(null);
      A.sfx("snap");
      if (i !== st.t) {
        // 다른 도구: 그래도 한번 써 보고(재미) 도리도리
        await self.act(ctx, i);
        if (tok !== ctx.tok) return;
        U.replay(ctx.bot, "no");
        self.wrong(ctx, b, btns[list.indexOf(st.t)], "다른 도구가 필요해요! " + tip);
        await ctx.wait(600);
        if (tok === ctx.tok) ctx.busy = false;
        return;
      }
      b.classList.add("right");
      await self.load(ctx, [c + "-" + ctx.TOOLS[i][3]]);
      if (tok !== ctx.tok) return;
      // 도와줄 것 앞으로 다가가기 (막기·끌어오기는 제자리에서)
      if (st.how === "fly") {
        self.show(ctx, c + "-" + ctx.TOOLS[i][3]);
        ctx.bot.classList.add("going");
        A.tone(180, { to: 520, dur: 1.4, vol: 0.1, type: "triangle" });
        const p = st.prop[1];
        self.place(ctx, { ix: p.ix - 0.13, iy: p.iy + 0.1 });
        await ctx.wait(1750);
        if (tok !== ctx.tok) return;
        ctx.bot.classList.remove("going");
        A.sfx("pick");
        self.goalToBot(ctx, 88, 62, true);
        await ctx.wait(550);
      } else {
        if (!/block|pull/.test(st.how || "")) {
          ctx.bot.classList.add("going");
          const W = ctx.scene.clientWidth || 1,
            gx = self.xy(ctx, st.prop[1], true)[0],
            gap = ctx.bot.offsetWidth * (st.how === "water" ? 0.95 : 0.62);
          self.place(ctx, { x: Math.max(from.x, ((gx - gap) / W) * 100), g: at.g });
          await ctx.wait(1500);
          if (tok !== ctx.tok) return;
          ctx.bot.classList.remove("going");
        }
        if (st.how === "block") {
          ctx.after(150, () => self.goalToBot(ctx, 92, 55)); // 날아와서 → 통! 튕겨 나감
          ctx.after(680, () => {
            A.sfx("boing");
            self.fx(ctx, "💥", 88, 52, "f-pop", 320);
            const [gx] = self.xy(ctx, st.prop[1], true);
            ctx.goal.style.transform = "translate(" + (gx + 80) + "px,-160px) rotate(300deg)";
          });
        } else if (st.how === "pull") ctx.after(700, () => (A.sfx("whoosh"), self.goalToBot(ctx, 86, 16, true)));
        if (st.how === "water") ctx.after(150, () => self.spray(ctx, st, 92, 52));
        await self.act(ctx, i);
      }
      if (tok !== ctx.tok) return;
      self.finish(ctx, st, "✨", "출동 성공!");
    });
    self.place(ctx, from, true); // 단추 줄이 놓인 뒤의 화면 크기로 자리 잡기
    ctx.hint(() => ctx.goal, q);
  },
  stop(ctx) {
    ctx.tok = (ctx.tok || 0) + 1;
    ctx.busy = false;
  },
});
