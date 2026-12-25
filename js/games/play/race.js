/* 자동차 경주 — 내 차를 고르고, 화면을 콕콕 연타하면 부릉부릉 달려요! (점토 경주길)
   - 점토 차 5종(경주차·자동차·경찰차·소방차·버스), 바퀴가 진짜로 굴러감, 먼지 폴폴
   - 세상이 뒤로 흐름: 먼 언덕(느리게) → 응원하는 친구(중간) → 길(빠르게) → 앞쪽 꽃(더 빠르게). 결승선은 오른쪽에서 다가옴.
     달린 만큼은 위쪽 작은 길 지도로 보임. 세로 화면도 같은 옆모습(길이 흐르므로 폭이 좁아도 달리는 느낌)
   - 출발 신호등 → 결승 깃발. 상대 차는 대부분 아이가 이길 수 있게 (단계마다 조금씩 빨라짐)
   - 경주마다 배경(들판·가을·눈밭·밤길)과 상대 친구가 바뀜, 두 번째 경주부터는 바로 셋·둘·하나
   - 지면 "아깝다! 다시 해 볼까?" — 벌 없음, 다음 판은 상대가 조금 더 느긋해짐
   - 그림 assets/race: car-<이름>(정사각 틀, 바퀴 없음)·wheel·kid·light·flag·cone·tyres·trophy·road(좌우로 이어짐)·far-0~3(좌우로 이어짐).
     차 그림을 바꿔 끼우면 CARS 의 g(바퀴가 땅에 닿는 높이)·wx(두 바퀴 가운데)·drv(운전하는 친구 자리)만 맞출 것 */
