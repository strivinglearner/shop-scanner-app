import {SEED} from './data.js';
import {ean13Svg,validEAN13} from './ean.js';
import {readBarcodes,prepareZXingModule} from './vendor/es/reader/index.js';
const $=s=>document.querySelector(s),KEY='sk-products-v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})+' ج';
let products=load(),cart=[],lastHit=null;
function load(){try{const v=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(v)&&v.length)return v}catch{}return structuredClone(SEED)}
const save=()=>localStorage.setItem(KEY,JSON.stringify(products));
const find=c=>products.find(p=>p.barcodes.includes(c));
prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?'./vendor/zxing_reader.wasm':pre+p},fireImmediately:true});

function renderStat(){const n=products.reduce((a,p)=>a+p.barcodes.length,0);$('#stat-prod').textContent=`${products.length} منتج، ${n} باركود`}
function renderTable(){const q=$('#q').value.trim().toLowerCase();
 $('#rows').innerHTML=products.filter(p=>!q||p.name.toLowerCase().includes(q)||p.barcodes.some(b=>b.includes(q))).map(p=>
 `<tr data-id="${p.id}" class="${lastHit===p.id?'flash':''}"><td><b>${esc(p.name)}</b></td><td>${esc(p.cat)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><div class="bcs">${p.barcodes.map(b=>`<span class="bc">${b}</span>`).join('')}</div></td></tr>`).join('')||'<tr><td colspan="5" class="muted">لا نتائج.</td></tr>'}
function renderTests(){const items=[];products.slice(0,10).forEach(p=>p.barcodes.forEach(b=>{if(validEAN13(b))items.push([p,b])}));
 $('#tests').innerHTML=items.slice(0,12).map(([p,b])=>`<button class="t" data-c="${b}">${ean13Svg(b,60)}<small>${esc(p.name)}</small></button>`).join('')}
function renderResult(code,p){const el=$('#result');el.className='';if(matchMedia('(max-width:860px)').matches)$('#h-res').scrollIntoView({behavior:'smooth',block:'start'});
 if(!p){el.innerHTML=`<div class="prod bad"><span class="badge">غير مسجل</span><h3>باركود جديد</h3><div class="meta"><span>الباركود <b dir="ltr">${esc(code)}</b></span></div><p class="muted" style="margin:0">اختر ربطه بمنتج موجود أو أضف منتجاً جديداً.</p></div>`;return}
 el.innerHTML=`<div class="prod"><span class="badge">تم التعرف عليه</span><h3>${esc(p.name)}</h3><div class="meta"><span>القسم: <b>${esc(p.cat)}</b></span><span>السعر: <b>${money(p.price)}</b></span><span>المخزون: <b class="${p.stock<25?'stock-low':''}">${p.stock}</b></span></div>
 <div class="muted" style="margin-bottom:6px">كل الباركودات المرتبطة (${p.barcodes.length}):</div><div class="bcs">${p.barcodes.map(b=>`<span class="bc ${b===code?'hit':''}">${b}</span>`).join('')}</div></div>`}
function renderCart(){const c=$('#cart');if(!cart.length){c.innerHTML='<p class="muted">لا توجد عناصر بعد.</p>';return}
 let t=0;c.innerHTML=cart.map(i=>{const p=products.find(x=>x.id===i.id);if(!p)return'';t+=p.price*i.qty;return `<div class="it"><span>${esc(p.name)}</span><span class="q"><button data-d="-1" data-id="${p.id}" aria-label="أنقص">−</button><b>${i.qty}</b><button data-d="1" data-id="${p.id}" aria-label="زِد">+</button></span><b>${money(p.price*i.qty)}</b></div>`}).join('')
 +`<div class="tot"><span>الإجمالي</span><span>${money(t)}</span></div><button class="btn ghost" id="clear">تفريغ الفاتورة</button>`}
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.09)}catch{}}
function note(t){$('#scan-note').textContent=t}
function onCode(raw,src){let code=String(raw).trim();if(/^\d{12}$/.test(code))code='0'+code;if(!code)return;
 const p=find(code);renderResult(code,p);
 if(p){lastHit=p.id;const i=cart.find(x=>x.id===p.id);i?i.qty++:cart.push({id:p.id,qty:1});renderCart();renderTable();note(`تم التعرف على: ${p.name} (${src})`);beep();
  setTimeout(()=>{lastHit=null;renderTable()},1800)}
 else{note('باركود غير مسجل.');openUnknown(code)}}
