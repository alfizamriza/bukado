/* CSS template Buku Kenangan, semua di bawah .bk; keyframes berawalan bk-. */
export const BK_CSS = `
.bk{min-height:100dvh;position:relative;overflow-x:hidden;-webkit-tap-highlight-color:transparent}
.bk *{box-sizing:border-box}
.bk button{font:inherit;color:inherit;cursor:pointer}
.bk-kicker{font-size:.72rem;letter-spacing:.32em;text-transform:uppercase;color:var(--t-muted);font-weight:700}
.bk-starfield{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bk-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:46px;padding:.7rem 1.5rem;border-radius:999px;border:0;font-weight:800;transition:transform .2s,box-shadow .2s,background .2s}
.bk-btn:active{transform:scale(.96)}
.bk-btn.primary{background:var(--t-accent);color:#fff;box-shadow:0 10px 30px -8px var(--t-accent)}
.bk-btn.primary:hover{transform:translateY(-2px)}
.bk-btn.ghost{background:color-mix(in srgb,var(--t-text) 10%,transparent);border:1px solid color-mix(in srgb,var(--t-text) 25%,transparent)}
.bk-link{background:none;border:0;text-decoration:underline;opacity:.65;min-height:44px;padding:0 .8rem}
.bk-round{width:44px;height:44px;border-radius:50%;border:1px solid color-mix(in srgb,var(--t-text) 25%,transparent);background:color-mix(in srgb,var(--t-text) 8%,transparent);font-size:1.4rem;line-height:1;display:grid;place-items:center;transition:transform .2s,opacity .2s}
.bk-round:disabled{opacity:.3;cursor:default}
.bk-round:not(:disabled):active{transform:scale(.9)}

/* Pembuka */
.bk-intro{position:fixed;inset:0 0 var(--bk-bottom) 0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.1rem;border:0;padding:2rem;text-align:center;background:radial-gradient(120% 80% at 50% 30%,color-mix(in srgb,var(--t-bg) 70%,#4b3ba0),var(--t-bg));overflow:hidden}
.bk-intro>*:not(canvas){position:relative;animation:bk-rise .9s both}
.bk-intro .bk-kicker{animation-delay:.25s}
.bk-intro-title{font-family:var(--t-heading);font-size:clamp(2rem,7vw,3.6rem);line-height:1.1;max-width:16ch;color:var(--t-primary);animation-delay:.4s!important}
.bk-intro .bk-btn{animation:bk-rise .9s .6s both,bk-pulse 2.2s 1.6s ease-in-out infinite!important}
.bk-envelope{width:132px;height:88px;border-radius:10px;background:var(--t-surface);box-shadow:0 18px 40px -12px #000a;overflow:hidden}
.bk-envelope .flap{position:absolute;inset:0;background:linear-gradient(160deg,color-mix(in srgb,var(--t-surface) 85%,#000) 50%,transparent 50.5%),linear-gradient(200deg,color-mix(in srgb,var(--t-surface) 85%,#000) 50%,transparent 50.5%);background-size:50% 100%;background-repeat:no-repeat;background-position:left,right}
.bk-envelope .seal{position:absolute;left:50%;top:50%;translate:-50% -40%;width:34px;height:34px;border-radius:50%;background:var(--t-accent);color:#fff;display:grid;place-items:center;font-size:1rem;box-shadow:0 4px 10px #0005}
.bk-intro:hover .bk-envelope{animation:bk-wiggle .6s}

/* Rasi bintang */
.bk-rasi{position:fixed;inset:0 0 var(--bk-bottom) 0;z-index:20;background:radial-gradient(130% 90% at 50% 40%,#2a1f55 0%,#130d2b 60%,#07040f 100%);overflow:hidden;touch-action:manipulation;user-select:none}
.bk-rasi-head{position:absolute;top:max(18px,env(safe-area-inset-top));left:0;right:0;text-align:center;padding:0 1rem;z-index:2}
.bk-rasi-head h1{font-family:var(--t-heading);font-size:clamp(2rem,6vw,3rem);color:var(--t-primary);margin:.1rem 0 .2rem;text-shadow:0 0 24px color-mix(in srgb,var(--t-primary) 50%,transparent)}
.bk-rasi-sub{font-size:.85rem;opacity:.75;margin:0}
.bk-dots{display:flex;gap:6px;justify-content:center;margin-top:.6rem}
.bk-dots i{width:7px;height:7px;border-radius:50%;background:#ffffff30;transition:background .3s,transform .3s}
.bk-dots i.on{background:var(--t-primary);transform:scale(1.25)}
.bk-rasi-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bk-line{stroke:var(--t-primary);stroke-width:2.5;stroke-linecap:round;filter:drop-shadow(0 0 4px var(--t-primary));stroke-dasharray:1;stroke-dashoffset:1;animation:bk-dash .5s forwards}
.bk-star{position:absolute;translate:-50% -50%;width:56px;height:56px;border:0;background:none;padding:0;display:grid;place-items:center;z-index:3;animation:bk-pop .6s both}
.bk-star-core{width:16px;height:16px;border-radius:50%;background:#fff8dc;box-shadow:0 0 10px 2px #fff6,0 0 0 6px #ffffff10;transition:transform .3s,background .3s,box-shadow .3s;animation:bk-twinkle 2.4s ease-in-out infinite}
.bk-star:hover .bk-star-core{transform:scale(1.25)}
.bk-star.lit .bk-star-core{background:var(--t-primary);box-shadow:0 0 18px 6px color-mix(in srgb,var(--t-primary) 60%,transparent);transform:scale(1.2);animation:none}
.bk-star.hint .bk-star-core{animation:bk-hint 1s ease-in-out infinite}
.bk-star.shake{animation:bk-shake .4s}
.bk-star.done .bk-star-core{animation:bk-glow 1.6s ease-in-out infinite}
.bk-word{position:absolute;top:44px;white-space:nowrap;font-family:var(--t-heading);font-size:clamp(1rem,3.4vw,1.35rem);color:#fff;opacity:0;transform:translateY(-4px);transition:opacity .4s,transform .4s;text-shadow:0 0 10px #000}
.bk-word.up{top:auto;bottom:44px}
.bk-star.lit .bk-word{opacity:1;transform:none}
.bk-rasi-foot{position:absolute;left:0;right:0;bottom:max(18px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:.6rem;padding:0 1rem;z-index:4}
.bk-phrase{margin:0;min-height:48px;max-width:min(92vw,560px);padding:.6rem 1.2rem;border-radius:14px;border:1.5px dashed color-mix(in srgb,var(--t-primary) 60%,transparent);background:#0006;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);text-align:center;font-weight:700;transition:border-color .4s,background .4s}
.bk-phrase.done{border-style:solid;border-color:#7fe3a8;background:#0f3a2a99;animation:bk-pop .5s}
.bk-muted{opacity:.55;font-weight:500}
.bk-rasi-actions{display:flex;gap:.5rem;align-items:center}
.bk-from{margin:0;font-family:var(--t-heading);font-size:1.3rem;color:var(--t-primary)}
.bk-planets{position:absolute;inset:0;pointer-events:none}
.bk-planet{position:absolute;transition:transform .6s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 18px #0008)}
.bk-planet.p1{width:min(30vw,200px);right:2%;top:58%;animation:bk-float 9s ease-in-out infinite}
.bk-planet.p2{width:min(16vw,100px);right:12%;top:9%;animation:bk-float 7s ease-in-out infinite reverse}
.bk-planet.p3{width:min(12vw,80px);left:7%;top:12%;filter:drop-shadow(0 0 22px #fff4cf88)}
.bk-planet.p4{width:min(18vw,120px);left:3%;bottom:16%;animation:bk-float 8s ease-in-out infinite}
.bk-shoot i{position:absolute;width:140px;height:2px;background:linear-gradient(90deg,#fff,transparent);rotate:-30deg;opacity:0;animation:bk-shoot 2.2s ease-in infinite}

/* Adegan */
.bk-scenes{position:fixed;inset:0 0 var(--bk-bottom) 0;z-index:20;overflow:hidden;user-select:none;touch-action:manipulation;transition:background .8s}
.bk-progress{position:absolute;top:max(12px,env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:5px;z-index:3}
.bk-progress i{flex:1;height:3px;border-radius:3px;background:#ffffff35;overflow:hidden}
.bk-progress b{display:block;height:100%;background:#fff}
.bk-skip{position:absolute;top:calc(max(12px,env(safe-area-inset-top)) + 14px);right:12px;z-index:3;border:0;background:#0004;border-radius:999px;padding:.45rem .9rem;min-height:36px;font-size:.85rem;font-weight:700}
.bk-scene{position:absolute;inset:0;display:grid;place-items:center;animation:bk-fade .8s both}
.bk-grain{position:absolute;inset:0;opacity:.35;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.bk-illus{width:min(92vw,720px);max-height:64dvh;overflow:visible}
.bk-draw *{fill:none;stroke:var(--glow);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;animation:bk-draw 2.6s cubic-bezier(.4,0,.2,1) forwards;filter:drop-shadow(0 0 6px var(--glow))}
.bk-draw .soft{stroke-opacity:.45}
.bk-draw .ray{stroke-width:1.4;stroke-opacity:.7;animation-delay:.9s}
.bk-draw .hot{stroke:#ffd27a;stroke-width:3.2;animation-delay:.6s}
.bk-draw .trail{stroke-width:2;animation-duration:1.2s}
.bk-draw .dash{stroke-dasharray:.02 .03}
.bk-draw .fill{fill:var(--glow);stroke:none;filter:drop-shadow(0 0 12px var(--glow));animation:bk-glow 2s ease-in-out infinite}
.bk-chalk-text{position:absolute;margin:0;font-family:var(--t-heading);font-size:clamp(1.8rem,6.5vw,3.4rem);line-height:1.15;max-width:min(88vw,640px);text-shadow:0 0 14px color-mix(in srgb,var(--glow) 55%,transparent)}
.bk-chalk-text.top{top:12%;left:7%}
.bk-chalk-text.bottom{bottom:14%;right:7%;text-align:right}
.bk-chalk-text span{display:inline-block;margin-right:.28em;opacity:0;filter:blur(6px);animation:bk-write .7s forwards}
.bk-tap-hint{position:absolute;bottom:max(14px,env(safe-area-inset-bottom));left:0;right:0;text-align:center;font-size:.75rem;opacity:.5;margin:0}

/* Halaman utama */
.bk-main{position:relative;min-height:100dvh;padding-bottom:calc(5rem + var(--bk-bottom))}
.bk-main-sky{position:fixed;inset:0;pointer-events:none;opacity:.7}
.bk-hero{position:relative;text-align:center;padding:3.2rem 1rem 1rem}
.bk-hero h1{font-family:var(--t-heading);font-size:clamp(2.6rem,9vw,4.6rem);margin:.2rem 0;color:var(--t-primary);line-height:1}
.bk-chapters{display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;margin-top:.8rem}
.bk-chapters button{border:1px solid color-mix(in srgb,var(--t-text) 22%,transparent);background:color-mix(in srgb,var(--t-text) 7%,transparent);border-radius:999px;padding:.45rem 1rem;min-height:40px;font-size:.85rem;font-weight:700;transition:background .2s}
.bk-chapters button:hover{background:color-mix(in srgb,var(--t-text) 16%,transparent)}
.bk-sec{position:relative;max-width:1100px;margin:0 auto;padding:1.5rem 1rem}
.bk-h2{font-family:var(--t-heading);font-size:clamp(2rem,6vw,2.8rem);text-align:center;color:var(--t-primary);margin:0 0 1rem}

/* Buku */
.bk-book{display:flex;flex-direction:column;gap:.6rem}
.bk-book-bar{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:0 .25rem}
.bk-book-hint{font-size:.8rem;opacity:.6}
.bk-seg{display:inline-flex;padding:3px;border-radius:999px;background:color-mix(in srgb,var(--t-text) 10%,transparent)}
.bk-seg button{border:0;background:none;border-radius:999px;padding:.35rem .9rem;min-height:34px;font-size:.8rem;font-weight:800;opacity:.7}
.bk-seg button.on{background:var(--t-text);color:var(--t-bg);opacity:1}
.bk-stage{position:relative;height:min(78dvh,680px);min-height:340px;border-radius:24px;overflow:hidden;background:radial-gradient(90% 80% at 50% 40%,color-mix(in srgb,var(--t-surface) 22%,transparent),transparent 70%);cursor:grab;touch-action:pan-y}
.bk-stage:active{cursor:grabbing}
.bk-book-loading{position:absolute;inset:0;display:grid;place-items:center;font-size:.9rem;opacity:.6;animation:bk-pulse 1.6s infinite}
.bk-book-nav{display:flex;align-items:center;justify-content:center;gap:1rem;font-size:.85rem;font-weight:700}
.bk-book-nav span{min-width:9.5rem;text-align:center;opacity:.8}
.bk-flat{position:absolute;inset:0;margin:auto;max-width:94%;max-height:90%;display:flex;filter:drop-shadow(0 20px 30px #0007)}
.bk-flat-page{flex:1;position:relative;overflow:hidden}
.bk-flat-page img{width:100%;height:100%;object-fit:cover;display:block;user-select:none;pointer-events:none}
.bk-flat-page.left{border-radius:10px 0 0 10px;animation:bk-turnL .5s both;transform-origin:right}
.bk-flat-page.right{border-radius:0 10px 10px 0;animation:bk-turnR .5s both;transform-origin:left}
@media (max-width:560px){.bk-stage{height:auto;min-height:0;aspect-ratio:1/1.08}.bk-book-hint{display:none}}

/* Peta */
.bk-map{display:grid;gap:1rem;max-width:720px;margin:0 auto}
.bk-map-stage{position:relative;padding-top:clamp(56px,16%,110px)}
.bk-polas{position:absolute;left:0;right:0;bottom:0;aspect-ratio:400/280;pointer-events:none}
.bk-pola{position:absolute;width:clamp(48px,14%,96px);translate:-50% calc(-100% - 14px);border:0;background:none;padding:0;pointer-events:auto;cursor:pointer;z-index:1;animation:bk-bob 4.2s ease-in-out infinite;transition:z-index 0s}
.bk-pola.on{z-index:3}
.bk-pola-card{display:block;background:#fffdf8;padding:5% 5% 0;border-radius:3px;box-shadow:0 10px 18px -6px #0008;rotate:var(--r);transform-origin:50% 100%;transition:transform .45s cubic-bezier(.2,.9,.3,1.3),box-shadow .3s}
.bk-pola:hover .bk-pola-card{transform:scale(1.12)}
.bk-pola.on .bk-pola-card{transform:scale(1.32) rotate(calc(var(--r) * -0.6));box-shadow:0 18px 28px -8px #000a}
.bk-pola-card svg,.bk-pola-card img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:1px}
.bk-pola-cap{display:block;font-family:var(--t-heading);font-size:clamp(.55rem,1.6vw,.8rem);line-height:1.6;color:#2b2433;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 2px}
.bk-pola-string{position:absolute;left:50%;top:100%;width:1.5px;height:14px;background:color-mix(in srgb,var(--t-accent) 70%,#fff);translate:-50% 0}
.bk-map-card{display:flex;gap:1rem;align-items:center}
.bk-map-card-photo{flex:none;width:76px;padding:4px 4px 12px;background:#fffdf8;border-radius:3px;box-shadow:0 8px 16px -6px #0007;rotate:-4deg}
.bk-map-card-photo svg,.bk-map-card-photo img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}
.bk-map-svg{width:100%;height:auto;border-radius:22px;background:color-mix(in srgb,var(--t-surface) 92%,var(--t-bg));color:var(--t-bg);box-shadow:0 20px 40px -20px #0009}
.bk-land{fill:color-mix(in srgb,var(--t-primary) 30%,var(--t-surface));stroke:color-mix(in srgb,var(--t-bg) 35%,transparent);stroke-width:1.5;stroke-dasharray:4 3}
.bk-route{fill:none;stroke:var(--t-accent);stroke-width:2.5;stroke-dasharray:.012 .012;stroke-linecap:round;animation:bk-march 30s linear infinite}
.bk-pin{cursor:pointer;outline:none}
.bk-pin .halo{fill:var(--t-accent);opacity:0;transition:opacity .3s}
.bk-pin.on .halo{opacity:.25;animation:bk-ping 1.6s ease-out infinite;transform-box:fill-box;transform-origin:center}
.bk-pin .heart{fill:var(--t-accent);stroke:#fff;stroke-width:1.2;transition:transform .3s;transform-box:fill-box;transform-origin:center}
.bk-pin:hover .heart,.bk-pin.on .heart,.bk-pin:focus-visible .heart{transform:translate(0,-4px) scale(1.6)}
.bk-pin-label{font-size:10px;font-weight:800;fill:color-mix(in srgb,var(--t-bg) 85%,#000)}
.bk-map-card{padding:1rem 1.2rem;border-radius:18px;background:var(--t-surface);color:#2b2433;box-shadow:0 14px 30px -14px #000a;animation:bk-rise .45s both}
.bk-map-card h3{margin:.1rem 0 .3rem;font-family:var(--t-heading);font-size:1.6rem;color:color-mix(in srgb,var(--t-bg) 80%,#000)}
.bk-map-card p{margin:0}
.bk-map-when{font-size:.72rem;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--t-accent)!important}
.bk-map-actions{display:flex;justify-content:center;gap:.6rem;align-items:center}

/* Penutup */
.bk-end{text-align:center;padding-top:3rem}
.bk-end-msg{font-family:var(--t-heading);font-size:clamp(1.6rem,5vw,2.4rem);max-width:24ch;margin:0 auto .6rem;line-height:1.25}
.bk-end-sign{font-family:var(--t-heading);font-size:1.5rem;color:var(--t-primary);margin:0 0 1.6rem}

@keyframes bk-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes bk-fade{from{opacity:0}to{opacity:1}}
@keyframes bk-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes bk-wiggle{0%,100%{rotate:0deg}25%{rotate:-6deg}75%{rotate:6deg}}
@keyframes bk-pop{from{opacity:0;scale:.4}to{opacity:1;scale:1}}
@keyframes bk-twinkle{0%,100%{opacity:.75}50%{opacity:1}}
@keyframes bk-hint{0%,100%{box-shadow:0 0 0 0 #fff8}50%{box-shadow:0 0 0 16px #fff0}}
@keyframes bk-shake{0%,100%{translate:-50% -50%}25%{translate:calc(-50% - 6px) -50%}75%{translate:calc(-50% + 6px) -50%}}
@keyframes bk-glow{0%,100%{opacity:.85}50%{opacity:1;filter:drop-shadow(0 0 16px var(--t-primary))}}
@keyframes bk-dash{to{stroke-dashoffset:0}}
@keyframes bk-float{0%,100%{translate:0 0}50%{translate:0 -10px}}
@keyframes bk-shoot{0%{opacity:0;transform:translateX(0)}10%{opacity:1}60%,100%{opacity:0;transform:translateX(-260px)}}
@keyframes bk-draw{to{stroke-dashoffset:0}}
@keyframes bk-write{to{opacity:1;filter:none}}
@keyframes bk-turnL{from{transform:perspective(1200px) rotateY(25deg);opacity:.4}to{transform:none;opacity:1}}
@keyframes bk-turnR{from{transform:perspective(1200px) rotateY(-25deg);opacity:.4}to{transform:none;opacity:1}}
@keyframes bk-march{to{stroke-dashoffset:-1}}
@keyframes bk-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes bk-ping{from{transform:scale(.6);opacity:.4}to{transform:scale(1.8);opacity:0}}
@media (prefers-reduced-motion:reduce){.bk *{animation-duration:.01ms!important;animation-iteration-count:1!important}}
`;
