/* 로켓 발사 — 숫자를 차례대로 눌러 로켓에 힘을 모으고, 발사! 우주를 지나 다른 별에 착륙! (점토 발사장)
   1단계: 1→5 세기 / 2단계: 1→10 세기 / 3단계: 10→1 카운트다운
   - 누를 때마다 큰 숫자 + 목소리, 발사탑 전구가 하나씩 켜지고 로켓이 점점 더 덜덜, 연기 뭉게뭉게
   - 발사: 탑이 비켜나고 불꽃·연기 → 땅이 아래로 멀어짐 → 별·행성 지나기(누르면 반짝!) → 착륙 → 친구가 뿅 내려 인사
   - 가는 곳 5군데(달·화성·얼음 별·사탕 별·꽃 별)가 판마다 바뀜: 땅·꾸밈·지나가는 것·마중 나온 친구·불빛 색이 다름.
     오른쪽 위 동그라미가 이번에 갈 곳 — 누르면 다른 곳으로 바꿀 수 있음(안 눌러도 됨). 차례는 저장(rocket:go)해 열 때마다 이어짐
   - 그림 assets/rocket: bg-l·bg-p(발사장), ship·flame·pad·tower·smoke, land-<별>, stars-far·near, alien·unicorn·saucer·ringed·globe·rock·ice·flag.
     그림은 모두 정사각 틀 가운데에 맞춘 것 → 같은 이름으로 바꿔 끼우면 됨(창 자리는 아래 --wx·--wy·--wr) */