function openUnknown(code){$('#unk-code').textContent=code;$('#unk-sel').innerHTML=products.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
 $('#nn').value='';$('#np').value='';$('#unk').dataset.code=code;stop();$('#dlg').showModal()}
$('#unk').addEventListener('submit',e=>{const code=e.target.dataset.code,v=e.submitter&&e.submitter.value;if(v!=='ok')return;
 const mode=e.target.mode.value;
 if(mode==='link'){const p=products.find(x=>x.id==$('#unk-sel').value);if(p&&!p.barcodes.includes(code))p.barcodes.push(code)}
 else{const name=$('#nn').value.trim();if(!name)return;products.push({id:Date.now(),name,cat:'عام',price:+$('#np').value||0,stock:0,barcodes:[code]})}
 save();renderStat();renderTable();renderTests();onCode(code,'بعد الربط')});

// camera
let stream=null,raf=0,busy=false,lastCode='',lastAt=0;const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
async function start(){
 if(!navigator.mediaDevices?.getUserMedia){note('الكاميرا غير متاحة في هذا المتصفح. استخدم الإدخال اليدوي.');return}
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false})}
 catch{note('لم يتم السماح بالكاميرا. يمكنك الكتابة يدوياً أو اختيار صورة.');return}
 const v=$('#video');v.srcObject=stream;await v.play();$('#cam').classList.add('on');$('#start').hidden=true;$('#stop').hidden=false;note('وجّه الكاميرا إلى الباركود.');loop()}
function stop(){cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());stream=null;$('#video').srcObject=null;$('#cam').classList.remove('on');$('#start').hidden=false;$('#stop').hidden=true}
async function loop(){const v=$('#video');if(!stream)return;
 if(!busy&&v.videoWidth){busy=true;try{const s=Math.min(1,960/v.videoWidth);cv.width=v.videoWidth*s;cv.height=v.videoHeight*s;cx.drawImage(v,0,0,cv.width,cv.height);
  const r=await readBarcodes(cx.getImageData(0,0,cv.width,cv.height),{formats:['EAN13','EAN8','UPCA','UPCE','Code128'],tryHarder:true,maxNumberOfSymbols:1});
  if(r[0]?.text){const t=r[0].text,n=Date.now();if(t!==lastCode||n-lastAt>2500){lastCode=t;lastAt=n;onCode(t,'الكاميرا')}}}catch(e){}busy=false}
 raf=requestAnimationFrame(()=>setTimeout(loop,120))}
$('#start').onclick=start;$('#stop').onclick=stop;
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;note('جارٍ قراءة الصورة...');
 try{const r=await readBarcodes(f,{formats:['EAN13','EAN8','UPCA','UPCE','Code128'],tryHarder:true,maxNumberOfSymbols:1});r[0]?onCode(r[0].text,'صورة'):note('لم أجد باركوداً في الصورة.')}catch{note('تعذرت قراءة الصورة.')}e.target.value=''};
$('#manual').onsubmit=e=>{e.preventDefault();const c=$('#code').value.replace(/\s/g,'');if(!/^\d{6,14}$/.test(c)){note('اكتب من 6 إلى 14 رقماً.');return}onCode(c,'يدوي');$('#code').value=''};
$('#tests').onclick=e=>{const b=e.target.closest('.t');if(b)onCode(b.dataset.c,'تجربة')};
$('#q').oninput=renderTable;
$('#cart').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='clear'){cart=[];}else{const i=cart.find(x=>x.id==b.dataset.id);i.qty+=+b.dataset.d;if(i.qty<1)cart=cart.filter(x=>x!==i)}renderCart()};
$('#reset').onclick=()=>{if(confirm('إعادة المنتجات إلى البيانات الأصلية؟')){localStorage.removeItem(KEY);products=structuredClone(SEED);cart=[];renderAll();$('#result').className='empty';$('#result').textContent='تمت إعادة الضبط.'}};
function renderAll(){renderStat();renderTable();renderTests();renderCart()}
renderAll();
window.__sk={onCode,readBarcodes};
