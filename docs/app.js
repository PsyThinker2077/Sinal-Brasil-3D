const $=id=>document.getElementById(id)
const official=coverageByIBGE[ibge],rows=dataset.sites
const cityName=official.name+' / '+official.uf
$('city').textContent='◈  '+cityName.toUpperCase()
document.title='Sinal Brasil • '+cityName
$('map').setAttribute('aria-label','Mapa de '+cityName)
if(requested && requested!==ibge)$('city').prepend('Recorte indisponível. Exibindo ')
const percent=n=>n.toLocaleString('pt-BR',{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2})
function municipal(){
 const op=$('op').value||'Todas',tech=$('gen').value||'Todas'
 if(['op','gen'].some(id=>{const n=activeFilters(id).length;return n!==1&&n!==$(id).options.length-1})){
  $('municipal').textContent=$('regional').textContent='Selecione uma ou todas as opções por filtro para consultar indicadores.'
  return
 }
 $('regional').textContent=['Área coberta · '+official.period+' · '+op+' / '+tech,...Object.values(coverageByIBGE).map(c=>{
  const v=c.networks[tech]?.[op]
  return c.name+' · '+(v?percent(v[0]):'sem indicador')
 })].join('\n')
 const values=official.networks[tech]?.[op]
 const panel=$('municipal'),label=document.createElement('p')
 label.textContent=official.period.replace('-','/')+' · '+(op==='Todas'?'Todas as operadoras':op)+' · '+(tech==='Todas'?'todas as redes':tech)
 panel.replaceChildren(label)
 if(!values){panel.append('Sem indicador para este filtro.');return}
 values.forEach((value,index)=>{
  const line=document.createElement('div'),bar=document.createElement('div')
  const number=document.createElement('b'),fill=document.createElement('i')
  line.className='metric'
  number.textContent=percent(value)
  line.append(['Área','Moradores','Domicílios'][index],number)
  bar.className='meter'
  fill.style.width=value*100+'%'
  bar.append(fill)
  panel.append(line,bar)
 })
}
$('date').textContent='Anatel • arquivo de '+dataset.date.split('-').reverse().join('/')
for(const [name,values] of [['op',rows.map(r=>r[2])],['gen',rows.flatMap(r=>r[4].map(f=>f[0]))]])
 for(const v of [...new Set(values)].sort()) $(name).add(new Option(v,v))
const colors={TIM:'#329aff',CLARO:'#ff405d',VIVO:'#c550ff'}
const shared='#f1b75b'
for(const [name,color] of [...Object.entries(colors),['Vários registros',shared]]){
 const item=document.createElement('span')
 item.textContent=name
 item.style.setProperty('--color',color)
 $('legend').append(item)
}
const mhz=value=>Number(value.replace(',','.'))
const frequencies=new Set(rows.flatMap(row=>row[4].map(pair=>pair[1])))
for(const f of [...frequencies].sort((a,b)=>mhz(a)-mhz(b)))
 $('freq').add(new Option(f.replace('.',','),f))
