/** CSS template Janji Tahun Baru (prefiks .jt-). Malam, kaca ala iPhone, kertas surat. */
export const JT_CSS = `
.jt{position:relative;min-height:100svh;overflow:hidden;color:var(--t-text);font-family:var(--t-body);background:#030304!important}
.jt-layer{position:fixed;inset:0}
.jt-layer.dim::after{content:"";position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 40%,transparent,rgba(0,0,0,.55));pointer-events:none}
.jt-ui{position:relative;z-index:5;min-height:100svh;display:grid;place-items:center;padding:1.2rem 1rem calc(1.6rem + var(--jt-bottom,0px))}
.jt-head{font-family:var(--t-heading);line-height:1;text-align:center;color:#fff}
.jt-kicker{font-size:.74rem;font-weight:800;letter-spacing:.28em;text-transform:uppercase;color:var(--t-muted);text-align:center}
.jt-btn{display:inline-flex;align-items:center;justify-content:center;gap:.45em;border-radius:999px;padding:.8em 1.5em;font-weight:800;
  background:var(--t-primary);color:#06110c;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 10px 30px -8px color-mix(in srgb,var(--t-primary) 70%,transparent);transition:transform .15s,opacity .2s}
.jt-btn:active{transform:scale(.97)}
.jt-btn:disabled{opacity:.5}
.jt-btn.ghost{background:rgba(255,255,255,.08);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)}
.jt-fade{animation:jt-fade .9s ease both}
@keyframes jt-fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

/* ---------- pembuka ---------- */
.jt-open{display:grid;justify-items:center;gap:1.2rem;text-align:center}
.jt-title{font-size:clamp(2.6rem,11vw,6rem);font-weight:700;letter-spacing:-.01em;text-shadow:0 0 30px color-mix(in srgb,var(--t-primary) 55%,transparent)}
.jt-title .w{display:inline-block;white-space:nowrap}
.jt-title .w>span,.jt-title .yr{display:inline-block;opacity:0;transform:translateY(.4em) scale(.9);filter:blur(8px);animation:jt-letter .9s cubic-bezier(.2,.8,.2,1) forwards}
.jt-title .yr{display:block;font-size:1.25em;color:var(--t-primary)}
@keyframes jt-letter{to{opacity:1;transform:none;filter:none}}
.jt-to{font-size:1.05rem;color:rgba(255,255,255,.8)}

/* ---------- surat ---------- */
.jt-letter{position:relative;width:min(100%,34rem);border-radius:1.1rem;padding:1.6rem 1.4rem 1.3rem;color:#2a2018;
  background:linear-gradient(180deg,#fbf6ec,#f1e7d5);box-shadow:0 30px 80px -20px rgba(0,0,0,.8),inset 0 0 0 1px rgba(0,0,0,.05)}
.jt-letter::before{content:"";position:absolute;inset:.55rem;border:1px solid rgba(120,90,40,.25);border-radius:.8rem;pointer-events:none}
.jt-letter p.body{white-space:pre-wrap;line-height:1.65;font-size:1rem}
.jt-letter .q{margin-top:1rem;font-family:var(--t-heading);font-size:clamp(1.35rem,5vw,1.7rem);line-height:1.2;color:#1c140e}
.jt-signs{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin-top:1.2rem}
.jt-sign{display:grid;gap:.35rem}
.jt-sign .box{position:relative;aspect-ratio:5/2;border-radius:.7rem;background:rgba(255,255,255,.6);border:1.5px dashed rgba(90,70,40,.35);overflow:hidden}
.jt-sign .box img{width:100%;height:100%;object-fit:contain}
.jt-sign .box.live{border-style:solid;border-color:color-mix(in srgb,var(--t-accent) 70%,#000);background:#fff}
.jt-sign .who{font-size:.72rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#7a6650;text-align:center}
.jt-sign .hint{position:absolute;inset:0;display:grid;place-items:center;font-size:.8rem;color:#a08a70;pointer-events:none}
.jt-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;margin-top:1.1rem}
.jt-note{font-size:.82rem;text-align:center;margin-top:.6rem}
.jt-note.err{color:#b3261e;font-weight:700}

/* ---------- kaca ala iPhone ---------- */
.jt-glass{width:min(88vw,18.5rem);border-radius:1.4rem;overflow:hidden;color:#fff;text-align:center;
  background:rgba(40,40,48,.42);-webkit-backdrop-filter:blur(28px) saturate(180%);backdrop-filter:blur(28px) saturate(180%);
  box-shadow:0 0 0 .5px rgba(255,255,255,.28),0 24px 60px -12px rgba(0,0,0,.65);
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",var(--t-body),sans-serif}
.jt-glass .msg{padding:1.25rem 1.1rem 1.05rem}
.jt-glass .msg strong{display:block;font-size:1.06rem;font-weight:600;line-height:1.3}
.jt-glass .msg span{display:block;margin-top:.3rem;font-size:.82rem;opacity:.72}
.jt-glass .acts{display:grid;grid-template-columns:1fr 1fr;border-top:.5px solid rgba(255,255,255,.22)}
.jt-glass .acts button{padding:.85rem .5rem;font-size:1.02rem;color:#7cc4ff}
.jt-glass .acts button+button{border-left:.5px solid rgba(255,255,255,.22);font-weight:600}
.jt-glass .acts button:active{background:rgba(255,255,255,.08)}
.jt-pop{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(0,0,0,.18);animation:jt-pop .45s cubic-bezier(.2,.9,.25,1.2) both}
@keyframes jt-pop{from{opacity:0;transform:scale(1.12)}to{opacity:1;transform:none}}
.jt-pill{position:fixed;left:50%;bottom:calc(1.2rem + var(--jt-bottom,0px));transform:translateX(-50%);z-index:25;border-radius:999px;padding:.7rem 1.2rem;color:#fff;font-weight:600;
  background:rgba(40,40,48,.45);-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);box-shadow:0 0 0 .5px rgba(255,255,255,.3)}

/* ---------- rak & portal ---------- */
.jt-frame{position:fixed;inset:0;width:100%;height:100%;border:0;background:#0d0a12}
.jt-corner{position:fixed;right:1rem;bottom:calc(1rem + var(--jt-bottom,0px));z-index:25}
.jt-portal-copy{position:fixed;left:0;right:0;top:calc(14svh);z-index:6;pointer-events:none;display:grid;gap:.5rem;padding:0 1.2rem}
.jt-portal-copy .big{font-family:var(--t-heading);font-size:clamp(2.2rem,9vw,4.4rem);color:#fff;text-align:center;text-shadow:0 0 30px rgba(170,140,255,.45)}

/* ---------- harapan & penutup ---------- */
.jt-card{width:min(100%,30rem);border-radius:1.4rem;padding:1.4rem;color:#fff;
  background:rgba(255,255,255,.08);-webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%);box-shadow:0 0 0 .5px rgba(255,255,255,.25),0 30px 70px -20px rgba(0,0,0,.7)}
.jt-card textarea{width:100%;min-height:9rem;margin-top:.9rem;border-radius:1rem;padding:.9rem 1rem;resize:vertical;color:#fff;font:inherit;line-height:1.55;
  background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.2);outline:none}
.jt-card textarea:focus{border-color:var(--t-primary)}
.jt-count{font-size:.75rem;opacity:.6;text-align:right;margin-top:.3rem}
.jt-final{display:grid;gap:1rem;text-align:center}
.jt-final .sigs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}
.jt-final .sig{display:grid;gap:.4rem;min-width:0;margin:0}
.jt-final .sig .pad{position:relative;aspect-ratio:5/2;border-radius:.8rem;background:#fbf6ec;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(90,70,40,.12)}
.jt-final .sig img{position:absolute;inset:8%;width:84%;height:84%;object-fit:contain}
.jt-final .sig .name{position:absolute;inset:0;display:grid;place-items:center;padding:0 .4rem;color:#2a2018;font-family:var(--t-heading);font-size:clamp(1.05rem,4.6vw,1.4rem);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jt-final .sig figcaption{font-size:.68rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jt-final .wish{white-space:pre-wrap;font-style:italic;line-height:1.6;opacity:.9}

/* ---------- navigasi pratinjau ---------- */
.jt-steps{position:fixed;top:.6rem;left:50%;transform:translateX(-50%);z-index:40;display:flex;gap:.4rem;padding:.45rem .6rem;border-radius:999px;background:rgba(0,0,0,.45);backdrop-filter:blur(8px)}
.jt-steps button{width:.65rem;height:.65rem;border-radius:999px;background:rgba(255,255,255,.35)}
.jt-steps button.on{width:1.5rem;background:var(--t-primary)}
@media (prefers-reduced-motion: reduce){.jt-title span,.jt-fade,.jt-pop{animation-duration:.01s}}
`;
