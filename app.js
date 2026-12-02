import {SEED} from './data.js';
import {ean13Svg,validEAN13} from './ean.js';
import {readBarcodes,prepareZXingModule} from './vendor/es/reader/index.js';
const $=s=>document.querySelector(s),KEY='sk-products-v3';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})+' ج';
const IC={'مشروبات':'<path d="M7 4h10l-1.2 16H8.2z"/><path d="M7.5 9h9"/>','بقالة':'<path d="M7 6h10l1 14H6z"/><path d="M9 6l1-2h4l1 2M9 12h6"/>','سناكس':'<circle cx="12" cy="12" r="8"/><path d="M9 9h.01M14.5 10h.01M10 14.5h.01M14 15h.01"/>','منظفات':'<path d="M10 3h4v3l2 2v12H8V8l2-2z"/><path d="M8 13h8"/>','أدوات':'<path d="M7 7h10v13H7z"/><path d="M10 4h4v3M12 11v5M9.5 13.5h5"/>','قرطاسية':'<path d="M6 4h12v16H6zM9 4v16M12 9h4"/>','ألبان':'<path d="M3 14l9-8 9 5v7H3z"/><path d="M9 15h.01M15 16h.01M12 12h.01"/>','عام':'<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>'};
const icon=(c,s=48)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="#12823c" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[c]||IC['عام']}</svg>`;
let products=load(),cart=[],cat='الكل',hit=null;
function load(){try{const v=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(v)&&v.length)return v}catch{}return structuredClone(SEED)}
const save=()=>localStorage.setItem(KEY,JSON.stringify(products));
const find=c=>products.find(p=>p.barcodes.includes(c));
prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?'./vendor/zxing_reader.wasm':pre+p},fireImmediately:true});
const stockTxt=p=>p.stock<=0?['غير متوفر',1]:p.stock<25?['كمية محدودة',1]:['متوفر',0];

function renderChips(){const cats=['الكل',...new Set(products.map(p=>p.cat))];
 $('#chips').innerHTML=cats.map(c=>`<button role="tab" aria-selected="${c===cat}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}
function filtered(){const q=$('#q').value.trim().toLowerCase();
 return products.filter(p=>(cat==='الكل'||p.cat===cat)&&(!q||p.name.toLowerCase().includes(q)||p.barcodes.some(b=>b.includes(q))))}
function renderGrid(){const list=filtered(),q=$('#q').value.trim();
 $('#count').textContent=q||cat!=='الكل'?`${list.length} منتج`:`${products.length} منتج`;
 $('#grid').innerHTML=list.map(p=>{const [t,low]=stockTxt(p);return `<article class="pc ${hit===p.id?'hit':''}" data-id="${p.id}"><button class="pim" data-open="${p.id}" aria-label="تفاصيل ${esc(p.name)}">${icon(p.cat)}</button><div class="pb"><span class="cat">${esc(p.cat)}</span><h3>${esc(p.name)}</h3><div class="pr"><b>${money(p.price)}</b><small class="${low?'low':''}">${t}</small></div><button class="add" data-add="${p.id}" ${p.stock<=0?'disabled':''}>أضف للسلة</button></div></article>`}).join('')
  ||`<div class="empty">لا توجد منتجات مطابقة لـ "${esc(q)}".${/^\d{6,14}$/.test(q)?' الباركود غير مسجل. اضغط "مسح باركود" ثم اكتبه لربطه بمنتج.':''}</div>`;
 const n=products.reduce((a,p)=>a+p.barcodes.length,0);$('#stat').textContent=`${products.length} منتج، ${n} باركود`}
