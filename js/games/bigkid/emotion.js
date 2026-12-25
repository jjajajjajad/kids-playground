/* 기분 알아보기 — 상황 그림 + 짧은 이야기를 듣고 친구의 기분(표정) 고르기
   1단계: 기뻐요 / 슬퍼요 문제 (보기 3개: 기뻐요·슬퍼요 + 화나요/놀라요 중 하나 — 찍어서 반은 안 되게)
   2단계: + 화나요 / 놀라요 (3개 중 고르기)
   3단계: + 무서워요 / 부끄러워요 (4개 중 고르기). 헷갈리기 쉬운 장면(lv:3)은 3단계에만
   맞히면 친구 얼굴에 표정이 생기고, "슬플 땐 꼭 안아줘요" 같은 따뜻한 한마디(말이 끝나면 바로 다음).
   장면을 누르면 이야기를 다시 읽어 줌(🔊 표시). 1단계는 상황 그림(💧 같은 작은 단서)을 더 크게.
   맞힌 뒤 나오는 돌봄 그림(🙌 🫂 💨 …)은 '따라 해 봐요' 단추 — 누르면 박수·토닥·후~ 같은 소리와 하트(누르지 않아도 다음으로 넘어감)
   2단계 화난 장면 2개 추가(과자·새치기) — 이야기 문장은 녹음 대기(tools/out/new-voice/emotion.txt), 그전엔 기기 목소리
   3차 보강: 동화책 그림 장면(BOOK_SCENES, 말도 책에 녹음된 문장 그대로) — 얼굴이 보이는 큰 그림이라 이모지 장면보다 알아보기 쉬움. 둘을 번갈아 냄
   틀리면 배우기: ① 고른 얼굴 이름을 말하고 그 보기는 흐려짐(같은 것 또 누르기 방지) + 친구 얼굴에 표정이 생김(책 그림은 얼굴로 가까이) → 이야기 다시
   ② 두 번째 틀리면 맞는 보기가 빛남(ctx.choices 공용)
   보기는 이야기를 들려준 뒤에 나옴(듣기 전에 아무거나 누르지 않게) */
