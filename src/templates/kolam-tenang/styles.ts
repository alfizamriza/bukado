import { fontFamily } from "../fonts";

/*
 * CSS template Kolam Tenang. Semua selector diawali .kt supaya tidak bocor ke
 * halaman lain; nama keyframe diawali kt-. Mode terang/gelap memakai
 * light-dark() yang mengikuti color-scheme akar (.kt / .kt.dark).
 */
export const KOLAM_CSS = `
.kt{color-scheme:light;
--paper:light-dark(#f8efe0,#2a2125);--card:light-dark(rgba(255,250,242,.94),rgba(38,28,32,.92));
--ink:light-dark(#3b2026,#f7e9e1);--soft:light-dark(#86656a,#c9aeb1);--red:light-dark(#c4203a,#ff7d8f);
--wine:light-dark(#5b1d2f,#8a2f4a);--mint:light-dark(#cfe7d9,#2d4a3e);--mintink:light-dark(#22503c,#d3f0e1);
--line:light-dark(rgba(90,40,40,.12),rgba(255,230,230,.14));--glass:light-dark(rgba(255,250,242,.72),rgba(30,22,26,.7));
--shadow:0 18px 40px -18px rgba(20,40,45,.45),0 2px 6px rgba(20,40,45,.12);
--hand:${fontFamily.caveat};--head:var(--t-heading);
position:relative;min-height:100svh;background:light-dark(#5aa9ab,#16383f);color:var(--ink);font:16px/1.6 var(--t-body);overflow-x:clip}
.kt.dark{color-scheme:dark}
.kt *{box-sizing:border-box;min-width:0}
.kt h1,.kt h2,.kt h3{font-family:var(--head);line-height:1.08;margin:0;font-weight:600}
.kt button{font:inherit;cursor:pointer;color:inherit}
.kt :focus-visible{outline:3px solid var(--red);outline-offset:3px;border-radius:10px}
.kt .hand{font-family:var(--hand)}
.kt p{margin:0 0 12px}

/* Pembuka */
.kt-intro{position:fixed;inset:0;z-index:20;background:var(--paper) var(--pat);background-size:150px;overflow:hidden;--mx:0;--my:0}
.kt-intro .st{position:absolute;transform:translate(calc(var(--mx)*var(--d)*18px),calc(var(--my)*var(--d)*18px)) rotate(var(--r));transition:transform .25s ease-out;filter:drop-shadow(0 6px 6px rgba(80,40,30,.16))}
.kt-intro .st>svg{display:block;width:100%;height:auto;animation:kt-bob var(--t) ease-in-out infinite alternate;animation-delay:var(--dl)}
.kt-intro .st.cat{cursor:pointer}
.kt-intro .st.cat:hover>svg{animation:kt-wig .5s ease-in-out}
.kt-intro .eyes{transform-box:fill-box;transform-origin:center;animation:kt-blink 5s infinite;animation-delay:var(--dl)}
.kt-intro .tail{transform-box:fill-box;transform-origin:0% 100%;animation:kt-tail 2.4s ease-in-out infinite alternate}
.kt-intro .bfly .wl,.kt-intro .bfly .wr{transform-box:fill-box;animation:kt-flap .32s ease-in-out infinite alternate}
.kt-intro .bfly .wl{transform-origin:100% 50%}.kt-intro .bfly .wr{transform-origin:0% 50%}
.kt-intro .st.in{animation:kt-popin .7s cubic-bezier(.3,1.5,.5,1) both;animation-delay:var(--ai)}
.kt-bubble{position:absolute;left:50%;top:-14px;transform:translate(-50%,-100%);background:#fff;color:#3b2026;font:700 15px var(--head);padding:4px 12px;border-radius:14px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,.12);animation:kt-bub 1.4s ease forwards;pointer-events:none}
.kt-hello{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;width:min(92vw,520px);padding:34px 20px 30px;border-radius:40px;background:radial-gradient(closest-side,var(--paper) 62%,transparent);z-index:2}
.kt-psst{margin:0 0 10px!important;font-size:13px;font-weight:800;color:var(--soft);letter-spacing:.02em}
.kt-hello h1{color:var(--red);font-size:clamp(36px,7vw,58px);font-weight:700}
.kt-hello h1 .w{display:inline-block;animation:kt-rise .8s cubic-bezier(.2,1.4,.4,1) both}
.kt-for{margin:14px 0 22px!important;font-size:20px;color:var(--soft)}
.kt-for span{font-family:var(--hand);font-size:38px;color:var(--red);position:relative;padding:0 4px}
.kt-for svg{position:absolute;left:0;bottom:-4px;width:100%;height:12px}
.kt-for path{stroke-dasharray:120;stroke-dashoffset:120;animation:kt-draw 1s 1.4s ease forwards}
.kt-open{border:0;background:var(--red);color:#fff!important;font:600 18px var(--head)!important;padding:14px 30px;border-radius:999px;box-shadow:0 10px 24px -8px rgba(196,32,58,.6),inset 0 -3px 0 rgba(0,0,0,.15);display:inline-flex;align-items:center;gap:10px;min-height:48px;animation:kt-pulse 2.2s 2s infinite;transition:transform .2s}
.kt-open:hover{transform:translateY(-2px) scale(1.03)}
.kt-open svg{width:20px;height:20px}
.kt-hint{display:block;margin-top:14px;font-size:13px;color:var(--soft)}
.kt-bloom{position:fixed;inset:0;z-index:30;width:100%;height:100%;pointer-events:none}

/* Kolam */
.kt-water,.kt-fish{position:fixed;inset:0;width:100%;height:100%}
.kt-water{filter:blur(1.5px) saturate(1.05);transform:scale(1.04)}
.kt-fish{z-index:1;cursor:crosshair;touch-action:pan-y}
.kt-main{position:relative;z-index:2;width:min(100% - 24px,620px);margin:0 auto;padding:22px 0 120px;display:grid;gap:18px;pointer-events:none}
.kt-main>*{pointer-events:auto}
.kt-card{background:var(--card);border-radius:28px;padding:24px;box-shadow:var(--shadow);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.kt-reveal{opacity:0;transform:translateY(26px) scale(.98);transition:opacity .7s ease,transform .7s cubic-bezier(.2,1,.3,1)}
.kt-reveal.in{opacity:1;transform:none}
.kt-lbl{margin:0 0 2px!important;font:700 22px var(--hand);color:var(--red)}
.kt h2{font-size:clamp(26px,5vw,34px);margin-bottom:10px}
.kt-soft{color:var(--soft)}
.kt-hero{text-align:center;padding:30px 24px 24px}
.kt-hero h1{font-size:clamp(40px,9vw,56px);color:var(--ink)}
.kt-hero .hand{font-size:26px;color:var(--red);margin:0 0 4px}
.kt-hero p:last-child{margin:10px 0 0}
.kt-days{color:var(--red);font-family:var(--head);font-size:20px}
.kt-nav{position:sticky;top:10px;z-index:5;display:flex;gap:6px;overflow-x:auto;padding:6px;border-radius:999px;background:var(--glass);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:var(--shadow);scrollbar-width:none}
.kt-nav::-webkit-scrollbar{display:none}
.kt-nav a{flex:none;text-decoration:none;color:var(--ink);font-weight:700;font-size:15px;padding:9px 15px;border-radius:999px;min-height:40px;display:flex;align-items:center;transition:background .25s,color .25s}
.kt-nav a:hover{background:var(--line)}
.kt-nav a.on{background:var(--wine);color:#fff}
.kt-btn{border:0;border-radius:999px;padding:12px 22px;font-weight:800;min-height:46px;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:transform .2s,filter .2s}
.kt-btn:hover{transform:translateY(-2px);filter:brightness(1.06)}
.kt-btn:active{transform:scale(.97)}
.kt-wine{background:var(--wine);color:#fff!important}
.kt-mint{background:var(--mint);color:var(--mintink)!important}
.kt-ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 2px var(--line)}
.kt-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.kt-letter{display:grid;grid-template-columns:150px minmax(0,1fr);gap:22px;align-items:center}
.kt-env{position:relative;cursor:pointer;transition:transform .3s;border:0;background:none;padding:0}
.kt-env:hover{transform:rotate(-4deg) translateY(-4px)}
.kt-env svg{width:100%;display:block;filter:drop-shadow(0 10px 12px rgba(80,30,40,.2))}
.kt-strip{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:14px 6px 18px;margin:6px -6px 4px;scrollbar-width:thin}
.kt-pol{flex:0 0 min(200px,62%);scroll-snap-align:center;margin:0;background:#fffdf8;padding:10px 10px 4px;border-radius:6px;box-shadow:0 10px 22px -10px rgba(60,30,30,.45);transform:rotate(var(--r));transition:transform .35s cubic-bezier(.3,1.5,.5,1);cursor:zoom-in;color:#3b2026;border:0;text-align:inherit}
.kt-pol:hover{transform:rotate(0) scale(1.04)}
.kt-ph{aspect-ratio:4/5;border-radius:3px;overflow:hidden;background:#eee}
.kt-ph svg,.kt-ph img,.kt-big svg,.kt-big img{width:100%;height:100%;object-fit:cover;display:block}
.kt-pol .cap{display:block;text-align:center;font-family:var(--hand);font-size:21px;padding:4px 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kt-sbtn{width:44px;height:44px;border-radius:50%;border:0;background:var(--line);font-size:22px;font-weight:800;margin-left:6px}
.kt small{font-size:13px;color:var(--soft)}
.kt-bqwrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:center}
.kt-bq{width:100%;max-height:360px;display:block}
.kt-bq .fp{transform-box:fill-box;transform-origin:50% 50%;animation:kt-pop .6s cubic-bezier(.3,1.7,.5,1) both}
.kt-reason{font-family:var(--hand);font-size:25px;line-height:1.25;min-height:94px;color:var(--ink);margin-bottom:14px!important}
.kt-reason.new{animation:kt-fadein .5s ease}
.kt-chips{display:flex;flex-wrap:wrap;gap:8px}
.kt-chip{border:0;background:var(--line);border-radius:999px;padding:6px 14px 6px 6px;font-weight:700;display:flex;align-items:center;gap:6px;min-height:44px;transition:transform .2s,background .2s}
.kt-chip:hover{transform:translateY(-2px);background:var(--mint)}
.kt-chip svg{width:32px;height:32px}
.kt-count{margin:14px 0 0!important;color:var(--soft)}
.kt-count b{font:600 28px var(--head);color:var(--red)}
.kt-linkb{border:0;background:none;color:var(--soft)!important;text-decoration:underline;font-weight:700;padding:8px;min-height:44px}
.kt-player{display:grid;grid-template-columns:140px minmax(0,1fr);gap:22px;align-items:center}
.kt-disc svg{width:100%;display:block}
.kt-disc .spin{transform-origin:70px 70px;animation:kt-spin 6s linear infinite;animation-play-state:paused}
.kt-player.on .kt-disc .spin{animation-play-state:running}
.kt-ctl{display:flex;align-items:center;gap:12px;margin-top:8px}
.kt-play{width:54px;height:54px;flex:none;border-radius:50%;border:0;background:var(--wine);color:#fff;display:grid;place-items:center;box-shadow:0 8px 18px -8px rgba(91,29,47,.7);transition:transform .2s}
.kt-play:hover{transform:scale(1.07)}
.kt-play svg{width:22px;height:22px}
.kt-bar{flex:1;height:8px;border-radius:9px;background:var(--line);overflow:hidden}
.kt-bar i{display:block;height:100%;width:0;background:var(--red);border-radius:9px;transition:width .2s linear}
.kt-time{font-variant-numeric:tabular-nums;color:var(--soft);font-weight:700;font-size:14px;width:38px}
.kt-viz{display:flex;align-items:flex-end;gap:3px;height:36px;margin-top:14px}
.kt-viz i{flex:1;background:linear-gradient(var(--red),#f39bb0);border-radius:3px 3px 1px 1px;height:8%;transition:height .08s}
.kt-spotify{margin-top:12px;border-radius:14px;overflow:hidden}
.kt-map{border-radius:20px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--line)}
.kt-map svg{display:block;width:100%;height:auto}
.kt-map .pin{cursor:pointer}
.kt-map .halo{transform-box:fill-box;transform-origin:center;animation:kt-halo 2s infinite}
.kt-map .pin.sel .dot{fill:var(--red)}
.kt-map text{font:700 11px var(--t-body);fill:#4b3a30}
.kt-map .route{stroke-dasharray:6 6;animation:kt-dash 1.6s linear infinite}
.kt-memo{margin-top:14px;padding:14px 18px;border-radius:18px;background:var(--line);min-height:96px;animation:kt-fadein .45s ease}
.kt-memo h3{font-size:20px;margin-bottom:2px}
.kt-memo .when{font:700 19px var(--hand);color:var(--red)}
.kt-memo p{margin:4px 0 0}
.kt-qwrap{perspective:900px;margin:8px 0 16px}
.kt-q{background:linear-gradient(135deg,#fde3e7,#fff4ea);color:#3b2026;border-radius:22px;padding:26px 24px;min-height:150px;display:flex;flex-direction:column;justify-content:center;transition:transform .5s cubic-bezier(.3,1.2,.5,1)}
.kt-q.flip{transform:rotateX(90deg)}
.kt-q span{font-weight:800;font-size:13px;color:#a2565f}
.kt-q p{font:600 clamp(21px,4.4vw,27px)/1.25 var(--head);margin:8px 0 0}
.kt-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:6px 0 4px}
.kt-cd div{background:var(--line);border-radius:18px;padding:14px 4px 10px;text-align:center}
.kt-cd b{display:block;font:600 clamp(30px,7vw,44px)/1 var(--head);color:var(--red);font-variant-numeric:tabular-nums}
.kt-cd span{font-size:13px;font-weight:700;color:var(--soft)}
.kt-footer{text-align:center;padding:26px 20px}
.kt-footer .hand{font-size:30px;margin-bottom:12px}
.kt-footer small{display:block;margin-top:14px}
.kt-love{position:fixed;left:18px;bottom:calc(18px + var(--kt-bottom,0px));z-index:6;width:56px;height:56px;border-radius:50%;border:0;background:#fff;box-shadow:var(--shadow);display:grid;place-items:center;transition:transform .2s}
.kt-love:hover{transform:scale(1.08)}
.kt-love:active{transform:scale(.92)}
.kt-love svg{width:28px;height:28px}
.kt-more{position:fixed;left:84px;bottom:calc(26px + var(--kt-bottom,0px));z-index:6;border:0;border-radius:999px;background:#f7c9d4;color:#5b1d2f!important;font-weight:800;padding:10px 18px;min-height:44px;box-shadow:var(--shadow);display:flex;gap:6px;align-items:center;animation:kt-nudge 2.4s ease-in-out infinite;transition:opacity .3s}
.kt-more.gone{opacity:0;pointer-events:none}
.kt-fh{position:fixed;z-index:40;width:26px;height:24px;pointer-events:none;animation:kt-floatup var(--du) ease-out forwards}
.kt-modal{position:fixed;inset:0;z-index:50;background:rgba(20,30,35,.45);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:grid;place-items:center;padding:16px;animation:kt-fadein .3s ease}
.kt-sheet{width:min(100%,460px);max-height:88vh;overflow:auto;background:light-dark(#fbf4ea,#2c2226);color:var(--ink);border-radius:26px;padding:26px;box-shadow:0 30px 60px -20px rgba(0,0,0,.5);animation:kt-sheet .45s cubic-bezier(.2,1.3,.4,1)}
.kt-sheet h3{font-size:26px;text-align:center;margin-bottom:12px}
.kt-sheet .kt-lbl{text-align:center}
.kt-ltr{font-family:var(--hand);font-size:24px;line-height:1.35;min-height:220px;white-space:pre-wrap;cursor:pointer}
.kt-ltr::after{content:"";display:inline-block;width:2px;height:1em;background:var(--red);vertical-align:-3px;animation:kt-caret .8s steps(1) infinite}
.kt-ltr.done::after{display:none}
.kt-sheet .kt-btn{width:100%;margin-top:16px}
.kt-big{width:100%;border-radius:12px;overflow:hidden;aspect-ratio:4/5;background:#eee}

@keyframes kt-bob{to{translate:0 -8px}}
@keyframes kt-wig{25%{rotate:-8deg}50%{rotate:7deg}75%{rotate:-4deg}}
@keyframes kt-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes kt-tail{to{transform:rotate(-14deg)}}
@keyframes kt-flap{to{transform:scaleX(.35)}}
@keyframes kt-popin{from{opacity:0;scale:.3}}
@keyframes kt-bub{0%{opacity:0;translate:0 8px}15%,75%{opacity:1;translate:0 0}100%{opacity:0;translate:0 -10px}}
@keyframes kt-rise{from{opacity:0;transform:translateY(30px) rotate(6deg)}}
@keyframes kt-draw{to{stroke-dashoffset:0}}
@keyframes kt-pulse{0%,100%{box-shadow:0 10px 24px -8px rgba(196,32,58,.6),0 0 0 0 rgba(196,32,58,.35)}50%{box-shadow:0 10px 24px -8px rgba(196,32,58,.6),0 0 0 14px rgba(196,32,58,0)}}
@keyframes kt-pop{from{transform:scale(0) rotate(-40deg)}}
@keyframes kt-fadein{from{opacity:0;transform:translateY(6px)}}
@keyframes kt-spin{to{transform:rotate(360deg)}}
@keyframes kt-halo{0%{transform:scale(.6);opacity:.8}100%{transform:scale(2.2);opacity:0}}
@keyframes kt-dash{to{stroke-dashoffset:-24}}
@keyframes kt-nudge{0%,100%{translate:0 0}50%{translate:0 -5px}}
@keyframes kt-floatup{0%{opacity:0;transform:translate(0,0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-240px) scale(1.2) rotate(var(--rr))}}
@keyframes kt-sheet{from{opacity:0;transform:translateY(30px) scale(.94)}}
@keyframes kt-caret{50%{opacity:0}}

@media(max-width:600px){
 .kt-letter,.kt-player{grid-template-columns:96px minmax(0,1fr);gap:16px}
 .kt-bqwrap{grid-template-columns:1fr}
 .kt-reason{min-height:0;font-size:23px}
 .kt-card{padding:20px;border-radius:24px}
 .kt-more{left:82px}
}
@media(prefers-reduced-motion:reduce){.kt *,.kt *::before,.kt *::after{animation:none!important;transition:none!important}.kt-reveal{opacity:1;transform:none}}
`;
