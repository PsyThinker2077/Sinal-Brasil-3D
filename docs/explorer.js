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
  const color=group.length>1?shared:colors[group[0][2]],ll=latLng(group[0])
  if($('sim').checked)L.circle(ll,{radius:1000*$('radius').value,color,interactive:false,weight:1,fillOpacity:.12}).addTo(flatDisks)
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
  $('locationStatus').textContent=''
  $('reading').textContent='Escolha um ponto para consultar.'
  if(flat)flat.setView(latLng(view.center),view.zoom)
  else map?.flyTo(view)
 }
 $('locate').onclick=()=>{
  const status=$('locationStatus')
  if(!ready||!navigator.geolocation){status.textContent='Localização indisponível.';return}
  status.textContent='Aguardando localização…'
  $('locate').disabled=true
  navigator.geolocation.getCurrentPosition(({coords})=>{
   $('locate').disabled=false
   const p=[coords.longitude,coords.latitude]
   if(!rows.some(r=>distanceKm(p,r)<10)){
    status.textContent='Fora da área de consulta deste piloto (10 km das estações).'
    return
   }
   status.textContent='Precisão informada de ±'+Math.round(coords.accuracy)+' m. Ver cidade remove o ponto.'
   setProbe(p)
   if(flat)flat.setView(latLng(p),14)
   else map.flyTo({center:p,zoom:14})
  },err=>{
   $('locate').disabled=false
   status.textContent=err.code===1?'Acesso negado. Consulte um ponto manualmente.':'Sem posição disponível. Tente novamente.'
  },{timeout:12000,maximumAge:0})
 }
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
