// واجهة موحدة للخريطة: لتغيير المزود أضف محولاً بنفس الدوال
window.MAPS={leaflet(el,cfg,center){
 if(!window.L)return null;
 const m=L.map(el,{zoomControl:false}).setView(center||cfg.center,cfg.zoom);
 L.tileLayer(cfg.tiles,{attribution:cfg.credit,maxZoom:19}).addTo(m);
 const dot=(p,c)=>L.circleMarker(p,{radius:9,color:'#000',weight:3,fillColor:c,fillOpacity:1}).addTo(m);
 return{center:()=>{const c=m.getCenter();return[c.lat,c.lng]},go:p=>m.setView(p,15),marker:dot,
  line:pts=>{L.polyline(pts,{color:'#000',weight:5,dashArray:'8 8'}).addTo(m);m.fitBounds(pts,{padding:[30,30]})},
  destroy:()=>m.remove()}
}};
