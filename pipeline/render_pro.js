// "Pro" ad style: hook in 1s, handheld camera feel, beat-synced whip cuts, word-by-word bold captions,
// offer card (price + packs) and pulsing CTA. Original music + SFX from music_pro.py.
// Usage: node pipeline/render_pro.js <script.json> <out.mp4>
// script.json: {"name","seed","scenes":[
//   {"type":"photo","img":"ai_couple","text":"¿Tu pareja lee con la luz *encendida*?","dur":2.5,"capY":1380,"zoom":[1.0,1.15],"focus":[0.6,0.3],"hook":true},
//   {"type":"cut","img":"cups","text":"…","dur":2},
//   {"type":"offer","dur":3,"price":"49 €","rows":["2 por 80 €","3 por 105 €"],"note":"Envío gratis con seguimiento","text":"…"},
//   {"type":"end","dur":2.5,"cta":"Compra ahora","sub":"Link en la bio"}]}
// Words wrapped in *asterisks* are highlighted.
// Optional: "topText" = one fixed caption at the top for the whole video (hidden on the end card);
// "calm": true = no whip/flash, gentle camera (UGC-style 'DON'T show this to…' format).
// "premium": true = clean white captions (no stroke, fade-up), 0.25s crossfades, uniform grade; text kept in the 4:5-safe middle band.
// {"type":"clip","src":"assets/clips/x.mp4","from":0,...}: real video clip (AI image-to-video), muted; plays from "from" s.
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
const img = n => { const c = `${ROOT}/assets/img/${n}_cut.png`; return fs.existsSync(c) ? b64(c) : b64(`${ROOT}/assets/img/${n}_full.jpg`); };
const MARK = `<svg width="170" height="119" viewBox="0 0 100 70"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#C5CAD2"/><stop offset="1" stop-color="#7D838D"/></linearGradient></defs><path d="M6 22 A44 44 0 0 0 94 22 A50 26 0 0 1 6 22 Z" fill="url(#s)"/><circle cx="50" cy="8" r="3.6" fill="#FF5B36"/></svg>`;

let t0 = 0;
const scenes = S.scenes.map((s, i) => { const r = { ...s, i, a: t0, b: t0 + s.dur }; t0 += s.dur; return r; });
const TOTAL = t0;
const esc = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const words = txt => { let on = false; return (txt || '').split(' ').filter(Boolean).map(w => {
  const st = w.startsWith('*'); if (st) on = true; const hi = on; if (w.replace(/[^*]/g, '').length % 2 === 1 ? !st : w.lastIndexOf('*') > 0) on = false;
  if (w === '|') return '<br>';
  return `<span class="w${hi ? ' hi' : ''}">${esc(w.replace(/\*/g, ''))}</span>`; }).join(' '); };

function layer(s) {
  let inner = '';
  if (s.type === 'clip') inner = `<img class="ph" id="C${s.i}"><div class="vig"></div>`;
  else if (s.type === 'photo') inner = `<img class="ph" src="${img(s.img)}"><div class="vig"></div>`;
  else if (s.type === 'cut') inner = `<div class="dark"></div><div class="glowbg"></div><img class="cutimg" src="${img(s.img)}">`;
  else if (s.type === 'offer') inner = `<div class="dark"></div><div class="glowbg"></div><img class="offimg" src="${img(s.img || 'main')}">
    <div class="offer"><div class="price">${esc(s.price)}</div>${(s.rows || []).map((r, k) => `<div class="row" data-k="${k}">${esc(r)}</div>`).join('')}
    <div class="note">${esc(s.note || '')}</div></div>`;
  else if (s.type === 'lights') inner = `<div class="room"></div>` + [[820, 640, '#FFC46B', 300], [700, 1180, '#6BD1FF', 140], [230, 1020, '#FF3B30', 120], [300, 560, '#E9ECF0', 220], [560, 330, '#FFE2B0', 380], [880, 1500, '#9BE7FF', 160]]
      .map(([x, y, c, z], k) => `<div class="L" data-k="${k}" style="left:${x}px;top:${y}px;width:${z}px;height:${z}px;margin:${-z / 2}px;background:radial-gradient(circle,${c} 0,${c} 14%,${c}66 26%,${c}22 46%,transparent 70%)"></div>`).join('');
  else if (s.type === 'end') inner = `<div class="dark"></div><div class="glow"></div><div class="endc">${MARK}<div class="brand">dreamfold</div>${s.product ? `<div class="prod">${esc(s.product)}</div>` : ''}
    <div class="btn">${esc(s.cta)} <span>→</span></div><div class="sub">${esc(s.sub || '')}</div></div>`;
  const tag = s.tag ? `<div class="tag ${s.tagColor || 'red'}">${esc(s.tag)}</div>` : '';
  const cap = s.text ? `<div class="cap${s.hook ? ' hook' : ''}" style="top:${s.capY || 300}px">${words(s.text)}</div>` : '';
  return `<div class="layer" id="S${s.i}"><div class="cam${s.mood === 'problem' ? ' cold' : ''}">${inner}</div>${tag}${cap}</div>`;
}

