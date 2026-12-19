// Meta 4:5 static ads (1080x1350). Usage: node render_static.js <outdir>
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'); const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const font = fs.readFileSync(ROOT + '/assets/Geist-Variable.woff2').toString('base64');
const b64 = f => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
const esc = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hl = t => esc(t).replace(/\*(.+?)\*/g, '<em>$1</em>');
// [id, img, objectPosition, headline, sub, chips]
const ADS = {
 es: [
  ['1_pareja', 'ai_couple', '50% 45%', 'Tu pareja lee con la luz *encendida*.<br>Tú duermes.', 'Antifaz 3D con altavoces en la banda', ['Copas 3D', 'Bloquea la luz', 'Audio Bluetooth']],
  ['2_viaje', 'ai_plane', '50% 30%', 'Duerme en el avión<br>*como en casa*.', 'Oscuridad y tu audio, en un solo antifaz', ['Bloquea la luz', 'Pausa y volumen', 'Sin auriculares']],
  ['3_lado', 'ai_side', '55% 40%', 'Duerme de lado<br>*sin presión* en los ojos.', 'Copas 3D: espacio para los ojos', ['Copas 3D', 'Altavoces finos', 'Lavable a mano']],
  ['4_boton', 'ai_panel', '42% 50%', 'Tu música o podcast,<br>*en la banda*.', 'Botones en el antifaz para volumen y pausa', ['Bluetooth', 'Módulo extraíble', 'Lavable a mano']],
  ['5_turno', 'ai_side', '55% 40%', '¿Trabajas de noche?<br>Duerme de día *a oscuras*.', 'Bloquea la luz y pon tu audio desde el móvil', ['Bloquea la luz', 'Copas 3D', 'Audio Bluetooth']],
  ['6_ronquidos', 'ai_pov', '50% 50%', '¿Tu pareja *ronca*?<br>Ponte tu ruido blanco.', 'Altavoces finos en la banda, audio por Bluetooth', ['Sin auriculares', 'Pausa y volumen', 'Copas 3D']],
  ['7_auriculares', 'ai_panel', '42% 50%', 'Deja de dormir<br>*con auriculares*.', 'Los altavoces van dentro de la banda', ['Bluetooth', 'Botones en el antifaz', 'Lavable a mano']],
 ],
 pt: [
  ['1_casal', 'ai_couple', '50% 45%', 'O teu par lê com a luz *acesa*.<br>Tu dormes.', 'Máscara 3D com colunas na fita', ['Copas 3D', 'Bloqueia a luz', 'Áudio Bluetooth']],
  ['2_viagem', 'ai_plane', '50% 30%', 'Dorme no avião<br>*como em casa*.', 'Escuridão e o teu áudio, numa só máscara', ['Bloqueia a luz', 'Pausa e volume', 'Sem auriculares']],
  ['3_lado', 'ai_side', '55% 40%', 'Dorme de lado<br>*sem pressão* nos olhos.', 'Copas 3D: espaço para os olhos', ['Copas 3D', 'Colunas finas', 'Lavável à mão']],
  ['4_botao', 'ai_panel', '42% 50%', 'A tua música ou podcast,<br>*na fita*.', 'Botões na máscara para volume e pausa', ['Bluetooth', 'Módulo removível', 'Lavável à mão']],
  ['5_turno', 'ai_side', '55% 40%', 'Trabalhas por turnos?<br>Dorme de dia *às escuras*.', 'Bloqueia a luz e põe o teu áudio a partir do telemóvel', ['Bloqueia a luz', 'Copas 3D', 'Áudio Bluetooth']],
  ['6_ressonar', 'ai_pov', '50% 50%', 'O teu par *ressona*?<br>Põe o teu ruído branco.', 'Colunas finas na fita, áudio por Bluetooth', ['Sem auriculares', 'Pausa e volume', 'Copas 3D']],
  ['7_auriculares', 'ai_panel', '42% 50%', 'Deixa de dormir<br>*com auriculares*.', 'As colunas vão dentro da fita', ['Bluetooth', 'Botões na máscara', 'Lavável à mão']],
 ]};
const FOOT = { es: 'Envío gratis con seguimiento', pt: 'Envio grátis com seguimento' };
const page = (a, l) => `<html><head><style>
@font-face{font-family:G;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;background:#07080A;font-family:G;color:#fff;position:relative}
img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${a[2]}}
.g{position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,10,.82) 0,rgba(7,8,10,.35) 26%,transparent 42%,transparent 62%,rgba(7,8,10,.9) 86%,#07080A 100%)}
.top{position:absolute;left:64px;right:64px;top:70px}h1{font-size:70px;line-height:1.06;font-weight:750;letter-spacing:-2px;text-shadow:0 4px 30px rgba(0,0,0,.6)}
em{font-style:normal;color:#FF6B45}
.sub{margin-top:18px;font-size:32px;color:#D9DDE3;font-weight:450;text-shadow:0 2px 16px #000}
.chips{position:absolute;left:64px;right:64px;bottom:140px;display:flex;gap:14px;flex-wrap:wrap}
.chip{border:2px solid #FF6B45;color:#fff;background:rgba(7,8,10,.55);border-radius:40px;padding:12px 24px;font-size:26px;font-weight:600;letter-spacing:.5px}
.f{position:absolute;left:64px;right:64px;bottom:56px;display:flex;justify-content:space-between;align-items:center;font-size:30px}
.b{font-weight:700;letter-spacing:.5px}.s{color:#FF6B45;font-weight:600}
</style></head><body><img src="${b64(`${ROOT}/assets/img/${a[1]}_full.jpg`)}"><div class="g"></div>
<div class="top"><h1>${hl(a[3]).replace(/&lt;br>/g, '<br>')}</h1><div class="sub">${esc(a[4])}</div></div>
<div class="chips">${a[5].map(c => `<div class="chip">${esc(c)}</div>`).join('')}</div>
<div class="f"><span class="b">dreamfold</span><span class="s">${FOOT[l]}</span></div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const l of ['es', 'pt']) for (const a of ADS[l]) { await p.setContent(page(a, l)); await p.waitForTimeout(150);
    await p.screenshot({ path: `${out}/DF_META_static_${l.toUpperCase()}_${a[0]}.png` }); console.log(l, a[0]); }
  await b.close(); })();