let map,ready=false,points
function show(key){
 const group=points.get(key)
 if(!group)return
 selected=group[0].slice(0,2)
 symbolsForStations()
 pulse()
 $('info').textContent=(limits[ibge].outside.some(p=>p.join(',')===key)?'Fora da divisa municipal · em revisão\n':'')+group.map(([x,y,op,id,fs])=>op+' • '+id+' · '+y+', '+x+'\n'+fs.map(([g,f])=>g+' · '+(f?f+' MHz':'sem frequência')).join('\n')).join('\n\n')
}
function polygon([x,y],meters,key,color,height){
 const length=height?10:48
 const ring=Array.from({length},(_,i)=>[x+meters*Math.cos(i*2*Math.PI/length)/(111320*Math.cos(y*Math.PI/180)),y+meters*Math.sin(i*2*Math.PI/length)/111320])
 ring.push(ring[0])
 return {type:'Feature',properties:{key,color,height},geometry:{type:'Polygon',coordinates:[ring]}}
}
// Distância de grande círculo em km. Sem modelo de cobertura.
function distanceKm([x,y],[lon,lat]){
 const rad=Math.PI/180
 const a=Math.sin((lat-y)*rad/2)**2+
  Math.cos(y*rad)*Math.cos(lat*rad)*Math.sin((lon-x)*rad/2)**2
 return 12742*Math.asin(Math.sqrt(Math.min(1,a)))
}
const lossDb=(f,d)=>32.4+20*Math.log10(f)+20*Math.log10(d)
let probePoint,marker
function readPoint(){
 if(!probePoint)return
 let nearest,d=Infinity
 for(const group of points.values()){
  const distance=distanceKm(probePoint,group[0])
  if(distance<d){nearest=group;d=distance}
 }
 const format=n=>n.toFixed(1).replace('.',',')
 const lines=['Consulta · '+probePoint.slice().reverse().map(n=>n.toFixed(5)).join(', ')]
 if(nearest){
  lines.push(nearest.map(r=>r[2]+' '+r[3]).join(' / '),
   (d<1?Math.round(d*1000)+' m':format(d)+' km')+' até o ponto cadastrado mais próximo')
  if(d>$('radius').value && $('sim').checked)
   lines.push('Fora do raio escolhido para todos os registros filtrados.')
  if(d<0.01)lines.push('Distância curta demais para esta simulação.')
  else for(const f of new Set(nearest.flatMap(r=>r[4].map(pair=>pair[1]))))
   lines.push(f.replace('.',',')+' MHz · '+format(lossDb(mhz(f),d))+' dB de perda')
 }else lines.push('Sem registros para comparar com estes filtros.')
 $('reading').textContent=lines.join('\n')
}
function armProbe(active){
 $('probe').setAttribute('aria-pressed',String(active))
 $('probe').textContent=active?'Clique no mapa · cancelar':'Consultar ponto no mapa'
 $('map').style.cursor=active?'crosshair':''
}
function draw(){
 selected=null
 pulse()
 municipal()
 clearGrid()
 points=new Map()
 $('list').replaceChildren()
 $('info').textContent='Selecione um ponto ou uma estação da lista.'
 const ops=activeFilters('op'),gens=activeFilters('gen')
 let total=0
 for(const [x,y,o,id,fs] of rows){
  if(!id.includes($('search').value.trim()))continue
  const filtered=fs.filter(([g,f])=>
   gens.includes(g)&&(!$('freq').value||f===$('freq').value))
  if(!filtered.length||!ops.includes(o))continue
  const key=x+','+y
  if(!points.has(key))points.set(key,[])
  points.get(key).push([x,y,o,id,filtered]); total++
  const button=document.createElement('button')
  button.textContent=o+' · '+id
  button.style.borderColor=colors[o]
  button.onclick=()=>{show(key);if(flat)flat.setView([y,x],15);else map?.flyTo({center:[x,y],zoom:15});$('info').focus()}
  $('list').append(button)
 }
 $('count').textContent=total+' registros em '+points.size+' pontos'
 document.dispatchEvent(new Event('stationschange'))
 if(!total)$('info').textContent='Nenhuma estação corresponde aos filtros. Tente limpar os filtros.'
 renderLayers()
}
// Uma cor estável por posição, mesmo quando mudam os filtros.
const siteColors=new Map()
for(const [lon,lat] of rows){
 const key=lon+','+lat
 if(siteColors.has(key))continue
 const h=siteColors.size*137.508%360
 const channel=n=>{
  const k=(n+h/30)%12
  return Math.round(255*(.62-.35*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')
 }
 siteColors.set(key,'#'+[0,8,4].map(channel).join(''))
}
function stationColor(key,group){
 if($('palette').value==='site')return siteColors.get(key)
 return group.length>1?shared:colors[group[0][2]]
}
$('palette').onchange=()=>{
 $('legend').style.display=$('palette').value==='site'?'none':'flex'
 renderLayers()
}
function renderLayers(){
 readPoint()
 $('radius').disabled=!$('sim').checked
 const km=Number($('radius').value)
 $('km').textContent=km<1?Math.round(km*1000)+' m':km.toLocaleString('pt-BR')+' km'
 if(!ready)return
 symbolsForStations()
 if(flat)return flatDraw()
 const pins=[],disks=[]
 for(const [key,group] of points){
  const c=stationColor(key,group)
  // Base, mastro, painel e baliza são símbolos ampliados.
  for(const [width,base,top,tint] of [[46,0,18,c],[25,18,65,c],[15,65,205,c],[32,135,146,'#dbfffa'],[32,201,211,'#dbfffa'],[21,211,266,c],[32,266,275,c],[6,275,313,'#f4fcff'],[10,313,325,'#ff6085']]){
   const part=polygon(group[0],width,key,tint,top)
   part.properties.base=base
   pins.push(part)
  }
  if($('sim').checked)disks.push(polygon(group[0],1000*$('radius').value,key,c,0))
 }
 for(const [id,features] of [['pins',pins],['disks',disks]])map.getSource(id).setData({type:'FeatureCollection',features})
}
const filters=['gen','op','freq','search']
for(const id of filters)$(id).oninput=draw
for(const id of ['radius','sim'])$(id).oninput=renderLayers
$('clear').onclick=()=>{
 for(const id of filters)$(id).value=''
 for(const input of document.querySelectorAll('#opChoices input,#genChoices input'))input.checked=true
 draw()
 $('search').focus()
}
$("analyze").onclick=analyze
$("erase").onclick=clearGrid
setupNeon()
draw()
const view={center:city.center,zoom:city.zoom,pitch:58,bearing:0}
try{
 if(new URLSearchParams(location.search).get('modo')==='2d')throw Error('2D')
 map=new maplibregl.Map({container:'map',...view,style:neonStyle,maxPitch:75})
 map.addControl(new maplibregl.NavigationControl({visualizePitch:true}))
 map.addControl(new maplibregl.ScaleControl({unit:'metric'}),'bottom-left')
 map.on('load',()=>{
  for(const id of ['grid','disks','pins'])map.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}})
  map.addLayer({id:'heat',source:'grid',type:'fill',paint:{'fill-color':['get','color'],'fill-opacity':.58}})
  map.addLayer({id:'area',source:'disks',type:'fill',paint:{'fill-color':['get','color'],'fill-opacity':.085}})
  map.addLayer({id:'rings',source:'disks',type:'line',paint:{'line-color':['get','color'],'line-width':1.6,'line-opacity':.88}})
  map.addLayer({id:'tower',source:'pins',type:'fill-extrusion',paint:{'fill-extrusion-color':['get','color'],'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','height']}})
  map.on("moveend",declutter)
  ready=true;setupSatellite();clearGrid();renderLayers()
  selectCentral()
  $('terrain').disabled=$('probe').disabled=false
  $('terrain').onchange=()=>{
   if($('terrain').checked && !map.getSource('dem')){
    map.addSource('dem',{type:'raster-dem',encoding:'terrarium',tileSize:512,
     tiles:['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],maxzoom:12,
     attribution:'<a href="https://mapterhorn.com/attribution">© Mapterhorn</a>'})
   }
   map.setTerrain($('terrain').checked?{source:'dem',exaggeration:1}:null)
   if($('terrain').checked)map.easeTo({pitch:65})
   $('terrainStatus').textContent='Elevação visual · Mapterhorn'
  }
  map.on('error',e=>{
   if(e.sourceId==='dem' && $('terrain').checked){
    $('terrain').checked=false
    map.setTerrain(null)
    $('terrainStatus').textContent='Relevo indisponível. Tente novamente.'
   }
  })
  map.on('pitchend',()=>{$('mode').textContent=map.getPitch()>1?'3D · GL':'2D · GL'})
  map.on('click',e=>{
   if($('probe').getAttribute('aria-pressed')==='true'){
    setProbe(e.lngLat.wrap().toArray())
    return
   }
   const hit=map.queryRenderedFeatures(e.point,{layers:['tower']})[0]
   if(hit){show(hit.properties.key);$('info').scrollIntoView({block:'nearest'})}
  })
 })
 $('pitch').onclick=()=>map.easeTo({pitch:map.getPitch()>1?0:55})
 }catch(error){
 map?.remove()
 map=undefined
 flatStart()
}
initExplorer()
function updateAngle(){
 const raised=!!map&&map.getPitch()>1
 $('flatAngle').classList.toggle('current',!raised)
 $('highAngle').classList.toggle('current',raised)
}
$('flatAngle').onclick=()=>map?.easeTo({pitch:0})
$('highAngle').onclick=()=>map?.easeTo({pitch:58})
$('highAngle').disabled=!map
map?.on('pitchend',updateAngle)
updateAngle()

