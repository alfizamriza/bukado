/*
 * CSS template Benang Restu (prefiks .br-). Motif tenun dibuat dari gradien
 * dan SVG sendiri; warna mengikuti variabel tema (--t-*).
 */

// Pita motif belah ketupat untuk mask (warna dari background-color elemen).
const BAND_SVG =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='14' viewBox='0 0 28 14'><path d='M0 7 7 0l7 7-7 7z M14 7l7-7 7 7-7 7z' fill='none' stroke='black' stroke-width='1.4'/><circle cx='7' cy='7' r='1.6'/><circle cx='21' cy='7' r='1.6'/></svg>`,
  );

export const BR_CSS = `
.br{position:relative;min-height:100svh;overflow-x:clip;font-family:var(--t-body);color:var(--t-text);background:var(--t-bg)}
.br-weave{background-image:
  repeating-linear-gradient(45deg,color-mix(in srgb,var(--t-accent) 16%,transparent) 0 1.5px,transparent 1.5px 16px),
  repeating-linear-gradient(-45deg,color-mix(in srgb,var(--t-accent) 16%,transparent) 0 1.5px,transparent 1.5px 16px)}
.br-band{height:14px;background:var(--t-accent);-webkit-mask:url("${BAND_SVG}") repeat-x center/28px 14px;mask:url("${BAND_SVG}") repeat-x center/28px 14px;opacity:.85}
.br-head{font-family:var(--t-heading);color:var(--t-primary);line-height:1.05}
.br-kicker{font-size:.72rem;font-weight:700;letter-spacing:.32em;text-transform:uppercase;color:var(--t-accent)}
.br-muted{color:var(--t-muted)}
.br-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5em;border-radius:999px;padding:.72em 1.35em;font-weight:600;font-size:.92rem;
  background:var(--t-primary);color:var(--t-bg);transition:transform .15s ease,box-shadow .2s ease;box-shadow:0 8px 20px -10px color-mix(in srgb,var(--t-primary) 80%,transparent)}
.br-btn:hover{transform:translateY(-1px)}
.br-btn:active{transform:scale(.97)}
.br-btn:disabled{opacity:.5;transform:none}
.br-btn.ghost{background:transparent;color:var(--t-primary);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--t-primary) 55%,transparent)}
.br-card{position:relative;border-radius:1.25rem;background:var(--t-surface);box-shadow:0 1px 0 color-mix(in srgb,var(--t-accent) 30%,transparent),0 18px 40px -28px color-mix(in srgb,var(--t-text) 60%,transparent)}
.br-card.stitch::after{content:"";position:absolute;inset:.45rem;border-radius:.9rem;border:1.5px dashed color-mix(in srgb,var(--t-accent) 45%,transparent);pointer-events:none}
.br-input{width:100%;border-radius:.8rem;padding:.7rem .9rem;background:var(--t-bg);color:var(--t-text);font:inherit;
  border:1.5px solid color-mix(in srgb,var(--t-accent) 35%,transparent);outline:none;transition:border-color .2s}
.br-input:focus{border-color:var(--t-primary)}

/* ---------- gerbang (sampul) ---------- */
.br-gate{position:fixed;inset:0;z-index:40;display:grid;place-items:center;overflow:hidden;perspective:1600px}
.br-door{position:absolute;top:0;bottom:0;width:50.5%;background-color:var(--t-primary);transition:transform 1.25s cubic-bezier(.7,0,.2,1)}
.br-door.l{left:0;transform-origin:left center;border-right:1px solid color-mix(in srgb,var(--t-accent) 50%,transparent)}
.br-door.r{right:0;transform-origin:right center;border-left:1px solid color-mix(in srgb,var(--t-accent) 50%,transparent)}
.br-door::before{content:"";position:absolute;inset:0;background-image:
  repeating-linear-gradient(45deg,color-mix(in srgb,var(--t-accent) 30%,transparent) 0 2px,transparent 2px 22px),
  repeating-linear-gradient(-45deg,color-mix(in srgb,var(--t-accent) 30%,transparent) 0 2px,transparent 2px 22px)}