function renderRows(){$('#rows').innerHTML=products.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.cat)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><div class="bcs">${p.barcodes.map(b=>`<span class="bc">${b}</span>`).join('')}</div></td></tr>`).join('')}
function renderTests(){const it=[];products.forEach(p=>p.barcodes.forEach(b=>{if(validEAN13(b))it.push([p,b])}));
 $('#tests').innerHTML=it.slice(0,12).map(([p,b])=>`<button class="t" data-c="${b}">${ean13Svg(b,60)}<small>${esc(p.name)}</small></button>`).join('')}
function sheet(p,code){const [t,low]=stockTxt(p);$('#p-title').textContent=p.name;
 $('#p-body').innerHTML=`<div class="pd"><div class="big">${icon(p.cat)}</div>${code?'<span class="badge">تم التعرف عليه بالباركود</span>':''}<p class="price">${money(p.price)}</p><div class="meta"><span>القسم: <b>${esc(p.cat)}</b></span><span>الحالة: <b class="${low?'low':''}">${t} (${p.stock})</b></span></div><div class="lab">كل الباركودات المرتبطة (${p.barcodes.length}):</div><div class="bcs">${p.barcodes.map(b=>`<span class="bc ${b===code?'hit':''}">${b}</span>`).join('')}</div><div class="row" style="margin-top:16px"><button class="btn" data-add="${p.id}" data-close ${p.stock<=0?'disabled':''}>أضف للسلة</button><button class="btn ghost" data-close>إغلاق</button></div></div>`;
 if(!$('#prod').open)$('#prod').showModal()}
function renderCart(){const n=cart.reduce((a,i)=>a+i.qty,0);let t=0;
 $('#cart-n').textContent=n;
 $('#cart').innerHTML=cart.length?cart.map(i=>{const p=products.find(x=>x.id===i.id);if(!p)return'';t+=p.price*i.qty;return `<div class="it"><span>${esc(p.name)}</span><span class="q"><button data-d="-1" data-id="${p.id}" aria-label="أنقص">−</button><b>${i.qty}</b><button data-d="1" data-id="${p.id}" aria-label="زِد">+</button></span><b>${money(p.price*i.qty)}</b></div>`}).join('')+`<div class="tot"><span>الإجمالي</span><span>${money(t)}</span></div><div class="row"><button class="btn ghost" id="clear">تفريغ السلة</button></div>`:'<p class="muted">السلة فارغة.</p>';
 $('#bar').hidden=!n;$('#bar-n').textContent=`${n} ${n===1?'صنف':'أصناف'} في السلة`;$('#bar-t').textContent=money(t)}
function add(id){const i=cart.find(x=>x.id==id);i?i.qty++:cart.push({id:+id,qty:1});renderCart()}
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.09)}catch{}}
const note=t=>$('#scan-note').textContent=t;

function onCode(raw,src){let code=String(raw).trim();if(/^\d{12}$/.test(code))code='0'+code;if(!code)return;
 const p=find(code);
 if(p){beep();stop();$('#scan').close();cat='الكل';$('#q').value='';hit=p.id;renderChips();renderGrid();sheet(p,code);
  document.querySelector(`.pc[data-id="${p.id}"]`)?.scrollIntoView({block:'center'});setTimeout(()=>{hit=null;renderGrid()},2500)}
 else{note('باركود غير مسجل.');openUnknown(code)}}
function openUnknown(code){$('#unk-code').textContent=code;$('#unk-sel').innerHTML=products.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
 $('#nn').value='';$('#np').value='';$('#unk').dataset.code=code;stop();if($('#scan').open)$('#scan').close();$('#dlg').showModal()}
$('#unk').addEventListener('submit',e=>{const code=e.target.dataset.code,v=e.submitter&&e.submitter.value;if(v!=='ok')return;
 if(e.target.mode.value==='link'){const p=products.find(x=>x.id==$('#unk-sel').value);if(p&&!p.barcodes.includes(code))p.barcodes.push(code)}
 else{const name=$('#nn').value.trim();if(!name){e.preventDefault();return}products.push({id:Date.now(),name,cat:'عام',price:+$('#np').value||0,stock:0,barcodes:[code]})}
 save();renderAll();setTimeout(()=>onCode(code,'بعد الربط'),0)});

let stream=null,raf=0,busy=false,lastCode='',lastAt=0;const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
const FMT=['EAN13','EAN8','UPCA','UPCE','Code128'];
async function start(){
 if(!navigator.mediaDevices?.getUserMedia){note('الكاميرا غير متاحة في هذا المتصفح. اكتب الباركود أو اختر صورة.');return}
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false})}catch{note('لم يتم السماح بالكاميرا. اكتب الباركود أو اختر صورة.');return}
 const v=$('#video');v.srcObject=stream;await v.play();$('#cam').classList.add('on');$('#start').hidden=true;$('#stop').hidden=false;note('وجّه الكاميرا إلى الباركود.');loop()}
function stop(){cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());stream=null;$('#video').srcObject=null;$('#cam').classList.remove('on');$('#start').hidden=false;$('#stop').hidden=true}
async function loop(){const v=$('#video');if(!stream)return;
 if(!busy&&v.videoWidth){busy=true;try{const s=Math.min(1,960/v.videoWidth);cv.width=v.videoWidth*s;cv.height=v.videoHeight*s;cx.drawImage(v,0,0,cv.width,cv.height);
  const r=await readBarcodes(cx.getImageData(0,0,cv.width,cv.height),{formats:FMT,tryHarder:true,maxNumberOfSymbols:1});
  if(r[0]?.text){const t=r[0].text,n=Date.now();if(t!==lastCode||n-lastAt>2500){lastCode=t;lastAt=n;onCode(t,'الكاميرا')}}}catch{}busy=false}
 raf=requestAnimationFrame(()=>setTimeout(loop,120))}
$('#start').onclick=start;$('#stop').onclick=stop;
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;note('جارٍ قراءة الصورة...');
 try{const r=await readBarcodes(f,{formats:FMT,tryHarder:true,maxNumberOfSymbols:1});r[0]?onCode(r[0].text,'صورة'):note('لم أجد باركوداً في الصورة.')}catch{note('تعذرت قراءة الصورة.')}e.target.value=''};
$('#manual').onsubmit=e=>{e.preventDefault();const c=$('#code').value.replace(/\s/g,'');if(!/^\d{6,14}$/.test(c)){note('اكتب من 6 إلى 14 رقماً.');return}onCode(c,'يدوي');$('#code').value=''};
$('#tests').onclick=e=>{const b=e.target.closest('.t');if(b)onCode(b.dataset.c,'للتجربة')};
$('#open-scan').onclick=()=>{note('');$('#scan').showModal()};
$('#scan').addEventListener('close',stop);
$('#search-form').onsubmit=e=>{e.preventDefault();const q=$('#q').value.trim();const p=/^\d{6,14}$/.test(q)&&find(/^\d{12}$/.test(q)?'0'+q:q);if(p){onCode(q,'بحث')}};
$('#q').oninput=renderGrid;
$('#chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.c;renderChips();renderGrid()};
$('#grid').onclick=e=>{const a=e.target.closest('[data-add]');if(a){add(a.dataset.add);a.textContent='تمت الإضافة ✓';setTimeout(()=>a.textContent='أضف للسلة',900);return}const o=e.target.closest('[data-open]');if(o)sheet(products.find(p=>p.id==o.dataset.open))};
$('#p-body').onclick=e=>{const a=e.target.closest('[data-add]');if(a)add(a.dataset.add)};
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))e.target.closest('dialog').close()});
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()});
$('#open-cart').onclick=$('#bar-open').onclick=()=>$('#cartd').showModal();
$('#cart').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='clear')cart=[];else{const i=cart.find(x=>x.id==b.dataset.id);i.qty+=+b.dataset.d;if(i.qty<1)cart=cart.filter(x=>x!==i)}renderCart()};
$('#reset').onclick=()=>{if(confirm('إعادة المنتجات إلى البيانات الأصلية؟')){localStorage.removeItem(KEY);products=structuredClone(SEED);cart=[];cat='الكل';renderAll()}};
function renderAll(){renderChips();renderGrid();renderRows();renderTests();renderCart()}
renderAll();
window.__sk={onCode,readBarcodes};
