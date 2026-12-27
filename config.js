// هذا الملف عام يراه الجميع: لا تضع فيه أي مفتاح سري (ولا service_role أبداً)
window.CONFIG={
 DEMO:true,                 // false للتشغيل الحقيقي عبر Supabase
 SUPABASE_URL:'',
 SUPABASE_ANON_KEY:'',      // المفتاح العام (anon / publishable) فقط
 MAP:{provider:'leaflet',tiles:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',credit:'© OpenStreetMap',center:[14.5425,49.1242],zoom:13}
};