.br-door::after{content:"";position:absolute;top:0;bottom:0;width:22px;background:repeating-linear-gradient(180deg,var(--t-accent) 0 6px,transparent 6px 12px);opacity:.55}
.br-door.l::after{right:14px}
.br-door.r::after{left:14px}
.br-gate.open .br-door.l{transform:translateX(-102%) rotateY(18deg)}
.br-gate.open .br-door.r{transform:translateX(102%) rotateY(-18deg)}
.br-ribbon{position:absolute;left:50%;top:0;bottom:0;width:26px;margin-left:-13px;background:linear-gradient(90deg,color-mix(in srgb,var(--t-accent) 80%,#000) ,var(--t-accent) 40%,color-mix(in srgb,var(--t-accent) 70%,#fff) 60%,var(--t-accent));
  transition:transform .7s cubic-bezier(.6,0,.4,1),opacity .5s .2s;box-shadow:0 0 12px rgba(0,0,0,.25)}
.br-gate.open .br-ribbon{transform:scaleY(0);opacity:0}
.br-gate-card{position:relative;z-index:2;width:min(88vw,23rem);padding:2.2rem 1.6rem 1.8rem;text-align:center;border-radius:12rem 12rem 1.4rem 1.4rem;
  background:var(--t-surface);color:var(--t-text);box-shadow:0 30px 70px -20px rgba(0,0,0,.55);transition:transform .6s cubic-bezier(.6,0,.4,1),opacity .45s}
.br-gate-card::before{content:"";position:absolute;inset:.55rem;border-radius:11.5rem 11.5rem 1rem 1rem;border:1.5px solid color-mix(in srgb,var(--t-accent) 60%,transparent);pointer-events:none}
.br-gate.open .br-gate-card{transform:translateY(30px) scale(.92);opacity:0}
.br-bow{display:block;margin:0 auto -.4rem;width:84px;transition:transform .6s cubic-bezier(.6,0,.4,1)}
.br-gate.open .br-bow{transform:translateY(-40px) rotate(-30deg)}
.br-gate-names{font-size:clamp(2.6rem,12vw,3.6rem)}
.br-gate-in{animation:br-rise 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes br-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.br-pull{animation:br-tug 2.4s ease-in-out infinite}
@keyframes br-tug{0%,70%,100%{transform:none}78%{transform:translateY(3px)}86%{transform:translateY(-1px)}}

/* ---------- tata letak ---------- */
.br-shell{display:grid}
.br-aside{position:relative;min-height:92svh;display:grid;place-items:center;padding:3.5rem 1.4rem 2.5rem;overflow:hidden;text-align:center}
.br-aside-inner{position:relative;z-index:1;display:grid;justify-items:center;gap:.9rem;width:100%;max-width:24rem}
.br-arch{position:relative;width:min(62vw,15rem);aspect-ratio:4/5;border-radius:999px 999px 1.2rem 1.2rem;padding:.5rem;background:var(--t-surface);
  box-shadow:0 0 0 1.5px color-mix(in srgb,var(--t-accent) 60%,transparent),0 24px 50px -30px rgba(0,0,0,.6)}
.br-arch>*{border-radius:999px 999px .8rem .8rem!important;overflow:hidden}
.br-aside-names{font-size:clamp(2.8rem,13vw,4.4rem)}
.br-amp{display:block;font-size:.5em;color:var(--t-accent);margin:.05em 0}
.br-main{min-width:0}
.br-sec{position:relative;margin:0 auto;width:100%;max-width:38rem;padding:3.2rem 1.25rem}
@media (min-width:1024px){
  .br-shell{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
  .br-aside{position:sticky;top:0;height:100svh;min-height:0}
  .br-aside::after{content:"";position:absolute;top:0;right:0;bottom:0;width:14px;background:var(--t-accent);opacity:.5;
    -webkit-mask:url("${BAND_SVG}") repeat-y center/14px 28px;mask:url("${BAND_SVG}") repeat-y center/14px 28px}
  .br-arch{width:min(26vh,15rem)}
  .br-aside-names{font-size:clamp(3rem,5vw,4.6rem)}
  .br-sec{padding:4.2rem 2.5rem}
}

/* ---------- benang & simpul ---------- */
.br-knot{display:block;margin:0 auto;width:min(100%,22rem);height:46px;overflow:visible}
.br-knot path{fill:none;stroke:var(--t-accent);stroke-width:1.6;stroke-linecap:round;stroke-dasharray:var(--len,600);stroke-dashoffset:var(--len,600);transition:stroke-dashoffset 1.8s cubic-bezier(.4,0,.2,1)}
.br-knot.on path{stroke-dashoffset:0}
.br-knot circle{fill:var(--t-primary);transform-box:fill-box;transform-origin:center;transform:scale(0);transition:transform .5s 1.1s cubic-bezier(.3,1.6,.5,1)}
.br-knot.on circle{transform:scale(1)}

/* ---------- kalender ---------- */
.br-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:.25rem;text-align:center;font-size:.86rem}
.br-cal .dow{font-size:.68rem;font-weight:700;letter-spacing:.08em;color:var(--t-muted);padding-bottom:.3rem}
.br-cal .d{position:relative;display:grid;place-items:center;aspect-ratio:1;border-radius:.6rem}
.br-cal .d.mark{font-weight:800;color:var(--t-primary)}
.br-ring{position:absolute;inset:-12%;width:124%;height:124%;overflow:visible}
.br-ring path{fill:none;stroke:var(--t-primary);stroke-width:2.2;stroke-linecap:round;stroke-dasharray:160;stroke-dashoffset:160;transition:stroke-dashoffset 1.2s .3s ease}
.br-on .br-ring path{stroke-dashoffset:0}
.br-count{display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem}
.br-count>div{display:grid;justify-items:center;padding:.8rem .2rem .6rem;border-radius:1rem;background:var(--t-bg);
  box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--t-accent) 35%,transparent)}
.br-count b{font-family:var(--t-heading);font-size:clamp(1.6rem,7vw,2.2rem);line-height:1;color:var(--t-primary);font-variant-numeric:tabular-nums}
.br-count span{font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:var(--t-muted);margin-top:.3rem}
.br-tick{animation:br-tick .45s ease}
@keyframes br-tick{from{opacity:.35;transform:translateY(-4px)}to{opacity:1;transform:none}}

/* ---------- acara ---------- */
.br-tl{position:relative;display:grid;gap:1.4rem}
.br-tl::before{content:"";position:absolute;left:1.95rem;top:.5rem;bottom:.5rem;width:0;border-left:2px dashed color-mix(in srgb,var(--t-accent) 55%,transparent)}
.br-ev{position:relative;display:grid;grid-template-columns:4rem minmax(0,1fr);gap:.9rem;align-items:start}
.br-date{position:relative;z-index:1;display:grid;justify-items:center;width:4rem;padding:.55rem 0 .5rem;border-radius:1.2rem;background:var(--t-primary);color:var(--t-bg)}
.br-date b{font-family:var(--t-heading);font-size:1.7rem;line-height:1}
.br-date span{font-size:.62rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.85}

/* ---------- peta ---------- */
.br-map{position:relative;aspect-ratio:16/10;border-radius:1rem;overflow:hidden;background:var(--t-bg)}
.br-map iframe{position:absolute;inset:0;width:100%;height:100%;border:0;filter:saturate(.75) sepia(.12)}
.br-pin{position:absolute;left:50%;top:50%;width:34px;margin:-38px 0 0 -17px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3));animation:br-pin 1.8s ease-in-out infinite;pointer-events:none}
@keyframes br-pin{50%{transform:translateY(-6px)}}

