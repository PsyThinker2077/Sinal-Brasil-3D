// Adaptador de mapa raster para dispositivos sem WebGL.
let flat,flatPins,flatGrid,flatDisks,pulseMarker,selected
const latLng=([x,y])=>[y,x]
function flatStart(){
 if(!window.L){
  $("mode").textContent='Lista'
  for(const id of ['pitch','reset','sim','locate','expand'])$(id).disabled=true
  $('map').textContent='Mapa indisponível. Consulte a lista de estações.'
  return
 }
 $('map').replaceChildren()
 flat=L.map('map',{preferCanvas:true,zoomControl:false}).setView(latLng(view.center),view.zoom)
 L.control.zoom({position:'topright'}).addTo(flat)
 flat.baseTiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
 }).addTo(flat)
 flatGrid=L.geoJSON(null,{interactive:false,style:f=>({stroke:false,fillColor:f.properties.color,fillOpacity:.58})}).addTo(flat)
 flatDisks=L.layerGroup().addTo(flat)
 flatPins=L.layerGroup().addTo(flat)
 flat.on('click',e=>{
  if($('probe').getAttribute('aria-pressed')==='true')setProbe([e.latlng.lng,e.latlng.lat])
 })
 $('mode').textContent='2D · leve'
 $('terrainStatus').textContent='O relevo 3D requer WebGL.'
 $('pitch').disabled=true
 $('probe').disabled=false
 flat.on("moveend",declutter)
 ready=true
 setupSatellite()
 clearGrid()
 renderLayers()
 selectCentral()
}
function flatDraw(){
 flatPins.clearLayers()
 flatDisks.clearLayers()
 for(const [key,group] of points){
  const color=stationColor(key,group),ll=latLng(group[0])
  if($('sim').checked)L.circle(ll,{radius:1000*$('radius').value,color,interactive:false,weight:1.7,opacity:.9,fillOpacity:.085}).addTo(flatDisks)
  L.circleMarker(ll,{radius:6,color:'#061729',weight:1.5,fillColor:color,fillOpacity:1})
   .on('click',()=>{
    if($('probe').getAttribute('aria-pressed')==='true')return
    show(key)
    $('info').scrollIntoView({block:'nearest'})
   }).addTo(flatPins)
 }
}
function setGrid(features){
 if(flat)flatGrid.clearLayers().addData({type:'FeatureCollection',features})
 else map.getSource('grid').setData({type:'FeatureCollection',features})
}
function setProbe(p){
 clearGrid()
 marker?.remove()
 probePoint=p
 marker=flat?L.circleMarker(latLng(p),{radius:10,color:'white',fillColor:'#792aff',fillOpacity:1,interactive:false}).addTo(flat)
  :new maplibregl.Marker({color:'#77ffe3'}).setLngLat(p).addTo(map)
 armProbe(false)
 readPoint()
 $('reading').scrollIntoView({block:'nearest'})
}
function pulse(){
 pulseMarker?.remove()
 if(!selected||!$('waves').checked||!ready)return
 const el=document.createElement('span')
 el.className='wave'
 if(flat)pulseMarker=L.marker(latLng(selected),{interactive:false,keyboard:false,icon:L.divIcon({className:'radio',html:el,iconSize:[0,0]})}).addTo(flat)
 else pulseMarker=new maplibregl.Marker({element:el}).setLngLat(selected).addTo(map)
}
function initExplorer(){
 $('waves').onchange=pulse
 $('probe').onclick=()=>armProbe($('probe').getAttribute('aria-pressed')!=='true')
 $('reset').onclick=()=>{
  clearGrid()
  marker?.remove()
  probePoint=selected=null
  pulse()
  armProbe(false)
  $('stopGPS').click()
  $('reading').textContent='Escolha um ponto para consultar.'
  if(flat)flat.setView(latLng(view.center),view.zoom)
  else map?.flyTo(view)
 }
 setupGPS()
 function expand(on){
  document.body.classList.toggle('wide',on)
  $('expand').textContent=on?'Mostrar painel':'Tela cheia'
  $('expand').setAttribute('aria-expanded',String(on))
  requestAnimationFrame(()=>flat?flat.invalidateSize():map?.resize())
 }
 $('expand').onclick=async()=>{
  const on=!document.body.classList.contains('wide')
  expand(on)
  try{
   if(on)await document.documentElement.requestFullscreen?.()
   else if(document.fullscreenElement)await document.exitFullscreen()
  }catch{/* O modo amplo também funciona sem a API de tela cheia. */}
 }
 document.addEventListener('fullscreenchange',()=>expand(!!document.fullscreenElement))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
}

