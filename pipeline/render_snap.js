// "Snap" style: short TikTok-native video, no voice, music bed, tiny white captions with emoji, fast cuts.
// Usage: node pipeline/render_snap.js <script.json> <out.mp4>
// script.json: {"name","style":"snap","seed":1,"scenes":[{"scene":"lights|main|cups|speaker|panel|wash|sleep|end","text":"…","dur":2.4}]}
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const S = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];
const work = path.join(ROOT, 'work', S.name); fs.mkdirSync(work, { recursive: true });
const FPS = 30;
const font = fs.readFileSync(ROOT + '/assets/Geist-Variable.woff2').toString('base64');
const b64 = f => 'data:image/' + (f.endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const IMG = n => { const c = `${ROOT}/assets/img/${n}_cut.png`; return fs.existsSync(c) ? { src: b64(c), cut: true } : { src: b64(`${ROOT}/assets/img/${n}_full.jpg`), cut: false }; };
const MARK = `<svg width="200" height="140" viewBox="0 0 100 70"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#C5CAD2"/><stop offset="1" stop-color="#7D838D"/></linearGradient></defs><path d="M6 22 A44 44 0 0 0 94 22 A50 26 0 0 1 6 22 Z" fill="url(#s)"/><circle cx="50" cy="8" r="3.6" fill="#FF5B36"/></svg>`;

let t0 = 0;
const scenes = S.scenes.map((s, i) => { const r = { ...s, i, a: t0, b: t0 + s.dur }; t0 += s.dur; return r; });
const TOTAL = t0;

function layer(s) {
  let inner = '';
  if (s.scene === 'lights') {
    inner = `<div class="room"></div>` + [[820, 700, '#FFC46B', 260], [700, 1180, '#6BD1FF', 120], [230, 1020, '#FF3B30', 110], [330, 600, '#E9ECF0', 200], [560, 380, '#FFE2B0', 340]]
      .map(([x, y, c, z], k) => `<div class="L" data-k="${k}" style="left:${x}px;top:${y}px;width:${z}px;height:${z}px;margin:${-z / 2}px;background:radial-gradient(circle,${c} 0,${c} 14%,${c}66 26%,${c}22 46%,transparent 70%)"></div>`).join('');
  } else if (s.scene === 'end') {
    inner = `<div class="endc"><div class="glow"></div>${MARK}<div class="brand">dreamfold</div></div>`;
  } else {
    const im = IMG(s.scene);
    inner = im.cut
      ? `<div class="glowbg"></div><img class="kb cut" src="${im.src}">`
      : `<img class="pan" data-f0="${s.pan ? s.pan[0] : 0.35}" data-f1="${s.pan ? s.pan[1] : 0.65}" src="${im.src}"><div class="shade"></div>`;
  }
  return `<div class="layer" id="S${s.i}">${inner}</div>`;
}

const CSS = `
@font-face{font-family:G;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#0A0B0D;font-family:G,'Noto Color Emoji'}
.layer{position:absolute;inset:0;opacity:0;overflow:hidden}
.room{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 80%,#1a1d24 0,#0A0B0D 70%)}
.L{position:absolute;border-radius:50%;filter:blur(2px)}
.bg{position:absolute;inset:-80px;width:calc(100% + 160px);height:calc(100% + 160px);object-fit:cover;filter:blur(40px) brightness(.45) saturate(.8)}
.pan{position:absolute;top:0;left:0;height:1920px;width:auto;max-width:none;transform-origin:0 50%;filter:brightness(.9) contrast(1.08)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0,transparent 30%,transparent 75%,rgba(0,0,0,.35) 100%)}
.glowbg{position:absolute;left:50%;top:52%;width:1200px;height:900px;margin:-450px 0 0 -600px;border-radius:50%;background:radial-gradient(ellipse,#FF5B3630 0,#C5CAD214 35%,transparent 70%)}
.cut{position:absolute;left:40px;top:50%;width:1000px;filter:drop-shadow(0 40px 80px #000) brightness(1.15) contrast(1.05)}
.endc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px}
.glow{position:absolute;left:50%;top:50%;width:900px;height:900px;margin:-450px;border-radius:50%;background:radial-gradient(circle,#FF5B3626 0,transparent 60%)}
.brand{color:#E9ECF0;font-size:110px;font-weight:400;letter-spacing:-.04em}
#cap{position:absolute;left:60px;right:60px;top:560px;text-align:center;color:#fff;font-size:66px;font-weight:600;letter-spacing:-.01em;line-height:1.15;
 text-shadow:0 2px 6px rgba(0,0,0,.85),0 0 24px rgba(0,0,0,.5)}
`;

const JS = `
const SC=${JSON.stringify(scenes.map(({ i, a, b, scene, text }) => ({ i, a, b, scene, text })))};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)); const ease=x=>1-Math.pow(1-clamp(x),3);
window.draw=t=>{
  const cur=SC.find(s=>t>=s.a&&t<s.b)||SC[SC.length-1];
  SC.forEach(s=>{const el=document.getElementById('S'+s.i); const on=s===cur; el.style.opacity=on?1:0; if(!on) return;
    const p=(t-s.a)/(s.b-s.a), punch=1+0.06*(1-ease((t-s.a)/0.25));
    el.style.transform='scale('+punch+')';
    const kb=el.querySelector('.kb');
    if(kb){ const z=1+0.10*p; const dx=(s.i%2?-1:1)*30*p;
      kb.style.transform='translate('+dx+'px,-50%) scale('+z+') rotate('+(s.i%2?-1:1)*2*p+'deg)'; }
    const pn=el.querySelector('.pan'); if(pn){ const W=pn.naturalWidth*1920/pn.naturalHeight, f=+pn.dataset.f0+(+pn.dataset.f1-+pn.dataset.f0)*p; pn.style.transform='translateX('+(-(W-1080)*f)+'px) scale('+(1+0.04*p)+')'; }
    el.querySelectorAll('.L').forEach(l=>{const k=+l.dataset.k; l.style.opacity=clamp((t-s.a-k*0.18)/0.15)*(0.85+0.15*Math.sin(t*7+k));});
  });
  const cap=document.getElementById('cap'); cap.textContent=cur.text||''; const q=ease((t-cur.a)/0.18);
  cap.style.opacity=q; cap.style.transform='translateY('+(1-q)*12+'px)';
  if(cur.scene==='end') cap.style.top='1260px'; else cap.style.top='560px';
};`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${scenes.map(layer).join('')}<div id="cap"></div><script>${JS}</script></body></html>`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const dir = path.join(work, 'frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const N = Math.ceil(TOTAL * FPS);
  for (let i = 0; i < N; i++) { await p.evaluate(t => window.draw(t), i / FPS); await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 }); }
  await b.close();
  const music = path.join(work, 'music.wav');
  execFileSync('python3', ['-W', 'ignore', path.join(__dirname, 'music.py'), String(TOTAL), music, String(S.seed || 1)]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%04d.jpg`, '-i', music,
    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=${12 / TOTAL},scale=216:-1,tile=12x1`, '-frames:v', '1', path.join(work, 'sheet.png')]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('done', out, TOTAL.toFixed(1) + 's');
})();