const CSS = `
@font-face{font-family:G;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#07080A;font-family:G,'Noto Color Emoji'}
.layer{position:absolute;inset:0;opacity:0;overflow:hidden}
.cam{position:absolute;inset:0;will-change:transform,filter}
.ph{position:absolute;left:50%;top:50%;height:1920px;width:auto;max-width:none;transform:translate(-50%,-50%);filter:contrast(1.06) saturate(1.05)}
.vig{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 50%,transparent 55%,rgba(0,0,0,.45) 100%)}
.dark{position:absolute;inset:0;background:radial-gradient(110% 70% at 50% 45%,#1b1f27 0,#07080A 75%)}
.glowbg{position:absolute;left:50%;top:50%;width:1300px;height:1000px;margin:-500px 0 0 -650px;border-radius:50%;background:radial-gradient(ellipse,#FF5B3633 0,#C5CAD214 38%,transparent 70%)}
.cutimg{position:absolute;left:50%;top:52%;width:980px;transform:translate(-50%,-50%);filter:drop-shadow(0 50px 90px #000) brightness(1.15)}
.offimg{position:absolute;left:50%;top:30%;width:860px;transform:translate(-50%,-50%);filter:drop-shadow(0 40px 80px #000) brightness(1.1)}
.offer{position:absolute;left:0;right:0;top:860px;text-align:center;color:#fff}
.price{font-size:230px;font-weight:800;letter-spacing:-.05em;line-height:1;color:#fff}
.row{display:inline-block;margin:26px 12px 0;padding:18px 34px;border-radius:999px;background:#ffffff14;border:2px solid #ffffff33;font-size:52px;font-weight:600;opacity:0}
.note{margin-top:40px;font-size:46px;font-weight:500;color:#C5CAD2;opacity:0}
.glow{position:absolute;left:50%;top:45%;width:1000px;height:1000px;margin:-500px;border-radius:50%;background:radial-gradient(circle,#FF5B362e 0,transparent 60%)}
.endc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding-bottom:200px}
.brand{color:#E9ECF0;font-size:104px;font-weight:400;letter-spacing:-.04em}
.btn{margin-top:50px;background:#FF5B36;color:#fff;font-size:62px;font-weight:700;padding:34px 70px;border-radius:999px;box-shadow:0 20px 60px #FF5B3666}
.btn span{display:inline-block}
.sub{color:#C5CAD2;font-size:44px;font-weight:500}
.cap{position:absolute;left:70px;right:150px;text-align:center;color:#fff;font-size:76px;font-weight:800;letter-spacing:-.015em;line-height:1.12;
 -webkit-text-stroke:12px #000;paint-order:stroke fill;text-shadow:0 6px 24px rgba(0,0,0,.45)}
.cap.hook{font-size:92px;left:60px;right:60px}
.w{display:inline-block;opacity:0;transform-origin:50% 70%}
.w.hi{color:#FFC93C}
.room{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 80%,#1a1d24 0,#07080A 70%)}
.L{position:absolute;border-radius:50%;filter:blur(2px)}
.cold .ph{filter:saturate(.45) brightness(.8) contrast(1.1)}
.tag{position:absolute;left:50%;top:150px;transform:translateX(-50%);padding:14px 34px;border-radius:14px;font-size:44px;font-weight:800;letter-spacing:.08em;color:#fff}
.tag.red{background:#E5372B}.tag.green{background:#1FA45B}
.top{position:absolute;left:70px;right:70px;top:250px;text-align:center;color:#fff;font-size:64px;font-weight:700;line-height:1.15;-webkit-text-stroke:10px #000;paint-order:stroke fill;text-shadow:0 4px 18px rgba(0,0,0,.4);z-index:5}
.flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
`;

