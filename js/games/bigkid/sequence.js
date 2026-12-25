/* 순서대로 놓기 — 그림 카드를 일어난 순서대로 빈칸 1·2·3 에 끌어 놓기
   1단계: 3장 모두 직접 놓기 (쉬운 이야기만 — 예전엔 첫 장면을 놓아 줘서 사실상 2택이었음)
   2단계: 3장 모두 직접 놓기 (이야기 전체) + 이야기와 상관없는 그림 1장이 쟁반에 섞임(남는 카드) — 1단계와 차이
   3단계: 4장 모두 직접 놓기
   카드를 집으면(콕 눌러도) 무슨 그림인지 말해 줌 — 예전엔 놓기 전엔 조용해서 그림 뜻을 모른 채 찍어야 했음
   바로 다음 차례 카드를 다른 빈칸에 놓으면 틀림이 아니라 제 칸으로 옮겨 줌(순서는 맞았으므로)
   한 판에 두 번 틀리면 다음 빈칸에 맞는 그림이 흐리게 보임
   이야기(img): 동화책 그림 카드(말은 책에 녹음된 문장 그대로). 그림이 작아지는 폰의 4장 판에는 안 나옴
   완성하면 카드가 차례로 반짝이며 짧은 이야기를 들려준다. */
"use strict";
KP.game({
  id: "sequence",
  icon: "🎞️",
  name: "순서대로 놓기",
  cat: "bigkid",
  levels: 3,
  hardMiss: 3, // 한 판에 여러 번 답하므로 3번 틀려야 "힘든 판"
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("sequence", `
      .sqWrap{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:4px 10px 14px;gap:10px}
      .sqRow{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1vw,12px);flex-wrap:nowrap;max-width:100%}
      .sqWrap{--cw:clamp(96px,24vw,200px)}
      .sqWrap.n4{--cw:clamp(76px,20.5vw,180px)}
      @media (orientation:portrait){.sqWrap{--cw:min(27vw,200px)}.sqWrap.n4{--cw:min(19.5vw,180px)}.sqRow{gap:3px}.sqTray .sqCard{width:calc(var(--cw)*1.2);height:calc(var(--cw)*1.2)}.sqArrow{font-size:14px}}
      @media (max-height:700px) and (orientation:landscape){.sqWrap{--cw:clamp(96px,23vh,180px)}.sqWrap.n4{--cw:clamp(86px,23vh,170px)}}
      @media (orientation:portrait) and (max-width:480px){.sqWrap{--cw:min(24vw,200px)}.sqWrap.n4{--cw:min(16.5vw,180px)}.sqRow{gap:2px}.sqArrow{font-size:12px}.sqTray{gap:10px}}
      .sqSlot{width:var(--cw);height:var(--cw);position:relative;border-radius:24px;flex:0 0 auto}
      .sqNum{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:calc(var(--cw)*.42);color:rgba(47,58,102,.22);line-height:1}
      .sqSlot.filled .sqNum{display:none}
      .sqTag{position:absolute;left:-6px;top:-8px;z-index:4;width:calc(var(--cw)*.26);height:calc(var(--cw)*.26);min-width:26px;min-height:26px;border-radius:50%;background:var(--cat);color:#fff;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.16);box-shadow:0 3px 0 rgba(0,0,0,.15)}
      .sqArrow{font-size:clamp(18px,3vw,34px);color:#f2a640;flex:0 0 auto;line-height:1}
      .sqTray{display:flex;gap:clamp(10px,2.4vw,26px);justify-content:center;flex-wrap:wrap;min-height:var(--cw);align-items:center}
      .sqCard{width:var(--cw);height:var(--cw);border-radius:24px;background:#fff;box-shadow:0 7px 0 rgba(47,58,102,.14);position:relative;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.62);line-height:1;flex:0 0 auto}
      .sqCard.item{animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i,0)*80ms)}
      .sqSlot .sqCard{position:absolute;inset:0;width:auto;height:auto;box-shadow:0 5px 0 color-mix(in srgb,var(--cat) 45%,#fff);animation:popIn .3s}
      .sqSub{position:absolute;right:6%;bottom:6%;font-size:.42em;filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
      .sqSubL{position:absolute;left:6%;bottom:6%;font-size:.42em}
      .sqMain{position:relative;display:inline-flex}
      .sqMain.s1{font-size:.55em}.sqMain.s2{font-size:.78em}.sqMain.s3{font-size:1em}
      .sqMain.melt{transform:scaleY(.55) translateY(40%)}
      .sqCocoon{width:.36em;height:.62em;border-radius:50% 50% 46% 46%/58% 58% 42% 42%;background:linear-gradient(90deg,#9a7b3a,#c9a85a 45%,#8d6c2c);box-shadow:inset 0 -.05em 0 rgba(0,0,0,.18);position:relative;top:.12em}
      .sqCocoon:before{content:"";position:absolute;left:50%;top:-.24em;width:.03em;height:.26em;background:#6b4f1d;transform:translateX(-50%)}
      .sqCocoon:after{content:"";position:absolute;left:12%;right:12%;top:30%;height:.04em;background:rgba(80,55,10,.35);box-shadow:0 .12em 0 rgba(80,55,10,.35),0 .24em 0 rgba(80,55,10,.3)}
      .sqLeaf{position:absolute;left:8%;top:6%;font-size:.42em;transform:rotate(-20deg)}
      .sqBall{width:.5em;height:.5em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#e6f1ff 60%,#bcd3ef);box-shadow:0 .04em 0 rgba(0,0,0,.12)}
      .sqCard.shine{animation:sqShine .9s ease-in-out;z-index:3}
      @keyframes sqShine{0%,100%{transform:none}40%{transform:scale(1.14) rotate(-3deg);box-shadow:0 0 0 8px #ffd54a,0 0 34px 10px rgba(255,213,74,.8)}}
      .sqCard.done{background:#fffbe8}
      /* 동화책 그림 카드 (4:3) */
      .sqWrap.bk{--cw:min(25vw,40vh,300px)}
      .sqWrap.bk.n4{--cw:min(19.5vw,36vh,270px)}
      @media (orientation:portrait){.sqWrap.bk{--cw:min(27vw,240px)}.sqWrap.bk.n4{--cw:min(20.5vw,200px)}}
      .sqWrap.bk .sqSlot,.sqWrap.bk .sqCard{height:calc(var(--cw)*.76)}
      .sqWrap.bk .sqTray .sqCard{width:var(--cw);height:calc(var(--cw)*.76)}
      @media (orientation:portrait){.sqWrap.bk .sqTray .sqCard{width:calc(var(--cw)*1.3);height:calc(var(--cw)*.99)}}
      /* 2단계 가로 화면: 남는 카드까지 4장이 한 줄에 */
      @media (orientation:landscape){.sqWrap.bk .sqTray{flex-wrap:nowrap;gap:clamp(8px,1.6vw,22px)}.sqWrap.bk.odd .sqTray .sqCard{width:min(var(--cw),21vw);height:calc(min(var(--cw),21vw)*.76)}}
      .sqWrap.bk .sqTray{min-height:calc(var(--cw)*.76)}
      .sqWrap.bk .sqSlot .sqCard{width:auto;height:auto}
      .sqPic{width:100%;height:100%;object-fit:cover;border-radius:18px;display:block;pointer-events:none}
      .sqWrap.bk .sqCard{padding:5px;box-sizing:border-box}
      .sqGhost{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--cw)*.62);line-height:1;opacity:.4;pointer-events:none;padding:5px;box-sizing:border-box;animation:popIn .4s}
      .sqSlot.filled .sqGhost{display:none}
      /* 점토 방: 벽에는 차례 액자(빈칸), 바닥 깔개 위에는 그림 카드. 그림(동화책 그림·이모지)은 그대로, 틀·바닥·그림자만 */
      .stage.sqOn{background:linear-gradient(rgba(255,248,236,.22),rgba(255,248,236,.22)),#d9b68a url(assets/spatial/room.webp) 50% 50%/cover no-repeat;overflow:hidden}
      .sqOn .sqWrap{position:relative;z-index:1}
      .sqOn .sqSlot{background:#fff8ea;border:0;box-shadow:inset 3px 4px 6px rgba(110,70,30,.34),inset -2px -2px 2px rgba(255,255,255,.9),0 0 0 6px #e2a561,0 0 0 8px #c98a45,6px 12px 12px rgba(60,35,15,.3)}
      .sqOn .sqNum{color:rgba(120,80,40,.3)}
      .sqOn .sqArrow{color:#fff;text-shadow:0 2px 0 #c7772a,0 0 6px rgba(120,60,10,.5)}
      .sqOn .sqTag{box-shadow:inset 2px 2px 2px rgba(255,255,255,.45),0 3px 0 rgba(90,50,10,.45)}
      .sqOn .sqCard{background:#fffaf0;box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -5px 5px rgba(150,110,70,.2),0 6px 0 #d9c7a6,6px 14px 12px rgba(60,35,15,.36)}
      .sqOn .sqCard.dragging{box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),0 6px 0 #d9c7a6,12px 26px 18px rgba(60,35,15,.22)}
      .sqOn .sqSlot .sqCard{box-shadow:inset 3px 4px 3px rgba(255,255,255,.95),inset -3px -4px 4px rgba(150,110,70,.2)}
      .sqOn .sqCard.done{background:#fff3c9}
      .sqPal{position:absolute;z-index:0;left:clamp(-6px,.6vw,14px);bottom:clamp(2px,1.6vh,14px);width:var(--pw);height:var(--pw);--pw:min(25vh,19vw,220px);pointer-events:none}
      .sqPal::before{content:"";position:absolute;left:22%;right:16%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.42),rgba(60,30,15,0))}
      .sqPal div{position:absolute;inset:0;transform-origin:50% 92%;animation:sqBr 3.8s ease-in-out infinite}
      .sqPal img{position:absolute;inset:0;width:100%;height:100%}
      .sqPal img+img,.sqPal.yay img{visibility:hidden}
      .sqPal.yay img+img{visibility:visible}
      .sqPal.yay div{animation:sqYay .5s ease-in-out 3}
      @keyframes sqBr{50%{transform:scale(1.008,1.022)}}
      @keyframes sqYay{50%{transform:translateY(-9%) scale(.97,1.05)}}
      @media (prefers-reduced-motion:reduce){.sqPal div{animation:none}}
      @media (orientation:portrait) and (max-width:600px){.sqPal{display:none}}
      @media (orientation:landscape) and (max-height:500px){.sqPal{--pw:min(26vh,11vw)}}
    `);
    // 깔개 옆에서 지켜보는 토끼(숨쉬기만, 다 놓으면 만세) — 카드보다 아래 층, 누를 수 없음
    ctx.stage.classList.add("sqOn");
    ctx.pal = U.el("div", "sqPal", '<div><img alt="" draggable="false" src="assets/clay/pose/rabbit-stand.webp"><img alt="" draggable="false" src="assets/clay/pose/rabbit-happy.webp"></div>');
    U.$$("img", ctx.pal).forEach((im) => im.decode && im.decode().catch(() => {}));
    ctx.stage.prepend(ctx.pal);
    // 이야기: [그림, 작은그림, 말, 꾸밈] — 4장면. 3장면은 s3 (사용할 장면 번호)
    ctx.STORIES = [
      { name: "꽃", easy: 1, s3: [0, 1, 3], steps: [["🫘", "", "씨앗을 심었어요"], ["🌱", "", "새싹이 쏙 났어요"], ["🌿", "", "쑥쑥 자랐어요"], ["🌻", "", "꽃이 활짝 피었어요"]] },
      { name: "닭", easy: 1, s3: [0, 1, 3], steps: [["🥚", "", "알이 있어요"], ["🐣", "", "알이 톡톡 깨졌어요"], ["🐥", "", "삐약삐약! 병아리예요"], ["🐔", "", "꼬끼오! 닭이에요."]] },
      { name: "풍선", easy: 1, s3: [0, 2, 3], steps: [["🎈", "", "풍선을 후 불어요", "s1"], ["🎈", "", "후우 더 커졌어요", "s2"], ["🎈", "", "큰 풍선!", "s3"], ["💥", "", "풍선이 갑자기 펑 터졌어요!"]] },
      { name: "무지개", easy: 1, s3: [1, 2, 3], steps: [["☀️", "", "해님이 반짝반짝"], ["☁️", "", "구름이 몰려와요"], ["🌧️", "", "주룩주룩 비가 와요"], ["🌈", "", "무지개!"]] },
      { name: "나비", s3: [0, 1, 2], steps: [["🐛", "🍃", "애벌레가 냠냠 잎을 먹어요"], ["cocoon", "", "번데기가 되었어요"], ["🦋", "", "나비가 되었어요"], ["🌸", "🦋", "나비가 꽃으로 훨훨 날아가요"]] }, // 4번은 꽃이 크게(3번 나비와 헷갈리지 않게)
      { name: "케이크", s3: [0, 1, 2], steps: [["🥚", "🥛", "달걀이랑 우유를 준비해요"], ["🥣", "", "반죽을 휘휘 섞어요"], ["🎂", "", "케이크가 완성됐어요"], ["😋", "🍰", "냠냠 맛있게 먹어요"]] },
      { name: "아침", s3: [0, 1, 2], steps: [["😴", "", "쿨쿨 잠을 자요"], ["🧼", "🫧", "일어나서 세수해요"], ["👕", "", "옷을 입어요"], ["🎒", "", "유치원에 가요"]] },
      { name: "눈사람", s3: [0, 1, 2], steps: [["❄️", "", "오늘은 하얀 눈이 펑펑 와요."], ["ball", "", "눈을 데굴데굴 굴려요"], ["⛄", "", "눈사람 완성"], ["💧", "☀️", "해님이 나와서 눈사람이 녹았어요", "melt"]] },
      // 1단계 쉬운 이야기 늘림(4 → 8): 사과·로켓·밥·생일 — 말은 모두 이미 있는 자연 음성 문장
      { name: "로켓", easy: 1, s3: [0, 1, 3], steps: [["🚀", "", "출발 준비!", "s2"], ["🚀", "🔥", "출발!"], ["🚀", "⭐", "로켓은 우주로 슝"], ["🌙", "🚀", "달에 도착!"]] },
      { name: "밥", easy: 1, no4: 1, s3: [0, 1, 2], steps: [["🤤", "🍙", "배고파요!"], ["😋", "🍙", "냠냠 맛있게 먹어요"], ["🍽️", "", "배불러요!"]] },
      { name: "생일", easy: 1, no4: 1, s3: [0, 1, 2], steps: [["🎂", "", "생일!"], ["🎂", "🎵", "생일 축하합니다"], ["😋", "🍰", "냠냠 맛있게 먹어요"]] },
      { name: "사과", easy: 1, s3: [0, 1, 2], steps: [["🌸", "", "꽃이 활짝 피었어요"], ["🍏", "", "초록 사과!"], ["🍎", "", "빨갛게 익었어요"], ["😋", "🍎", "아삭아삭 맛있어요"]] },
      // 동화책 그림 이야기 — img: 책, steps: [쪽, "", 그 쪽에 녹음된 문장]
      { name: "토마토", img: "seed", easy: 1, s3: [0, 1, 3], steps: [["03", "", "물뿌리개 졸졸이가 물을 줘요."], ["07", "", "해님 보며 잎이 쑥쑥 자라요."], ["09", "", "노란 꽃이 피었어요!"], ["11", "", "초록 구슬이 빨갛게 익었어요!"]] },
      { name: "썰매", img: "sled", easy: 1, s3: [0, 1, 2], steps: [["03", "", "뽀글이가 높은 언덕을 올라가요."], ["04", "", "슈웅! 썰매가 내려가요."], ["05", "", "꽈당! 뽀글이가 눈에 굴렀어요."], ["06", "", "괜찮아, 처음엔 다 넘어져."]] },
      { name: "목욕", img: "bath", easy: 1, s3: [0, 1, 3], steps: [["01", "", "얼굴도 손도 흙투성이!"], ["05", "", "짠! 거품 모자 완성!"], ["09", "", "아빠가 물을 살살 부어요."], ["11", "", "뽀송뽀송 수건 망토를 둘러요."]] },
      { name: "상자 로켓", img: "moon", easy: 1, s3: [0, 1, 3], steps: [["01", "", "이걸로 뭘 만들까?"], ["02", "", "짠! 종이 상자 로켓 완성!"], ["04", "", "부우웅! 로켓이 하늘로 날아올라요."], ["06", "", "쿵! 달에 도착했어요."]] },
      { name: "찢어진 그림", img: "makeup", s3: [0, 1, 3], steps: [["01", "", "커다란 종이에 쓱쓱 싹싹."], ["03", "", "찌익! 종이가 찢어졌어요."], ["04", "", "흥! 너랑 안 놀아!"], ["12", "", "와, 예쁜 노을 하늘이 됐어요!"]] },
      { name: "심부름", img: "errand", s3: [0, 2, 3], steps: [["02", "", "엄마가 바구니를 주었어요."], ["03", "", "혼자 갈 수 있을까?"], ["10", "", "곰 아저씨가 웃어요."], ["12", "", "엄마, 다녀왔습니다!"]] },
      { name: "우유", img: "oops", no4: 1, s3: [0, 1, 2], steps: [["01", "", "아침 먹을 시간이에요."], ["02", "", "앗! 우유가 주르륵 넘쳤어요."], ["05", "", "쓱쓱, 싹싹! 닦으면 돼."]] },
      { name: "감자", img: "farm", no4: 1, s3: [0, 1, 2], steps: [["06", "", "감자가 데굴데굴 나왔어요!"], ["07", "", "바구니가 감자로 가득 찼어요."], ["09", "", "할머니가 감자랑 옥수수를 쪘어요."]] },
      { name: "미용실", img: "haircut", no4: 1, s3: [0, 1, 2], steps: [["01", "", "앞이 잘 안 보여!"], ["04", "", "부릉부릉 자동차 의자에 앉아요."], ["12", "", "앞이 잘 보이는 멋진 내가 있어요!"]] },
    ];
    // 남는 카드로 섞이면 이야기에 들어가도 말이 되는 책끼리 (예: 감자 캐기에 "물뿌리개가 물을 줘요")
    ctx.MIXUP = { seed: ["farm"], farm: ["seed", "bath"], bath: ["farm"], makeup: ["moon"], moon: ["makeup"] };
    ctx.wrap = U.el("div", "sqWrap");
    ctx.row = U.el("div", "sqRow");
    ctx.tray = U.el("div", "sqTray");
    ctx.wrap.append(ctx.row, ctx.tray);
    ctx.body.appendChild(ctx.wrap);
    // 빈 곳·빈칸을 콕 눌러도 반응: 빈칸이 통통, 기다리는 카드들이 폴짝 (끌 것을 알려 줌)
    // 폴짝·집는 순간 멈춤·연타 막기는 공용 KP.poke(js/games/_shared/poke.js)
    KP.poke(ctx, ctx.wrap, {
      skip: ".sqCard",
      grab: ".sqCard",
      step: 70,
      bump: (e) => {
        const sl = e.target.closest(".sqSlot");
        if (sl && !sl.classList.contains("filled")) U.replay(sl, "bump");
      },
      hop: () => [...ctx.tray.querySelectorAll(".sqCard")],
      ok: (p) => p.parentElement === ctx.tray,
    });
    ctx.round = 0;
    ctx.token = 0;
    addEventListener("resize", () => ctx._active && ctx.tray && (ctx.tray.style.minHeight = "")); // 화면을 돌리면 고정 높이 풀기 (놀이 중일 때만, dotdot 과 같은 방식)
  },
  start(ctx) {
    ctx.round = 0;
    ctx.last = null;
    ctx.noBook = false;
    this.next(ctx);
  },
  art(step, book) {
    if (book) return '<img class="sqPic" alt="" draggable="false" src="assets/books/' + book + "/" + step[0] + '.webp">';
    const [main, sub, , mod] = step;
    let m;
    if (main === "cocoon") m = '<span class="sqMain"><span class="sqLeaf">' + KP.E("🍃") + '</span><span class="sqCocoon"></span></span>';
    else if (main === "ball") m = '<span class="sqMain"><span class="sqBall"></span></span>';
    else m = '<span class="sqMain ' + (mod || "") + '">' + KP.E(main) + "</span>";
    return m + (sub ? '<span class="sqSub">' + KP.E(sub) + "</span>" : "");
  },
  speak(ctx, text) {
    return new Promise((res) => {
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        res();
      };
      KP.voice.say(text, { onend: fin });
      ctx.after(Math.max(1300, text.length * 210), fin);
    });
  },
  next(ctx) {
    const U = KP.u;
    const lv = ctx.level;
    const tok = ++ctx.token;
    const n = lv === 3 ? 4 : 3;
    // no4: 3장면뿐인 이야기(3단계 4장 놓기에는 안 나옴)
    // 동화책 그림은 폰의 4장 판에선 너무 작아서 뺌. 그림을 못 열었으면(ctx.noBook) 이모지 이야기만
    const small = Math.min(innerWidth, innerHeight) < 600;
    let pool = ctx.STORIES.filter((s) => (lv === 1 ? s.easy : true) && !(n === 4 && (s.no4 || (s.img && small))) && !(s.img && ctx.noBook));
    // 최근 5개 이야기는 다시 안 나오게
    ctx.recent = (ctx.recent || []).slice(0, Math.min(5, pool.length - 2));
    pool = pool.filter((s) => !ctx.recent.includes(s));
    const story = U.pick(pool);
    ctx.recent.unshift(story);
    ctx.last = story;
    const steps = n === 4 ? story.steps : story.s3.map((i) => story.steps[i]);
    const pre = 0; // 1단계도 3장 모두 직접 (첫 장면을 놓아 주면 2장 중 고르기라 찍어도 반) — 1단계는 쉬운 이야기만

    ctx.wrap.classList.toggle("n4", n === 4);
    ctx.wrap.classList.toggle("bk", !!story.img);
    ctx.wrap.classList.toggle("odd", lv === 2);
    ctx.row.innerHTML = "";
    ctx.tray.innerHTML = "";
    ctx.pal.classList.remove("yay");
    ctx.say(pre ? "다음엔 무슨 일이 생길까? 그림을 순서대로 놓아요!" : (n === 4 ? "어떤 순서로 일어났을까? 1부터 4까지 차례로 놓아요!" : "어떤 순서로 일어났을까? 1, 2, 3 순서대로 놓아요!"));

    const slots = steps.map((s, i) => {
      if (i) ctx.row.appendChild(U.el("span", "sqArrow", "▶"));
      const sl = U.el("div", "sqSlot slot", '<span class="sqNum">' + (i + 1) + '</span><span class="sqTag">' + (i + 1) + "</span>");
      sl.dataset.i = i;
      ctx.row.appendChild(sl);
      return sl;
    });
    const cards = steps.map((s, i) => {
      const c = U.el("div", "sqCard", this.art(s, story.img));
      c.dataset.i = i;
      c._say = s[2];
      const pic = story.img && c.querySelector("img");
      if (pic)
        pic.addEventListener("error", () => {
          if (tok !== ctx.token || !ctx._active || left < n) return;
          ctx.noBook = true;
          this.next(ctx);
        });
      return c;
    });
    // 2단계: 다른 이야기의 그림 1장(남는 카드) — 어디에도 안 들어감
    let odd = null;
    if (lv === 2) {
      // 같은 그림·같은 말인 장면은 빼기 — 예: 꽃 이야기에 사과 이야기의 🌸 "꽃이 활짝 피었어요"가 남는 카드로 나오면 3번 칸에도 맞아 보였음
      const mains = new Set(story.steps.map((s) => s[0]));
      const says = new Set(story.steps.map((s) => s[2]));
      const FL = ["🌸", "🌻", "🌼", "🌷"]; // 꽃 그림끼리는 같은 것으로 (꽃 이야기에 🌸 카드도 헷갈림)
      const flower = story.steps.some((s) => FL.includes(s[0]));
      const others = story.img
        ? ctx.STORIES.filter((s) => s.img && s !== story && !(ctx.MIXUP[story.img] || []).includes(s.img)).flatMap((s) => s.steps.map((x) => Object.assign([...x], { book: s.img })))
        : ctx.STORIES.filter((s) => s !== story && !s.img).flatMap((s) => s.steps).filter((s) => !mains.has(s[0]) && !says.has(s[2]) && !(flower && FL.includes(s[0])) && s[0] !== "cocoon" && s[0] !== "ball" && !s[3]);
      const os = U.pick(others);
      odd = U.el("div", "sqCard", this.art(os, os.book));
      odd._say = os[2];
      odd.dataset.i = -1;
    }
    let left = n - pre,
      missN = 0;
    // 두 번 틀리면 다음 빈칸에 맞는 그림을 흐리게(그림끼리 맞추며 순서를 배움)
    const ghost = () => {
      const s = slots.find((x) => !x.classList.contains("filled"));
      if (missN < 2 || !s || s.querySelector(".sqGhost")) return;
      s.appendChild(U.el("div", "sqGhost", this.art(steps[+s.dataset.i], story.img)));
    };
    const nextSlot = () => slots.find((x) => !x.classList.contains("filled"));
    for (let i = 0; i < pre; i++) {
      slots[i].appendChild(cards[i]);
      slots[i].classList.add("filled");
    }
    U.shuffle(cards.slice(pre).concat(odd ? [odd] : [])).forEach((c, k) => {
      c.classList.add("item");
      c.style.setProperty("--i", k);
      ctx.tray.appendChild(c);
      const i = +c.dataset.i;
      let moving = false; // 아이가 끄는 중(힌트 손가락이 놓을 곳을 물을 때는 제 칸만)
      const d = KP.drag(c, {
        targets: () => slots.filter((s) => !s.classList.contains("filled")),
        // 맞는 칸, 또는 '바로 다음 차례' 카드를 다른 빈칸에 놓은 것(순서는 맞음 → 제 칸으로 옮겨 줌)
        accept: (t) => i >= 0 && (+t.dataset.i === i || (moving && nextSlot() === slots[i])),
        onPick: () => {
          moving = true;
          c._at = performance.now();
          KP.voice.say(c._say);
        },
        onReject: (t) => {
          moving = false;
          missN++;
          ctx.after(900, () => tok === ctx.token && left > 0 && ghost());
          if (i < 0) return ctx.miss(t, "다른 그림을 찾아볼까?"); // 이 이야기 그림이 아님
          ctx.miss(t, +t.dataset.i < i ? "음, 이건 조금 나중 일이에요. 다른 그림을 찾아볼까?" : "이건 조금 먼저 일어난 일이에요. 다시 생각해 볼까?");
        },
        onDrop: (t) => {
          moving = false;
          if (!t) return;
          t = slots[i];
          d.lock();
          c.style.transform = "";
          c.classList.remove("item");
          t.appendChild(c);
          t.classList.add("filled");
          KP.audio.sfx("snap");
          if (performance.now() - (c._at || 0) > 1800) KP.voice.say(steps[i][2]); // 막 집으며 한 말이면 다시 안 함
          left--;
          ghost();
          if (left === 0) finish();
          else hint();
        },
      });
    });
    // 힌트 2단계: 첫 힌트(8초)는 안내를 다시 들려주고 다음 빈칸만 흔들기(정답 카드는 안 가리킴) →
    // 두 번째부터 정답 카드를 가리킴({answer:true} — 가리킨 판은 열쇠 별 없음, 기다렸다 끌기 방지)
    // 쟁반 높이 고정: 카드가 2줄(3+1)→1줄로 줄면 space-evenly 가 위 칸 줄을 약 70px 옮겼음(태블릿 세로 3단계)
    ctx.tray.style.minHeight = "";
    ctx.tray.style.minHeight = ctx.tray.offsetHeight + "px";
    // 토끼: 넓은 그림 카드가 몸을 반 넘게 덮는 판(발만 삐죽 보였음)에서는 숨김 — 카드 자리는 그대로
    ctx.pal.style.visibility = "";
    const pr = ctx.pal.getBoundingClientRect();
    if (pr.width)
      ctx.pal.style.visibility = [...ctx.tray.children].some((c) => {
        // 카드는 들어오는 움직임(크기 변화) 중이라 화면 좌표 대신 배치 좌표로
        const o = c.offsetParent.getBoundingClientRect(), x = o.left + c.offsetLeft, y = o.top + c.offsetTop;
        return x < pr.left + pr.width * 0.56 && x + c.offsetWidth > pr.left + pr.width * 0.3 && y + c.offsetHeight > pr.top + pr.height * 0.35;
      }) ? "hidden" : "";
    let hk = 0;
    const hint = () => {
      const s = slots.find((x) => !x.classList.contains("filled"));
      const c = cards[+s.dataset.i];
      const k = ++hk;
      const say2 = U.NAT[+s.dataset.i + 1] + "! 그림을 순서대로 놓아요!"; // "하나! 그림을 순서대로 놓아요!"(자연 음성)
      ctx.hint(() => {
        if (k !== hk || tok !== ctx.token || s.classList.contains("filled")) return null;
        U.replay(s, "wig");
        ctx.after(3400, () => {
          if (k === hk && tok === ctx.token && !s.classList.contains("filled")) ctx.hint(() => c, say2, { answer: true });
        });
        return s;
      }, ctx.instr || say2);
    };
    hint();
    const finish = async () => {
      ctx.hint(null);
      if (odd) {
        odd.style.transition = "opacity .4s, transform .4s";
        odd.style.opacity = "0";
        odd.style.transform = "scale(.6)";
        odd.style.pointerEvents = "none";
      }
      await ctx.wait(500);
      if (tok !== ctx.token) return;
      ctx.pal.classList.add("yay");
      // 차례로 반짝이며 이야기 들려주기
      for (let i = 0; i < n; i++) {
        if (tok !== ctx.token || !ctx._active) return;
        const c = cards[i];
        U.replay(c, "shine");
        c.classList.add("done");
        KP.audio.note(KP.audio.SCALE[Math.min(i * 2, KP.audio.SCALE.length - 1)], { inst: "bell", dur: 0.5, vol: 0.22 });
        await this.speak(ctx, steps[i][2]);
      }
      if (tok !== ctx.token) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      const ok = await ctx.win({ big, msg: big ? "{부름} 이야기 박사!" : ["순서대로 척척!", "참 잘했어요!", "최고예요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
      if (ok && tok === ctx.token) this.next(ctx);
    };
  },
});
