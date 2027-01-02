/* Gaya khusus template Kebun Bunga (awalan kb-). */
export const KB_CSS = `
html:has(.kb){scrollbar-width:none;overscroll-behavior-y:none}
html:has(.kb)::-webkit-scrollbar{display:none}
.kb{min-height:100vh;overflow-x:clip;-webkit-tap-highlight-color:transparent}
.kb :is(h1,h2){font-family:var(--t-heading);font-weight:500;font-style:italic;letter-spacing:0;line-height:1.15}
.kb button{cursor:pointer}
.kb :focus-visible{outline:3px solid var(--t-primary);outline-offset:3px}
.kb-stage{position:fixed;inset:0 0 auto;height:100lvh;overflow:hidden;background:var(--t-bg)}
.kb-stage>canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.4s}
.kb-stage.ready>canvas{opacity:1}
.kb-frame{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 46px rgb(94 52 74/.2)}

.kb-cover{position:absolute;inset:auto 0 0;display:grid;align-items:end;height:min(44%,400px);pointer-events:none;background:linear-gradient(transparent,color-mix(in srgb,var(--t-bg) 80%,transparent) 52%,var(--t-bg) 84%);text-align:center}
.kb-cover>div{padding:0 20px calc(20px + var(--kb-bottom) + env(safe-area-inset-bottom) + 100lvh - 100svh)}
.kb-cover h1{font-size:clamp(2.2rem,6vw,3.1rem);color:var(--t-text)}
.kb-cover p{margin-top:.35rem;font-style:italic;color:var(--t-muted)}
.kb-cover small{display:block;margin-top:.55rem;color:var(--t-muted);font-size:.82rem}
.kb-go{display:inline-block;margin-top:.9rem;padding:.75rem 1.6rem;border-radius:999px;background:var(--t-primary);color:#fff;font:600 1rem/1 var(--t-body);pointer-events:auto;transition:transform .2s,background .2s}
.kb-go:hover:not(:disabled){transform:translateY(-2px)}
.kb-go:disabled{background:color-mix(in srgb,var(--t-primary) 55%,var(--t-bg));cursor:progress}

.kb-spot{position:absolute;left:0;top:0;visibility:hidden;border-radius:20px;will-change:transform}
.kb-spot>span{position:absolute;left:50%;top:calc(100% - 6px);transform:translateX(-50%);display:grid;gap:3px;width:max-content;max-width:78vw;padding:.55rem 1.15rem .65rem;border-radius:12px;background:color-mix(in srgb,var(--t-bg) 92%,transparent);box-shadow:0 6px 20px rgb(94 52 74/.2);color:var(--t-text);transition:transform .25s}
.kb-spot:hover>span{transform:translateX(-50%) translateY(-4px)}
.kb-spot b{font:italic 500 1.35rem/1.15 var(--t-heading)}
.kb-spot small{font-size:.84rem;color:var(--t-muted)}

.kb-dots{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:grid}
.kb-dots button{display:grid;place-items:center;width:28px;height:28px}
.kb-dots button::before{content:"";width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px var(--t-primary);transition:transform .25s,background .25s}
.kb-dots [data-on]::before{background:var(--t-primary);transform:scale(1.5)}

.kb-finale{position:absolute;inset:auto 0 calc(22px + var(--kb-bottom) + env(safe-area-inset-bottom) + 100lvh - 100svh);display:grid;justify-items:center;gap:.3rem;padding:0 24px;text-align:center;opacity:0;transform:translateY(12px);transition:opacity 1.2s,transform 1.2s;pointer-events:none}
.kb-finale.on{opacity:1;transform:none}
.kb-finale p{max-width:24ch;font:italic 500 clamp(1.45rem,4vw,2.1rem)/1.25 var(--t-heading);color:var(--t-text);text-wrap:balance}
@media(min-width:800px){.kb-finale p{max-width:none}}
.kb-finale span{font-style:italic;color:var(--t-muted)}
.kb-link{padding:.5rem .8rem;font:600 .9rem/1 var(--t-body);color:var(--t-primary);text-decoration:underline;text-underline-offset:4px}
.kb-finale.on .kb-link{pointer-events:auto}

.kb-music{position:fixed;z-index:30;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:grid;justify-items:center;gap:8px}
.kb-music>button{display:flex;align-items:center;gap:.6rem;min-height:40px;padding:0 1.1rem;border-radius:999px;background:rgb(92 58 86/.78);color:#fff;font:500 .86rem/1 var(--t-body)}
.kb-music-panel{order:2;width:min(320px,calc(100vw - 32px));border-radius:14px;overflow:hidden;box-shadow:0 12px 30px rgb(60 25 50/.3);transition:opacity .25s,transform .25s}
.kb-music-panel:not(.open){position:absolute;top:0;opacity:0;pointer-events:none;transform:translateY(-10px)}
.kb-eq{display:flex;align-items:flex-end;gap:2px;height:14px}
.kb-eq i{width:3px;height:30%;border-radius:2px;background:currentColor;transform-origin:bottom}
.kb-eq.on i{height:100%;animation:kb-eq .9s ease-in-out infinite alternate}
.kb-eq i:nth-child(2){animation-delay:-.5s!important}.kb-eq i:nth-child(3){animation-delay:-.25s!important}.kb-eq i:nth-child(4){animation-delay:-.7s!important}
@keyframes kb-eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}

.kb-sheet{width:min(520px,calc(100vw - 28px));max-width:none;max-height:none;margin:auto;padding:0;border:0;background:none;color:var(--t-text);overflow:visible}
.kb-sheet[open]{animation:kb-in .45s cubic-bezier(.2,.9,.3,1.1)}
.kb-sheet::backdrop{background:rgb(74 38 62/.42);backdrop-filter:blur(2px)}
@keyframes kb-in{from{opacity:0;transform:translateY(26px) scale(.96)}}
.kb-card{display:flex;flex-direction:column;max-height:calc(100dvh - 40px);padding:16px 20px 20px;border-radius:16px;background:var(--t-surface);box-shadow:0 24px 60px rgb(60 25 50/.35)}
.kb-card>header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.kb-card h2{font-size:1.45rem;color:var(--t-primary)}
.kb-x{display:grid;flex:none;place-items:center;width:44px;height:44px;margin:-6px -10px -6px 0;border-radius:50%;font-size:1.7rem;line-height:1;color:var(--t-primary)}
.kb-x:hover{background:color-mix(in srgb,var(--t-primary) 12%,transparent)}
.kb-note{margin:4px 0 12px;font-style:italic;color:var(--t-muted)}
.kb-sign{margin-top:8px;text-align:right;font:italic 500 1.25rem/1.2 var(--t-heading);color:var(--t-primary)}

.kb-sheet-surat .kb-card{background:#fffaf0;background-image:repeating-linear-gradient(transparent 0 calc(2rem - 1px),rgb(155 90 90/.13) calc(2rem - 1px) 2rem)}
.kb-paper{position:relative;overflow-y:auto;min-height:min(340px,46dvh);max-height:64dvh;padding:4px 30px 30px 2px;scrollbar-width:thin;scrollbar-color:rgb(155 90 90/.35) transparent;overscroll-behavior:contain}
.kb-ink{white-space:pre-wrap;font:500 1.42rem/2rem var(--tf-caveat),cursive;color:#43303f}
.kb-word{white-space:nowrap}
.kb-ink [data-c]{opacity:0;transition:opacity .16s}
.kb-ink [data-c].on,.kb-paper.done .kb-ink [data-c]{opacity:1}
.kb-pen{position:absolute;left:0;top:0;pointer-events:none;transition:transform .09s linear}
.kb-pen svg{transform:translateY(-44px)}
.kb-paper.done .kb-pen{opacity:0;transition:opacity .6s}
.kb-card>.kb-link{align-self:center;margin-top:6px}

.kb-bouquet{display:grid;gap:6px;overflow-y:auto}
.kb-bouquet>img,.kb-wait{width:min(330px,76%);aspect-ratio:1;margin:-6px auto 0}
.kb-wait{display:grid;place-items:center;color:var(--t-muted)}
.kb-bouquet .kb-note{text-align:center;font-size:1.05rem;color:var(--t-text)}
.kb-bouquet ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px 18px}
.kb-bouquet li{display:grid;padding:7px 0;border-top:1px solid color-mix(in srgb,var(--t-primary) 20%,transparent);font-size:.93rem;line-height:1.35}
.kb-bouquet li span{color:var(--t-muted);font-size:.86rem}

.kb-sheet-suara .kb-card{background:#fff6d6}
.kb-sheet-suara h2,.kb-sheet-suara .kb-x,.kb-sheet-suara .kb-sign{color:#7a4d0c}
.kb-sheet-suara .kb-note{color:#7d6637}
.kb-voice{display:flex;align-items:center;gap:12px;margin:6px 0;color:#7a4d0c;font-size:.86rem}
.kb-voice>button{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#e2c76c;color:#4b300a;font-size:1rem}
.kb-wave{position:relative;flex:1;min-width:0;height:56px}
.kb-wave>div{display:flex;align-items:center;justify-content:space-between;height:100%;gap:1px}
.kb-wave i{flex:1;max-width:5px;border-radius:3px;background:#d3c6a2;transition:background .2s}
.kb-wave i.on{background:#8a5710}
.kb-wave input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.kb-wave:has(:focus-visible){outline:3px solid #8a5710;outline-offset:3px;border-radius:8px}

.kb-sheet-playlist .kb-card{overflow-y:auto}
.kb-sheet-playlist iframe{flex:none;width:100%;border:0;border-radius:12px}
.kb-songs{display:grid;margin-top:10px}
.kb-songs li>*{position:relative;display:grid;width:100%;padding:9px 34px 9px 8px;border-radius:10px;text-align:left;line-height:1.3}
.kb-songs li+li{border-top:1px solid color-mix(in srgb,var(--t-primary) 16%,transparent)}
.kb-songs button:hover,.kb-songs [aria-pressed=true]{background:color-mix(in srgb,var(--t-accent) 16%,transparent)}
.kb-songs span{font-size:.86rem;color:var(--t-muted)}
.kb-songs em{position:absolute;right:12px;top:50%;translate:0 -50%;font-style:normal;font-size:.8rem;color:var(--t-primary)}

.kb-ring{--pw:clamp(118px,17vw,190px);position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:none;color:#fff;touch-action:none;user-select:none;cursor:grab;font-family:var(--t-heading)}
.kb-ring:active{cursor:grabbing}
.kb-ring[open]{animation:kb-fade .6s}
.kb-ring::backdrop{background:radial-gradient(rgb(108 52 86/.46),rgb(74 34 70/.72))}
@keyframes kb-fade{from{opacity:0}}
.kb-ring>canvas{position:absolute;inset:0;width:100%;height:100%}
.kb-ring>header{position:absolute;z-index:2;inset:calc(14px + env(safe-area-inset-top)) 18px auto 22px;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
.kb-ring h2{font-size:clamp(1.6rem,4vw,2.3rem);color:#fff;text-shadow:0 2px 12px rgb(70 20 50/.6)}
.kb-ring .kb-x{margin:0;background:#fff;color:var(--t-primary);pointer-events:auto}
.kb-orbit{position:absolute;inset:0;display:grid;place-items:center;perspective:1150px;pointer-events:none}
.kb-orbit-in{--r:calc(var(--pw)*var(--n)*.205);position:relative;width:var(--pw);height:calc(var(--pw)*1.34);transform-style:preserve-3d;transform:translateZ(calc(var(--r)*-.72)) rotateX(-13deg) rotateY(var(--a,0rad))}
.kb-orbit .kb-pola{position:absolute;inset:0;transform:rotateY(calc(var(--i)*360deg/var(--n))) translateZ(var(--r)) rotate(calc((mod(var(--i),3) - 1)*2.4deg));pointer-events:auto;cursor:inherit}
.kb-pola{display:flex;flex-direction:column;padding:6px 6px 0;border-radius:4px;background:#fffdf8;color:#43303f;box-shadow:0 10px 26px rgb(50 18 42/.34)}
.kb-pola img{flex:1;min-height:0;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:2px;pointer-events:none}
.kb-pola span{display:grid;place-items:center;min-height:2.1em;padding:2px 4px;font:500 1.02rem/1.05 var(--tf-caveat),cursive;text-align:center;overflow:hidden}
.kb-turn{position:absolute;z-index:2;inset:auto 0 calc(20px + env(safe-area-inset-bottom));display:flex;justify-content:center;align-items:center;gap:14px;font:500 .92rem/1 var(--t-body);text-shadow:0 1px 8px rgb(70 20 50/.7)}
.kb-turn button{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:#fff;color:var(--t-primary);font-size:1.7rem;line-height:1;text-shadow:none}
.kb-zoom{position:absolute;inset:0;z-index:3;display:grid;place-items:center;background:rgb(74 34 70/.6);cursor:zoom-out;animation:kb-fade .25s}
.kb-zoom .kb-pola{width:min(84vw,calc(72dvh*.74),460px);padding:12px 12px 0;animation:kb-in .4s cubic-bezier(.2,.9,.3,1.1);rotate:-1.5deg}
.kb-zoom .kb-pola span{min-height:2.6em;font-size:1.5rem}

.kb-strip{display:flex;gap:16px;overflow-x:auto;padding:6px 4px 16px;scroll-snap-type:x proximity}
.kb-strip li{flex:0 0 min(70%,270px);scroll-snap-align:center}

.kb-simple{padding-bottom:calc(40px + var(--kb-bottom));text-align:center}
.kb-simple-top{display:grid;align-items:end;min-height:max(80svh,600px);background:linear-gradient(transparent 50%,var(--t-bg) 74%),linear-gradient(90deg,var(--t-bg) calc(50% - 275px),transparent calc(50% - 190px) calc(50% + 190px),var(--t-bg) calc(50% + 275px)),url(/kebun-bunga/taman-hati.webp) top/min(560px,112%) no-repeat}
.kb-simple-top>div{padding:0 20px 30px}
.kb-simple-top h1{font-size:clamp(2.4rem,8vw,3.8rem)}
.kb-simple-top p{font-style:italic;color:var(--t-muted)}
.kb-simple-stop{position:relative;display:grid;justify-items:center;gap:8px;max-width:720px;margin:0 auto 28px;padding:46px 20px 40px;background:radial-gradient(closest-side,color-mix(in srgb,var(--t-accent) 16%,transparent),transparent)}
.kb-simple-stop h2{margin-top:10px;font-size:2rem;color:var(--t-primary)}
.kb-simple-stop .kb-go{margin-top:4px}
.kb-simple-art img{width:min(300px,70vw);height:280px;object-fit:contain}
.kb-simple-stop .kb-pola{width:220px;padding-bottom:26px;rotate:-3deg}
.kb-simple-end{display:grid;justify-items:center;gap:8px;padding:30px 24px 40px}
.kb-simple-end img{width:min(340px,78vw);aspect-ratio:4/5;object-fit:cover;border-radius:50%;box-shadow:0 0 0 10px #fff,0 0 0 14px color-mix(in srgb,var(--t-accent) 50%,transparent)}
.kb-simple-end p{margin-top:22px;max-width:26ch;font:italic 500 1.8rem/1.25 var(--t-heading);text-wrap:balance}
.kb-simple-end span{font-style:italic;color:var(--t-muted)}
`;
