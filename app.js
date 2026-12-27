(()=>{
const $=s=>document.querySelector(s),app=$('#app'),nav=$('#nav');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>n==null?'يحدده المشغل':n.toLocaleString('ar-EG')+' ر.ي';
let user,cat,map,timer,phone='',b={service:'city'};
const go=h=>location.hash===h?render():location.hash=h;
const page=(html,tabs)=>{app.innerHTML=html;nav.hidden=!tabs};
const on=(sel,fn,ev='click')=>document.querySelectorAll(sel).forEach(e=>e['on'+ev]=async x=>{x.preventDefault();e.disabled=ev==='click';try{await fn(e)}catch(r){alert(r.message)}e.disabled=false});
const makeMap=c=>{map=MAPS[CONFIG.MAP.provider]?.($('#map'),CONFIG.MAP,c);if(!map)$('#map').textContent='تعذر تحميل الخريطة، تحقق من الإنترنت'};
const mapHtml=pin=>`<div id="mapbox"><div id="map"></div>${pin?'<div id="pin">📍</div>':''}</div>`;
nav.innerHTML=[['home','الرئيسية'],['history','رحلاتي'],['profile','حسابي'],['help','المساعدة']].map(([h,t])=>`<button data-h="${h}">${t}</button>`).join('');
on('nav button',e=>go('#'+e.dataset.h));

const V={
welcome(){page(`<div class="hero"><div class="logo">مشوار</div><b>MASHWAR</b><div class="road"></div><h2>مشاويرك في المكلا وخارجها</h2><button class="p" id="s">ابدأ الآن</button></div>`);on('#s',()=>go('#login'))},
login(){page(`<h1>رقم هاتفك</h1><p class="m">أدخل 9 أرقام تبدأ بـ 7</p><input id="ph" inputmode="tel" dir="ltr" placeholder="7XXXXXXXX" maxlength="9"><button class="p" id="s">أرسل الرمز</button>`);
 on('#s',async()=>{const v=$('#ph').value;if(!/^7\d{8}$/.test(v))throw Error('رقم غير صحيح');phone='+967'+v;await DB.sendCode(phone);go('#otp')})},
otp(){if(!phone)return go('#login');page(`<h1>رمز التحقق</h1><p class="m">${CONFIG.DEMO?'لا تُرسل رسالة. الرمز التجريبي 123456':'أُرسل إلى <bdi>'+phone+'</bdi>'}</p><input id="c" inputmode="numeric" dir="ltr" maxlength="6"><button class="p" id="s">دخول</button><button id="back">تغيير الرقم</button>`);
 on('#s',async()=>{await DB.verify(phone,$('#c').value);user=await DB.session();cat=null;go('#home')});on('#back',()=>go('#login'))},
home(){
 const draw=()=>{const ready=b.from&&b.to,d=ready?KM(b.from,b.to):0;
  $('#form').innerHTML=!ready?`<button class="p" id="pick">${b.from?'تأكيد الوجهة':'تأكيد نقطة الانطلاق'}</button>${b.from?'<button id="reset">تغيير الانطلاق</button>':'<button id="gps">موقعي الحالي</button>'}<p class="m">حرّك الخريطة حتى يقع الدبوس على المكان.</p>`:
  `<div class="card">المسافة التقريبية ${d.toFixed(1)} كم <button id="reset">تغيير المواقع</button></div><h2>المركبة</h2><div class="row">${cat.types.map(t=>`<button data-t="${t.id}" class="${b.type===t.id?'on':''}">${esc(t.name)}<br><small>${money(DB.price(t,d,b.service,cat))}</small></button>`).join('')}</div>
  ${b.service==='scheduled'?'<h2>موعد الرحلة</h2><input type="datetime-local" id="when">':''}
  <textarea id="notes" placeholder="${b.service==='parcel'?'وصف الطرد واسم المستلم ورقمه':'ملاحظات للسائق (اختياري)'}">${esc(b.notes)}</textarea>
  ${b.type?`<div class="card">السعر التقديري<div class="price">${money(DB.price(cat.types.find(t=>t.id===b.type),d,b.service,cat))}</div>${CONFIG.DEMO?'<small>سعر تجريبي، ليس تعرفة حقيقية</small>':''}</div>`:''}<button class="p" id="req">${b.service==='scheduled'?'تأكيد الحجز':'اطلب مشوار'}</button>`;
  on('#pick',()=>{if(!map)throw Error('الخريطة غير متاحة');const p=map.center(),k=b.from?'to':'from';if(b.from&&KM(b.from,p)<.1)throw Error('الوجهة قريبة جداً من الانطلاق');b[k]=p;map.marker(p,k==='from'?'#fff':'#ffc800');if(k==='to'){map.line([b.from,b.to]);$('#pin').hidden=true}draw()});
  on('#gps',()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>{map?.go([p.coords.latitude,p.coords.longitude]);ok()},()=>no(Error('تعذر تحديد موقعك. فعّل GPS واسمح للمتصفح')),{enableHighAccuracy:true,timeout:10000})));
  on('#reset',()=>{delete b.from;delete b.to;render()});
  on('#notes',e=>b.notes=e.value,'input');
  on('[data-t]',e=>{b.type=e.dataset.t;const w=$('#when')?.value;draw();if(w)$('#when').value=w});
  on('#req',async()=>{if(!b.type)throw Error('اختر نوع المركبة');let when;if(b.service==='scheduled'){when=new Date($('#when').value);if(!(when>Date.now()))throw Error('اختر موعداً قادماً');when=when.toISOString()}
   if(b.service==='parcel'&&!b.notes?.trim())throw Error('اكتب وصف الطرد وبيانات المستلم');
   const d2=KM(b.from,b.to),t=await DB.create({...b,when,km:d2,price:DB.price(cat.types.find(x=>x.id===b.type),d2,b.service,cat)});b={service:'city'};go(when?'#history':'#trip/'+t.id)});
 };
 page(`<h1>إلى أين${user.name?' يا '+esc(user.name):''}؟</h1><div class="row">${cat.services.map(s=>`<button data-s="${s.id}" class="${b.service===s.id?'on':''}">${esc(s.name)}</button>`).join('')}</div>${mapHtml(!(b.from&&b.to))}<div id="form"></div>`,1);
 makeMap(b.from);if(b.from)map?.marker(b.from,'#fff');if(b.to){map?.marker(b.to,'#ffc800');map?.line([b.from,b.to])}
 on('[data-s]',e=>{b.service=e.dataset.s;render()});draw()},
async trip(id){
 let car,shown;
 const tick=async()=>{const t=(await DB.trips()).find(x=>x.id===id);if(location.hash!=='#trip/'+id)return;if(!t)return go('#history');
  const key=t.status;
  if(key!==shown){shown=key;map?.destroy();map=null;
   const wait=['new','pending_driver'].includes(key),end=['completed','cancelled'].includes(key),d=wait||key==='cancelled'?null:await DB.driver(id),keys=Object.keys(STATUS).slice(1,7);
   if(location.hash!=='#trip/'+id)return;
   page(`<h1>${STATUS[key]}</h1>${key==='pending_driver'?'<div class="road"></div><p>نبحث عن سائق قريب منك…</p>':''}${mapHtml()}
   ${d?`<div class="card"><b>${esc(d.name)}</b><br>${esc(d.car)}<br><span class="plate">${esc(d.plate)}</span>${d.phone?`<br><a style="color:#ffc800" href="tel:${esc(d.phone)}">اتصل بالسائق</a>`:''}</div>`:''}
   ${key!=='cancelled'?`<div class="card">${keys.map((k,i)=>`<div class="step ${i<=keys.indexOf(key)?'done':''}">${STATUS[k]}</div>`).join('')}</div>`:''}
   <div class="card">السعر التقديري: ${money(t.price)}</div>${end||key==='started'?'<button class="p" id="h">العودة للرئيسية</button>':'<button id="x">إلغاء الرحلة</button>'}`,end);
   makeMap(t.from);map?.marker(t.from,'#fff');map?.marker(t.to,'#ffc800');map?.line([t.from,t.to]);car=null;
   on('#h',()=>go('#home'));on('#x',async()=>{if(confirm('إلغاء الرحلة؟')){await DB.cancel(id);await tick()}})}
  if(map){let p;const q=Math.min(t.progress||0,1),mix=(a,c)=>[a[0]+(c[0]-a[0])*q,a[1]+(c[1]-a[1])*q];
   if(CONFIG.DEMO){if(key==='driver_on_way')p=mix([t.from[0]+.012,t.from[1]-.012],t.from);if(key==='started')p=mix(t.from,t.to)}
   if(p){car?.remove();car=map.marker(p,'#e33')}}
  timer=setTimeout(()=>tick().catch(console.error),CONFIG.DEMO?1500:5000)};
 page('<p>جارٍ التحميل…</p>');await tick()},
async history(){const l=await DB.trips();page(`<h1>رحلاتي</h1>${l.map(t=>`<div class="card"><b>${esc(cat.services.find(s=>s.id===t.service)?.name)}</b> <span class="price" style="font-size:15px">${STATUS[t.status]}</span><br><small>${new Date(t.when||t.at).toLocaleString('ar-EG')}</small><br>${money(t.price)}<button data-id="${esc(t.id)}">التفاصيل</button></div>`).join('')||'<p class="m">لا توجد رحلات بعد.</p><button class="p" id="h">اطلب أول مشوار</button>'}`,1);
 on('[data-id]',e=>go('#trip/'+e.dataset.id));on('#h',()=>go('#home'))},
profile(){page(`<h1>حسابي</h1><div class="card"><bdi>${esc(user.phone)}</bdi></div><input id="n" placeholder="اسمك" value="${esc(user.name)}"><button class="p" id="s">حفظ الاسم</button><button id="out">تسجيل الخروج</button>`,1);
 on('#s',async()=>{user.name=$('#n').value.trim();await DB.saveName(user.name);alert('حُفظ الاسم')});on('#out',async()=>{await DB.logout();user=null;b={service:'city'};go('#welcome')})},
help(){page(`<h1>المساعدة والشكاوى</h1>${[['كيف أطلب مشواراً؟','حدد الانطلاق ثم الوجهة، واختر المركبة، ثم اضغط «اطلب مشوار».'],['كيف ألغي؟','من شاشة الرحلة قبل أن تبدأ.']].map(([q,a])=>`<details class="card"><summary>${q}</summary>${a}</details>`).join('')}<h2>أرسل شكوى أو اقتراحاً</h2><select id="k"><option>شكوى</option><option>اقتراح</option><option>مفقودات</option></select><textarea id="msg" rows="4" placeholder="اكتب التفاصيل"></textarea><button class="p" id="s">إرسال</button>${CONFIG.DEMO?'<small>في الوضع التجريبي تُحفظ على هاتفك فقط ولا تصل لأحد.</small>':''}`,1);
 on('#s',async()=>{const m=$('#msg').value.trim();if(!m)throw Error('اكتب التفاصيل أولاً');await DB.ticket({kind:$('#k').value,message:m});$('#msg').value='';alert(CONFIG.DEMO?'حُفظت على هاتفك (تجريبي)':'أُرسلت')})}
};
async function render(){
 clearTimeout(timer);map?.destroy();map=null;
 const[name,arg]=location.hash.slice(1).split('/');
 try{
  if(window.DBERR)return page(`<h1>الإعداد ناقص</h1><p>${DBERR}</p>`);
  user=await DB.session();
  const open=['welcome','login','otp'];
  if(!user&&!open.includes(name))return go('#welcome');
  if(user&&(!V[name]||open.includes(name)))return go('#home');
  if(user)cat=cat||await DB.catalog();
  await V[name](arg);
  nav.querySelectorAll('button').forEach(x=>x.className=x.dataset.h===name?'on':'');
 }catch(e){console.error(e);page(`<h1>تعذر التحميل</h1><p>${esc(e.message)}</p><button onclick="location.reload()">إعادة المحاولة</button>`)}
}
$('#demo').hidden=!CONFIG.DEMO;onhashchange=render;render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