const JS = `
const SC=${JSON.stringify(scenes.map(({ i, a, b, type, zoom, focus, hook, drop }) => ({ i, a, b, type, zoom, focus, hook, drop })))};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)); const eo=x=>1-Math.pow(1-clamp(x),3);
const back=x=>{x=clamp(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);};
window.draw=t=>{
  const CALM=${S.calm||S.premium?1:0}, PREM=${S.premium?1:0};
  const cur=SC.find(s=>t>=s.a&&t<s.b)||SC[SC.length-1];
  const XF=0.25, prev=SC[SC.indexOf(cur)-1], lt0=t-cur.a;
  SC.forEach(s=>{const el=document.getElementById('S'+s.i); el.style.opacity=s===cur?(PREM&&prev&&lt0<XF?lt0/XF:1):(PREM&&s===prev&&lt0<XF?1:0);});
  const s=cur, el=document.getElementById('S'+s.i), lt=t-s.a, p=lt/(s.b-s.a), cam=el.querySelector('.cam');
  // handheld shake (smooth sum of sines)
  const K=CALM?0.3:1, sx=K*(6*Math.sin(t*2.3+s.i)+3*Math.sin(t*5.1)), sy=K*(5*Math.sin(t*1.9+2*s.i)+2.5*Math.sin(t*4.4)), rot=K*0.35*Math.sin(t*1.7+s.i);
  // whip-in: first 0.2s blur + slide + overshoot zoom
  const w=CALM?0:1-eo(lt/0.22), dir=(s.i%2?1:-1);
  const z0=(s.zoom||[1.0,1.12])[0], z1=(s.zoom||[1.0,1.12])[1], z=z0+(z1-z0)*eo(p*0.9) + 0.12*w;
  const f=s.focus||[0.5,0.45];
  cam.style.transformOrigin=(f[0]*100)+'% '+(f[1]*100)+'%';
  cam.style.transform='translate('+(sx+dir*w*160)+'px,'+(sy)+'px) rotate('+rot+'deg) scale('+z+')';
  cam.style.filter=w>0.02?'blur('+(w*14)+'px)':'none';
  // word-by-word captions
  el.querySelectorAll('.w').forEach((wd,k)=>{ if(PREM){const q=(lt-0.2-k*0.07)/0.35; wd.style.opacity=clamp(q); wd.style.transform='translateY('+(1-eo(q))*22+'px)'; return;}
    const q=(lt-0.12-k*0.11)/0.16; wd.style.opacity=clamp(q*3); wd.style.transform='scale('+(q<=0?0.6:0.6+0.4*back(q))+')';});
  // offer reveal
  if(s.type==='offer'){const pr=el.querySelector('.price'); const q=(lt-0.05)/0.3; pr.style.transform='scale('+(0.5+0.5*back(q))+')'; pr.style.opacity=clamp(q*3);
    el.querySelectorAll('.row').forEach(r=>{const k=+r.dataset.k, q2=(lt-0.55-k*0.25)/0.25; r.style.opacity=clamp(q2*2); r.style.transform='translateY('+(1-eo(q2))*40+'px)';});
    const nt=el.querySelector('.note'); const q3=(lt-1.2)/0.3; nt.style.opacity=clamp(q3);
    const oi=el.querySelector('.offimg'); oi.style.transform='translate(-50%,-50%) rotate('+(-4+8*p)+'deg) scale('+(0.95+0.08*p)+')';}
  if(s.type==='cut'){const ci=el.querySelector('.cutimg'); ci.style.transform='translate(-50%,-50%) rotate('+(-3+6*p)+'deg) scale('+(0.92+0.12*p)+')';}
  if(s.type==='end'){const b=el.querySelector('.btn'); const q=(lt-0.35)/0.3; b.style.opacity=clamp(q*3); b.style.transform='scale('+((0.6+0.4*back(q))*(1+0.04*Math.max(0,Math.sin((lt-0.7)*Math.PI*4))))+')';
    b.querySelector('span').style.transform='translateX('+(10*Math.sin(lt*Math.PI*4))+'px)';}
  // white flash on hook start and offer
  const fl=document.getElementById('flash'); let fo=0;
  if(s.type==='lights') el.querySelectorAll('.L').forEach(l=>{const k=+l.dataset.k; l.style.opacity=clamp((lt-k*0.15)/0.12)*(0.8+0.2*Math.sin(t*7+k*2));});
  const tp=document.getElementById('top'); if(tp) tp.style.opacity=s.type==='end'?0:1;
  if(!CALM&&(s.hook||s.drop)) fo=Math.max(fo,1-clamp(lt/0.18)); if(!CALM&&(s.type==='offer'||s.type==='end')) fo=Math.max(fo,0.85*(1-clamp(lt/0.2)));
  fl.style.opacity=fo;
};`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const PREM = S.premium ? `
.cap{font-size:66px;font-weight:650;letter-spacing:-.02em;line-height:1.14;-webkit-text-stroke:0;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.35),0 8px 40px rgba(0,0,0,.55);left:90px;right:90px}
.cap.hook{font-size:80px;left:80px;right:80px}
.w.hi{color:#FFB08F}
.ph{filter:contrast(1.05) saturate(1.04) brightness(1.02)}
.vig{background:linear-gradient(180deg,transparent 48%,rgba(0,0,0,.5) 62%,rgba(0,0,0,.55) 72%,rgba(0,0,0,.2) 100%),radial-gradient(120% 90% at 50% 50%,transparent 60%,rgba(0,0,0,.35) 100%)}
.brand{font-size:96px}.prod{color:#C5CAD2;font-size:46px;font-weight:500;letter-spacing:.02em;margin-top:-10px}` : '';
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${PREM}</style></head><body>${scenes.map(layer).join('')}${S.topText ? `<div class="top" id="top">${esc(S.topText)}</div>` : ''}<div class="flash" id="flash"></div><script>${JS}</script></body></html>`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const dir = path.join(work, 'frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const N = Math.ceil(TOTAL * FPS);
  // clips: pre-extract frames at FPS, swapped into the scene's <img> each frame
  const clipFrames = {};
  for (const s of scenes.filter(s => s.type === 'clip')) {
    const cd = path.join(work, 'clip' + s.i); fs.rmSync(cd, { recursive: true, force: true }); fs.mkdirSync(cd);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(s.from || 0), '-t', String(s.dur + 0.2), '-i', path.join(ROOT, s.src), '-vf', `fps=${FPS}`, '-q:v', '2', `${cd}/c%04d.jpg`]);
    clipFrames[s.i] = fs.readdirSync(cd).sort().map(f => path.join(cd, f));
  }
  for (let i = 0; i < N; i++) {
    const t = i / FPS, cs = scenes.find(s => t >= s.a && t < s.b);
    if (cs && cs.type === 'clip') { const fr = clipFrames[cs.i]; const f = fr[Math.min(fr.length - 1, Math.floor((t - cs.a) * FPS))];
      await p.evaluate(async ([id, src]) => { const im = document.getElementById(id); im.src = src; await im.decode(); }, ['C' + cs.i, b64(f)]); }
    await p.evaluate(t => window.draw(t), t); await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
  await b.close();
  const music = path.join(work, 'music.wav');
  const cuts = scenes.slice(1).map(s => s.a.toFixed(3)).join(',');
  const offer = scenes.find(s => s.type === 'offer') || scenes.find(s => s.type === 'end');
  const drop = scenes.find(s => s.drop);
  if (S.track) {
    // real licensed track from assets/music (see assets/music/LICENSES.md) + SFX layer
    const sfx = path.join(work, 'sfx.wav');
    execFileSync('python3', ['-W', 'ignore', path.join(__dirname, 'music_pro.py'), String(TOTAL), sfx, cuts, String(drop ? drop.a : TOTAL - 2.5), '1', 'sfx']);
    // trackDrop: second in the song where the energy jumps (LICENSES.md) -> lands on the "drop" scene; quieter before it
    const dA = drop ? drop.a : 0;
    const tr = path.join(ROOT, S.track), ss = String(S.trackDrop != null ? Math.max(0, S.trackDrop - dA) : (S.trackStart || 0));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', ss, '-t', String(TOTAL), '-i', tr, '-i', sfx, '-filter_complex',
      `[0:a]aresample=44100,volume='if(lt(t,${dA}),0.55,1)':eval=frame,afade=t=in:d=0.05,afade=t=out:st=${(TOTAL - 0.9).toFixed(2)}:d=0.9,volume=0.9[m];[1:a]volume=0.55[x];[m][x]amix=inputs=2:normalize=0[o]`,
      '-map', '[o]', '-ac', '2', music]);
  } else if (S.music === 'xmas') execFileSync('python3', ['-W', 'ignore', path.join(__dirname, 'music_xmas.py'), String(TOTAL), music, cuts, String(drop ? drop.a : 0)]);
  else execFileSync('python3', ['-W', 'ignore', path.join(__dirname, 'music_pro.py'), String(TOTAL), music, cuts, String(offer ? offer.a : TOTAL - 3), String(S.seed || 1)].concat(S.music === false ? ['sfx'] : []));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%04d.jpg`, '-i', music,
    '-af', 'loudnorm=I=-14:TP=-1.0:LRA=9,aresample=44100', '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=${14 / TOTAL},scale=216:-1,tile=14x1`, '-frames:v', '1', path.join(work, 'sheet.png')]);
  fs.rmSync(dir, { recursive: true, force: true });
  Object.keys(clipFrames).forEach(k => fs.rmSync(path.join(work, 'clip' + k), { recursive: true, force: true }));
  console.log('done', out, TOTAL.toFixed(1) + 's');
})();