"use strict";
KP.game({
  id: "rocket",
  icon: "🚀",
  art: "clay",
  name: "로켓 발사",
  cat: "play",
  levels: 3,
  hardMiss: 4, // 한 판에 숫자를 5~10번 누르니, 4번 넘게 틀린 판만 "힘들었던 판"으로 침 (기본 2)
  score: "🚀",
  setup(ctx) {
    const U = KP.u;
    KP.css("rocket", `
      .rk-scene{flex:1;min-height:0;position:relative;margin:0 12px 8px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);--wx:50%;--wy:44.3%;--wr:11.2%;
        background:linear-gradient(180deg,#0c1140 0%,#1b2168 45%,#3a2f86 80%,#5a3f96 100%)}
      .rk-scene.reset,.rk-scene.reset *{transition:none!important} /* 새 판은 로켓이 바로 발사대에 (예전엔 하늘에서 스르르 내려오는 중에 숫자를 눌렀음) */
      .rk-scene img{pointer-events:none;-webkit-user-drag:none;display:block}
      .rk-cam{position:absolute;inset:0}
      .rk-scene.go .rk-cam{animation:rk-quake .11s linear 14 alternate}
      @keyframes rk-quake{from{transform:translate(-3px,2px)}to{transform:translate(3px,-3px)}}
      /* 우주: 별 두 겹이 다른 빠르기로 흐름 */
      .rk-neb{position:absolute;inset:0;background:radial-gradient(ellipse at 18% 24%,rgba(150,90,200,.42),transparent 46%),radial-gradient(ellipse at 84% 62%,rgba(70,140,220,.38),transparent 48%)}
      .rk-st,.rk-earth,.rk-moon,.rk-rocket{will-change:transform} /* 발사 순간 멈칫하지 않게 층을 미리 만들어 둠 */
      .rk-st{position:absolute;left:0;right:0;top:calc(var(--t)*-1);bottom:0;pointer-events:none;background-size:var(--t) var(--t)}
      .rk-st.far{--t:460px;background-image:url(assets/rocket/stars-far.webp)}
      .rk-st.near{--t:620px;background-image:url(assets/rocket/stars-near.webp)}
      .rk-scene.fly .rk-st{animation:rk-stream 1.1s linear infinite}
      .rk-scene.fly .rk-st.near{animation-duration:.7s}
      @keyframes rk-stream{to{transform:translateY(var(--t))}}
      .rk-dash{position:absolute;left:var(--x);top:-30%;width:5px;height:22%;border-radius:4px;background:linear-gradient(transparent,rgba(255,246,220,.75));opacity:0}
      .rk-scene.fly .rk-dash{animation:rk-dash .55s linear infinite;animation-delay:var(--dl)}
      @keyframes rk-dash{0%{opacity:1;transform:none}100%{opacity:1;transform:translateY(calc(var(--sh)*1.6))}}
      /* 발사장: 통째로 아래로 멀어짐. 위쪽은 우주 색으로 녹아듦 */
      .rk-earth{position:absolute;left:0;right:0;bottom:0;height:var(--eh);pointer-events:none;background:#213082 url(assets/rocket/bg-l.webp) 50% 100%/cover no-repeat} /* 높이는 그림 전체 → 맨 위 밤하늘색이 우주로 이어짐 */
      .rk-scene.tall .rk-earth{background-image:url(assets/rocket/bg-p.webp);background-size:100% 100%}
      .rk-earth::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:calc(var(--sh)*.7);background:linear-gradient(rgba(33,48,130,0),#213082)}
      .rk-scene.fly .rk-earth,.rk-scene.land .rk-earth{transform:translateY(calc(var(--eh) + var(--sh)*.7));transition:transform 1.7s cubic-bezier(.55,.05,.75,.6)}
      .rk-scene.land .rk-earth{visibility:hidden}
      .rk-tw{position:absolute;left:var(--x);bottom:calc(var(--sh)*var(--y));width:var(--p);height:var(--p);animation:rk-tw 2.4s ease-in-out infinite;animation-delay:var(--dl);background:radial-gradient(closest-side,#fff8d8,rgba(255,240,190,.5) 35%,transparent)}
      @keyframes rk-tw{50%{opacity:.15;transform:scale(.6)}}
      .rk-padbase,.rk-tower{position:absolute;aspect-ratio:1}
      .rk-padbase{left:50%;width:var(--pw);margin-left:calc(var(--pw)/-2);bottom:calc(var(--pb) - var(--pw)*.34)}
      .rk-padbase::before{content:"";position:absolute;left:-5%;right:-9%;top:51%;height:22%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,45,20,.6),rgba(40,45,20,0))}
      .rk-tower::before{content:"";position:absolute;left:30%;right:22%;bottom:-2%;height:7%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,45,20,.6),rgba(40,45,20,0))}
      .rk-padbase img,.rk-tower img{position:relative;width:100%;height:100%}
      .rk-tower{height:calc(var(--rs)*1.1);left:calc(50% + var(--rs)*.52);margin-left:calc(var(--rs)*-.55);bottom:calc(var(--pb) + var(--pw)*.04);transform-origin:50% 100%}
      .rk-scene.go .rk-tower{transform:rotate(13deg);transition:transform .5s cubic-bezier(.4,1.5,.5,1)}
      /* 발사탑 전구: 누른 만큼 켜짐 */
      .rk-bulbs{position:absolute;left:50%;top:9%;bottom:7%;width:0;display:flex;flex-direction:column-reverse;justify-content:space-around;align-items:center}
      .rk-bulbs i{flex:0 0 auto;width:var(--bw);height:var(--bw);margin:0 calc(var(--bw)/-2);border-radius:50%;background:radial-gradient(circle at 34% 28%,#f8eedd 0 12%,#c9b8a4 45%,#9b8878);box-shadow:0 2px 3px rgba(60,20,20,.45)}
      .rk-bulbs i.on{background:radial-gradient(circle at 34% 28%,#fff 0 16%,#ffe25e 48%,#f3a51e);box-shadow:0 0 0 3px rgba(255,226,94,.4),0 0 14px 4px rgba(255,214,80,.75);animation:rk-bulb .4s cubic-bezier(.3,1.7,.5,1)}
      @keyframes rk-bulb{0%{transform:scale(.5)}55%{transform:scale(1.6)}}
      /* 도착하는 별 */
      .rk-moon{position:absolute;left:50%;width:var(--lw);margin-left:calc(var(--lw)/-2);aspect-ratio:1280/460;top:calc(100% - var(--lt));background-size:100% 100%;transform:translateY(calc(var(--lt)*1.7));pointer-events:none}
      .rk-moon::after{content:"";position:absolute;left:calc(50% - var(--rs)*.4);width:calc(var(--rs)*.92);top:calc(var(--sk) - var(--rs)*.045);height:calc(var(--rs)*.13);border-radius:50%;background:radial-gradient(closest-side,rgba(40,30,70,.55),rgba(40,30,70,0));opacity:0}
      .rk-scene.landed .rk-moon::after{opacity:1;transition:opacity .15s}
      .rk-scene.land .rk-moon{transform:none;transition:transform 1.8s cubic-bezier(.2,.8,.3,1)}
      .rk-deco{position:absolute;width:var(--ds);height:var(--ds);margin-left:calc(var(--ds)/-2)}
      .rk-deco::before,.rk-pal::before{content:"";position:absolute;left:8%;right:0;bottom:-1%;height:14%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,30,70,.5),rgba(40,30,70,0))}
      .rk-deco img{position:relative;width:100%;height:100%}
      .rk-go{position:absolute;right:12px;top:12px;z-index:6;width:clamp(76px,8.4vw,104px);height:clamp(76px,8.4vw,104px);border-radius:50%;padding:0;border:0;
        box-shadow:0 0 0 5px #fff7e3,0 9px 0 0 #d9c39a,0 12px 14px 4px rgba(10,14,60,.35);background:radial-gradient(circle at 32% 26%,var(--g1),var(--g2) 78%);transition:opacity .4s}
      .rk-go img{position:absolute;left:18%;top:18%;width:64%;height:64%}
      .rk-go:active{transform:translateY(4px) scale(.95)}
      .rk-scene.go .rk-go{opacity:0;pointer-events:none}
      .rk-thing{position:absolute;pointer-events:none;width:var(--w);height:var(--w);top:0;opacity:0;transform:translateY(-130%)}
      .rk-thing img{width:100%;height:100%}
      .rk-scene.fly .rk-thing{pointer-events:auto;touch-action:none;animation:rk-pass 2.6s linear forwards;animation-delay:var(--dl)}
      @keyframes rk-pass{0%{transform:translateY(-130%);opacity:1}100%{transform:translateY(calc(var(--sh) + 30%));opacity:1}}
      .rk-thing.hit>*{animation:rk-hit .6s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rk-hit{50%{transform:scale(1.4) rotate(180deg)}100%{transform:scale(1) rotate(360deg)}}
      .rk-rocket{position:absolute;left:50%;bottom:0;width:var(--rs);height:var(--rs);margin-left:calc(var(--rs)/-2);z-index:3;pointer-events:none;transform:translateY(calc(var(--by)*-1))}
      .rk-scene.fly .rk-rocket{transform:translateY(calc(var(--fy)*-1));transition:transform 1.5s cubic-bezier(.5,0,.4,1)}
      .rk-scene.land .rk-rocket{transform:translateY(calc(var(--ly)*-1));transition:transform 2.1s cubic-bezier(.35,.3,.45,1)}
      .rk-ship{position:absolute;inset:0;transform-origin:50% 100%}
      .rk-ship.shake{animation:rk-shake .09s linear infinite alternate}
      @keyframes rk-shake{from{transform:translate(calc(var(--a,0)*-1px),calc(var(--a,0)*.5px))}to{transform:translate(calc(var(--a,0)*1px),calc(var(--a,0)*-.5px))}}
      .rk-scene.fly .rk-ship{animation:rk-sway 1.5s ease-in-out infinite alternate}
      @keyframes rk-sway{from{transform:translateX(-5%) rotate(-5deg)}to{transform:translateX(5%) rotate(5deg)}}
      .rk-ship.charge{animation:rk-charge .32s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rk-charge{30%{transform:scale(1.07,.92)}65%{transform:scale(.96,1.05)}}
      .rk-scene.landed .rk-ship{animation:rk-thud .55s cubic-bezier(.3,1.4,.5,1)}
      @keyframes rk-thud{25%{transform:scale(1.13,.84)}60%{transform:scale(.96,1.06)}}
      .rk-img{position:absolute;inset:0}
      .rk-img>img{width:100%;height:100%}
      .rk-win{position:absolute;left:var(--wx);top:var(--wy);width:calc(var(--wr)*2);height:calc(var(--wr)*2);margin:calc(var(--wr)*-1) 0 0 calc(var(--wr)*-1);border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 30%,#4d6db4,#243668)}
      .rk-win img{position:absolute;left:5%;top:17%;width:90%;height:90%;animation:rk-look 3.2s ease-in-out infinite}
      @keyframes rk-look{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg) translateY(-4%)}}
      .rk-win::after{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(135deg,rgba(255,255,255,.5) 0 20%,transparent 38%);box-shadow:inset 0 3px 7px rgba(10,20,60,.5)}
      .rk-scene.hello .rk-win img{opacity:0}
      .rk-flame{position:absolute;left:50%;top:91%;width:calc(var(--rs)*.56);height:calc(var(--rs)*.56);margin-left:calc(var(--rs)*-.28);transform-origin:50% 0;transform:scale(.3,0);transition:transform .25s;z-index:-1}
      .rk-flame img{position:relative;width:100%;height:100%}
      .rk-flame::before{content:"";position:absolute;inset:-34% -40%;background:radial-gradient(closest-side,var(--f1),var(--f2) 30%,transparent);opacity:.5}
      .rk-scene.go .rk-flame{transform:scaleY(1);animation:rk-flick .1s linear infinite alternate}
      .rk-scene.land .rk-flame{animation:none;transform:scale(.7,.5)}
      .rk-scene.landed .rk-flame{transform:scale(.3,0)}
      @keyframes rk-flick{from{transform:scale(.94,.92)}to{transform:scale(1.06,1.16)}}
      .rk-puff{position:absolute;width:var(--p);height:var(--p);margin:calc(var(--p)/-2) 0 0 calc(var(--p)/-2);pointer-events:none;z-index:2;background:url(assets/rocket/smoke.webp) 50%/contain no-repeat;animation:rk-puff var(--t) ease-out forwards}
      .rk-puff.f{z-index:4}
      @keyframes rk-puff{0%{transform:scale(.25);opacity:1}65%{opacity:.95}100%{transform:translate(var(--dx),var(--dy)) rotate(40deg) scale(1.5);opacity:0}}
      .rk-big{position:absolute;left:23%;top:42%;transform:translate(-50%,-50%);font-size:clamp(110px,19vw,230px);line-height:1;color:#fffaf0;-webkit-text-stroke:12px #e4573d;paint-order:stroke;white-space:nowrap;
        text-shadow:0 9px 0 #a83420;pointer-events:none;z-index:7;opacity:0}
      .rk-scene.tall .rk-big{left:50%;top:17%;font-size:clamp(110px,25vw,220px)}
      .rk-big.word{color:#ffe25e;font-size:clamp(76px,11.5vw,160px)}
      .rk-scene.tall .rk-big.word{font-size:clamp(84px,21vw,180px)}
      .rk-big.show{animation:rk-big .95s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes rk-big{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}22%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}78%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-65%) scale(.92)}}
      /* 마중 나온 친구(오른쪽)와 타고 온 친구(왼쪽) */
      .rk-pal{position:absolute;bottom:calc(var(--ly) - var(--ps)*.09);width:var(--ps);height:var(--ps);margin-left:calc(var(--ps)/-2);z-index:4;pointer-events:none;opacity:0}
      .rk-pal.host{left:calc(50% + var(--px))}
      .rk-pal.crew{left:calc(50% - var(--px))}
      .rk-pal .b{position:absolute;inset:0;transform-origin:50% 92%}
      .rk-pal .b>img{width:100%;height:100%}
      .rk-pal .b.full>img{width:80%;height:80%;margin:12% 0 0 10%} /* 틀을 꽉 채운 그림은 인형 자세와 키를 맞춤 */
      .rk-pal.host .b{transform:translateY(60%) scale(.3)}
      .rk-scene.hello .rk-pal{opacity:1}
      .rk-scene.hello .host .b{animation:rk-pop .6s cubic-bezier(.3,1.5,.5,1) forwards,rk-hop .7s ease-in-out .6s infinite alternate}
      .rk-scene.hello .crew .b{animation:rk-out .75s cubic-bezier(.4,0,.6,1) both,rk-hop .62s ease-in-out .8s infinite alternate}
      @keyframes rk-pop{0%{transform:translateY(50%) scale(.3)}60%{transform:translateY(-14%) scale(1.06,1.08)}100%{transform:none}}
      @keyframes rk-out{0%{transform:translate(calc(var(--rs)*.62),calc(var(--rs)*-.42)) scale(.35)}50%{transform:translate(calc(var(--rs)*.2),calc(var(--rs)*-.62)) scale(.8) rotate(-150deg)}85%{transform:translate(0,0) rotate(-360deg) scale(1.12,.84)}100%{transform:rotate(-360deg)}}
      @keyframes rk-hop{from{transform:scale(1.03,.96)}to{transform:translateY(-7%) scale(.98,1.03)}}
      .rk-pal .helm{position:absolute;left:21%;top:11%;width:54%;height:54%;border-radius:50%;background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.85) 0 7%,rgba(255,255,255,.12) 20%,rgba(190,225,255,.1) 60%,rgba(215,238,255,.55) 96%);box-shadow:0 0 0 3px rgba(232,241,252,.9)}
      .rk-pal .rk-fl{position:absolute;left:78%;bottom:5%;width:58%;height:58%;transform-origin:20% 100%}
      .rk-pal .rk-fl img{width:100%;height:100%}
      .rk-scene.hello .rk-pal .rk-fl{animation:rk-flag .5s cubic-bezier(.3,1.7,.5,1) .5s both}
      @keyframes rk-flag{0%{transform:translateY(-70%) rotate(-14deg);opacity:0}60%{transform:translateY(4%) scale(1.1,.88);opacity:1}100%{transform:none;opacity:1}}
      /* 조종판 */
      .rk-nums{flex:0 0 auto;display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(6px,1vw,14px);padding:clamp(7px,1vw,12px) clamp(8px,1.4vw,20px) clamp(12px,1.6vw,18px);max-width:calc(100% - 24px);margin:0 auto 10px;
        border-radius:28px;background:radial-gradient(circle at 20% 0,rgba(255,255,255,.22),transparent 55%),linear-gradient(#6c7cc0,#5363a8);box-shadow:inset 0 3px 0 rgba(255,255,255,.3),inset 0 -6px 0 #3f4d8b,0 5px 10px rgba(30,30,80,.28)}
      /* 폰 세로: 늘 다섯 칸씩 (5 하나만 아랫줄로 떨어지지 않게) */
      @media (max-width:599px) and (orientation:portrait){.rk-nums{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding-left:5px;padding-right:5px;width:calc(100% - 12px);max-width:calc(100% - 12px)}.rk-nums .rk-n{width:100%;height:74px;border-radius:20px}}
      /* 작은 폰(너비 380px 아래): 다섯 칸이면 단추가 64px 에 못 미침 → 숫자 5개 이하는 세 칸씩(위 3·아래 2 가운데), 단추가 100px 넘게 */
      @media (max-width:379px) and (orientation:portrait){
        .rk-nums:not(.ten){grid-template-columns:repeat(6,1fr)}
        .rk-nums:not(.ten) .rk-n{grid-column:span 2;height:66px}
        .rk-nums:not(.ten) .rk-n:nth-child(4):nth-last-child(2){grid-column:2/span 2}
        /* 숫자 10개: 다섯 칸 두 줄이면 단추 폭 59px → 네 칸씩 세 줄(4·4·2, 마지막 줄 가운데), 단추 폭 75px 넘게 */
        .rk-nums.ten{grid-template-columns:repeat(8,1fr)}
        .rk-nums.ten .rk-n{grid-column:span 2;height:62px}
        .rk-nums.ten .rk-n:nth-child(9){grid-column:3/span 2}
      }
      /* 숫자 10개: 넓은 화면은 한 줄, 태블릿 세로는 5개씩 두 줄 (1 하나만 아랫줄로 떨어지지 않게) */
      @media (min-width:600px) and (orientation:portrait){.rk-nums.ten{display:grid;grid-template-columns:repeat(5,98px)}.rk-nums.ten .rk-n{width:98px;height:88px}}
      @media (min-width:760px) and (orientation:landscape){
        .rk-nums.ten{display:grid;grid-template-columns:repeat(10,minmax(0,98px));gap:clamp(5px,.9vw,12px);width:100%;max-width:min(1160px,calc(100% - 24px))}
        .rk-nums.ten .rk-n{width:100%}
      }
      .rk-n{width:clamp(72px,8.6vw,104px);height:clamp(72px,8.6vw,98px);border-radius:26px;background:linear-gradient(#fffdf5,#fbeed2);font-size:clamp(42px,5.4vw,62px);line-height:1;color:#23406f;box-shadow:inset 0 3px 0 #fff,0 7px 0 #cdb588,0 10px 10px rgba(20,25,70,.3);
        display:flex;align-items:center;justify-content:center;animation:itemIn .35s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*50ms)}
      .rk-n:active{transform:translateY(5px) scale(.94)}
      .rk-n.next{box-shadow:0 0 0 6px #ffc531,0 9px 0 4px #c98f12}
      .rk-n.done{background:linear-gradient(#ffe887,#ffd24a);color:#8a3d00;box-shadow:inset 0 3px 0 #fff3bd,0 5px 0 #d79a12}
      .rk-n.done::after{content:"";position:absolute}
      @media (min-width:600px){.rk-nums:not(.ten) .rk-n{width:clamp(72px,12vw,150px);height:clamp(72px,min(10vw,15vh),118px);font-size:clamp(44px,6.4vw,76px)}}
      /* 발사장도 판마다 다르게: 저녁 → 아침 → 밤, 배웅하는 친구도 바뀜 */
      .rk-sky{position:absolute;inset:0;pointer-events:none}
      .rk-sky.d1{background:linear-gradient(rgba(255,190,110,0) 30%,rgba(255,196,96,.5) 66%,rgba(255,226,120,.2))}
      .rk-sky.d2{background:linear-gradient(rgba(20,30,130,0),rgba(20,32,140,.5) 45%,rgba(16,30,120,.42))}
      .rk-fan{position:absolute;bottom:calc(var(--pb)*.7);width:var(--fan);height:var(--fan);pointer-events:auto;cursor:pointer}
      .rk-fan.a{left:var(--fa)}.rk-fan.b{right:var(--fb)}
      .rk-fan::before{content:"";position:absolute;left:14%;right:10%;bottom:-4%;height:14%;border-radius:50%;background:radial-gradient(closest-side,rgba(40,45,20,.5),rgba(40,45,20,0))}
      .rk-fan img{position:relative;width:100%;height:100%;object-fit:contain;transform-origin:50% 96%;animation:rk-fan 1.5s ease-in-out infinite alternate}
      .rk-fan.b img{animation-delay:-.8s}
      @keyframes rk-fan{from{transform:rotate(-3deg)}to{transform:rotate(3deg) scale(1.02,.98)}}
      .rk-fan.hop img{animation:rk-fhop .6s cubic-bezier(.3,1.3,.5,1)}
      @keyframes rk-fhop{0%,100%{transform:none}20%{transform:scale(1.16,.8)}55%{transform:translateY(-34%) scale(.93,1.1)}82%{transform:scale(1.08,.92)}}
      /* 순서가 아닌 숫자: 로켓이 푸슉 하고 주저앉고, 불이 안 켜진 전구가 깜빡 */
      .rk-ship.fizz .rk-img{animation:rk-fizz .75s cubic-bezier(.3,1.3,.5,1)}
      @keyframes rk-fizz{0%,100%{transform:none}22%{transform:translateY(3%) scale(1.08,.88)}48%{transform:rotate(-5deg)}72%{transform:rotate(4deg)}}
      .rk-bulbs i.no{animation:rk-no .3s ease-in-out 3}
      @keyframes rk-no{50%{transform:scale(1.45);box-shadow:0 0 0 5px #ff6a4d,0 0 16px 8px rgba(255,120,80,.7)}}
      .rk-nums.off{opacity:.55;pointer-events:none;transition:opacity .4s}
      @media (prefers-reduced-motion:reduce){.rk-tw,.rk-win img,.rk-scene.go .rk-cam{animation:none}}
    `);
    const R = "assets/rocket/",
      C = "assets/clay/";
    const img = (src) => '<img src="' + src + '.webp" alt="" draggable="false">';
    // 가는 곳: say(다가갈 때) / hi(도착 뒤 인사) / msg(축하 글) / pass(지나가는 것 4개) / deco(땅 꾸밈) / g(동그라미 단추 색) / f(불빛 색)
    ctx.PLACES = [
      { k: "moon", name: "달", icon: C + "crescent-moon", say: "달이 보여요! 살살 내려가요~", hi: "달에 도착! 곰돌이 우주인이 안녕~ 하고 손을 흔들어요!", msg: "달 착륙 성공!", who: C + "pose/bear-wave", helm: true,
        g: ["#6f7fd0", "#2f3c86"], f: ["#ffe76a", "#ff9a2e"], pass: [R + "ringed", R + "globe", R + "saucer", C + "star"], deco: [R + "saucer", C + "star", ""] },
      { k: "mars", name: "화성", icon: R + "alien", say: "화성이 보여요! 살살 내려가요~", hi: "화성에 도착! 초록 외계인이 안녕~ 하고 손을 흔들어요!", msg: "화성 도착 성공!", who: R + "alien",
        g: ["#ffb184", "#d5653a"], f: ["#ffd0e8", "#ff5fa8"], pass: [R + "saucer", C + "crescent-moon", R + "ringed", C + "star"], deco: [R + "rock", R + "saucer", R + "rock"] },
      { k: "ice", name: "얼음 별", icon: R + "ice", say: "얼음 별이 보여요! 살살 내려가요~", hi: "얼음 별에 도착! 펭귄이 안녕~ 하고 손을 흔들어요!", msg: "얼음 별 도착 성공!", who: C + "penguin",
        g: ["#5f93d6", "#2c5a9e"], f: ["#c8f6ff", "#3aa8ff"], pass: [R + "globe", R + "ice", R + "ringed", C + "star"], deco: [C + "snowman-without-snow", R + "ice", R + "ice"] },
      { k: "candy", name: "사탕 별", icon: C + "lollipop", say: "사탕 별이 보여요! 살살 내려가요~", hi: "사탕 별에 도착! 토끼가 안녕~ 하고 손을 흔들어요!", msg: "사탕 별 도착 성공!", who: C + "pose/rabbit-wave",
        g: ["#ffd6e6", "#f393b8"], f: ["#fff2a8", "#ff8ac4"], pass: [C + "doughnut", R + "ringed", C + "candy", C + "star"], deco: [C + "lollipop", C + "doughnut", C + "candy"] },
      { k: "flower", name: "꽃 별", icon: C + "tulip", say: "꽃 별이 보여요! 살살 내려가요~", hi: "꽃 별에 도착! 유니콘이 안녕~ 하고 손을 흔들어요!", msg: "꽃 별 도착 성공!", who: R + "unicorn",
        g: ["#d6f0a6", "#8dbb4e"], f: ["#e2ffb0", "#59cf6a"], pass: [C + "rainbow", R + "globe", C + "butterfly", C + "star"], deco: [C + "tulip", C + "sunflower", C + "tulip"] },
    ];
    const TH = ["left:7%;--dl:.2s;--w:var(--w1)", "right:5%;--dl:1s;--w:var(--w2)", "left:20%;--dl:1.7s;--w:var(--w3)", "right:23%;--dl:.6s;--w:var(--w3)"];
    const scene = U.el("div", "rk-scene");
    scene.innerHTML =
      '<div class="rk-cam"><div class="rk-neb"></div><div class="rk-st far"></div><div class="rk-st near"></div>' +
      [12, 30, 67, 88].map((x, i) => '<div class="rk-dash" style="--x:' + x + "%;--dl:-" + [0.1, 0.32, 0.21, 0.45][i] + 's"></div>').join("") +
      '<div class="rk-earth"><div class="rk-sky"></div>' +
      [[11, 9, 0], [32, 14, 0.8], [62, 7, 1.5], [78, 17, 0.4], [90, 30, 1.1]].map((q) => '<div class="rk-tw" style="--x:' + q[0] + "%;--y:" + (1 - q[1] / 100) + ";--p:" + (16 + (q[0] % 3) * 7) + "px;--dl:-" + q[2] + 's"></div>').join("") +
      '<div class="rk-tower">' + img(R + "tower") + '<div class="rk-bulbs"></div></div><div class="rk-padbase">' + img(R + "pad") + '</div><div class="rk-fan a"></div><div class="rk-fan b"></div></div>' +
      TH.map((c) => '<div class="rk-thing" style="' + c + '"></div>').join("") +
      '<div class="rk-moon"></div>' +
      '<div class="rk-rocket"><div class="rk-ship"><div class="rk-flame">' + img(R + "flame") + '</div><div class="rk-img">' + img(R + "ship") + '<div class="rk-win"></div></div></div></div>' +
      '<div class="rk-pal crew"></div><div class="rk-pal host"></div></div>' +
      '<div class="rk-big"></div><button class="rk-go" aria-label="가는 곳 바꾸기"></button>';
    const nums = U.el("div", "rk-nums");
    ctx.body.append(scene, nums);
    // 하늘·로켓을 눌러도 반응 (발사 전에만 — 친구·가는 곳 단추·우주 물건은 스스로 반응). 거듭 누르면 다음에 누를 숫자가 살짝 흔들림
    KP.toy.poke(ctx, scene, { skip: ".rk-fan,.rk-go,.rk-thing", off: () => ctx.flying, friends: () => [U.$(".rk-img", scene)], nudge: () => U.$(".rk-n.next", nums) });
    ctx.scene = scene;
    ctx.nums = nums;
    ctx.cam = U.$(".rk-cam", scene);
    ctx.rocketEl = U.$(".rk-rocket", scene);
    ctx.ship = U.$(".rk-ship", scene);
    ctx.big = U.$(".rk-big", scene);
    ctx.go = U.$(".rk-go", scene);
    ctx.bulbs = U.$(".rk-bulbs", scene);
    // 날아가는 중 처음 나오는 그림 때문에 멈칫하지 않게 미리 풀어 두기
    ctx.warm = {};
    ctx.preload = (list) =>
      list.forEach((src) => {
        if (!src || ctx.warm[src]) return;
        const im = (ctx.warm[src] = new Image());
        im.src = src + ".webp";
        if (im.decode) im.decode().catch(() => {});
      });
    ctx.preload(["flame", "smoke", "flag", "stars-far", "stars-near"].map((n) => R + n));
    /** 이번에 갈 곳 차리기 */
    ctx.setPlace = (i) => {
      const P = (ctx.place = ctx.PLACES[(ctx.placeI = i % ctx.PLACES.length)]);
      const moon = U.$(".rk-moon", scene);
      const crew = (ctx.crew = ["dog", "cat"][ctx.round % 2]);
      ctx.preload(P.pass.concat(P.deco, [P.who, R + "land-" + P.k, C + "pose/" + crew + "-wave"]));
      moon.style.backgroundImage = "url(" + R + "land-" + P.k + ".webp)";
      // 땅 꾸밈: 로켓·친구가 서는 가운데는 비움 (자리는 ctx.size 가 정한 폭 기준 %)
      moon.innerHTML = P.deco.map((e, k) => (e ? '<div class="rk-deco" style="left:' + ctx.decoX[k] + "%;bottom:" + ctx.decoB[k] + "%;--ds:" + ctx.decoS[k] + 'px">' + img(e) + "</div>" : "")).join("");
      ctx.go.style.cssText = "--g1:" + P.g[0] + ";--g2:" + P.g[1];
      ctx.go.innerHTML = img(P.icon);
      scene.style.setProperty("--f1", P.f[0]);
      scene.style.setProperty("--f2", P.f[1]);
      U.$(".rk-win", scene).innerHTML = KP.E(crew === "dog" ? "🐶" : "🐱");
      U.$(".crew", scene).innerHTML = '<div class="b">' + img(C + "pose/" + crew + "-wave") + '<div class="helm"></div></div>';
      U.$(".host", scene).innerHTML = '<div class="b' + (P.who.indexOf("pose/") < 0 ? " full" : "") + '">' + img(P.who) + (P.helm ? '<div class="helm"></div>' : "") + '</div><div class="rk-fl">' + img(R + "flag") + "</div>";
      U.$$(".rk-thing", scene).forEach((t, k) => (t.innerHTML = "<div>" + img(P.pass[k]) + "</div>"));
    };
    // 배웅하는 친구: 판마다 다른 둘, 콕 누르면 폴짝
    const FANS = [["lion-wave", "elephant-happy"], ["pig-wave", "dino-happy"], ["bear-wave", "rabbit-happy"]];
    const fans = U.$$(".rk-fan", scene);
    ctx.dressPad = () => {
      const k = ctx.round % 3;
      U.$(".rk-sky", scene).className = "rk-sky d" + k;
      fans.forEach((f, i) => (f.innerHTML = img(C + "pose/" + FANS[k][i])));
    };
    fans.forEach((f, i) =>
      ctx.fast(f, () => {
        if (ctx.flying) return;
        U.replay(f, "hop");
        ctx.after(620, () => f.classList.remove("hop"));
        KP.audio.tone(360 + i * 120, { to: 720 + i * 160, dur: 0.16, vol: 0.12, type: "triangle" });
      })
    );
    // 가는 곳 바꾸기 (발사 전에만)
    ctx.fast(ctx.go, () => {
      if (ctx.flying) return;
      ctx.setPlace(ctx.placeI + 1);
      KP.store.set("rocket:go", ctx.placeI);
      U.replay(ctx.go, "pop");
      KP.audio.sfx("select");
      KP.voice.say(ctx.place.name + "!");
    });
    // 날아가는 동안 지나가는 것 누르기: 빙글 + 반짝
    let hitN = 0;
    U.$$(".rk-thing", scene).forEach((t) =>
      ctx.fast(t, () => {
        U.replay(t, "hit");
        KP.audio.note(KP.audio.SCALE[7 + (hitN++ % 5)], { inst: "bell", dur: 0.35, vol: 0.25 });
        const r = t.getBoundingClientRect();
        KP.confetti(16, r.left + r.width / 2, r.top + r.height / 2);
      })
    );
    ctx.size = () => {
      const h = scene.clientHeight,
        w = scene.clientWidth;
      if (!h || !w) return;
      const tall = h > w;
      scene.classList.toggle("tall", tall);
      const eh = Math.ceil(tall ? h : Math.max(h, (w * 688) / 1024));
      scene.style.setProperty("--eh", eh + "px");
      const grass = 0.23 * (tall ? h : Math.max(h, (w * 688) / 1024)); // 풀밭 높이(배경 그림의 77% 아래)
      const rs = Math.round(U.clamp(Math.min(h * (tall ? 0.56 : 0.7), w * 0.7), 110, 460)),
        pw = Math.round(rs * 0.98),
        pb = Math.round(Math.max(6, Math.min(grass * 0.36, h * 0.09))), // 발사대 바닥
        lt = Math.round(h * (tall ? 0.3 : 0.33)), // 도착한 별의 땅 높이
        lw = Math.round(Math.max(w * 1.16, h * 1.02)),
        sk = Math.round(lt * 0.26); // 로켓이 땅 꼭대기보다 이만큼 앞(아래)에 섬
      const set = (k, v) => scene.style.setProperty(k, v + "px");
      set("--rs", rs);
      set("--pw", pw);
      set("--pb", pb);
      set("--by", pb + Math.round(pw * 0.2));
      set("--fy", Math.round((h - rs) * 0.56));
      set("--lt", lt);
      set("--lw", lw);
      set("--sk", sk);
      set("--ly", lt - sk);
      const ps = Math.round(Math.min(rs * 0.74, w * 0.42));
      set("--ps", ps);
      const fan = Math.round(Math.min(rs * (tall ? 0.52 : 0.64), w * 0.24));
      set("--fan", fan);
      set("--fa", Math.round(Math.max(4, w / 2 - pw * 0.55 - fan * (tall ? 0.95 : 1.35))));
      set("--fb", Math.round(Math.max(4, w / 2 - pw * (tall ? 0.6 : 0.86) - fan * 1.3)));
      set("--px", Math.round(Math.min(rs * 0.68, w / 2 - ps * 0.3)));
      set("--sh", h);
      set("--bw", Math.round(U.clamp(rs * 0.074, 12, 30)));
      const m = U.clamp(Math.min(w, h) * 0.26, 76, 170);
      set("--w1", Math.round(m));
      set("--w2", Math.round(m * 1.2));
      set("--w3", Math.round(m * 0.74));
      // 땅 꾸밈 자리: 화면에 보이는 폭 안에서 양옆
      const x = (p) => +((((p - 0.5) * w) / lw + 0.5) * 100).toFixed(1),
        lh = (lw * 460) / 1280,
        ds = U.clamp(rs * 0.34, 46, 130);
      ctx.decoX = [x(tall ? 0.11 : 0.09), x(tall ? 0.9 : 0.23), x(tall ? 0.4 : 0.92)];
      ctx.decoS = [Math.round(ds), Math.round(ds * 0.8), Math.round(ds * 1.05)];
      const bt = (y) => +((1 - y / lh) * 100).toFixed(1);
      ctx.decoB = [bt(lt * (tall ? 0.82 : 0.62)), bt(lt * (tall ? 0.7 : 0.88)), bt(lt * (tall ? 0.95 : 0.66))];
      U.$$(".rk-deco", scene).forEach((e, i) => {
        const k = ctx.place && ctx.place.deco[0] === "" ? i + 1 : i;
        e.style.cssText = "left:" + ctx.decoX[k] + "%;bottom:" + ctx.decoB[k] + "%;--ds:" + ctx.decoS[k] + "px";
      });
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.size));
    /** 말이 끝날 때까지(가장 짧게 min, 말이 안 끝나도 max 까지만) 기다림 — 소리가 안 나는 기기에서 멈추지 않게 */
    ctx.heard = (p, min, max) => Promise.all([ctx.wait(min), Promise.race([p || Promise.resolve(), ctx.wait(max)])]);
    ctx.round = 0;
    ctx.SINO = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구", "십"];

    ctx.puff = (n, spread, life) => {
      const sr = scene.getBoundingClientRect(),
        rr = ctx.rocketEl.getBoundingClientRect();
      const x = rr.left - sr.left + rr.width / 2,
        y = rr.bottom - sr.top - rr.height * 0.03;
      const u = rr.height / 300; // 로켓 크기에 맞춰
      for (let i = 0; i < n; i++) {
        const p = U.el("div", "rk-puff" + (i % 3 === 2 ? " f" : ""));
        const dir = Math.random() < 0.5 ? -1 : 1;
        p.style.cssText = "left:" + (x + U.randf(-10, 10)) + "px;top:" + (y + U.randf(-6, 6)) + "px;--p:" + U.randf(56, 104) * u + "px;--dx:" + dir * U.randf(40, spread * 1.7) * u + "px;--dy:" + U.randf(-34, 16) * u + "px;--t:" + (life || U.randf(0.9, 1.6)) + "s";
        ctx.cam.appendChild(p);
        ctx.after((life || 1.6) * 1000 + 100, () => p.remove());
      }
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.size();
    ctx.setPlace(Math.max(0, Math.floor(+KP.store.get("rocket:go", 0)) || 0));
    this.next(ctx);
  },
  next(ctx) {
    const U = KP.u,
      A = KP.audio;
    const lv = ctx.level;
    const seq = lv === 1 ? [1, 2, 3, 4, 5] : lv === 2 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const down = lv === 3;
    let idx = 0,
      busy = false,
      shakeT = 0,
      said = null;
    const turn = (ctx.turn = (ctx.turn || 0) + 1); // 말을 기다리는 사이 나갔다 다시 온 판인지
    const gone = () => !ctx._active || ctx.turn !== turn;
    // 다음 숫자 노란 테두리(.next): 1단계는 늘(안내 판 → 열쇠 별 없음), 2·3단계는 한 번 틀린 뒤부터만
    // (예전엔 모든 단계에서 늘 정답 버튼에 테두리 → 테두리만 따라 눌러도 '깨끗한 판' 열쇠 별)
    let ring = lv === 1;
    const scene = ctx.scene;
    scene.className = "rk-scene reset";
    void scene.offsetWidth;
    ctx.after(60, () => scene.classList.remove("reset"));
    ctx.flying = false;
    ctx.big.classList.remove("show"); // 나갔다 다시 오면 지난 "발사!"가 또 뜨던 것
    ctx.size();
    ctx.ship.style.setProperty("--a", 0);
    ctx.ship.className = "rk-ship";
    ctx.dressPad();
    ctx.bulbs.innerHTML = "<i></i>".repeat(seq.length);
    ctx.nums.classList.remove("off");
    ctx.nums.classList.toggle("ten", seq.length === 10);
    ctx.nums.innerHTML = "";
    scene.querySelectorAll(".rk-puff").forEach((p) => p.remove());
    // 음성은 미리 만든 자연 음성으로: 1단계는 화면 문장 그대로, 2단계(10까지)는 같은 뜻의 있는 문장
    // (새 문장 "1부터 10까지 차례대로 눌러서 로켓에 힘을 모아요!" 은 tools/out/new-voice/rocket.txt)
    const intro = down ? "카운트다운! 10부터 거꾸로 눌러요!" : "1부터 " + seq.length + "까지 차례대로 눌러서 로켓에 힘을 모아요!";
    ctx.say(intro + " 🚀", KP.voice._natUrls && !KP.voice._natUrls(intro) ? "작은 것부터 큰 것까지 차례로 눌러요!" : intro);
    // 숫자 읽기: 카운트다운은 한자어(십·구·팔…), 나머지는 고유어(하나·둘…) — 안내·오답 문장도 같은 말로
    const word = (n) => (down ? ctx.SINO[n] : U.NAT[n]) || String(n);
    const say = (n) => (!down && n === 1 ? "하나!" : word(n)); // 길게 끄는 "하나"(1.1초)는 바로 다음 "둘"에 잘림 → 짧은 "하나!"

    const btns = seq.map((n, i) => {
      const b = U.el("button", "rk-n", String(n));
      b.style.setProperty("--i", i);
      b.dataset.n = n;
      ctx.fast(b, () => {
        if (busy || b.classList.contains("done")) return;
        if (n !== seq[idx]) {
          // "다음은 구예요/다섯이에요"는 자연 음성에 없는 것이 있어, 모든 숫자에 음성이 있는 "다음 숫자 ○를 눌러요!"로
          ctx.miss(b, "다음 숫자 " + KP.u.josa(word(seq[idx]), "을/를") + " 눌러요!");
          ring = true;
          // 왜 아닌지 장면으로: 힘이 안 들어가 로켓이 푸슉, 아직 안 켜진 전구가 깜빡
          U.replay(ctx.ship, "fizz");
          const lamp = ctx.bulbs.children[idx];
          U.replay(lamp, "no");
          ctx.after(900, () => (ctx.ship.classList.remove("fizz"), lamp.classList.remove("no")));
          ctx.puff(3, 60, 0.7);
          A.noise({ dur: 0.4, vol: 0.09, lp: 900 });
          btns[idx].classList.add("next");
          return;
        }
        b.classList.add("done");
        b.classList.remove("next");
        U.replay(b, "jump");
        idx++;
        const pr = idx / seq.length;
        // 큰 숫자 + 목소리
        ctx.big.className = "rk-big";
        ctx.big.textContent = n;
        U.replay(ctx.big, "show");
        said = KP.voice.say(say(n));
        A.note(A.SCALE[Math.min(idx - 1 + (lv === 1 ? 2 : 0), 11)], { inst: "marimba", dur: 0.4, vol: 0.28 });
        // 덜덜 + 연기 + 우르르
        ctx.bulbs.children[idx - 1].className = "on";
        ctx.ship.style.setProperty("--a", (0.6 + pr * 4).toFixed(1));
        ctx.ship.classList.remove("shake");
        U.replay(ctx.ship, "charge");
        ctx.cancel(shakeT);
        shakeT = ctx.after(320, () => {
          ctx.ship.classList.remove("charge");
          if (!scene.classList.contains("fly")) ctx.ship.classList.add("shake");
        });
        ctx.puff(2 + Math.round(pr * 5), 40 + pr * 90);
        A.noise({ dur: 0.35 + pr * 0.4, vol: 0.06 + pr * 0.1, lp: 300 + pr * 500 });
        if (idx < seq.length) {
          if (ring) btns[idx].classList.add("next");
          hint();
        } else launch();
      });
      ctx.nums.appendChild(b);
      return b;
    });
    ctx.size(); // 숫자판이 생긴 뒤의 높이로 다시 (비어 있을 때 재면 로켓이 화면 위로 넘침)
    if (ring) btns[0].classList.add("next");
    const hint = () => ctx.hint(() => btns[idx], "다음 숫자 " + KP.u.josa(word(seq[idx]), "을/를") + " 눌러요!", { answer: true }); // 정답 숫자를 가리킴 → 가리킨 판은 열쇠 별 없음
    hint();

    const launch = async () => {
      busy = true;
      ctx.flying = true;
      const P = ctx.place;
      KP.store.set("rocket:go", (ctx.placeI + 1) % ctx.PLACES.length); // 다음엔 다른 곳으로 (도중에 나가도)
      // 발사 연출이 매 판 같아 길게 느껴지지 않게: 2·3단계는 날아가는·내려가는 기다림을 25% 줄임
      const sp = lv >= 2 ? 0.75 : ctx.round ? 0.88 : 1;
      ctx.hint(null);
      ctx.nums.classList.add("off");
      await ctx.heard(said, 700, 1800);
      if (gone()) return;
      KP.voice.say("발사!");
      ctx.big.className = "rk-big word";
      ctx.big.textContent = "발사!";
      U.replay(ctx.big, "show");
      scene.classList.add("go");
      // 연기 기둥
      for (let k = 0; k < 6; k++) ctx.after(k * 120, () => ctx.puff(5, 170, 1.7));
      A.kick({ vol: 0.6 });
      A.noise({ dur: 2.6, vol: 0.22, lp: 700, attack: 0.2 });
      A.tone(120, { to: 520, dur: 2.4, vol: 0.06, type: "triangle" });
      await ctx.wait(620);
      ctx.ship.classList.remove("shake", "charge");
      scene.classList.add("fly");
      A.sfx("whoosh");
      ctx.ship.style.setProperty("--a", 2);
      await ctx.wait(sp * 1500);
      A.sfx("sparkle");
      KP.voice.say("우와! 우주다!");
      await ctx.wait(sp * 1800);
      // 달 착륙
      scene.classList.remove("fly");
      scene.classList.add("land");
      const near = KP.voice.say(P.say);
      A.tone(700, { to: 300, dur: 1.8, vol: 0.06 });
      await ctx.wait(sp * 2300);
      scene.classList.add("landed");
      ctx.ship.style.setProperty("--a", 0);
      A.noise({ dur: 0.4, vol: 0.12, lp: 600 });
      ctx.puff(8, 120, 1.2);
      await ctx.heard(near, 500, 2500);
      if (gone()) return;
      scene.classList.add("hello");
      A.sfx("levelup");
      // 도착 인사가 축하 말에 잘리지 않게 끝까지 기다림 (예전엔 2.2초만 기다려 "…손을 흔들어요"가 잘렸음)
      await ctx.heard(KP.voice.say(P.hi), 2200, 8000);
      if (gone()) return;
      ctx.score.add();
      ctx.round++;
      const big = ctx.round % 4 === 0;
      if (lv === 1) ctx.noStar(); // 1단계: 다음 숫자가 늘 테두리로 보임(정답 안내) → 열쇠 별 없음
      const ok = await ctx.win({ big, msg: big ? "{부름} 우주 비행사!" : P.msg });
      if (!ok) return;
      ctx.setPlace(ctx.placeI + 1);
      this.next(ctx);
    };
  },
});
