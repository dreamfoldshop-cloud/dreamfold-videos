// Dreamfold vertical video renderer (1080x1920, 30fps).
// Usage: node pipeline/render.js <workdir> <out.mp4>
// Reads <workdir>/timings.json + <workdir>/voice.wav (made by voice.py).
// Each segment = one scene layer. Scene types:
//   photo scenes: main, cups (cutouts) / speaker, panel, wash, sleep (dark photos)  -> optional chip, head
//   lights  : dark bedroom with light sources (optional head, labels[] cycles 4 labels during the segment)
//   flat    : flat-mask drawing pressing the eyes (optional chip, head)
//   buds    : earbud drawing (optional chip, head; wobble:true to shake it)
//   vs      : "A vs B" title (a, b)
//   text    : big headline only (head, optional chip)
//   end     : brand end card (mode tiktok -> link in bio, meta -> buy + price)
// "head"/"chip" accept a little HTML: <br> and <span class="em">accent</span>.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const [work, out] = [process.argv[2], process.argv[3]];
const MODE = process.env.MODE || 'tiktok';
const T = JSON.parse(fs.readFileSync(path.join(work, 'timings.json'), 'utf8'));
const LG = T.lang || 'es';
const FPS = 30;
const font = fs.readFileSync(ROOT + '/assets/Geist-Variable.woff2').toString('base64');
const img = n => {
  const cut = `${ROOT}/assets/img/${n}_cut.png`, hq = `${ROOT}/assets/img/${n}_hq.jpg`;
  return fs.existsSync(cut) ? 'data:image/png;base64,' + fs.readFileSync(cut).toString('base64')
                            : 'data:image/jpeg;base64,' + fs.readFileSync(hq).toString('base64');
};
const TX = {
 es: { norm: 'Antifaz normal', flat: 'Plano.<br><span class="em">Aprieta los ojos.</span>', buds: '+ auriculares<br><span class="em">aparte.</span>',
  main: ['Dreamfold One', 'Antifaz 3D<br>con audio Bluetooth'], cups: ['Copas 3D', 'No tocan<br><span class="em">tus ojos.</span>'],
  speaker: ['Altavoces', 'Dentro de<br><span class="em">la banda.</span>'], panel: ['Controles', 'Volumen y pausa<br><span class="em">en el antifaz.</span>'],
  wash: ['Lavable', 'Sacas el módulo<br><span class="em">y lavas a mano.</span>'], sleep: ['Dreamfold One', 'Nada dentro<br><span class="em">de la oreja.</span>'],
  lights: 'Tu dormitorio<br>a las 23:00<br><span class="em">no está oscuro.</span>', L: ['La farola', 'El cargador', 'La tele en standby', 'El móvil'],
  bio: 'Link en la bio ↓', url: 'dreamfolds.myshopify.com/es-es', buy: 'Toca en «Comprar»', ship: '49 € · Envío gratis' },
 pt: { norm: 'Máscara normal', flat: 'Plana.<br><span class="em">Aperta os olhos.</span>', buds: '+ auriculares<br><span class="em">à parte.</span>',
  main: ['Dreamfold One', 'Máscara 3D<br>com áudio Bluetooth'], cups: ['Copas 3D', 'Não tocam<br><span class="em">nos olhos.</span>'],
  speaker: ['Colunas', 'Dentro da<br><span class="em">banda.</span>'], panel: ['Controlos', 'Volume e pausa<br><span class="em">na máscara.</span>'],
  wash: ['Lavável', 'Tiras o módulo<br><span class="em">e lavas à mão.</span>'], sleep: ['Dreamfold One', 'Nada dentro<br><span class="em">da orelha.</span>'],
  lights: 'O teu quarto<br>às 23:00<br><span class="em">não está escuro.</span>', L: ['O candeeiro da rua', 'O carregador', 'A TV em standby', 'O telemóvel'],
  bio: 'Link na bio ↓', url: 'dreamfolds.myshopify.com/pt-pt', buy: 'Toca em «Comprar»', ship: '49 € · Envio grátis' },
}[LG];

const MARK = w => `<svg width="${w}" height="${w * 0.7}" viewBox="0 0 100 70"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#C5CAD2"/><stop offset="1" stop-color="#7D838D"/></linearGradient></defs><path d="M6 22 A44 44 0 0 0 94 22 A50 26 0 0 1 6 22 Z" fill="url(#s)"/><circle cx="50" cy="8" r="3.6" fill="#FF5B36"/></svg>`;
const FLAT_SVG = `<svg width="760" height="420" viewBox="0 0 380 210"><ellipse cx="120" cy="120" rx="52" ry="20" fill="none" stroke="#8B919B" stroke-width="3"/><ellipse cx="260" cy="120" rx="52" ry="20" fill="none" stroke="#8B919B" stroke-width="3"/><path d="M20 95 Q190 70 360 95 L360 150 Q190 130 20 150 Z" fill="#2a2d33" stroke="#555b65" stroke-width="2"/><g stroke="#FF5B36" stroke-width="5" stroke-linecap="round" class="press"><path d="M120 30 v40 M106 56 l14 14 14-14"/><path d="M260 30 v40 M246 56 l14 14 14-14"/></g></svg>`;
const BUD_SVG = `<svg width="420" height="420" viewBox="0 0 100 100"><g fill="#E9ECF0"><ellipse cx="40" cy="40" rx="22" ry="21"/><rect x="50" y="48" width="14" height="40" rx="7" transform="rotate(-18 57 68)"/></g><ellipse cx="24" cy="40" rx="5" ry="9" fill="#0A0B0D"/></svg>`;