"use strict";
KP.game({
  id: "race",
  icon: "🏎️",
  art: "clay",
  name: "자동차 경주",
  cat: "play",
  levels: 3,
  score: "🏁",
  setup(ctx) {
    const U = KP.u,
      A = KP.audio;
    const R = "assets/race/",
      C = "assets/clay/";
    const img = (src, c) => "<img" + (c ? ' class="' + c + '"' : "") + ' src="' + src + '.webp" alt="" draggable="false">';
    KP.css("race", `
      .rc-board{flex:1;min-height:0;position:relative;margin:0 12px 12px;border-radius:24px;overflow:hidden;box-shadow:var(--shadow);touch-action:none;
        --grass:#b8be4c;--sky:#93b7e0;--far:url(assets/race/far-0.webp);--gr:url(assets/race/grass-0.webp);background:linear-gradient(var(--sky) 30%,var(--grass) 30%)}
      .rc-board.t1{--grass:#f9b858;--sky:#9baac1;--far:url(assets/race/far-1.webp);--gr:url(assets/race/grass-1.webp)}
      .rc-board.t2{--grass:#e3e9ee;--sky:#8bb3e7;--far:url(assets/race/far-2.webp);--gr:url(assets/race/grass-2.webp)}
      .rc-board.t3{--grass:#3a4849;--sky:#30469c;--far:url(assets/race/far-3.webp);--gr:url(assets/race/grass-3.webp)}
      .rc-board img{pointer-events:none;-webkit-user-drag:none;display:block}
      .rc-far,.rc-road,.rc-grass{position:absolute;left:0;will-change:transform;pointer-events:none}
      .rc-far{top:0;height:var(--fh);width:calc(100% + var(--fw));background:var(--far) 0 0/var(--fw) var(--fh) repeat-x}
      .rc-grass{top:calc(var(--rt) + var(--rh) - 2px);bottom:0;width:calc(100% + var(--gw));background:var(--gr) 0 0/var(--gw) 100% repeat-x}
      .rc-road{top:var(--rt);height:var(--rh);width:calc(100% + var(--rw));background:url(assets/race/road.webp) 0 0/var(--rw) var(--rh) repeat-x}
      .rc-shade{position:absolute;left:0;right:0;pointer-events:none}
      .rc-shade.a{top:calc(var(--rt) + var(--rh));height:14px;background:linear-gradient(rgba(50,35,20,.35),rgba(50,35,20,0))}
      .rc-shade.n{display:none;top:var(--rt);height:var(--rh);background:rgba(22,26,84,.42)}
      .rc-board.t3 .rc-shade.n{display:block}
      .rc-it{position:absolute;left:0;top:0;will-change:transform;pointer-events:none}
      .rc-it .in{position:relative;width:var(--w);height:var(--w)}
      .rc-it .in::before,.rc-car::before{content:"";position:absolute;left:14%;right:4%;bottom:3%;height:13%;border-radius:50%;background:radial-gradient(closest-side,rgba(50,35,20,.5),rgba(50,35,20,0))}
      .rc-it img{position:relative;width:100%;height:100%}
      .rc-it.pal img{transform-origin:50% 92%;animation:rc-cheer .42s ease-in-out infinite alternate;animation-delay:var(--dl)}
      @keyframes rc-cheer{from{transform:scale(1.05,.93)}to{transform:translateY(-9%) scale(.97,1.05)}}
      .rc-board.idle .rc-it.pal img{animation-duration:1.5s}
      .rc-board.t3 .rc-it.pal img{opacity:.93}
      .rc-line{position:absolute;left:0;pointer-events:none;will-change:transform}
      .rc-start{top:calc(var(--rt) + var(--rh)*.095);height:calc(var(--rh)*.805);width:12px;margin-left:-6px;border-radius:6px;background:#fbf0d8;box-shadow:2px 3px 0 rgba(40,35,50,.35)}
      .rc-finish{top:calc(var(--rt) + var(--rh)*.095);height:calc(var(--rh)*.805);width:var(--fz);margin-left:calc(var(--fz)/-2);border-radius:6px;box-shadow:2px 3px 0 rgba(40,35,50,.35);
        background:conic-gradient(#403d47 25%,#fbf0d8 0 50%,#403d47 0 75%,#fbf0d8 0) 0 0/calc(var(--fz)*.6667) calc(var(--fz)*.6667)}
      .rc-flag{position:absolute;width:var(--fs);height:var(--fs);left:50%;transform-origin:9% 100%;animation:rc-flag .7s ease-in-out infinite alternate}
      .rc-flag img{width:100%;height:100%}
      .rc-flag.a{bottom:calc(100% - 6px);margin-left:calc(var(--fs)*-.1)}
      @keyframes rc-flag{from{transform:rotate(-3deg)}to{transform:rotate(5deg) skewY(-3deg)}}
      /* 차: 상자 바닥 = 바퀴가 땅에 닿는 곳 */
      .rc-car{position:absolute;left:0;top:0;width:var(--cw);height:calc(var(--cw)*.62);z-index:3;will-change:transform}
      .rc-car::before{left:0;right:-5%;bottom:-7%;height:21%}
      .rc-car.hintGlow{position:absolute;border-radius:20px}
      .rc-in{position:absolute;inset:0;transform-origin:22% 88%}
      .rc-body{position:absolute;inset:0;animation:rc-bob .16s ease-in-out infinite alternate;transform-origin:50% 100%}
      .rc-car.idle .rc-body{animation-duration:.55s}
      @keyframes rc-bob{to{transform:translateY(-1.6%)}}
      .rc-car.kick .rc-in{animation:rc-kick .24s cubic-bezier(.3,1.5,.5,1)}
      @keyframes rc-kick{35%{transform:rotate(-3.2deg) scale(1.06,.93)}}
      .rc-car.win .rc-in{animation:rc-wheelie 1.15s cubic-bezier(.35,1.2,.5,1)}
      @keyframes rc-wheelie{0%,100%{transform:none}25%{transform:rotate(-24deg)}42%{transform:rotate(-19deg)}58%{transform:rotate(-25deg)}80%{transform:rotate(3deg) scale(1.05,.92)}}
      .rc-car.lose .rc-body{animation:rc-lose .5s ease-out forwards}
      @keyframes rc-lose{to{transform:scale(1.03,.94) rotate(1.5deg)}}
      .rc-sq{position:absolute;left:0;width:100%;height:calc(var(--cw)*1);bottom:calc(var(--g)*-1)}
      .rc-sq img{width:100%;height:100%}
      .rc-drv{position:absolute;transform:translate(-50%,-50%)}
      .rc-drv.w{overflow:hidden;border-radius:18%}
      .rc-drv img,.rc-drv .e{position:absolute;left:0;top:0;width:100%;height:auto;display:block}
      .rc-drv.w img,.rc-drv.w .e{left:9%;top:4%;width:82%}
      .rc-drv.body .e{width:132%;left:-16%;top:-6%} /* 펭귄은 온몸 그림 → 머리가 보이게 */
      .rc-car.win .rc-drv{animation:rc-yay .3s ease-in-out 4 alternate}
      @keyframes rc-yay{to{transform:translate(-50%,-66%) rotate(8deg)}}
      .rc-wh{position:absolute;width:23%;aspect-ratio:1;bottom:-.4%;margin-left:-11.5%}
      .rc-wh img{width:100%;height:100%}
      .rc-beam{display:none;position:absolute;left:92%;top:26%;width:85%;height:62%;background:linear-gradient(90deg,rgba(255,240,170,.62),rgba(255,240,170,0));clip-path:polygon(0 38%,100% 0,100% 100%,0 62%)}
      .rc-board.t3 .rc-beam{display:block}
      .rc-dust{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px;opacity:0;pointer-events:none;z-index:4;background:url(assets/rocket/smoke.webp) 50%/contain no-repeat}
      .rc-wind{position:absolute;height:5px;border-radius:3px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75));opacity:0;pointer-events:none;z-index:4}
      .rc-board.fastgo .rc-wind{animation:rc-wind .42s linear infinite;animation-delay:var(--dl)}
      @keyframes rc-wind{0%{opacity:0;transform:translateX(60vw)}20%{opacity:.9}100%{opacity:0;transform:translateX(-40vw)}}
      .rc-snow{display:none;position:absolute;top:-14px;width:var(--p);height:var(--p);border-radius:50%;background:#fff;pointer-events:none;z-index:5;animation:rc-snow var(--t) linear infinite;animation-delay:var(--dl)}
      .rc-board.t2 .rc-snow{display:block}
      @keyframes rc-snow{to{transform:translate(-14vw,100vh)}}
      /* 길 지도: 어디쯤 왔는지 */
      .rc-map{position:absolute;left:50%;top:clamp(8px,1.6vh,14px);width:min(46%,460px);height:clamp(24px,3.6vh,32px);transform:translateX(-50%);z-index:5;pointer-events:none;border-radius:99px;background:#fff7e3;box-shadow:0 4px 0 #d9c39a,0 7px 10px rgba(30,40,60,.22);transition:opacity .3s}
      .rc-board.tall .rc-map{width:70%}
      .rc-board.idle .rc-map{opacity:0}
      .rc-map::before{content:"";position:absolute;left:14px;right:14px;top:50%;height:8px;margin-top:-4px;border-radius:4px;background:repeating-linear-gradient(90deg,#9a94a4 0 16px,#c9c2cc 16px 24px)}
      .rc-map b{position:absolute;left:0;top:50%;width:var(--mz);height:var(--mz);margin-top:calc(var(--mz)*-.5);--mz:clamp(34px,5.4vh,46px);border-radius:50%;background:#fff;overflow:hidden;box-shadow:0 0 0 3px #8a86c9}
      .rc-map b.m{box-shadow:0 0 0 4px #e4573d;z-index:2}
      .rc-map b img,.rc-map b .e{width:100%;height:100%;display:block}
      .rc-map>img{position:absolute;right:-24px;bottom:-14%;width:clamp(32px,4.8vh,42px)}
      .rc-light{position:absolute;left:50%;top:clamp(46px,9vh,76px);width:clamp(190px,25vw,330px);aspect-ratio:1/.56;margin-left:calc(clamp(190px,25vw,330px)/-2);z-index:6;pointer-events:none;transition:transform .45s cubic-bezier(.5,-.3,.7,1),opacity .4s}
      .rc-light img{position:absolute;left:0;top:-39%;width:100%}
      .rc-light i{position:absolute;top:40.5%;width:18.5%;aspect-ratio:1;border-radius:50%;margin:-9.25% 0 0 -9.25%}
      .rc-light i:nth-of-type(1){left:23.5%}.rc-light i:nth-of-type(2){left:50%}.rc-light i:nth-of-type(3){left:76.5%}
      .rc-light i.r{background:radial-gradient(circle at 34% 28%,#ffd0c4 0 12%,#ff5a41 48%,#d1301c);box-shadow:0 0 22px 5px rgba(255,80,50,.75)}
      .rc-light i.g{background:radial-gradient(circle at 34% 28%,#e8ffd9 0 12%,#62dd62 48%,#2fa344);box-shadow:0 0 24px 7px rgba(90,230,100,.8)}
      .rc-light i.r,.rc-light i.g{animation:rc-lamp .3s cubic-bezier(.3,1.7,.5,1)}
      @keyframes rc-lamp{0%{transform:scale(.6)}60%{transform:scale(1.2)}}
      .rc-light.hide{opacity:0;transform:translateY(-120%)}
      .rc-big{position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);font-size:clamp(96px,17vw,210px);line-height:1;color:#fffaf0;-webkit-text-stroke:12px #e4573d;paint-order:stroke;text-shadow:0 8px 0 #a83420;z-index:7;pointer-events:none;white-space:nowrap;opacity:0}
      .rc-big.word{font-size:clamp(76px,12vw,160px);color:#ffe25e}
      .rc-board:not(.tall) .rc-big.l{left:33%}
      .rc-board.tall .rc-big{top:88.5%;font-size:clamp(100px,21vw,190px)}
      .rc-board.tall .rc-big.word{top:84.5%;font-size:clamp(76px,18vw,170px)}
      .rc-big.show{animation:rc-big 1.1s cubic-bezier(.2,1.6,.4,1) forwards}
      @keyframes rc-big{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0}}
      .rc-tap{position:absolute;right:2.4%;bottom:clamp(12px,3.4%,30px);z-index:6;display:flex;align-items:center;gap:8px;font-size:clamp(24px,3.2vw,38px);color:#fff;background:radial-gradient(circle at 30% 0,#ff9a7d,#ee5f43 60%);border-radius:999px;padding:12px 26px 12px 18px;box-shadow:inset 0 3px 0 rgba(255,255,255,.4),0 8px 0 #b53d27,0 14px 14px rgba(60,20,10,.28);pointer-events:none;animation:rc-tap .4s ease-in-out infinite alternate}
      .rc-board.tall .rc-tap{right:auto;left:50%;margin-left:-104px;width:208px;justify-content:center;font-size:32px;padding:8px 20px 8px 14px;bottom:2.2%}
      @keyframes rc-tap{to{transform:translateY(5px) scale(1.05,.95)}}
      .rc-cup{position:absolute;left:50%;bottom:88%;width:calc(var(--cw)*.42);margin-left:calc(var(--cw)*-.21);z-index:5;animation:rc-cup 1.2s cubic-bezier(.3,1.5,.5,1) both}
      .rc-cup img{width:100%}
      @keyframes rc-cup{0%{transform:translateY(-260%) rotate(-30deg);opacity:0}45%{opacity:1;transform:translateY(8%) rotate(6deg) scale(1.1,.9)}70%{transform:translateY(-8%) rotate(-4deg)}100%{transform:none}}
      /* 차 고르기 */
      .rc-pick{position:absolute;inset:0;z-index:8;background:rgba(255,248,230,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3vh,30px);padding:12px}
      .rc-pick h2{font-weight:400;font-size:clamp(28px,4vw,46px);line-height:1.1;color:#5b3a24;background:#fff7e3;border-radius:22px;padding:10px 30px;box-shadow:0 6px 0 #d9c39a,0 10px 14px rgba(60,40,20,.22)}
      .rc-opts{display:flex;flex-wrap:wrap;gap:clamp(10px,1.5vw,20px);justify-content:center;width:100%}
      .rc-opt{position:relative;width:clamp(140px,17.4vw,250px);padding:14px 8px 12px;background:radial-gradient(ellipse at 50% 66%,#e9d6b0 0 34%,transparent 60%),linear-gradient(#fffaf0,#f8e9cb);border-radius:28px;box-shadow:inset 0 3px 0 #fff,0 9px 0 #cdb588,0 14px 14px rgba(60,40,20,.24);display:flex;flex-direction:column;align-items:center;gap:10px;
        font-size:clamp(17px,2.1vw,27px);line-height:1.15;color:#5b3a24;animation:itemIn .4s backwards cubic-bezier(.2,1.4,.4,1);animation-delay:calc(var(--i)*70ms)}
      .rc-opt .rc-car{position:relative;z-index:0;--cw:clamp(118px,calc(17.4vw - 24px),222px)}
      .rc-opt .rc-beam{display:none!important}
      .rc-opt:active{transform:translateY(5px) scale(.96)}
      /* 눌리면 단추가 작아져(5px 내려가고 96%) 가장자리를 누른 손가락이 단추 밖이 됨 → 골라지지 않던 것. 누르는 동안만 안 보이는 테두리로 누름 자리를 지킴 */
      .rc-opt:active::after{content:"";position:absolute;inset:-10px -6px -3px}
      .rc-opt.sel{box-shadow:0 0 0 7px #ffc531,0 9px 0 7px #c98f12}
      @media (orientation: portrait) and (min-width: 481px){
        .rc-opt{width:30%;font-size:26px}
        .rc-opt .rc-car{--cw:25vw}
      }
      @media (orientation: portrait) and (max-width: 480px){
        .rc-pick{justify-content:flex-start;overflow-y:auto;padding:16px 8px 16px;gap:14px}
        .rc-pick h2{font-size:26px;flex:0 0 auto;text-align:center;padding:8px 20px}
        .rc-opts{gap:16px 10px}
        .rc-opt{width:calc(50% - 6px);padding:8px 4px 8px;font-size:18px;gap:6px}
        .rc-opt .rc-car{--cw:138px}
      }
      @media (orientation: landscape) and (max-height: 500px){
        .rc-pick{gap:12px;padding:8px}
        .rc-pick h2{font-size:24px;padding:6px 22px}
        .rc-opt{width:17.6%;padding:8px 4px 8px;gap:4px}
        .rc-opt .rc-car{--cw:clamp(104px,calc(17vw - 24px),150px)}
      }
      @media (prefers-reduced-motion:reduce){.rc-snow,.rc-wind{display:none!important}}
    `);
    // 차 (오른쪽을 보는 옆모습). g: 그림 아래 여백(차 길이 대비, 바퀴 바닥까지) / wx: 뒤·앞 바퀴 가운데(%) /
    // drv: 운전하는 친구 [가운데 x%, 땅에서 높이(차 길이의 %), 크기%, 창문이면 [폭%, 높이%]]
    ctx.CARS = [
      { key: "race", name: "경주용 자동차", g: 0.283, wx: [23.8, 77.4], drv: [51.5, 37.5, 27] },
      { key: "blue", name: "파란 자동차", g: 0.26, wx: [22.5, 77.3], drv: [48.5, 42.5, 27] },
      { key: "police", name: "경찰차", g: 0.208, wx: [22.5, 77.2], drv: [49.5, 43, 27] },
      { key: "fire", name: "소방차", g: 0.22, wx: [22.4, 76.5], drv: [85, 31.5, 16, [16, 12]] },
      { key: "bus", name: "노란 버스", g: 0.227, wx: [22.4, 76.7], drv: [80, 35.5, 17, [21, 12.6]] },
    ];
    const face = (d) => (d === "kid" ? img(R + "kid") : KP.E(d));
    ctx.carHTML = (c, driver) => {
      const [x, y, sz, win] = c.drv;
      const dv = '<div class="rc-drv' + (win ? " w" : "") + (driver === "🐧" ? " body" : "") + '" style="left:' + x + "%;bottom:calc(var(--cw)*" + (y / 100 - (win ? win[1] : sz) / 100).toFixed(4) + ");width:calc(var(--cw)*" + (win ? win[0] : sz) / 100 + ");height:calc(var(--cw)*" + (win ? win[1] : sz) / 100 + ')">' + face(driver) + "</div>";
      const sq = '<div class="rc-sq" style="--g:calc(var(--cw)*' + c.g + ')">' + img(R + "car-" + c.key) + "</div>";
      return '<div class="rc-in"><div class="rc-beam"></div><div class="rc-body">' + (win ? sq + dv : dv + sq) + "</div>" + c.wx.map((w) => '<div class="rc-wh" style="left:' + w + '%">' + img(R + "wheel") + "</div>").join("") + "</div>";
    };

    const board = U.el("div", "rc-board idle");
    board.dataset.tap = "1";
    board.innerHTML =
      '<div class="rc-far"></div><div class="rc-mids"></div><div class="rc-grass"></div><div class="rc-road"></div><div class="rc-shade a"></div><div class="rc-shade n"></div>' +
      '<div class="rc-line rc-start"></div><div class="rc-line rc-finish"><div class="rc-flag a">' + img(R + "flag") + "</div></div>" +
      '<div class="rc-cars"></div><div class="rc-fronts"></div>' +
      [[38, 0], [52, 0.13], [66, 0.27], [80, 0.35]].map((q) => '<div class="rc-wind" style="top:' + q[0] + "%;left:" + (q[0] % 30) * 2 + "%;width:" + (90 + q[0]) + "px;--dl:-" + q[1] + 's"></div>').join("") +
      Array.from({ length: 10 }, (_, i) => '<div class="rc-snow" style="left:' + ((i * 37) % 110) + "%;--p:" + (6 + ((i * 5) % 8)) + "px;--t:" + (5 + (i % 4)) + "s;--dl:-" + i * 0.9 + 's"></div>').join("") +
      '<div class="rc-map"><b class="o"></b><b class="m">' + img(R + "kid") + "</b>" + img(R + "flag") + "</div>" +
      '<div class="rc-light hide">' + img(R + "light") + '<i></i><i></i><i></i></div><div class="rc-big"></div><div class="rc-tap">' + KP.E("👆") + "콕콕!</div>";
    const me = U.el("div", "rc-car idle");
    const opp = U.el("div", "rc-car idle");
    U.$(".rc-cars", board).append(opp, me);
    const pick = U.el("div", "rc-pick", "<h2>어떤 차를 탈까요?</h2>");
    // 차 고르는 화면의 빈 곳을 눌러도 반응. 거듭 누르면 차들이 살짝 흔들림
    KP.toy.poke(ctx, pick, { skip: ".rc-opt", nudge: () => [...pick.querySelectorAll(".rc-opt")] });
    const opts = U.el("div", "rc-opts");
    pick.appendChild(opts);
    board.appendChild(pick);
    ctx.body.appendChild(board);
    Object.assign(ctx, { board, me, opp, pick, opts, light: U.$(".rc-light", board), bigEl: U.$(".rc-big", board), tapEl: U.$(".rc-tap", board) });
    const farEl = U.$(".rc-far", board),
      roadEl = U.$(".rc-road", board),
      grassEl = U.$(".rc-grass", board),
      startEl = U.$(".rc-start", board),
      finEl = U.$(".rc-finish", board),
      mapEl = U.$(".rc-map", board),
      mapMe = U.$(".m", mapEl),
      mapOpp = U.$(".o", mapEl);
    // 달리는 중 처음 나오는 그림 때문에 멈칫하지 않게 미리 풀어 두기
    ctx.warm = ["far-1", "far-2", "far-3", "grass-1", "grass-2", "grass-3", "road", "trophy", "flag"].map((n) => {
      const im = new Image();
      im.src = R + n + ".webp";
      if (im.decode) im.decode().catch(() => {});
      return im;
    });

    /** 길가에 서 있는 것들: 뒤(울타리와 길 사이)·앞(길 아래 풀밭). 배경마다 다름 */
    ctx.props = (t) => {
      const P = (k) => [C + "pose/" + k + "-happy", 1, "pal"];
      const extra = [[C + "sunflower", 0.72], [C + "jack-o-lantern", 0.5], [C + "snowman-without-snow", 0.85], [C + "star", 0.5]][t];
      const mids = [P("rabbit"), [R + "tyres", 0.8], P("dog"), extra, P("cat"), P("pig"), [R + "cone", 0.5], P("lion"), extra, P("elephant")];
      const fr = [[C + "tulip", 0.8], [C + "sunflower", 0.9], [C + "snowman-without-snow", 0.95], [R + "cone", 0.7]][t];
      const fronts = [[R + "cone", 0.75], fr, [R + "tyres", 1.1], fr, [R + "cone", 0.75], fr];
      const fill = (sel, L) => {
        const box = U.$(sel, board);
        box.innerHTML = "";
        return L.map((q, i) => {
          const e = U.el("div", "rc-it " + (q[2] || ""), '<div class="in">' + img(q[0]) + "</div>");
          e.style.setProperty("--dl", "-" + ((i * 0.37) % 1.4).toFixed(2) + "s");
          box.appendChild(e);
          return { e, k: q[1] };
        });
      };
      ctx.mids = fill(".rc-mids", mids);
      ctx.fronts = fill(".rc-fronts", fronts);
      ctx.layProps && ctx.W && ctx.layProps();
    };

    /** 말이 끝날 때까지(가장 짧게 min, 말이 안 끝나도 max 까지만) 기다림 — 소리가 안 나는 기기에서 멈추지 않게 */
    ctx.heard = (p, min, max) => Promise.all([ctx.wait(min), Promise.race([p || Promise.resolve(), ctx.wait(max)])]);
    ctx.ctl = { state: "pick" };
    ctx.losses = 0;
    ctx.round = 0;

    ctx.size = () => {
      const W = board.clientWidth,
        H = board.clientHeight;
      if (!W || !H) return;
      const tall = H > W;
      board.classList.toggle("tall", tall);
      ctx.W = W;
      ctx.H = H;
      // 울타리 아래가 화면의 fy, 길은 rt 부터 rh 만큼 (배경 그림에서 울타리 아래 = 위에서 77%)
      const fy = H * (tall ? 0.27 : 0.31),
        fh = Math.round(fy / 0.77),
        fw = Math.round((fh * 2048) / 323),
        rt = Math.round(H * (tall ? 0.37 : 0.4)),
        rh = Math.round(H * (tall ? 0.41 : 0.5)),
        rw = Math.round((rh * 800) / 520);
      const cw = Math.round(U.clamp(Math.min(W * (tall ? 0.6 : 0.34), rh * (tall ? 0.86 : 1.14)), 96, 400));
      const set = (k, v) => board.style.setProperty(k, Math.round(v) + "px");
      set("--fh", fh);
      set("--fw", fw);
      set("--rt", rt);
      set("--rh", rh);
      set("--rw", rw);
      ctx.gw = Math.round((H - rt - rh) * 7.3);
      set("--gw", ctx.gw);
      set("--cw", cw);
      set("--fz", U.clamp(rh * 0.13, 24, 48));
      set("--fs", U.clamp(H * 0.24, 70, 170));
      ctx.cw = cw;
      ctx.fw = fw;
      ctx.rw = rw;
      ctx.rt = rt;
      ctx.rh = rh;
      // 바퀴가 닿는 땅: 상대는 위 차선, 나는 아래 차선
      ctx.oppY = rt + rh * 0.44 - cw * 0.62;
      ctx.meY = rt + rh * 0.87 - cw * 0.62;
      ctx.startX = Math.round(W * 0.03);
      ctx.finishX = Math.round(W - cw * (tall ? 1.0 : 1.12) - W * 0.02);
      ctx.K = Math.max(W * 3.4, 2300); // 경주 한 번에 흐르는 길 길이
      ctx.mapW = mapEl.clientWidth - mapMe.offsetWidth;
      ctx.layProps();
      ctx.put();
    };
    ctx.layProps = () => {
      if (!ctx.mids) return;
      const ph = U.clamp(ctx.H * 0.2, 54, 150); // 응원하는 친구 키
      ctx.mids.forEach((o) => {
        o.w = Math.round(ph * 1.12 * o.k);
        o.y = Math.round(ctx.rt - o.w * 0.955);
        o.e.style.setProperty("--w", o.w + "px");
      });
      const top = ctx.rt + ctx.rh,
        fs = U.clamp((ctx.H - top) * 1.15, 44, 120);
      ctx.fronts.forEach((o) => {
        o.w = Math.round(fs * o.k);
        o.y = Math.round(ctx.H - o.w * 0.97 - (ctx.H - top) * 0.06);
        o.e.style.setProperty("--w", o.w + "px");
      });
      ctx.midGap = Math.max(ph * 1.75, ctx.W / 6);
      ctx.frGap = Math.max(ctx.W / 2.6, 260);
    };
    /** 진행(0~1) → 차·길·풍경 자리. 앞선 차가 나아간 만큼 세상이 뒤로 흐르고, 결승선은 앞선 차가 1 이 될 때 딱 닿음 */
    ctx.put = () => {
      const c = ctx.ctl || {},
        p = c.p || 0,
        o = c.o || 0;
      if (!ctx.W || !ctx.mids) return;
      const lead = Math.max(p, o),
        S = ctx.K * lead + (c.coast || 0),
        span = ctx.finishX - ctx.startX;
      ctx.S = S;
      // 뒤처진 차는 화면에서 조금 더 떨어져 보이게(누가 앞인지 한눈에), 그래도 화면 밖으로는 안 나감
      const at = (q, edge) => Math.max(edge, ctx.startX + q * span - (lead - q) * ctx.W * 0.45);
      ctx.px = at(p, ctx.startX);
      ctx.ox = at(o, Math.min(ctx.startX, -ctx.cw * 0.2));
      const mv = (e, x, y) => (e.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y || 0).toFixed(1) + "px,0)");
      const base = ctx.base || 0; // 지난 경주까지 흐른 만큼 (다음 경주 때 풍경이 제자리로 튀지 않게)
      mv(farEl, -(((S + base) * 0.13) % ctx.fw));
      mv(grassEl, -((S + base) % ctx.gw));
      mv(roadEl, -((S + base) % ctx.rw));
      const run = (L, gap, d) => {
        const T = gap * L.length;
        L.forEach((q, i) => {
          let x = (i * gap - (S + base) * d) % T;
          if (x < -q.w) x += T;
          const off = x > ctx.W + 20;
          if (off && q.off) return;
          q.off = off;
          mv(q.e, x, q.y);
        });
      };
      run(ctx.mids, ctx.midGap, 0.72);
      run(ctx.fronts, ctx.frGap, 1.22);
      mv(startEl, Math.max(-60, ctx.startX + ctx.cw * 1.04 + 10 - S));
      mv(finEl, Math.min(ctx.W * 2, ctx.finishX + ctx.cw * 0.62 + ctx.K * (1 - lead) - (c.coast || 0)));
      mv(me, ctx.px, ctx.meY);
      mv(opp, ctx.ox, ctx.oppY);
      mv(mapMe, p * ctx.mapW);
      mv(mapOpp, o * ctx.mapW);
    };
    addEventListener("resize", () => ctx._active && requestAnimationFrame(ctx.size));

    ctx.bigText = (t) => {
      ctx.bigEl.classList.toggle("word", typeof t === "string");
      ctx.bigEl.classList.toggle("l", t === "1등!"); // 이긴 차는 오른쪽에 있으니 왼쪽에
      ctx.bigEl.textContent = t;
      U.replay(ctx.bigEl, "show");
    };
    // 먼지: 점토 뭉치 14개를 돌려 씀 (새로 만들지 않아 저가 태블릿에서도 가벼움)
    const puffs = Array.from({ length: 14 }, () => {
      const d = U.el("div", "rc-dust");
      board.appendChild(d);
      return d;
    });
    let pi = 0;
    const dust = (x, y, n, k) => {
      for (let i = 0; i < n; i++) {
        const d = puffs[pi++ % puffs.length];
        if (!d.animate) return;
        const s = ((ctx.cw / 200) * (k || 1) * U.randf(0.6, 1.25)).toFixed(2),
          X = x + U.randf(-8, 8),
          Y = y + U.randf(-10, 2);
        d.getAnimations && d.getAnimations().forEach((a) => a.cancel());
        d.animate(
          [
            { transform: "translate(" + X + "px," + Y + "px) scale(" + s * 0.45 + ")", opacity: 0.95 },
            { transform: "translate(" + (X - U.randf(60, 120)) + "px," + (Y - U.randf(14, 44)) + "px) rotate(-70deg) scale(" + s * 1.5 + ")", opacity: 0 },
          ],
          { duration: U.randf(480, 720), easing: "ease-out" }
        );
      }
    };
    ctx.dust = dust;
    const vroom = (pitch) => {
      A.tone(90 + pitch * 60, { to: 160 + pitch * 90, dur: 0.16, vol: 0.12, type: "triangle" });
      A.noise({ dur: 0.08, vol: 0.05, lp: 500 });
    };

    // 판 아무 데나 콕 → 내 차 달리기
    ctx.fast(board, () => {
      const c = ctx.ctl;
      if (c.state === "race") {
        c.pT = Math.min(1, c.pT + 1 / c.taps);
        c.tapN++;
        c.lastTap = c.t;
        dust(ctx.px + ctx.cw * 0.14, ctx.meY + ctx.cw * 0.6, 2, 1);
        U.replay(me, "kick");
        vroom(c.p);
        if (c.tapN === 3) ctx.tapEl.style.display = "none";
      } else if (c.state === "ready") {
        // 출발 기다리는 동안: 빵빵 + 부릉부릉 들썩
        U.replay(me, "kick");
        dust(ctx.px + ctx.cw * 0.14, ctx.meY + ctx.cw * 0.6, 1, 0.9);
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12 });
        A.note("E5", { inst: "soft", dur: 0.12, vol: 0.12, when: 0.16 });
      }
    });

    ctx.frame = (dt) => {
      const c = ctx.ctl;
      if (c.state !== "race" && c.state !== "end") return;
      if (c.state === "race") {
        // 내 차: 목표 위치로 부드럽게 (최고 속도 제한)
        const d = c.pT - c.p;
        // 최고 속도: 아무리 빨리 연타해도 결승까지 4~5초는 달리게 (예전 0.45 → 2.2초 만에 끝)
        c.p += Math.min(d, Math.max(0.1 * dt, d * 4 * dt), c.vmax * dt);
        // 상대 차: 기본 속도 + 아이가 뒤처지면 살짝 느려짐
        const gap = c.o - c.p;
        // 열심히 누르는 중이면 상대가 살짝 봐줌 (안 누르면 그냥 달림)
        const trying = c.t - (c.lastTap || -9) < 1.5;
        let v = c.ov * (trying ? (gap > 0.12 ? 0.55 : gap > 0.04 ? 0.8 : 1) : 1);
        // 내 차가 한참 앞서면 상대도 조금 힘을 내서 '비슷하게' 달림 (그래도 계속 누르면 내가 이김: 최고 속도가 더 빠름)
        if (gap < -0.08) v *= gap < -0.2 ? 1.6 : 1.3;
        if (c.t < 1) v *= c.t; // 천천히 출발
        c.o = Math.min(1, c.o + v * dt);
        c.t += dt;
        if (c.p >= 1 || c.o >= 1) {
          c.state = "end";
          ctx.finish(c.p >= 1);
        }
      }
      // 결승선을 지나면 그대로 스르르 미끄러지다 멈춤
      if (c.state === "end" && c.p >= 1) c.coast = (c.coast || 0) + (c.cv = (c.cv == null ? Math.min(900, ctx.K * 0.16) : c.cv) * Math.pow(0.12, dt)) * dt;
      ctx.put();
      // 바퀴 굴리기: 길이 흐른 만큼 + 화면에서 나아간 만큼
      const deg = 360 / (Math.PI * ctx.cw * 0.225);
      wheels.forEach((w, i) => (w.style.transform = "rotate(" + (((ctx.S + (i < 2 ? ctx.px : ctx.ox)) * deg) % 360).toFixed(1) + "deg)"));
      // 달리는 동안 먼지 폴폴
      const v = (ctx.S - (c.lS || 0)) / Math.max(dt, 0.001);
      c.lS = ctx.S;
      c.dT = (c.dT || 0) - dt;
      if (v > 60 && c.dT < 0) {
        c.dT = 0.15;
        dust(ctx.px + ctx.cw * 0.12, ctx.meY + ctx.cw * 0.6, 1, 0.8);
        if (c.state === "race") dust(ctx.ox + ctx.cw * 0.12, ctx.oppY + ctx.cw * 0.6, 1, 0.7);
      }
      const fast = c.state === "race" && c.p - (c.lp || 0) > 0.11 * dt;
      c.lp = c.p;
      c.fast = fast ? 0.35 : (c.fast || 0) - dt;
      const fg = c.fast > 0;
      if (fg !== c.fg) board.classList.toggle("fastgo", (c.fg = fg));
    };
    let wheels = [];
    ctx.dress = (car, foe) => {
      me.className = opp.className = "rc-car idle";
      me.innerHTML = ctx.carHTML(car, "kid");
      opp.innerHTML = ctx.carHTML(foe, ctx.rival);
      mapOpp.innerHTML = KP.E(ctx.rival);
      wheels = [...me.querySelectorAll(".rc-wh"), ...opp.querySelectorAll(".rc-wh")];
    };

    ctx.finish = async (won) => {
      ctx.hint(null);
      ctx.tapEl.style.display = "none";
      if (won) {
        ctx.losses = 0;
        ctx.bigText("1등!");
        A.sfx("levelup");
        // 웃긴 순간: 앞바퀴 번쩍! + 트로피가 차 위로 뿅
        U.replay(me, "win");
        const cup = U.el("div", "rc-cup", img(R + "trophy"));
        me.appendChild(cup);
        const br = board.getBoundingClientRect();
        KP.confetti(36, br.left + ctx.px + ctx.cw * 0.6, br.top + ctx.meY);
        A.tone(392, { dur: 0.13, vol: 0.12, type: "square" });
        A.tone(392, { dur: 0.22, vol: 0.12, type: "square", when: 0.19 });
        const yay = KP.voice.say("우승! 1등이에요!");
        ctx.score.add();
        ctx.round++;
        await ctx.heard(yay, 1200, 3000);
        if (!ctx._active || ctx.ctl.state !== "end") return;
        const big = ctx.round % 4 === 0;
        const ok = await ctx.win({ big, msg: big ? "{부름} 레이싱 챔피언!" : "결승선 통과!" });
        if (ok) this.showPick(ctx);
      } else {
        ctx.losses++;
        ctx.bigText("아깝다!");
        me.classList.add("lose");
        dust(ctx.px + ctx.cw * 0.86, ctx.meY + ctx.cw * 0.3, 3, 1.1);
        // 진 판 = 가벼운 틀림(흔들기 없이 부드러운 소리) → 이번 판 열쇠 별 없음, 계속 지면 틀 규칙(5번)대로 단계가 내려감.
        // 다음 경주는 상대가 느긋해짐(아래 T 의 losses)이라 지는 판이 길게 이어지지 않음
        ctx.miss(null, "아깝다! 다시 해 볼까? 콕콕 더 빨리 눌러 봐요!");
        await ctx.wait(2600);
        if (ctx._active) this.race(ctx, ctx.myCar, true);
      }
    };
  },
  start(ctx) {
    ctx.round = 0;
    ctx.losses = 0;
    ctx.base = ctx.S = 0;
    ctx.board.classList.remove("t1", "t2", "t3");
    ctx.props(0);
    requestAnimationFrame(() => {
      ctx.size();
      ctx.loop((dt) => ctx.frame(dt));
    });
    this.showPick(ctx);
  },
  showPick(ctx) {
    const U = KP.u;
    ctx.base = (ctx.base || 0) + (ctx.S || 0);
    ctx.S = 0;
    ctx.ctl = { state: "pick", p: 0, o: 0 };
    ctx.board.classList.add("idle");
    ctx.board.classList.remove("fastgo");
    ctx.me.innerHTML = ctx.opp.innerHTML = "";
    ctx.put();
    ctx.pick.style.display = "";
    ctx.opts.innerHTML = "";
    ctx.light.classList.add("hide");
    ctx.tapEl.style.display = "none";
    ctx.say("어떤 차를 탈까요? 골라 봐요! 🏎️");
    const btns = ctx.CARS.map((c, i) => {
      const b = U.el("button", "rc-opt", '<div class="rc-car idle">' + ctx.carHTML(c, "kid") + "</div><span>" + c.name + "</span>");
      b.style.setProperty("--i", i);
      // 축하 중에 콕콕 누르던 손가락이 이 단추가 나타난 자리에서 떨어지면 저절로 골라졌음 → 나타난 뒤 새로 누른 것만 받음
      b.addEventListener("pointerdown", () => (b._dn = true));
      ctx.tap(b, (e) => {
        if (ctx.ctl.state !== "pick" || (e && e.isTrusted && !b._dn)) return;
        ctx.ctl.state = "chosen";
        b.classList.add("sel");
        U.replay(b, "jump");
        KP.audio.sfx("select");
        // 말이 끝난 뒤 출발선으로 (예전엔 "출발 준비!"가 다음 안내에 잘렸음)
        ctx.heard(KP.voice.say(c.name + " 출발 준비!"), 900, 4500).then(() => ctx._active && ctx.ctl.state === "chosen" && this.race(ctx, c));
      });
      ctx.opts.appendChild(b);
      return b;
    });
    ctx.hint(() => btns[0], "타고 싶은 차를 콕 눌러요!");
  },
  async race(ctx, car, again) {
    const U = KP.u,
      A = KP.audio;
    ctx.myCar = car;
    ctx.pick.style.display = "none";
    const others = ctx.CARS.filter((c) => c !== car);
    const oc = U.pick(others);
    if (again) ctx.base = (ctx.base || 0) + (ctx.S || 0);
    // 이긴 뒤 새 경주면 배경·상대 친구를 바꿈 (진 뒤 다시 달릴 때는 그대로)
    if (!again) {
      ctx.rival = ["🦊", "🐻", "🐧", "🐨"][ctx.round % 4];
      ctx.board.classList.remove("t1", "t2", "t3");
      if (ctx.round % 4) ctx.board.classList.add("t" + (ctx.round % 4));
      ctx.props(ctx.round % 4);
    }
    ctx.dress(car, oc);
    ctx.board.classList.remove("idle", "fastgo");
    ctx.size();
    const lv = ctx.level;
    // 상대 차가 끝까지 가는 시간(초): 질수록 느긋해짐
    // 3~4세 연타(초당 3~4번) 기준 (흉내 계산, 0.35 흔들림): 1단계는 초당 2.5번도 여유 있게 이김,
    // 2단계는 초당 2.5번이면 아슬아슬하게 이김, 3단계는 초당 3번 이상 '집중해서' 누르면 이김(초당 2.5번은 짐)
    // (2차 보완의 [12,10.5,9]초·[26,32,38]번은 초당 4번으로도 3단계를 거의 못 이겼음)
    const T = [13, 11.5, 10.5][lv - 1] + Math.min(ctx.losses, 3) * 2.5;
    ctx.ctl = { state: "ready", p: 0, pT: 0, o: 0, ov: 1 / T, t: 0, taps: [22, 26, 30][lv - 1], vmax: [0.2, 0.22, 0.24][lv - 1], tapN: 0 };
    ctx.put(); // 출발선에 세우기 (예전엔 출발 신호 동안 지난 경주 자리에 서 있었음)
    const quick = again || ctx.round > 0; // 한 번 이겨 봤으면 안내·기다림을 줄이고 바로 셋·둘·하나
    const told = ctx.say("화면을 콕콕콕 빨리 누르면 내 차가 달려요!", !quick);
    // 출발 신호 (진 뒤 다시 달릴 때는 기다림을 줄이고 바로 셋·둘·하나)
    const L = ctx.light,
      lamps = L.querySelectorAll("i");
    ctx.bigEl.classList.remove("show"); // 나갔다 다시 와도 지난 글자가 뜨지 않게
    L.classList.remove("hide");
    lamps.forEach((l) => (l.className = ""));
    const run = ctx.ctl;
    await ctx.heard(told, quick ? 600 : 1700, 7000);
    if (!ctx._active || ctx.ctl !== run) return; // 기다리는 사이 나갔다 다시 온 판
    const SAY = ["셋", "둘", "하나!"]; // "하나"(1.1초)는 0.85초 박자에 "출발!"에 잘림 → 짧은 "하나!"(0.47초)
    for (let i = 0; i < 3; i++) {
      lamps[i].className = "r";
      ctx.bigText(3 - i);
      KP.voice.say(SAY[i]);
      A.note("C5", { inst: "bell", dur: 0.3, vol: 0.22 });
      await ctx.wait(850);
      if (!ctx._active) return;
    }
    lamps.forEach((l) => (l.className = "g"));
    ctx.bigText("출발!");
    KP.voice.say("출발!");
    A.note("C6", { inst: "bell", dur: 0.6, vol: 0.28 });
    ctx.ctl.state = "race";
    ctx.me.classList.remove("idle");
    ctx.opp.classList.remove("idle");
    ctx.dust(ctx.px + ctx.cw * 0.12, ctx.meY + ctx.cw * 0.6, 4, 1.3);
    ctx.tapEl.style.display = "";
    ctx.hint(() => ctx.me, "화면을 콕콕콕 눌러요!");
    ctx.after(1500, () => L.classList.add("hide"));
  },
});
