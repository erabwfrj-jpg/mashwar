// طبقة البيانات: الشاشات تتعامل مع DB فقط
(()=>{
const C=window.CONFIG;
const STATUS={new:'جديد',pending_driver:'بانتظار سائق',accepted:'تم القبول',driver_on_way:'السائق في الطريق',driver_arrived:'وصل السائق',started:'بدأت الرحلة',completed:'اكتملت',cancelled:'ألغيت'};
const km=(a,b)=>{const r=Math.PI/180,h=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(h))*1.3};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('mashwar_demo_'+k))??d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem('mashwar_demo_'+k,JSON.stringify(v))}catch{}};
// أسعار تجريبية فقط، ليست تعرفة حقيقية
const CAT={services:[['city','مشوار داخل المدينة'],['intercity','بين المحافظات'],['parcel','توصيل طرد'],['private','سيارة خاصة'],['scheduled','حجز مسبق']].map(([id,name])=>({id,name})),
 types:[['eco','اقتصادي',800,250],['comfort','مريح',1000,320],['family','عائلي',1300,400],['lux','فاخر',2000,600]].map(([id,name,base,per])=>({id,name,base,per}))};
const step=t=>{ // محاكاة حالات الرحلة
 if(['completed','cancelled','new'].includes(t.status))return t;
 const s=(Date.now()-t.at)/1000,flow=[[0,'pending_driver'],[6,'accepted'],[10,'driver_on_way'],[22,'driver_arrived'],[28,'started'],[48,'completed']];
 let f;flow.forEach(x=>{if(s>=x[0])f=x});t.status=f[1];
 t.progress=t.status==='driver_on_way'?(s-10)/12:t.status==='started'?(s-28)/20:0;return t};
const demo={
 session:async()=>get('user',null),
 sendCode:async()=>{},
 verify:async(phone,code)=>{if(code!=='123456')throw Error('الرمز التجريبي هو 123456');set('user',{phone,name:get('name','')})},
 logout:async()=>set('user',null),
 saveName:async n=>{set('name',n);set('user',{...get('user'),name:n})},
 catalog:async()=>CAT,
 price:(t,d)=>Math.round((t.base+t.per*d)/100)*100,
 create:async q=>{const t={...q,id:'D'+Date.now(),at:Date.now(),status:q.when?'new':'pending_driver'};set('trips',[t,...get('trips',[])]);return t},
 trips:async()=>{const l=get('trips',[]).map(step);set('trips',l);return l},
 cancel:async id=>set('trips',get('trips',[]).map(t=>t.id===id?{...step(t),status:'cancelled'}:t)),
 driver:async()=>({name:'سائق تجريبي',phone:'',car:'مركبة تجريبية',plate:'0000 تجربة'}),
 ticket:async x=>set('tickets',[x,...get('tickets',[])])
};
const real=()=>{
 if(!window.supabase||!C.SUPABASE_URL)throw Error('أكمل إعداد Supabase في config.js');
 const s=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
 const ok=r=>{if(r.error)throw Error(r.error.message);return r.data};
 const me=async()=>(await s.auth.getSession()).data.session?.user;
 const row=r=>({...r,from:[r.from_lat,r.from_lng],to:[r.to_lat,r.to_lng],when:r.scheduled_at,type:r.vehicle_type,at:Date.parse(r.created_at)});
 return {
 session:async()=>{const u=await me();if(!u)return null;const p=ok(await s.from('profiles').select('name').eq('id',u.id).maybeSingle());return{phone:u.phone,name:p?.name||''}},
 sendCode:async p=>ok(await s.auth.signInWithOtp({phone:p})),
 verify:async(phone,token)=>ok(await s.auth.verifyOtp({phone,token,type:'sms'})),
 logout:async()=>ok(await s.auth.signOut()),
 saveName:async name=>ok(await s.from('profiles').update({name}).eq('id',(await me()).id)),
 catalog:async()=>{const sv=ok(await s.from('services').select('id,name').eq('active',true).order('sort')),ty=ok(await s.from('vehicle_types').select('id,name').eq('active',true).order('sort'));return{services:sv,types:ty,prices:ok(await s.from('pricing').select('*'))}},
 price:(t,d,svc,cat)=>{const p=cat.prices.find(x=>x.vehicle_type===t.id&&x.service===svc);return p?Math.round((+p.base+p.per_km*d)/100)*100:null},
 create:async q=>row(ok(await s.from('trips').insert({customer_id:(await me()).id,service:q.service,vehicle_type:q.type,from_lat:q.from[0],from_lng:q.from[1],to_lat:q.to[0],to_lng:q.to[1],scheduled_at:q.when||null,notes:q.notes}).select().single())),
 trips:async()=>ok(await s.from('trips').select('*').order('created_at',{ascending:false}).limit(50)).map(row),
 cancel:async id=>ok(await s.rpc('cancel_trip',{p_trip:id})),
 driver:async id=>ok(await s.rpc('trip_driver',{p_trip:id}))[0],
 ticket:async x=>ok(await s.from('tickets').insert({user_id:(await me()).id,kind:x.kind,message:x.message}))
}};
let api,error;try{api=C.DEMO?demo:real()}catch(e){error=e.message}
window.DB=api;window.DBERR=error;window.STATUS=STATUS;window.KM=km;
})();