const CSS = `
@font-face{font-family:G;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#0A0B0D;color:#E9ECF0;font-family:G}
.layer{position:absolute;inset:0;opacity:0}
.c{position:absolute;left:90px;right:90px;text-align:center}
.h{font-weight:300;letter-spacing:-.035em;line-height:1.05}
.em{color:#FF5B36}
.chip{display:inline-block;font-weight:500;font-size:34px;letter-spacing:.16em;text-transform:uppercase;color:#FF5B36;border:2px solid #FF5B3666;border-radius:99px;padding:14px 30px}
.card{position:absolute;left:0;right:0;top:480px;height:900px;overflow:hidden}
.card img{width:100%;height:100%;display:block}
.photo img{filter:brightness(.66) contrast(1.15) saturate(.8);-webkit-mask-image:radial-gradient(ellipse closest-side at 50% 50%,#000 42%,transparent 90%);mask-image:radial-gradient(ellipse closest-side at 50% 50%,#000 42%,transparent 90%)}
.cut{overflow:visible}
.cut::before{content:'';position:absolute;left:50%;top:50%;width:1000px;height:640px;margin:-320px 0 0 -500px;border-radius:50%;background:radial-gradient(ellipse,#FF5B3633 0,#C5CAD21a 35%,transparent 70%)}
.cut img{position:relative;padding:0 20px;filter:drop-shadow(0 30px 60px #000) brightness(1.15) contrast(1.05)}
#cap{position:absolute;left:70px;right:70px;top:1440px;text-align:center;font-size:54px;font-weight:500;line-height:1.22;letter-spacing:-.01em}
#cap span{background:#0A0B0Dcc;box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:6px 18px;border-radius:14px}
`;
const PHOTOS = ['main', 'cups', 'speaker', 'panel', 'wash', 'sleep'];
const CUTS = ['main', 'cups'];

function layer(s, i) {
  const id = `S${i}`;
  if (PHOTOS.includes(s.scene)) {
    const [chip, head] = TX[s.scene];
    return `<div class="layer" id="${id}"><div class="c" style="top:200px"><span class="chip">${s.chip || chip}</span></div>
      <div class="c h" style="top:300px;font-size:76px">${s.head || head}</div>
      <div class="card ${CUTS.includes(s.scene) ? 'cut' : 'photo'}"><img class="kb" src="${img(s.scene)}" style="object-fit:${CUTS.includes(s.scene) ? 'contain' : 'cover'}"></div></div>`;
  }
  switch (s.scene) {
    case 'lights': return `<div class="layer" id="${id}"><div class="lightbox" style="position:absolute;inset:0"></div>
      <div class="c h" style="top:260px;font-size:100px">${s.head || TX.lights}</div>
      <div class="c h lab" style="top:1180px;font-size:80px"></div></div>`;
    case 'flat': return `<div class="layer" id="${id}"><div class="c" style="top:260px"><span class="chip">${s.chip || TX.norm}</span></div>
      <div class="c h" style="top:370px;font-size:92px">${s.head || TX.flat}</div><div class="c" style="top:800px">${FLAT_SVG}</div></div>`;
    case 'buds': return `<div class="layer" id="${id}">${s.chip !== '' ? `<div class="c" style="top:260px"><span class="chip">${s.chip || TX.norm}</span></div>` : ''}
      <div class="c h" style="top:370px;font-size:92px">${s.head || TX.buds}</div><div class="c bud" style="top:800px" data-wobble="${s.wobble ? 1 : 0}">${BUD_SVG}</div></div>`;
    case 'vs': return `<div class="layer" id="${id}"><div class="c h" style="top:560px;font-size:110px">${s.a || TX.norm}</div>
      <div class="c h" style="top:760px;font-size:70px;color:#8B919B">vs</div>
      <div class="c h" style="top:900px;font-size:110px"><span class="em">${s.b || 'Dreamfold One'}</span></div></div>`;
    case 'text': return `<div class="layer" id="${id}">${s.chip ? `<div class="c" style="top:520px"><span class="chip">${s.chip}</span></div>` : ''}
      <div class="c h" style="top:${s.chip ? 640 : 560}px;font-size:${s.size || 104}px">${s.head}</div></div>`;
    case 'end': return `<div class="layer" id="${id}">
      <div class="c" style="top:520px"><div class="fold" style="height:4px;background:#FF5B36;margin:0 auto;width:0;border-radius:4px;box-shadow:0 0 40px #FF5B36"></div></div>
      <div class="c" style="top:640px">${MARK(260)}</div>
      <div class="c h" style="top:870px;font-size:124px;font-weight:400">dreamfold</div>
      <div class="c h lb" style="top:1080px;font-size:96px;font-weight:500;color:#FF5B36">${MODE === 'meta' ? TX.buy : TX.bio}</div>
      <div class="c" style="top:1230px;font-size:${MODE === 'meta' ? 58 : 40}px;color:${MODE === 'meta' ? '#E9ECF0' : '#8B919B'};letter-spacing:.02em">${s.sub || (MODE === 'meta' ? TX.ship : TX.url)}</div></div>`;
    default: throw new Error('Unknown scene: ' + s.scene);
  }
}

