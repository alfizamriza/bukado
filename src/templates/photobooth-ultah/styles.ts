/** CSS template Photobooth Ulang Tahun (prefiks .pb-). Gaya: vintage maroon, halftone, krayon kuning. */
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export const PB_CSS = `
.pb{--pb-maroon:var(--t-bg);--pb-cream:var(--t-surface);--pb-yellow:var(--t-primary);--pb-red:var(--t-accent);--pb-ink:#1a1414;
  position:relative;min-height:100svh;overflow:hidden;color:var(--t-text);font-family:var(--t-body);
  /* !important: themeStyle() memasang background inline polos. */
  background-color:color-mix(in srgb,var(--pb-maroon) 72%,#000)!important;
  /* Korduroi: rusuk vertikal ±4px (sorot tipis + lembah gelap) dan belang kain lembut. */
  background-image:repeating-linear-gradient(90deg,rgba(255,190,170,.10) 0 1px,rgba(255,190,170,.03) 1px 2px,rgba(0,0,0,.34) 2px 3.5px,rgba(0,0,0,.08) 3.5px 4.5px),
    radial-gradient(60% 40% at 20% 30%,rgba(255,255,255,.06),transparent 70%),radial-gradient(50% 35% at 80% 70%,rgba(0,0,0,.25),transparent 70%),
    radial-gradient(70% 50% at 60% 15%,rgba(255,255,255,.04),transparent 70%)!important;
  padding-bottom:var(--pb-bottom,0px)}
.pb::before{content:"";position:fixed;inset:0;background-image:${NOISE};opacity:.35;mix-blend-mode:multiply;pointer-events:none;z-index:0}
.pb-stage{position:relative;z-index:1}
.pb-hand{font-family:var(--t-heading)}
.pb-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4em;border-radius:999px;padding:.75em 1.4em;font-weight:800;
  background:var(--pb-yellow);color:var(--pb-ink);box-shadow:0 4px 0 color-mix(in srgb,var(--pb-yellow) 55%,#000);transition:transform .15s}
.pb-btn:active{transform:translateY(3px);box-shadow:0 1px 0 color-mix(in srgb,var(--pb-yellow) 55%,#000)}
.pb-btn.ghost{background:transparent;color:var(--pb-cream);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--pb-cream) 60%,transparent)}
.pb-btn:disabled{opacity:.55}
.pb-steps{position:sticky;top:0;z-index:20;display:flex;justify-content:center;gap:.45rem;padding:.7rem;backdrop-filter:blur(6px);
  background:color-mix(in srgb,var(--pb-maroon) 70%,transparent)}
.pb-steps button{width:.7rem;height:.7rem;border-radius:999px;background:color-mix(in srgb,var(--pb-cream) 30%,transparent)}
.pb-steps button.on{background:var(--pb-yellow);width:1.6rem}
.pb-steps button:disabled{opacity:.35}
.pb-stage{min-height:calc(100svh - 2.2rem - var(--pb-bottom,0px));display:grid;place-items:center;padding:1.2rem 1rem 2rem}
.pb-title{font-family:var(--t-heading);font-size:clamp(2.2rem,7vw,3.6rem);line-height:1;text-align:center;color:var(--pb-cream)}
.pb-title em{font-style:normal;color:var(--pb-yellow)}
.pb-kicker{font-size:.78rem;font-weight:800;letter-spacing:.22em;text-transform:uppercase;color:var(--t-muted);text-align:center}
.pb-scribble{position:absolute;pointer-events:none;color:var(--pb-yellow);opacity:.9}

/* ---------- PIN ---------- */
.pb-pin{position:relative;display:grid;justify-items:center;gap:1.1rem;width:min(100%,22rem)}
.pb-pin-dots{display:flex;gap:.7rem}
.pb-pin-dots span{width:1rem;height:1rem;border-radius:999px;border:2px solid var(--pb-cream)}
.pb-pin-dots span.on{background:var(--pb-yellow);border-color:var(--pb-yellow)}
.pb-pin.shake .pb-pin-dots{animation:pb-shake .45s}
@keyframes pb-shake{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
.pb-keys{display:grid;grid-template-columns:repeat(3,4.4rem);gap:.7rem}
.pb-keys button{height:4.4rem;border-radius:1.2rem;font-size:1.5rem;font-weight:800;color:var(--pb-ink);
  background:var(--pb-cream);box-shadow:0 4px 0 #b99f86}
.pb-keys button:active{transform:translateY(3px);box-shadow:0 1px 0 #b99f86}
.pb-keys button.alt{background:transparent;color:var(--pb-cream);box-shadow:none}
.pb-hint{font-family:var(--t-heading);font-size:1.25rem;color:var(--pb-yellow);text-align:center}

/* ---------- Kaset ---------- */
.pb-cassette-wrap{display:grid;justify-items:center;gap:1.4rem;text-align:center}
.pb-cassette{width:min(88vw,360px);animation:pb-drop .9s cubic-bezier(.2,1.4,.4,1) both;filter:drop-shadow(0 18px 24px rgba(0,0,0,.45))}
@keyframes pb-drop{from{transform:translateY(-120%) rotate(-14deg);opacity:0}to{transform:none;opacity:1}}
.pb-reel{transform-box:fill-box;transform-origin:center;animation:pb-spin 2.4s linear infinite}
@keyframes pb-spin{to{transform:rotate(360deg)}}
.pb-track{font-family:var(--t-heading);font-size:1.5rem;color:var(--pb-cream)}

/* ---------- Peta dunia ---------- */
.pb-map{width:min(100%,980px);display:grid;gap:1rem}
.pb-map-stage{position:relative;border-radius:1.2rem;overflow:hidden;background:var(--pb-cream);
  box-shadow:0 0 0 6px color-mix(in srgb,var(--pb-cream) 85%,#000),0 20px 40px rgba(0,0,0,.35)}
.pb-map-svg{display:block;width:100%;height:auto}
.pb-land{fill:color-mix(in srgb,var(--pb-maroon) 22%,var(--pb-cream));stroke:color-mix(in srgb,var(--pb-maroon) 45%,transparent);stroke-width:.6}
.pb-grid{stroke:color-mix(in srgb,var(--pb-maroon) 14%,transparent);stroke-width:.5}
.pb-route{fill:none;stroke:var(--pb-red);stroke-width:2.2;stroke-dasharray:6 6;vector-effect:non-scaling-stroke}
.pb-pin-dot{cursor:pointer}
.pb-pin-dot circle{fill:var(--pb-red);stroke:var(--pb-cream);stroke-width:2;vector-effect:non-scaling-stroke}
.pb-pin-dot.on circle{fill:var(--pb-yellow);stroke:var(--pb-ink)}
.pb-polas{position:absolute;inset:0;pointer-events:none}
.pb-pola{position:absolute;width:clamp(54px,11vw,92px);transform:translate(-50%,calc(-100% - 12px)) rotate(var(--r,0deg));pointer-events:auto;
  animation:pb-bob 4.5s ease-in-out infinite;transition:width .3s}
.pb-pola.on{width:clamp(78px,16vw,130px);z-index:3}
@keyframes pb-bob{50%{translate:0 -6px}}
.pb-pola-card{display:block;background:#fffaf1;padding:5px 5px 16px;box-shadow:0 6px 14px rgba(0,0,0,.35)}
.pb-pola-card img,.pb-pola-card svg{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;filter:grayscale(1) contrast(1.15)}
.pb-pola-cap{display:block;font-family:var(--t-heading);font-size:.8rem;color:var(--pb-ink);text-align:center;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb-map-card{display:flex;gap:1rem;align-items:center;background:var(--pb-cream);color:var(--pb-ink);border-radius:1rem;padding:.9rem;animation:pb-in .4s both}
.pb-map-card h3{font-family:var(--t-heading);font-size:1.6rem;line-height:1}
.pb-map-card .when{font-size:.75rem;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--pb-red)}
.pb-map-card .ph{width:84px;flex:none}
@keyframes pb-in{from{opacity:0;transform:translateY(8px)}}
.pb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.pb-round{width:2.8rem;height:2.8rem;border-radius:999px;background:var(--pb-cream);color:var(--pb-ink);font-size:1.4rem;font-weight:800}

/* ---------- Buku ---------- */
.pb-book{width:min(100%,1000px);display:grid;gap:1rem;justify-items:center}
.pb-book>.bk-book{width:100%}

/* ---------- Surat ---------- */
.pb-letter{width:min(100%,640px);padding:2rem 1.6rem 2.4rem;color:var(--pb-ink);transform:rotate(-1deg);
  background-color:#fbf7ee;background-image:linear-gradient(#dfe6ee 1px,transparent 1px),linear-gradient(90deg,#dfe6ee 1px,transparent 1px);background-size:22px 22px;
  box-shadow:0 18px 40px rgba(0,0,0,.4)}
.pb-letter p{font-family:var(--t-heading);font-size:1.45rem;line-height:1.45;white-space:pre-wrap}
.pb-letter .sign{text-align:right;margin-top:1rem;font-size:1.8rem;color:var(--pb-red)}

/* ---------- Halftone untuk foto ---------- */
.pb-halftone{position:relative;overflow:hidden;background:#ddd}
.pb-halftone img{display:block;width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.35) brightness(1.05)}
.pb-halftone::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(0,0,0,.55) 30%,transparent 32%) 0 0/4px 4px;mix-blend-mode:multiply;opacity:.6}

/* ---------- Photobooth ---------- */
.pb-booth{width:min(100%,520px);display:grid;justify-items:center;gap:1rem;text-align:center}
.pb-senders{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;width:100%;padding:.7rem;background:var(--pb-cream);transform:rotate(-1.5deg);box-shadow:0 14px 30px rgba(0,0,0,.35)}
.pb-frame{aspect-ratio:4/3;display:block;border:4px solid var(--pb-ink)}
.pb-frame-empty{display:grid;place-items:center;height:100%;font-family:var(--t-heading);font-size:1.3rem;color:#7c6a5b;background:#e6d9c3}
.pb-viewfinder{position:relative;width:100%;aspect-ratio:4/3;background:#120d0d;border:6px solid var(--pb-cream);border-radius:.8rem;overflow:hidden}
.pb-viewfinder video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}
.pb-nocam{position:absolute;inset:0;display:grid;place-items:center;padding:1.2rem;color:var(--pb-cream);font-weight:700}
.pb-count{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--t-heading);font-size:7rem;color:var(--pb-yellow);text-shadow:0 4px 0 var(--pb-ink);animation:pb-pop .8s both}
@keyframes pb-pop{from{transform:scale(1.6);opacity:0}30%{opacity:1}}
.pb-flash{position:absolute;inset:0;background:#fff;animation:pb-flash .2s both}
@keyframes pb-flash{to{opacity:0}}
.pb-filters{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem}
.pb-filters button{padding:.45em .9em;border-radius:999px;font-size:.85rem;font-weight:800;color:var(--pb-cream);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--pb-cream) 45%,transparent)}
.pb-filters button.on{background:var(--pb-cream);color:var(--pb-ink)}
.pb-shutter{width:4.6rem;height:4.6rem;border-radius:999px;background:var(--pb-cream);display:grid;place-items:center;box-shadow:0 0 0 5px color-mix(in srgb,var(--pb-cream) 40%,transparent)}
.pb-shutter span{width:3.4rem;height:3.4rem;border-radius:999px;background:var(--pb-red)}
.pb-shutter:disabled{opacity:.6}
.pb-sketch{display:grid;gap:.7rem;justify-items:center;width:100%}
.pb-sketch-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;align-items:center}
.pb-sketch-tools .swatch{width:2rem;height:2rem;border-radius:999px;border:3px solid transparent}
.pb-sketch-tools .swatch.on{border-color:var(--pb-cream);outline:2px solid var(--pb-ink)}
.pb-sketch-tools .tool{padding:.35em .8em;border-radius:999px;font-size:.8rem;font-weight:800;color:var(--pb-cream);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--pb-cream) 45%,transparent)}
.pb-sketch-tools .tool[aria-pressed="true"]{background:var(--pb-cream);color:var(--pb-ink)}
.pb-sketch-stage{position:relative;height:min(64svh,620px);aspect-ratio:1/3;box-shadow:0 14px 30px rgba(0,0,0,.4)}
.pb-sketch-stage img,.pb-sketch-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.pb-sketch-stage canvas{touch-action:none;cursor:crosshair}
.pb-strip-final{height:min(64svh,620px);aspect-ratio:1/3;object-fit:contain;box-shadow:0 14px 30px rgba(0,0,0,.4);transform:rotate(2deg)}
.pb-error{color:var(--pb-yellow);font-weight:800}
.pb-skip{font-size:.8rem;text-decoration:underline;color:var(--t-muted)}

/* ---------- Bintang emas latar ---------- */
.pb-stars{position:fixed;inset:0;pointer-events:none;z-index:0}
.pb-stars svg{position:absolute;width:clamp(18px,3.4vw,30px);filter:drop-shadow(0 2px 2px rgba(0,0,0,.45));animation:pb-twinkle 4s ease-in-out infinite}
@keyframes pb-twinkle{50%{transform:scale(.86) rotate(8deg);opacity:.8}}

/* ---------- Transisi bunga ---------- */
.pb-burst{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}
.pb-burst svg{position:absolute;left:50%;top:50%;width:var(--s);margin:calc(var(--s)/-2) 0 0 calc(var(--s)/-2);opacity:0;
  animation:pb-bloom 1.5s cubic-bezier(.2,.7,.3,1) var(--d) both}
@keyframes pb-bloom{0%{opacity:0;transform:translate(0,0) rotate(0) scale(.2)}15%{opacity:1}
  70%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}}
.pb-dance{animation:pb-dance 1s cubic-bezier(.3,1.5,.5,1) both}
@keyframes pb-dance{0%{opacity:0;transform:scale(.85) rotate(-4deg)}35%{opacity:1;transform:scale(1.03) rotate(3deg)}
  55%{transform:scale(.99) rotate(-2deg)}75%{transform:rotate(1deg)}100%{transform:none}}
.pb-demo-pin{display:inline-block;padding:.35em .9em;border-radius:999px;background:var(--pb-yellow);color:var(--pb-ink);font-weight:800;font-size:.85rem;
  animation:pb-dance 1s .4s both}

/* ---------- Roda kenangan ---------- */
.pb-reel-poster{position:relative;width:min(100%,520px);aspect-ratio:4/5;background:#f1ead8;color:#8e1b14;border-radius:6px;overflow:hidden;
  box-shadow:0 24px 50px rgba(0,0,0,.45);display:grid;place-items:center}
.pb-reel-poster::before{content:"";position:absolute;inset:0;background-image:${NOISE};opacity:.18;mix-blend-mode:multiply;pointer-events:none}
.pb-reel-burst{position:absolute;width:42%;right:-6%;top:6%;color:#8e1b14}
.pb-reel-badge{position:absolute;width:22%;left:5%;bottom:4%;color:#8e1b14;display:grid;place-items:center}
.pb-reel-badge span{position:absolute;color:#f1ead8;font-weight:700;letter-spacing:.12em;font-size:clamp(.6rem,2.2vw,.85rem)}
.pb-reel-note{position:absolute;font-size:clamp(.85rem,3.2vw,1.2rem);letter-spacing:-.01em}
.pb-reel-note.top{left:8%;top:6%}.pb-reel-note.bottom{right:8%;bottom:7%}
.pb-wheel{position:relative;width:86%;aspect-ratio:1;margin-top:4%}
.pb-reel-disc{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,#f6f0e2 0 60%,#ece3cf 61%,#f3ecdc 66%,#e9dfca 100%);
  box-shadow:inset 0 0 0 2px rgba(0,0,0,.05),0 10px 24px rgba(0,0,0,.18);transition:transform .9s cubic-bezier(.3,1.25,.4,1)}
.pb-reel-slot{position:absolute;left:50%;top:50%;width:var(--sz);aspect-ratio:1;margin:calc(var(--sz)/-2) 0 0 calc(var(--sz)/-2);border-radius:18%;overflow:hidden;
  transform:rotate(var(--a)) translateY(var(--ty));box-shadow:0 2px 4px rgba(0,0,0,.25);cursor:pointer;transition:outline-color .3s}
.pb-reel-slot.on{outline:3px solid #8e1b14;outline-offset:2px}
.pb-reel-slot img,.pb-reel-slot svg{width:100%;height:100%;object-fit:cover;display:block}
.pb-reel-num{position:absolute;font-size:clamp(.55rem,2vw,.8rem);font-weight:700;color:#3a2a22}
.pb-reel-notch{position:absolute;width:5%;height:3.2%;background:#fbf7ee;border-radius:2px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.pb-reel-center{position:absolute;inset:30%;display:grid;place-items:center;text-align:center;align-content:center;gap:.1rem;pointer-events:none}
.pb-reel-center .disc{letter-spacing:.14em;font-size:clamp(.7rem,2.6vw,1rem)}
.pb-reel-center h3{font-family:var(--t-heading);font-size:clamp(1.4rem,6vw,2.4rem);line-height:.95;letter-spacing:-.02em}
.pb-reel-center .month{letter-spacing:.14em;font-size:clamp(.7rem,2.6vw,1rem);margin-top:.5rem}
.pb-reel-arrow{position:absolute;left:50%;top:18%;width:4%;translate:-50% 0;color:#2a2020}
.pb-reel-hub{position:absolute;left:50%;top:50%;width:7%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;background:#efe6d3;box-shadow:inset 0 1px 3px rgba(0,0,0,.2)}
.pb-reel-caption{display:flex;gap:.9rem;align-items:center;background:var(--pb-cream);color:var(--pb-ink);border-radius:1rem;padding:.7rem .9rem;width:min(100%,520px);animation:pb-in .4s both}
.pb-reel-caption .ph{width:76px;aspect-ratio:1;border-radius:14px;overflow:hidden;flex:none}
.pb-reel-caption .ph img,.pb-reel-caption .ph svg{width:100%;height:100%;object-fit:cover;display:block}
.pb-reel-caption strong{font-family:var(--t-heading);font-size:1.4rem;line-height:1.1}

/* ---------- Surat ditiup angin ---------- */
.pb-letter-wrap{position:relative;width:min(100%,640px)}
.pb-letter.blow{animation:pb-blow 2.4s cubic-bezier(.25,.8,.3,1) both,pb-sway 5s 2.4s ease-in-out infinite;transform-origin:50% 0}
@keyframes pb-blow{0%{opacity:0;transform:translate(-110vw,40vh) rotate(-55deg) skewX(14deg) scale(.7)}
  30%{opacity:1;transform:translate(18vw,-12vh) rotate(24deg) skewY(-6deg) scale(.9)}
  52%{transform:translate(-6vw,4vh) rotate(-12deg) skewX(5deg)}70%{transform:translate(2vw,-1vh) rotate(5deg)}
  86%{transform:rotate(-2.5deg)}100%{transform:rotate(-1deg)}}
@keyframes pb-sway{50%{transform:rotate(1.2deg) skewX(-.6deg)}}
.pb-wind{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden}
.pb-wind path{fill:none;stroke:rgba(244,234,216,.55);stroke-width:2;stroke-linecap:round;stroke-dasharray:120 900;animation:pb-gust 2.6s ease-in var(--d) both}
@keyframes pb-gust{from{stroke-dashoffset:1020;opacity:0}20%{opacity:1}to{stroke-dashoffset:0;opacity:0}}
.pb-petal{position:fixed;top:var(--t);left:-40px;width:var(--s);pointer-events:none;z-index:3;animation:pb-drift var(--dur) linear var(--d) infinite}
@keyframes pb-drift{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(55vw,8vh) rotate(260deg)}100%{transform:translate(115vw,-4vh) rotate(540deg)}}

@media (prefers-reduced-motion:reduce){.pb *{animation:none!important;transition:none!important}}
`;