"use strict";
KP.game({
  id: "emotion",
  icon: "😊",
  name: "기분 알아보기",
  cat: "smart",
  levels: 3,
  score: "⭐",
  setup(ctx) {
    const U = KP.u;
    KP.css("emotion", `
      .emWrap{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 12px 6px;gap:6px}
      .emBox{flex:1;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center}
      .emScene{width:min(100cqw,160cqh);aspect-ratio:16/10;container-type:size;position:relative;border-radius:28px;overflow:hidden;box-shadow:var(--shadow);background:var(--bg,linear-gradient(#cfeeff,#f2fbff 62%,#bfe6a0 62.3%,#a6d985))}
      @media (orientation:portrait){.emScene{width:min(100cqw,100cqh);aspect-ratio:1}}
      .emScene.item{animation:popIn .4s}
      .emIt{position:absolute;line-height:1;transform:translate(-50%,-50%) rotate(var(--emr,0deg));font-size:var(--s,16cqw)}
      .emIt.float{animation:emFloat 2.4s ease-in-out infinite}
      @keyframes emFloat{50%{transform:translate(-50%,-62%) rotate(var(--emr,0deg))}}
      .emIt.shake{animation:emShake .5s ease-in-out infinite}
      @keyframes emShake{25%{transform:translate(-53%,-50%) rotate(var(--emr,0deg))}75%{transform:translate(-47%,-50%) rotate(var(--emr,0deg))}}
      .emIt.hop{animation:emHop .8s ease-in-out infinite}
      @keyframes emHop{50%{transform:translate(-50%,-70%) rotate(var(--emr,0deg))}}
      .emIt.flash{animation:emFlash 1.2s steps(2) infinite}
      @keyframes emFlash{50%{opacity:.25}}
      .emIt.run{animation:emRun 2.6s ease-in-out infinite}
      @keyframes emRun{50%{transform:translate(-20%,-50%) rotate(var(--emr,0deg))}}
      .emHero{position:absolute;left:var(--hx,26%);top:var(--hy,56%);transform:translate(-50%,-50%);width:26cqw;height:34cqw}
      .emHead{position:absolute;left:50%;top:0;width:19cqw;height:19cqw;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffe1a8,#ffc66e);box-shadow:inset 0 -1cqw 0 rgba(0,0,0,.08);z-index:2}
      .emHead:before{content:"";position:absolute;left:-4%;right:-4%;top:-6%;height:46%;border-radius:50% 50% 30% 30%/80% 80% 20% 20%;background:#6b4a2b}
      .emEye{position:absolute;top:50%;width:2.2cqw;height:2.6cqw;border-radius:50%;background:#3a2b20}
      .emEye.l{left:30%}.emEye.r{right:30%}
      .emMouth{position:absolute;left:50%;top:74%;transform:translate(-50%,-50%);width:4.4cqw;height:.9cqw;border-radius:1cqw;background:#c0603a}
      .emShirt{position:absolute;left:50%;top:16cqw;width:20cqw;height:16cqw;transform:translateX(-50%);border-radius:7cqw 7cqw 3cqw 3cqw;background:linear-gradient(#5aaeea,#3f8fd6);z-index:1}
      .emShirt:before,.emShirt:after{content:"";position:absolute;top:2cqw;width:5cqw;height:11cqw;border-radius:3cqw;background:#ffc66e;z-index:-1}
      .emShirt:before{left:-3.4cqw;transform:rotate(14deg)}.emShirt:after{right:-3.4cqw;transform:rotate(-14deg)}
      .emQ{position:absolute;right:-8%;top:-8%;font-size:6cqw;width:10cqw;height:10cqw;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;color:var(--cat);box-shadow:0 4px 0 rgba(0,0,0,.1);animation:emFloat 1.6s ease-in-out infinite;z-index:3}
      .emHero .face{position:absolute;left:50%;top:-.5cqw;margin-left:-10cqw;font-size:20cqw;line-height:1;z-index:4;animation:popBig .5s cubic-bezier(.2,1.6,.4,1)}
      .emHero.got .emQ,.emHero.got .emHead{visibility:hidden}
      .emCare{position:absolute;right:4%;top:6%;font-size:16cqw;line-height:1;padding:2cqw;border-radius:50%;background:rgba(255,255,255,.55);animation:popBig .5s cubic-bezier(.2,1.6,.4,1),emDo 1.4s .6s ease-in-out infinite;filter:drop-shadow(0 4px 4px rgba(0,0,0,.15));z-index:6;min-width:72px;min-height:72px;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
      @keyframes emDo{50%{transform:scale(1.1)}}
      .emCare.did{animation:popBig .4s}
      .emHeart{position:absolute;font-size:7cqw;pointer-events:none;z-index:7;animation:emHeart 1.2s ease-out forwards}
      @keyframes emHeart{from{transform:translate(-50%,0) scale(.4);opacity:1}to{transform:translate(calc(-50% + var(--dx)),-22cqw) scale(1.1);opacity:0}}
      .emDark{--bg:linear-gradient(#1f2a55,#33407a 62%,#2a3463 62.3%,#222b52)}
      .emSnow{--bg:linear-gradient(#dfefff,#f6fbff 62%,#ffffff 62.3%,#e8f1fb)}
      .emIn{--bg:linear-gradient(#fff3dc,#ffe9c4 62%,#e5c193 62.3%,#d6ab78)}
      .emSnd{position:absolute;left:3%;top:4%;font-size:7cqw;line-height:1;opacity:.75;pointer-events:none;z-index:5}
      .book .emSnd{background:rgba(255,255,255,.85);border-radius:50%;padding:1.6cqw;opacity:.95}
      .emScene.say .emSnd{animation:popIn .4s}
      .emAns .choice{flex-direction:column;gap:2px;padding:8px 12px 6px;min-width:clamp(84px,14vw,150px)}
      .emFace{font-size:clamp(48px,7.4vw,92px);line-height:1}
      .emAns.wait{visibility:hidden}
      .emAns .choice.off{opacity:.35;pointer-events:none;filter:grayscale(.6)}
      .emScr{width:1em;height:1em;display:block;overflow:visible}
      /* 틀렸을 때 친구 얼굴에 생기는 표정(보기 얼굴과 같은 빛깔·모양) */
      .emHead,.emMouth,.emEye{transition:all .4s}
      .emBrow{position:absolute;top:43%;width:3.6cqw;height:.9cqw;border-radius:1cqw;background:#4a2f18;opacity:0;transition:opacity .4s}
      .emBrow.l{left:23%}.emBrow.r{right:23%}
      .emTear{position:absolute;left:24%;top:62%;width:2.4cqw;height:3.4cqw;border-radius:60% 60% 50% 50%/80% 80% 40% 40%;background:#4db7ff;opacity:0}
      .emTear.r{left:auto;right:24%}
      .emCheek{position:absolute;top:62%;width:4.6cqw;height:3cqw;border-radius:50%;background:#ff7f8d;opacity:0;transition:opacity .4s}
      .emCheek.l{left:11%}.emCheek.r{right:11%}
      .emHero[class*=" f-"] .emQ{display:none}
      .f-joy .emMouth{width:8cqw;height:4.4cqw;border-radius:0 0 5cqw 5cqw;background:#b3352e}
      .f-joy .emEye{height:1.2cqw;border-radius:1.4cqw 1.4cqw 0 0}.f-joy .emCheek{opacity:.7}
      .f-sad .emMouth{width:6cqw;height:3cqw;background:none;border:.9cqw solid #a34a2c;border-bottom:0;border-radius:4cqw 4cqw 0 0;box-sizing:border-box;top:80%}
      .f-sad .emBrow{opacity:1;top:40%}.f-sad .emBrow.l{transform:rotate(-20deg)}.f-sad .emBrow.r{transform:rotate(20deg)}
      .f-sad .emTear{opacity:1;animation:emTear 1.1s ease-in infinite}.f-sad .emTear.r{animation-delay:.5s}
      @keyframes emTear{from{transform:translateY(0) scale(.6)}to{transform:translateY(6cqw);opacity:0}}
      .f-angry .emHead{background:radial-gradient(circle at 40% 35%,#ffb48a,#f0703c)}
      .f-angry .emMouth{width:6cqw;height:2.6cqw;background:none;border:.9cqw solid #7a2a12;border-bottom:0;border-radius:4cqw 4cqw 0 0;box-sizing:border-box;top:80%}
      .f-angry .emBrow{opacity:1;height:1.2cqw;top:44%}.f-angry .emBrow.l{transform:rotate(24deg)}.f-angry .emBrow.r{transform:rotate(-24deg)}
      .f-surprise .emMouth{width:4.6cqw;height:6cqw;border-radius:50%;background:#7a2a3a;top:78%}
      .f-surprise .emEye{width:3.4cqw;height:4cqw;box-shadow:inset .9cqw .9cqw 0 #fff}
      .f-surprise .emBrow{opacity:1;top:36%}
      .f-fear .emHead{background:radial-gradient(circle at 40% 35%,#d6ecff,#86bdf2)}
      .f-fear .emMouth{width:7cqw;height:2.6cqw;border-radius:.8cqw;background:repeating-linear-gradient(90deg,#fff 0 1.1cqw,#4d5d86 1.1cqw 1.4cqw);box-shadow:0 0 0 .5cqw #4d5d86;top:79%}
      .f-fear .emEye{width:3cqw;height:3.4cqw;box-shadow:inset .8cqw .8cqw 0 #fff}
      .f-fear .emBrow{opacity:1;top:38%}.f-fear .emBrow.l{transform:rotate(-16deg)}.f-fear .emBrow.r{transform:rotate(16deg)}
      .f-shy .emCheek{opacity:1}.f-shy .emMouth{width:3.4cqw;height:1.2cqw}.f-shy .emHead{transform:translateX(-50%) rotate(-10deg)}
      .f-fear,.f-angry{animation:emTrem .3s linear 4}
      @keyframes emTrem{25%{margin-left:-.6cqw}75%{margin-left:.6cqw}}
      .emHero.f-joy{animation:emJoy .6s ease-in-out 3}
      @keyframes emJoy{50%{margin-top:-3cqw}}
      /* 동화책 그림 장면 */
      .emScene.book{width:min(100cqw,133cqh);aspect-ratio:4/3;background:#fff3dc}
      .emPic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:var(--fx,50%) var(--fy,40%);transition:transform .8s cubic-bezier(.3,1,.4,1)}
      .emPic.near{transform:scale(1.75)}
      .emRing{position:absolute;left:var(--fx);top:var(--fy);width:34cqw;height:34cqw;margin:-17cqw 0 0 -17cqw;border-radius:50%;border:1.1cqw dashed #fff;box-shadow:0 0 0 .5cqw rgba(242,166,64,.8);box-sizing:border-box;pointer-events:none;animation:emRing 2.6s ease-in-out forwards}
      @keyframes emRing{0%{transform:scale(1.4);opacity:0}25%,75%{transform:none;opacity:1}100%{transform:scale(1.08);opacity:0}}
      .emBig{position:absolute;left:3%;bottom:4%;font-size:24cqw;line-height:1;z-index:4;animation:popBig .5s cubic-bezier(.2,1.6,.4,1);filter:drop-shadow(0 4px 5px rgba(0,0,0,.25))}
      .emLbl{font-size:clamp(15px,2vw,20px);color:var(--ink2)}
      /* 좁은 세로(폰)만 단추를 좁힘 — 세로 태블릿(820px)은 기본 크기(약 115px) 그대로 */
      @media (orientation:portrait) and (max-width:600px){.emAns{gap:10px}.emAns .choice{min-width:76px;padding:8px 6px 6px}}
      /* 폰 가로: 장면 왼쪽 | 보기 2줄 오른쪽 — 위아래로 쌓으면 장면이 너무 작음 */
      @media (orientation:landscape) and (max-height:499px){.emWrap{flex-direction:row;gap:10px;align-items:stretch}.emAns{flex:0 0 270px;box-sizing:border-box;padding:0;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:12px 10px}.emAns .choice{width:116px;min-width:0;box-sizing:border-box}}
      @media (orientation:portrait) and (min-width:601px){.emAns .choice{min-height:clamp(120px,15vw,150px)}}
      /* 점토 방: 장면 그림(동화책 그림·이모지 장면)과 표정 얼굴은 그대로. 방 배경, 도톰한 액자, 점토 카드 보기, 옆에서 지켜보는 곰만 */
      .stage.emOn{background:linear-gradient(rgba(255,248,236,.2),rgba(255,248,236,.2)),#e8c9a0 url(assets/candy/bg.webp) 50% 60%/cover no-repeat;overflow:hidden}
      .emOn .emWrap{position:relative;z-index:1;padding-top:8px;padding-bottom:10px}
      .emOn .emScene{border:clamp(5px,.9vw,9px) solid #fff8ea;box-sizing:border-box;box-shadow:0 0 0 2px #e6cfa6,0 7px 0 #d2b78a,8px 18px 16px rgba(60,35,15,.34)}
      .emOn .emAns .choice{position:relative;border-radius:28px;padding:8px 12px 16px;background:url(assets/play-clay/table/card.webp) 0 0/100% 100% no-repeat;box-shadow:none;transition:transform .08s,opacity .2s}
      .emOn .emAns .choice::before{content:"";position:absolute;z-index:-1;left:6%;right:-6%;bottom:-6%;height:22%;background:radial-gradient(closest-side,rgba(60,35,15,.5),rgba(60,35,15,.24) 60%,rgba(60,35,15,0))}
      .emOn .emAns .choice.right{background-image:url(assets/play-clay/table/card-ok.webp)}
      .emOn .emAns .choice:active{transform:translateY(3px) scale(.95,.92)}
      .emOn .emLbl{color:#5b3a1c}
      @media (orientation:portrait) and (max-width:600px){.emOn .emAns .choice{padding:8px 6px 14px}}
      /* 폰 세로: 아래 빈 자리가 많은데 보기가 76px 로 작았음 → 두 줄(2×2)로 크게 */
      @media (orientation:portrait) and (max-width:600px){.emAns{flex-wrap:wrap;gap:12px}.emAns .choice{width:calc(50% - 6px);max-width:170px;min-width:0;box-sizing:border-box}.emAns .emFace{font-size:clamp(60px,18vw,76px)}.emAns .emLbl{font-size:18px}}
      .emPal{position:absolute;z-index:0;left:clamp(0px,1.4vw,22px);bottom:clamp(2px,1.6vh,14px);width:var(--pw);height:var(--pw);--pw:min(30vh,20vw,250px);pointer-events:none}
      .emPal::before{content:"";position:absolute;left:22%;right:16%;bottom:3.5%;height:11%;background:radial-gradient(closest-side,rgba(60,30,15,.42),rgba(60,30,15,0))}
      .emPal div{position:absolute;inset:0;transform-origin:50% 92%;animation:emBr 3.8s ease-in-out infinite}
      .emPal img{position:absolute;inset:0;width:100%;height:100%}
      .emPal img+img,.emPal.yay img{visibility:hidden}
      .emPal.yay img+img{visibility:visible}
      .emPal.yay div{animation:emYay .5s ease-in-out 3}
      @keyframes emBr{50%{transform:scale(1.008,1.022)}}
      @keyframes emYay{50%{transform:translateY(-9%) scale(.97,1.05)}}
      @media (prefers-reduced-motion:reduce){.emPal div{animation:none}}
      @media (max-width:600px),(max-height:500px){.emPal{display:none}}
    `);
    ctx.stage.classList.add("emOn");
    ctx.pal = U.el("div", "emPal", '<div><img alt="" draggable="false" src="assets/clay/pose/bear-stand.webp"><img alt="" draggable="false" src="assets/clay/pose/bear-happy.webp"></div>');
    U.$$("img", ctx.pal).forEach((im) => im.decode && im.decode().catch(() => {}));
    ctx.stage.prepend(ctx.pal);
    ctx.FEEL = {
      joy: { face: "😊", name: "기뻐요", adj: "기쁜", care: "기쁠 땐 활짝 웃어요! 친구랑 같이 기뻐해요.", icon: "🙌" },
      sad: { face: "😢", name: "슬퍼요", adj: "슬픈", care: "슬플 땐 어떻게 할까? 꼭 안아 줘요. 토닥토닥.", icon: "🫂" },
      angry: { face: "😠", name: "화나요", adj: "화난", care: "화가 날 땐 숨을 크게 후~ 쉬어요. 그리고 말로 싫어! 해요.", icon: "💨" },
      surprise: { face: "😲", name: "놀라요", adj: "놀란", care: "깜짝 놀랐지? 가슴을 토닥토닥 해요.", icon: "💓" },
      fear: { face: "😨", name: "무서워요", adj: "무서운", care: "무서울 땐 엄마 아빠 손을 꼭 잡아요. 괜찮아요.", icon: "🤝" },
      shy: { face: "😳", name: "부끄러워요", adj: "부끄러운", care: "부끄러워도 괜찮아요. 작게 해도 멋져요!", icon: "🌟" },
    };
    // 낙서 줄(그림 위에 겹침)
    const SCRIB = '<svg class="emScr" viewBox="0 0 100 100" fill="none" stroke="#e0357a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 62 L30 18 L36 78 L56 14 L60 84 L82 22 L90 70"/><path d="M14 40 Q50 96 92 38" stroke="#5b3fd0"/></svg>';
    // 크게 짖는 큰 개 — 공용 🐕 그림은 웃고 있어 "기뻐요"로 보임. 입 벌리고 짖는 모습 + 소리 줄 (이빨·사나운 눈은 없음)
    const BARK = '<svg class="emScr" viewBox="0 0 100 100" stroke="#451a03" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M84 60Q96 52 93 38" fill="none" stroke-width="9"/><path d="M84 60Q96 52 93 38" fill="none" stroke="#a9652d" stroke-width="4.5"/>' +
      '<path d="M55 64h9v28q-5 3-9 0zM70 64h9v28q-5 3-9 0z" fill="#8a4f20"/>' +
      '<path d="M42 50Q62 44 80 52Q92 60 86 76Q62 84 44 76Q36 62 42 50Z" fill="#b87333"/>' +
      '<path d="M43 66h11v27q-6 3-11 0zM76 66h11v27q-6 3-11 0z" fill="#b87333"/>' +
      '<path d="M40 56Q50 60 60 52" fill="none" stroke-width="8"/><path d="M40 56Q50 60 60 52" fill="none" stroke="#3f8fd6" stroke-width="4.5"/>' +
      '<path d="M42 10Q60 12 60 32Q60 54 42 54Q34 54 30 50L18 56Q12 52 16 46L26 38L12 34Q8 24 18 22L28 20Q32 10 42 10Z" fill="#b87333"/>' +
      '<path d="M12 34L28 38L16 46Q12 52 18 56L31 49Q38 42 32 36Z" fill="#7a2338"/><path d="M19 51Q22 44 31 45L30 49L20 54Z" fill="#ff7f8d" stroke="none"/>' +
      '<ellipse cx="13" cy="24" rx="5" ry="4" fill="#2b1a10"/>' +
      '<circle cx="35" cy="25" r="3.6" fill="#2b1a10" stroke="none"/><circle cx="34" cy="23.8" r="1.2" fill="#fff" stroke="none"/><path d="M30 17L39 18" stroke-width="3"/>' +
      '<path d="M46 14Q60 8 65 24Q67 40 58 42Q50 40 49 28Z" fill="#74401a"/></svg>';
    const WAVE = '<svg class="emScr" viewBox="0 0 100 100" fill="none" stroke="#f2762e" stroke-width="11" stroke-linecap="round"><path d="M76 30Q62 50 76 70M52 18Q32 50 52 82M28 6Q2 50 28 94"/></svg>';
    // 장면: [그림, x%, y%, 크기(cqw), 꾸밈, 회전]
    ctx.SCENES = [
      { f: "joy", t: "생일 선물을 받았어요!", no: ["surprise"], it: [["🎁", 66, 60, 24, "hop"], ["🎈", 84, 26, 13, "float"], ["🎀", 52, 30, 10, "float"]] },
      { f: "joy", t: "강아지가 꼬리를 흔들며 달려왔어요!", no: ["surprise", "fear"], it: [["🐶", 68, 60, 22, "hop"], ["💛", 82, 30, 10, "float"], ["🐾", 50, 82, 8]] },
      { f: "joy", t: "엄마가 맛있는 케이크를 만들어 줬어요!", no: ["surprise"], bg: "emIn", it: [["🍰", 68, 60, 22], ["✨", 82, 36, 10, "float"]] },
      { f: "joy", t: "놀이터에서 미끄럼틀을 슝 탔어요!", no: ["surprise", "fear"], it: [["🛝", 68, 56, 30], ["☀️", 86, 16, 12, "float"]] },
      { f: "joy", t: "오늘은 하얀 눈이 펑펑 와요.", no: ["surprise"], bg: "emSnow", it: [["⛄", 68, 60, 24, "hop"], ["❄️", 84, 22, 10, "float"], ["❄️", 54, 30, 8, "float"]] },
      { f: "joy", t: "스티커를 받았어요!", no: ["surprise"], bg: "emIn", it: [["🌟", 66, 50, 22, "hop"], ["✨", 84, 26, 10, "float"], ["💛", 52, 28, 9, "float"]] },
      { f: "joy", t: "다 같이 노래해요!", no: ["shy"], it: [["🎵", 64, 34, 14, "float"], ["🎶", 82, 52, 14, "float"], ["🐻", 72, 68, 18, "hop"]] },
      { f: "joy", t: "잘 만들었어요!", no: ["surprise"], it: [["🏰", 68, 58, 24], ["✨", 84, 28, 10, "float"], ["🚩", 70, 26, 9]] },
      { f: "sad", t: "아이스크림을 땅에 툭 떨어뜨렸어요.", no: ["surprise", "angry"], it: [["🍦", 64, 78, 18, "", 160], ["💧", 52, 40, 8, "float"]] },
      { f: "sad", t: "풍선이 하늘로 날아가 버렸어요.", no: ["surprise", "angry"], it: [["🎈", 72, 22, 16, "float"], ["☁️", 88, 12, 12]] },
      { f: "sad", t: "아끼는 장난감 자동차가 부서졌어요.", no: ["angry"], bg: "emIn", it: [["🚗", 66, 68, 20, "", 30], ["⚙️", 82, 80, 8, "", 20], ["💧", 50, 38, 8, "float"]] },
      { f: "sad", t: "넘어져서 무릎이 아파요.", no: ["surprise", "fear"], it: [["🩹", 66, 64, 18, "", -20], ["💧", 50, 38, 8, "float"], ["🪨", 82, 82, 10]] },
      { f: "sad", t: "비가 와서 밖에서 못 놀아요.", no: ["angry"], bg: "emIn", it: [["🌧️", 72, 26, 20, "float"], ["🛝", 76, 68, 18], ["💧", 50, 38, 8, "float"]] },
      { f: "angry", lv: 3, t: "친구가 내 장난감을 확 뺏어 갔어요!", no: ["sad", "surprise"], it: [["🏃", 76, 56, 20, "run"], ["🧸", 66, 50, 11, "run"]] },
      { f: "angry", t: "열심히 쌓은 블록 탑을 누가 쾅 무너뜨렸어요!", no: ["sad", "surprise"], bg: "emIn", it: [["🧱", 62, 80, 12, "", 30], ["🧱", 76, 76, 12, "", -20], ["🧱", 70, 60, 11, "", 60], ["💥", 72, 40, 14]] },
      { f: "angry", t: "동생이 내 과자를 몰래 다 먹었어요!", no: ["sad", "surprise"], bg: "emIn", it: [["👶", 74, 58, 20, "hop"], ["🍪", 60, 80, 10, "", 20], ["🥣", 86, 78, 12]] },
      { f: "angry", t: "줄을 서 있는데 친구가 새치기했어요!", no: ["sad", "surprise"], it: [["🏃", 62, 56, 18, "run"], ["🐻", 82, 58, 18]] },
      { f: "angry", t: "동생이 내 그림에 마구 낙서를 했어요!", no: ["sad", "surprise"], bg: "emIn", it: [["🖼️", 64, 50, 26], [SCRIB, 64, 50, 22], ["👶", 88, 62, 17, "hop"], ["🖍️", 78, 80, 11, "shake", -30]] },
      { f: "surprise", t: "문을 열었더니 깜짝 생일 파티!", no: ["joy"], bg: "emIn", it: [["🎉", 66, 34, 16, "shake"], ["🎂", 70, 66, 20], ["🎈", 88, 30, 12, "float"]] },
      { f: "surprise", t: "상자를 열었더니 개구리가 폴짝 튀어나왔어요!", no: ["fear", "joy"], it: [["📦", 68, 72, 20], ["🐸", 68, 40, 14, "hop"], ["❗", 50, 24, 10, "shake"]] },
      { f: "surprise", t: "풍선이 갑자기 펑 터졌어요!", no: ["fear", "sad"], it: [["💥", 70, 42, 22, "shake"], ["🎈", 86, 72, 9, "", 70], ["❗", 48, 22, 10, "shake"]] },
      { f: "fear", t: "우르르 쾅쾅! 천둥 번개가 쳐요.", no: ["surprise"], bg: "emDark", it: [["⛈️", 70, 26, 24], ["⚡", 62, 56, 14, "flash"], ["⚡", 84, 60, 12, "flash"]] },
      { f: "fear", t: "깜깜한 밤에 혼자 방에 있어요.", no: ["sad"], bg: "emDark", it: [["🌙", 78, 22, 14], ["🛏️", 70, 74, 22]] },
      { f: "fear", t: "커다란 개가 멍멍 크게 짖어요!", no: ["surprise", "angry"], it: [[BARK, 76, 56, 42, "shake"], [WAVE, 49, 46, 10, "float"]] },
      { f: "shy", t: "친구들 앞에서 혼자 노래를 해요.", no: ["fear", "joy"], bg: "emIn", it: [["🎤", 44, 48, 12, "", -20], ["👀", 72, 50, 12], ["👀", 86, 64, 11], ["👀", 70, 78, 11]] },
      { f: "shy", lv: 3, t: "선생님이 모두 앞에서 이름을 불러 칭찬했어요.", no: ["joy", "surprise"], bg: "emIn", it: [["⭐", 48, 24, 12, "float"], ["👀", 74, 48, 11], ["👀", 86, 70, 11], ["👏", 66, 74, 12, "shake"]] },
    ];
    // 동화책 그림 장면: img = 책/쪽, at = 그 친구 얼굴 자리(%). 말은 그 쪽에 이미 녹음된 문장
    ctx.BOOK_SCENES = [
      { f: "joy", img: "stop/12", at: [46, 43], t: "차례차례 슝! 같이 타니 신나요.", no: ["surprise"] },
      { f: "joy", img: "doctor/12", at: [48, 37], t: "반짝반짝 칭찬 스티커를 받았어요.", no: ["surprise"] },
      { f: "joy", img: "lose/10", at: [74, 37], t: "고마워! 우리 또 같이 놀자!" },
      { f: "joy", img: "dress/12", at: [44, 43], t: "거울 앞에서 짠! 내가 혼자 입었어요!", no: ["surprise"] },
      { f: "joy", img: "sled/11", at: [60, 30], t: "슈우웅! 큰 언덕도 쌩쌩!", no: ["surprise"] },
      { f: "joy", img: "lost/11", at: [46, 43], t: "저기서 엄마가 달려왔어요! 엄마가 꼭 안아 줬어요." },
      { f: "joy", img: "birthday/05", at: [70, 45], t: "엄마가 케이크를 들고 와요. 촛불이 반짝반짝!", no: ["surprise"] },
      { f: "sad", img: "tears/02", at: [71, 43], t: "으앙! 눈물이 뚝뚝 떨어져요.", no: ["fear"] },
      { f: "sad", img: "sled/05", at: [25, 43], t: "꽈당! 뽀글이가 눈에 굴렀어요. 엉엉, 다시는 안 탈래.", no: ["fear", "surprise"] },
      { f: "sad", img: "share/06", at: [25, 45], t: "고슴도치는 시무룩해졌어요.", no: ["shy"] },
      { f: "sad", img: "tears/08", at: [30, 37], t: "앗, 풍선이 훨훨 날아갔어요.", no: ["surprise", "fear"] },
      { f: "sad", img: "farm/10", at: [39, 43], t: "어느새 집에 갈 시간이에요.", no: ["angry", "shy"] },
      { f: "sad", img: "lose/05", at: [30, 48], t: "나도 이기고 싶었는데! 으앙!", no: ["angry"] },
      { f: "sad", img: "baby/07", at: [21, 38], t: "아기가 응애응애 울어요. 엄마가 바빠서 조금 기다려야 해요.", no: ["angry", "fear"] },
      { f: "sad", img: "tidy/04", at: [50, 62], t: "장난감들이 울고 있어요.", no: ["fear"] },
      { f: "angry", img: "makeup/04", at: [33, 30], t: "흥! 너랑 안 놀아!", no: ["sad"] },
      { f: "angry", img: "stop/08", at: [25, 33], t: "싫어, 밀지 마! 그래도 동동이는 자꾸 밀어요.", no: ["sad", "fear"] },
      { f: "angry", img: "stop/03", at: [22, 37], t: "어, 내 트럭! 서로 잡아당겨요.", no: ["sad", "surprise"] },
      { f: "angry", img: "share/05", at: [30, 40], t: "싫어! 다 내 거야!", no: ["sad"] },
      { f: "angry", img: "angry/04", at: [37, 47], t: "소리 질러! 발을 쾅쾅!", no: ["sad", "surprise"] },
      { f: "surprise", img: "angry/02", at: [80, 33], t: "쿵! 탑이 와르르 무너졌어요.", no: ["sad", "angry", "fear"] },
      { f: "surprise", img: "oops/02", at: [61, 30], t: "앗! 우유가 주르륵 넘쳤어요.", no: ["sad", "fear"] },
      { f: "surprise", img: "oops/08", at: [30, 30], t: "그때 보리가 팔에 폴짝! 크레파스가 쭈욱, 삐뚤빼뚤!", no: ["sad", "angry", "fear"] },
      { f: "fear", img: "lost/05", at: [47, 33], t: "구경하다 돌아보니 엄마가 없어요!", no: ["sad", "surprise"] },
      { f: "fear", img: "haircut/02", at: [62, 47], t: "가위는 무서워!", no: ["sad", "angry", "surprise"] },
      { f: "fear", img: "errand/03", at: [32, 43], t: "혼자 갈 수 있을까?", no: ["sad", "shy", "surprise"] },
      { f: "shy", img: "shy/03", at: [41, 53], t: "얼굴이 화끈화끈.", no: ["joy", "fear"] },
      { f: "shy", img: "together/03", at: [23, 38], t: "나도 하고 싶은데…", no: ["joy", "sad", "fear"] },
    ];
    ctx.wrap = U.el("div", "emWrap");
    ctx.box = U.el("div", "emBox");
    ctx.scene = U.el("div", "emScene");
    ctx.box.appendChild(ctx.scene);
    ctx.ans = U.el("div", "qAns emAns");
    ctx.wrap.append(ctx.box, ctx.ans);
    ctx.body.appendChild(ctx.wrap);
    ctx.tap(ctx.scene, () => {
      if (!ctx.cur || ctx.scene.classList.contains("done")) return;
      U.replay(ctx.scene, "say");
      KP.voice.say(ctx.cur.t + " 친구는 어떤 기분일까요?");
    });
    ctx.round = 0;
    ctx.token = 0;
  },
  start(ctx) {
    ctx.round = 0;
    ctx.cur = null;
    ctx.noBook = false;
    this.next(ctx);
  },
  /** 돌봄 동작: 기쁨=박수, 슬픔=토닥토닥, 화남=후~, 놀람=두근두근, 무서움=손 꼭, 부끄러움=반짝
      말("토닥토닥." "후~")은 queue — 돌봄 한마디("슬플 땐 꼭 안아줘요")를 끊지 않고 그 뒤에 */
  doCare(ctx, f, care, scene) {
    const U = KP.u,
      A = KP.audio;
    U.replay(care, "did");
    if (f === "joy") [0, 0.22, 0.44].forEach((w) => A.noise({ dur: 0.07, vol: 0.22, bp: 1800, q: 0.8, when: w }));
    else if (f === "sad") {
      [0, 0.35].forEach((w) => A.noise({ dur: 0.09, vol: 0.12, lp: 500, when: w }));
      if (!ctx.careSaid) KP.voice.say("토닥토닥.", { queue: true });
    } else if (f === "angry") {
      A.noise({ dur: 1.1, vol: 0.1, bp: 900, bpTo: 400, q: 0.6 });
      if (!ctx.careSaid) KP.voice.say("후~", { queue: true });
    } else if (f === "surprise") [0, 0.18, 0.6, 0.78].forEach((w, i) => A.tone(i % 2 ? 70 : 90, { dur: 0.12, vol: 0.22, type: "sine", when: w }));
    else A.melody([["E5", 1], ["G5", 1], ["C6", 2]], { beat: 0.12, inst: "bell", vol: 0.18 });
    ctx.careSaid = true;
    for (let i = 0; i < 4; i++) {
      const h = U.el("span", "emHeart", KP.E(i % 2 ? "💖" : "❤️"));
      h.style.left = 30 + i * 8 + "%";
      h.style.top = "48%";
      h.style.setProperty("--dx", (i - 1.5) * 6 + "cqw");
      h.style.animationDelay = i * 0.1 + "s";
      scene.appendChild(h);
      ctx.after(1500, () => h.remove());
    }
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    let missN = 0;
    ctx.careSaid = false;
    const tok = ++ctx.token;
    let solved = false;
    const pool = lv === 1 ? ["joy", "sad"] : lv === 2 ? ["joy", "sad", "angry", "surprise"] : ["joy", "sad", "angry", "surprise", "fear", "shy"];
    const nC = lv < 3 ? 3 : 4; // 보기는 1단계부터 3개 이상 (열쇠 별 규칙)
    // 같은 장면·같은 기분 연속 피하기 (최근 8장면은 다시 안 나오게)
    // 그림책 장면과 이모지 장면을 번갈아 (부끄러워요·무서워요는 장면이 적어 섞어서)
    ctx.bookTurn = !ctx.bookTurn;
    const src = ctx.bookTurn && !ctx.noBook ? ctx.BOOK_SCENES : ctx.SCENES;
    const cand = src.filter((s) => pool.includes(s.f) && (s.lv || 1) <= lv);
    ctx.recent = ctx.recent || [];
    let sc,
      guard = 0;
    do sc = U.pick(cand);
    while (guard++ < 40 && ((ctx.cur && (sc === ctx.cur || (sc.f === ctx.cur.f && Math.random() < 0.6))) || ctx.recent.includes(sc)));
    ctx.recent = [sc, ...ctx.recent].slice(0, 8);
    ctx.cur = sc;
    const F = ctx.FEEL[sc.f];

    // 장면 그리기
    const el = ctx.scene;
    ctx.pal.classList.remove("yay");
    el.className = "emScene item " + (sc.img ? "book" : sc.bg || "");
    el.innerHTML = "";
    let pic = null;
    if (sc.img) {
      el.style.setProperty("--fx", sc.at[0] + "%");
      el.style.setProperty("--fy", sc.at[1] + "%");
      pic = U.el("img", "emPic");
      pic.alt = "";
      pic.draggable = false;
      // 그림을 못 열면(받기 전·인터넷 없음) 이번엔 이모지 장면으로
      pic.addEventListener("error", () => {
        if (tok !== ctx.token || !ctx._active || missN || solved) return;
        ctx.noBook = true;
        this.next(ctx);
      });
      pic.src = "assets/books/" + sc.img + ".webp";
      el.append(pic, U.el("div", "emRing")); // 동그라미: 누구 마음을 묻는지
    }
    (sc.it || []).forEach(([e, x, y, s, cls, r]) => {
      const it = U.el("div", "emIt " + (cls || ""), e[0] === "<" ? e : KP.E(e));
      it.style.left = x + "%";
      it.style.top = y + "%";
      // 1단계: 작은 단서 그림(💧 💢 ❗ 같은 것)을 더 크게 보여 줌
      it.style.setProperty("--s", (lv === 1 && s < 14 ? Math.round(s * 1.5) : s) + "cqw");
      if (r) it.style.setProperty("--emr", r + "deg");
      el.appendChild(it);
    });
    const hero = U.el("div", "emHero", '<div class="emShirt"></div><div class="emHead"><i class="emCheek l"></i><i class="emCheek r"></i><i class="emBrow l"></i><i class="emBrow r"></i><i class="emEye l"></i><i class="emEye r"></i><b class="emMouth"></b><i class="emTear"></i><i class="emTear r"></i></div><span class="emQ">?</span>');
    if (!sc.img) el.appendChild(hero);
    el.appendChild(U.el("span", "emSnd", KP.E("🔊")));

    ctx.say(sc.t + " 친구는 어떤 기분일까요?");
    // 보기: 같은 단계의 기분에서 먼저 고르고, 모자라면(헷갈리는 기분은 빼므로) 다음 단계 기분으로 채움
    const no = sc.no || [];
    const okF = (f) => f !== sc.f && !no.includes(f);
    let others = U.shuffle(pool.filter(okF));
    if (lv === 1) others = [...others, ...U.shuffle(["angry", "surprise"].filter(okF))];
    others = [...others, ...U.shuffle(Object.keys(ctx.FEEL).filter((f) => okF(f) && !others.includes(f)))];
    const opts = U.shuffle([sc.f, ...others.slice(0, nC - 1)]);
    // 보기는 이야기가 끝나고 "어떤 기분일까요?" 할 때쯤 나옴
    ctx.ans.classList.add("wait");
    ctx.after(U.clamp(sc.t.length * 105, 1400, 2800), () => {
      if (tok !== ctx.token) return;
      ctx.ans.classList.remove("wait");
      btns.forEach((b) => U.replay(b, "pop"));
      A.sfx("pop");
    });
    // 틀린 뒤 도움: 친구 표정을 보여 주고 이야기를 다시
    const help = (f) => {
      const b = btns[opts.indexOf(f)];
      const n = ++missN;
      ctx.after(550, () => b.classList.add("off"));
      ctx.after(700, () => {
        if (tok !== ctx.token || solved) return;
        if (pic) pic.classList.add("near");
        else hero.className = "emHero f-" + sc.f;
        if (n === 1) KP.voice.say(sc.t, { queue: true });
      });
    };
    const btns = ctx.choices(ctx.ans, opts, {
      cls: "emCh",
      render: (f) => '<span class="emFace">' + KP.E(ctx.FEEL[f].face) + '</span><span class="emLbl">' + ctx.FEEL[f].name + "</span>",
      right: (f) => f === sc.f,
      wrongMsg: (f) => {
        help(f);
        const look = "친구 얼굴을 잘 봐요!";
        return "이건 " + ctx.FEEL[f].adj + " 얼굴이에요. " + (KP.voice._natUrls && KP.voice._natUrls(look) ? look : "친구 마음을 다시 생각해 볼까?");
      },
      onRight: async (f, b) => {
        solved = true;
        ctx.hint(null);
        if (pic) el.appendChild(U.el("div", "emBig", KP.E(F.face)));
        else {
          hero.className = "emHero got";
          hero.appendChild(U.el("span", "face", KP.E(F.face)));
        }
        ctx.pal.classList.add("yay"); // 옆의 곰이 만세
        el.classList.add("done"); // 돌봄 말을 이야기 다시 듣기가 자르지 않게
        A.sfx("good");
        ctx.after(500, () => {
          const care = U.el("div", "emCare", KP.E(F.icon));
          // 따라 해 봐요: 누르면 기분에 맞는 소리 + 하트 (장면 다시 읽기와 겹치지 않게 막음)
          care.addEventListener("click", (e) => e.stopPropagation());
          ctx.fast(care, (e) => {
            e.stopPropagation();
            this.doCare(ctx, sc.f, care, el);
          });
          el.appendChild(care);
          A.sfx("sparkle");
        });
        const talk = ctx.say(F.name + "! " + F.care);
        // 돌봄 말이 끝나면 바로 다음으로 (최소 1.8초, 최대 예전 길이)
        await Promise.all([ctx.wait(1800), Promise.race([talk, ctx.wait(12000)])]);
        if (tok !== ctx.token) return;
        ctx.score.add();
        ctx.round++;
        const big = ctx.round % 4 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 마음 박사!" : ["친구 마음을 알았어요!", "맞았어요!", "참 잘했어요!"][((ctx.prN = (ctx.prN || 0) + 1) - 1) % 3] });
        if (ok && tok === ctx.token) this.next(ctx);
      },
    });
    ctx.hint(() => btns.find((b) => b.dataset.right), sc.t + " 이럴 땐 어떤 얼굴일까?");
  },
});