const JS = (segs, total) => `
const SEGS=${JSON.stringify(segs)}, TOTAL=${total}, DEF_L=${JSON.stringify(TX.L)};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)); const ease=x=>1-Math.pow(1-clamp(x),3);
const COL=["#FFC46B","#6BD1FF","#FF3B30","#E9ECF0"], POS=[[820,760,90],[760,1080,30],[250,980,34],[360,740,60]];
const W=SEGS.map((s,i)=>({...s,i,a:i?s.start-0.15:0,b:i<SEGS.length-1?SEGS[i+1].start-0.15:TOTAL+1}));
W.forEach(w=>{ if(w.scene!=='lights') return; const lb=document.querySelector('#S'+w.i+' .lightbox');
  lb.innerHTML=POS.map((p,k)=>'<div class="L" style="position:absolute;left:'+p[0]+'px;top:'+p[1]+'px;border-radius:50%;background:radial-gradient(circle,'+COL[k]+' 0,'+COL[k]+' 16%,'+COL[k]+'55 24%,'+COL[k]+'1a 42%,transparent 68%);opacity:0"></div>').join(''); });
window.draw=t=>{
  const cur=W.find(w=>t>=w.a&&t<w.b)||W[W.length-1];
  W.forEach(w=>{ const el=document.getElementById('S'+w.i);
    const o=Math.min(w.i?clamp((t-w.a)/.3):1, clamp((w.b+.3-t)/.3)); el.style.opacity=(t>=w.a&&t<w.b+.3)?o:0;
    const p=clamp((t-w.a)/(w.b-w.a+.3));
    const kb=el.querySelector('.kb'); if(kb) kb.style.transform='scale('+(1+.07*p)+')';
    const pr=el.querySelector('.press'); if(pr) pr.style.transform='translateY('+(Math.sin(t*5)*6)+'px)';
    const bud=el.querySelector('.bud'); if(bud&&bud.dataset.wobble==='1') bud.style.transform='rotate('+Math.sin(t*14)*8+'deg)';
    if(w.scene==='lights'){ const Ls=el.querySelectorAll('.L'), labs=w.labels||(w.labels===undefined&&w.i>0&&W[w.i-1].scene==='lights'?DEF_L:null);
      Ls.forEach((l,k)=>{ const on=w.a+.3+k*.35; let act=0;
        if(labs){const s=w.start+k*w.dur/4,e=s+w.dur/4; act=clamp(Math.min((t-s)/.2,(e-t)/.2));}
        l.style.opacity=clamp((t-on)/.25)*(0.85+0.15*Math.sin(t*6+k)); const z=POS[k][2]*3.2*(1+0.7*act); l.style.width=l.style.height=z+'px'; l.style.margin=(-z/2)+'px'; });
      const lab=el.querySelector('.lab'); if(labs&&t>=w.start&&t<w.start+w.dur+.3){lab.textContent=labs[Math.min(3,Math.floor((t-w.start)/(w.dur/4)))];lab.style.opacity=1;} else lab.style.opacity=0; }
    if(w.scene==='end'){ el.querySelector('.fold').style.width=(ease((t-w.a)/1.2)*520)+'px'; const q=ease((t-w.a-.5)/.5); el.querySelector('.lb').style.transform='scale('+(0.9+0.1*q+0.02*Math.sin(t*4))+')'; }
  });
  const cap=document.getElementById('cap'); if(cur.scene==='end'){cap.style.opacity=0} else {cap.innerHTML='<span>'+cur.text+'</span>'; cap.style.opacity=clamp((t-cur.start+.1)/.15);}
};`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${T.segs.map(layer).join('')}<div id="cap"></div><script>${JS(T.segs, T.total)}</script></body></html>`;
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const dir = path.join(work, 'frames');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const N = Math.ceil(T.total * FPS);
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => window.draw(t), i / FPS);
    await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%04d.jpg`, '-i', path.join(work, 'voice.wav'),
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100', '-ac', '2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=${10 / T.total},scale=216:-1,tile=10x1`, '-frames:v', '1', path.join(work, 'sheet.png')]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('done', out);
})();