/* ---------- pedoman ---------- */
.br-swatch{display:grid;justify-items:center;gap:.4rem;font-size:.78rem}
.br-swatch i{display:block;width:3.2rem;height:3.2rem;border-radius:999px;box-shadow:0 0 0 3px var(--t-surface),0 0 0 4.5px color-mix(in srgb,var(--t-accent) 50%,transparent);
  background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.16) 0 2px,transparent 2px 7px),repeating-linear-gradient(-45deg,rgba(0,0,0,.1) 0 2px,transparent 2px 7px)}
.br-icon{display:grid;place-items:center;flex:none;width:2.6rem;height:2.6rem;border-radius:.9rem;background:color-mix(in srgb,var(--t-accent) 18%,transparent);color:var(--t-primary)}

/* ---------- galeri ---------- */
.br-strip{display:grid;grid-auto-flow:column;grid-auto-columns:72%;gap:.8rem;overflow-x:auto;scroll-snap-type:x mandatory;padding:.3rem 1.25rem 1rem;margin:0 -1.25rem;scrollbar-width:none}
.br-strip::-webkit-scrollbar{display:none}
.br-strip>*{scroll-snap-align:center}
@media (min-width:640px){
  .br-strip{grid-auto-flow:row;grid-template-columns:repeat(3,1fr);grid-auto-columns:auto;overflow:visible;margin:0;padding:0}
  .br-strip>:nth-child(3n+2){margin-top:1.6rem}
}
.br-shot{display:block;width:100%;text-align:left;border-radius:1rem;padding:.4rem .4rem .6rem;background:var(--t-surface);box-shadow:0 14px 30px -22px rgba(0,0,0,.6);transition:transform .25s ease}
.br-shot:hover{transform:rotate(-1deg) scale(1.02)}
.br-light{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:1rem;background:rgba(10,6,6,.86);animation:br-rise .3s ease both}
.br-light figure{width:min(92vw,30rem)}
.br-light button.nav{position:absolute;top:50%;width:2.8rem;height:2.8rem;margin-top:-1.4rem;border-radius:999px;background:rgba(255,255,255,.14);color:#fff;font-size:1.4rem}

/* ---------- hadiah ---------- */
.br-gift{position:relative;overflow:hidden;border-radius:1.2rem;padding:1.2rem 1.25rem;color:var(--t-bg);background-color:var(--t-primary)}
.br-gift::before{content:"";position:absolute;inset:0;background-image:
  repeating-linear-gradient(45deg,color-mix(in srgb,var(--t-accent) 26%,transparent) 0 1.5px,transparent 1.5px 14px),
  repeating-linear-gradient(-45deg,color-mix(in srgb,var(--t-accent) 26%,transparent) 0 1.5px,transparent 1.5px 14px);opacity:.7}
.br-gift>*{position:relative}
.br-chip{display:inline-flex;align-items:center;gap:.4em;border-radius:999px;padding:.4em .9em;font-size:.82rem;font-weight:600;background:color-mix(in srgb,var(--t-accent) 18%,transparent);color:var(--t-primary)}

@media (prefers-reduced-motion:reduce){
  .br-door,.br-ribbon,.br-gate-card,.br-bow{transition:none!important}
  .br-knot path,.br-ring path{stroke-dashoffset:0!important;transition:none!important}
  .br-knot circle{transform:none!important}
}
`;
