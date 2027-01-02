/* Gaya komik: kertas krem, garis hitam tebal, bayangan keras, aksen merah tinta. */
export const MJ_CSS = `
.mj{position:relative;min-height:100lvh;overflow-x:clip;line-height:1.5}
.mj button,.mj a{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
.mj button{background:none;border:0;padding:0}
.mj button:disabled{opacity:.55;cursor:default}
.mj :focus-visible{outline:3px solid var(--t-primary);outline-offset:3px}
.mj-stage{position:fixed;inset:0 0 auto;height:100lvh;overflow:hidden;background:#17140f url(/misi-si-jaring/kota.webp) center/cover}
.mj-stage>canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .9s}
.mj-stage.ready>canvas{opacity:1}
.mj-stage.grab>canvas{touch-action:none;cursor:grab}
.mj-stage.grab>canvas:active{cursor:grabbing}
.mj-ui{position:fixed;inset:0 0 auto;height:100dvh;pointer-events:none;overflow:hidden}
.mj-ui>*{pointer-events:auto}
.mj-foot{position:absolute;inset:auto 0 calc(18px + var(--mj-bottom) + env(safe-area-inset-bottom));display:grid;justify-items:center;gap:10px;padding:0 16px;pointer-events:none}
.mj-foot>*{pointer-events:auto}

.mj-panel{position:relative;width:min(440px,100%);padding:18px 20px 20px;background:var(--t-surface);color:var(--t-text);border:3px solid #100d0e;box-shadow:6px 6px 0 #100d0e;transform:rotate(-.6deg);animation:mj-in .42s cubic-bezier(.2,1.5,.4,1) both}
.mj-panel:focus{outline:none}
.mj-panel h2,.mj-title{font-family:var(--t-heading);font-weight:700;line-height:1.08;text-wrap:balance;margin:0}
.mj-panel h2{font-size:clamp(1.35rem,5.4vw,1.75rem)}
.mj-panel p{margin:.5rem 0 0;text-wrap:pretty}
.mj-panel small,.mj-note{font-size:.86rem;color:var(--t-muted)}
@keyframes mj-in{from{opacity:0;transform:translateY(26px) rotate(2deg) scale(.94)}}

.mj .mj-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:.5rem 1.3rem;background:var(--t-primary);color:#fff;font:700 1.02rem/1.2 var(--t-body);border:3px solid #100d0e;box-shadow:4px 4px 0 #100d0e;text-decoration:none;transition:transform .12s,box-shadow .12s}
.mj .mj-btn.plain{background:var(--t-surface);color:var(--t-text)}
.mj .mj-btn:not(:disabled):active{transform:translate(3px,3px);box-shadow:1px 1px 0 #100d0e}
@media(hover:hover){.mj .mj-btn:not(:disabled):hover{transform:translate(-1px,-1px);box-shadow:5px 5px 0 #100d0e}}
.mj-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
.mj-foot>.mj-row{justify-content:center;margin:0}

.mj-hero{position:absolute;pointer-events:none;height:var(--h);width:auto;filter:drop-shadow(0 8px 10px rgb(0 0 0/.35));transition:height .6s;user-select:none}
.mj-hero.hang{top:-4vh;transform-origin:50% 0;animation:mj-drop .9s cubic-bezier(.2,1.2,.4,1) both,mj-swing 3.6s .9s ease-in-out infinite}
.mj-hero.stand{animation:mj-pop .5s cubic-bezier(.2,1.5,.4,1) both}
.mj-hero.shake{animation:mj-shake .45s}
.mj-hero.laugh{animation:mj-laugh .28s ease-in-out infinite alternate;transform-origin:50% 100%}
@keyframes mj-drop{from{transform:translateY(-110%) rotate(9deg)}to{transform:rotate(-4deg)}}
@keyframes mj-swing{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes mj-pop{from{opacity:0;transform:translateY(40%) scale(.8)}}
@keyframes mj-shake{20%,60%{transform:translateX(-10px) rotate(-3deg)}40%,80%{transform:translateX(10px) rotate(3deg)}}
@keyframes mj-laugh{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg) translateY(-5px)}}

.mj-cover{position:absolute;inset:0;display:grid;align-content:end;justify-items:start;padding:0 clamp(18px,6vw,72px) calc(64px + var(--mj-bottom));background:linear-gradient(transparent 35%,rgb(12 8 8/.72));color:#fff6e2}
.mj-cover .mj-title{font-size:clamp(2.7rem,13vw,6.4rem);max-width:9ch;line-height:.95}
.mj-cover p{margin:.7rem 0 1.2rem;font-size:1.1rem;max-width:32ch}
.mj-cover small{margin-top:.9rem;color:#f0dcc0}
.mj-pin{position:absolute;left:0;top:0;pointer-events:none;display:flex;align-items:center;gap:8px;color:#fff6e2;font:700 .88rem/1.1 var(--t-body);text-shadow:0 1px 5px #000,0 0 2px #000}
.mj-pin.flip{flex-direction:row-reverse;translate:calc(-100% + 34px) 0}
.mj-pin b{display:grid;place-items:center;width:34px;height:34px;flex:none;background:var(--t-primary);border:3px solid #100d0e;border-radius:50% 50% 50% 0;transform:rotate(-45deg)}
.mj-pin b i{font-style:normal;transform:rotate(45deg);text-shadow:none}

.mj-wanted{position:absolute;top:calc(64px + env(safe-area-inset-top));left:clamp(14px,4vw,48px);display:flex;align-items:center;gap:12px;max-width:min(300px,calc(100vw - 28px));padding:8px 14px 8px 8px;background:var(--t-surface);border:3px solid #100d0e;box-shadow:4px 4px 0 #100d0e;transform:rotate(-1.4deg)}
.mj-wanted img{width:64px;height:64px;object-fit:cover;border:2px solid #100d0e}
.mj-wanted b{display:block;font:700 1.1rem/1.15 var(--t-heading)}
.mj-wanted span{font-size:.84rem;color:var(--t-muted)}
.mj-say{max-width:min(420px,100%);padding:.5rem 1rem;background:var(--t-surface);border:3px solid #100d0e;font-weight:700;text-align:center;animation:mj-in .35s both}

.mj-options{display:grid;gap:10px;margin-top:14px}
.mj-options .mj-btn{justify-content:flex-start;text-align:left}
.mj-haha{position:absolute;z-index:1;left:50%;top:max(5%,calc(10dvh - 40px));translate:-50% 0;font:700 clamp(3rem,17vw,8rem)/.9 var(--t-heading);color:var(--t-accent);text-shadow:3px 0 #100d0e,-3px 0 #100d0e,0 3px #100d0e,0 -3px #100d0e,2px 2px #100d0e,-2px 2px #100d0e,2px -2px #100d0e,-2px -2px #100d0e,7px 7px #100d0e;pointer-events:none;white-space:nowrap;animation:mj-haha .9s cubic-bezier(.2,1.6,.4,1) both}
@keyframes mj-haha{from{opacity:0;transform:scale(.3) rotate(-14deg)}to{transform:rotate(-5deg)}}

.mj .mj-spot{position:absolute;left:0;top:0;visibility:hidden}
.mj .mj-spot.shard{border-radius:50%}
.mj .mj-spot.photo span{position:absolute;left:50%;bottom:10px;translate:-50% 0;padding:.25rem .8rem;background:var(--t-surface);color:var(--t-text);border:2px solid #100d0e;font:700 .92rem/1.3 var(--t-body);white-space:nowrap;max-width:min(260px,90vw);overflow:hidden;text-overflow:ellipsis}
.mj-count{position:absolute;top:calc(64px + env(safe-area-inset-top));left:clamp(14px,4vw,48px);display:flex;align-items:center;gap:10px;padding:6px 14px 6px 8px;background:var(--t-surface);color:var(--t-text);border:3px solid #100d0e;box-shadow:4px 4px 0 #100d0e;font-weight:700}
.mj-count svg{width:36px;height:36px}

.mj-dialog{border:0;padding:0;background:none;color:var(--t-text);margin:auto;width:min(760px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:visible}
.mj-dialog::backdrop{background:rgb(10 7 8/.78)}
.mj-detail{display:grid;max-height:calc(100dvh - 40px);overflow:auto;background:var(--t-surface);border:3px solid #100d0e;box-shadow:7px 7px 0 var(--t-primary)}
.mj-detail img{width:100%;max-height:56dvh;object-fit:cover;border-bottom:3px solid #100d0e}
.mj-detail>div{padding:18px 20px 22px}
.mj-detail h2{font:700 1.7rem/1.1 var(--t-heading);margin:0}
.mj-detail p{margin:.6rem 0 0;white-space:pre-line}
@media(min-width:680px){.mj-detail{grid-template-columns:1.1fr 1fr}.mj-detail img{height:100%;max-height:76dvh;border:0;border-right:3px solid #100d0e}.mj-detail>div{align-self:end;padding:28px}}

.mj-page{position:absolute;inset:0;overflow:auto;padding:calc(76px + env(safe-area-inset-top)) clamp(18px,6vw,72px) calc(40px + var(--mj-bottom));display:grid;align-content:safe center;color:var(--t-text);animation:mj-fade .7s both}
.mj-wish{width:100%;max-width:1060px;margin:0 auto;display:grid;gap:22px;align-items:center}
.mj-wish .mj-title{font-size:clamp(2.5rem,10.5vw,5.2rem);color:var(--t-primary);animation:mj-in .7s .25s both}
.mj-wish .text{white-space:pre-line;max-width:58ch;font-size:1.08rem;margin:1rem 0 0;text-wrap:pretty}
.mj-wish img{height:min(34dvh,330px);width:auto;justify-self:center;transform-origin:50% 100%;animation:mj-pop .6s .5s both}
@media(min-width:860px){.mj-wish{grid-template-columns:1.6fr 1fr}.mj-wish img{height:min(70dvh,600px)}}
@keyframes mj-fade{from{opacity:0}}

.mj-invite{width:min(560px,100%);margin:0 auto;padding:24px clamp(18px,5vw,32px) 26px;background:var(--t-surface);border:3px solid #100d0e;box-shadow:7px 7px 0 var(--t-primary);position:relative}
.mj-invite>img{height:150px;width:auto;display:block;margin:0 auto 8px}
.mj-invite .mj-title{font-size:clamp(1.9rem,8vw,2.7rem);text-align:center}
.mj-invite p{margin:.9rem 0 0}
.mj-invite dl{display:grid;gap:12px;margin:18px 0 0}
.mj-invite dt{font-size:.84rem;color:var(--t-muted)}
.mj-invite dd{margin:0;font-weight:700;font-size:1.08rem}
.mj-invite dd a{color:var(--t-primary);display:inline-block;padding:.35rem 0}
.mj-sign{position:relative;height:150px;margin-top:10px;background:#fffdf7;border:3px dashed #100d0e}
.mj-sign>span{position:absolute;inset:0;display:grid;place-items:center;color:var(--t-muted);pointer-events:none}
.mj-err{color:#9c1020;font-weight:700}

.mj-wipe{position:fixed;inset:-10%;z-index:20;pointer-events:none;background:var(--t-primary);border-left:26px solid #100d0e;border-right:26px solid #100d0e;animation:mj-wipe .95s cubic-bezier(.7,0,.3,1) both}
@keyframes mj-wipe{from{transform:translateX(-125%) skewX(-14deg)}to{transform:translateX(125%) skewX(-14deg)}}

.mj-pick{position:fixed;z-index:30;left:8px;right:8px;top:8px;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.mj-pick button{flex:none;min-height:36px;padding:0 .8rem;background:var(--t-surface);border:2px solid #100d0e;font-size:.84rem;font-weight:700}
.mj-pick button[aria-pressed=true]{background:var(--t-primary);color:#fff}

.mj .kb-music{position:fixed;z-index:30;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:grid;justify-items:center;gap:8px}
.mj .kb-music>button{display:flex;align-items:center;gap:.6rem;min-height:40px;padding:0 1.1rem;background:#151012;color:#fff;border:2px solid #fff6e2;font:700 .86rem/1 var(--t-body)}
.mj .kb-music-panel{order:2;width:min(320px,calc(100vw - 32px));overflow:hidden;transition:opacity .25s,transform .25s}
.mj .kb-music-panel:not(.open){position:absolute;top:0;opacity:0;pointer-events:none;transform:translateY(-10px)}
.mj .kb-eq{display:flex;align-items:flex-end;gap:2px;height:14px}
.mj .kb-eq i{width:3px;height:30%;background:currentColor;transform-origin:bottom}
.mj .kb-eq.on i{height:100%;animation:mj-eq .9s ease-in-out infinite alternate}
.mj .kb-eq i:nth-child(2){animation-delay:-.5s!important}.mj .kb-eq i:nth-child(3){animation-delay:-.25s!important}.mj .kb-eq i:nth-child(4){animation-delay:-.7s!important}
@keyframes mj-eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}

/* Versi sederhana (tanpa 3D atau gerak dikurangi) */
.mj-flat .mj-stage.hall{background:#f0e2c6}
.mj-tiles{position:absolute;left:50%;top:44%;translate:-50% -50%;width:min(320px,80vw,44dvh);aspect-ratio:1;border:3px solid #100d0e;box-shadow:6px 6px 0 #100d0e;background:#100d0e;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr)}
.mj-tiles>img{grid-area:1/1/4/4;width:100%;height:100%;object-fit:cover;min-height:0}
.mj .mj-tiles button{background:#8d1420;color:#fff6e2;border:2px solid #100d0e;font:700 .84rem/1.15 var(--t-body);padding:4px}
.mj-candles{position:absolute;left:50%;top:38%;translate:-50% -50%;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:min(420px,92vw);padding:20px 12px 0;background:var(--t-surface);border:3px solid #100d0e}
.mj .mj-candles button{width:44px;height:92px}
.mj-album{display:grid;gap:20px;width:min(560px,100%);margin:0 auto}
.mj-album figure{margin:0;background:var(--t-surface);border:3px solid #100d0e;box-shadow:5px 5px 0 #100d0e}
.mj-album figure img{width:100%;aspect-ratio:5/4;object-fit:cover;display:block}
.mj-album figcaption{padding:12px 16px 16px}
.mj-album figcaption b{font:700 1.3rem/1.2 var(--t-heading)}
.mj-album figcaption p{margin:.3rem 0 0;white-space:pre-line}
.mj-tap{justify-self:center}
@media(max-height:620px){.mj-foot .mj-panel{padding:12px 16px 14px}.mj-wanted{top:12px}}
@media(prefers-reduced-motion:reduce){.mj *,.mj *::before{animation:none!important;transition:none!important}.mj-wipe{display:none}}
`;