// WMTS Web Mercator. Ordem do serviço: linha e coluna.
function setupSatellite(){
 const url='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg'
 const button=$('base'),border=$('border'),shape=limits[ibge].shape
 let photo,line,on=false
 function loaded(){if(on&&$('tileState').textContent.startsWith('Carregando'))$('tileState').textContent=''}
 function failed(){
  if(on)$('tileState').textContent='Imagem parcial ou indisponível. Volte ao Neon. '
 }
 if(flat){
  photo=L.tileLayer(url,{maxNativeZoom:14,maxZoom:19,updateWhenIdle:true}).on('tileerror',failed).on('tileload',loaded)
  line=L.geoJSON(shape,{interactive:false,style:{color:'#ffdc7c',weight:2,dashArray:'6 5',fill:false}}).addTo(flat)
 }else{
  map.addSource('municipio',{type:'geojson',data:shape})
  map.addLayer({id:'divisa',type:'line',source:'municipio',paint:{'line-color':'#ffdc7c','line-width':2,'line-dasharray':[3,2]}},'tower')
  map.on('sourcedata',e=>{if(e.sourceId==='sat'&&e.tile?.state==='loaded')loaded()})
  map.on('idle',loaded)
  map.on('error',e=>{if(e.sourceId==='sat')failed()})
 }
 border.onchange=()=>{
  if(flat)border.checked?line.addTo(flat):line.remove()
  else map.setLayoutProperty('divisa','visibility',border.checked?'visible':'none')
 }
 function toggle(value){
  on=value
  $('tileState').textContent=on?'Carregando satélite… ':''
  $('imagery').hidden=!on
  document.body.classList.toggle('satellite',on)
  button.setAttribute('aria-pressed',String(on))
  button.textContent=on?'Neon':'Satélite'
  if(flat){
   if(on){flat.baseTiles.remove();photo.addTo(flat)}
   else{photo.remove();flat.baseTiles.addTo(flat)}
  }else{
   if(on&&!map.getSource('sat')){
    map.addSource('sat',{type:'raster',tiles:[url],tileSize:256,maxzoom:14})
    map.addLayer({id:'satellite',type:'raster',source:'sat',paint:{'raster-fade-duration':150}},'heat')
   }
   map.setLayoutProperty('satellite','visibility',on?'visible':'none')
   for(const layer of neonStyle.layers)if(layer.id!=='night')map.setLayoutProperty(layer.id,'visibility',on?'none':'visible')
  }
  const link=new URL(location.href)
  if(on)link.searchParams.set('base','satelite')
  else link.searchParams.delete('base')
  if(location.protocol!=='file:')history.replaceState(null,'',link)
 }
 button.disabled=false
 button.onclick=()=>toggle(!on)
 if(new URLSearchParams(location.search).get('base')==='satelite')toggle(true)
}