// Posição efêmera, independente da consulta técnica e das estações.
function setupGPS(){
 const locate=$('locate'),stop=$('stopGPS'),status=$('locationStatus')
 let watch=null,dot,halo,last,session=0
 function clear(message=''){
  session++
  if(watch!==null)navigator.geolocation.clearWatch(watch)
  watch=null
  dot?.remove()
  halo?.remove()
  dot=halo=last=null
  if(map?.getSource('accuracy'))map.getSource('accuracy').setData({type:'FeatureCollection',features:[]})
  locate.setAttribute('aria-pressed','false')
  stop.hidden=!message
  stop.textContent='Fechar'
  status.textContent=message
 }
 function center(){
  if(flat)flat.setView(latLng(last),16)
  else map.easeTo({center:last,zoom:16,duration:400})
 }
 let precision
 function report(){
  if(!last)return
  const accuracy=precision

  const d=Math.min(...Array.from(points.values(),g=>distanceKm(last,g[0])))
  status.textContent='Precisão ±'+Math.round(accuracy)+' m · '+(!isFinite(d)?'Sem pontos filtrados':d>10?'Sem estação filtrada a até 10 km':(d<1?Math.round(d*1000)+' m':d.toFixed(1).replace('.',',')+' km')+' até a torre mais próxima nos filtros')
 }
 document.addEventListener('stationschange',report)
 function update({longitude,latitude,accuracy}){
  precision=accuracy
  const first=!last
  last=[longitude,latitude]
  const el=document.createElement('div')
  el.className='myPosition'
  el.title='Você está aqui'
  if(flat){
   const ll=latLng(last)
   dot??=L.marker(ll,{icon:L.divIcon({className:'gpsPin',html:el,iconSize:[20,20]}),zIndexOffset:2000,interactive:false}).addTo(flat)
   halo??=L.circle(ll,{interactive:false,color:'#438cff',weight:1,fillOpacity:.2}).addTo(flat)
   dot.setLatLng(ll)
   halo.setLatLng(ll).setRadius(accuracy)
  }else{
   if(!map.getSource('accuracy')){
    map.addSource('accuracy',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
    map.addLayer({id:'accuracy-fill',type:'fill',source:'accuracy',paint:{'fill-color':'#509cff','fill-opacity':.24,'fill-outline-color':'#4797ff'}})
   }
   map.getSource('accuracy').setData(polygon(last,accuracy,'gps','#509cff',0))
   dot??=new maplibregl.Marker({element:el}).setLngLat(last).addTo(map)
   dot.setLngLat(last)
  }
  if(first)center()
  report()
 }
 locate.onclick=()=>{
  if(last)return center()
  if(watch!==null)return
  if(!ready)return clear('Aguarde o mapa carregar e tente novamente.')
  if(!navigator.geolocation)return clear('Localização indisponível neste navegador.')
  const id=++session
  locate.setAttribute('aria-pressed','true')
  stop.hidden=false
  stop.textContent='Parar'
  status.textContent='Obtendo posição…'
  watch=navigator.geolocation.watchPosition(p=>{if(id===session)update(p.coords)},err=>{
   if(id===session)clear(err.code===1?'Permita a localização nas configurações do site.':'Posição indisponível. Tente novamente.')
  },{enableHighAccuracy:true,timeout:18000,maximumAge:5000})
 }
 stop.onclick=()=>clear()
 window.addEventListener('pagehide',()=>clear())
}