// Coordenadas da câmera registradas no Commons, independentes das estações.
if(ibge==='1721000'){
 $('archive').hidden=false
 const views=[
  ['Palmas e o lago',[-48.363647,-10.187473],20,'8/86','UrbanismoeOrganizacao_Palmas_TO_(27234527968)'],
  ['Praça dos Girassóis',[-48.337782,-10.184590],20,'a/a6','Palacio_Governo_Pca_Girassois_Palmas_TO_(26235811977)'],
  ['Memorial Coluna Prestes',[-48.334072,-10.187925],21,'7/7d','Memorial_Coluna_Prestes_Niemayer_Palmas_TO_(26235814587)'],
  ['Orla do Tocantins',[-48.366435,-10.185447],20,'6/6b','Praia_Rio_Tocantins_Orla_Palmas_TO_(27234523448)']
 ]
 for(const [title,center,day,path,key] of views){
  const file=(path==='8/86'?'FlavioAndre_':'Flavioandre_')+key+'.jpg'
  const photo=new Image(),jump=document.createElement('button'),source=document.createElement('a')
  photo.loading='lazy'
  photo.alt=''
  photo.onerror=()=>photo.remove()
  photo.src='https://upload.wikimedia.org/wikipedia/commons/thumb/'+path+'/'+file+'/960px-'+file
  jump.append(photo,title+' ↗')
  jump.disabled=!map&&!flat
  jump.onclick=()=>{
   const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1200
   if(flat)flat.setView(latLng(center),16,{animate:false})
   else map.easeTo({center,zoom:15.6,pitch:60,bearing:-25,duration})
   $('map').scrollIntoView({block:'nearest'})
  }
  source.href='https://commons.wikimedia.org/wiki/File:'+file
  source.target='_blank'
  source.rel='noopener'
  source.textContent=day+'/03/2018 · Original no Wikimedia Commons'
  $('photos').append(jump,source)
 }
}
