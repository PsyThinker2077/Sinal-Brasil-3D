const $=id=>document.getElementById(id)
const catalog={'1721000':{data:dataset,center:[-48.323,-10.22],zoom:11}}
const requested=new URLSearchParams(location.search).get('ibge')
const ibge=Object.hasOwn(catalog,requested)?requested:'1721000'
const city=catalog[ibge], official=coverageByIBGE[ibge], rows=city.data.sites
const cityName=official.name+' / '+official.uf
$('city').textContent='◈  '+cityName.toUpperCase()
document.title='Sinal Brasil • '+cityName
$('map').setAttribute('aria-label','Mapa de '+cityName)
if(requested && requested!==ibge)$('city').prepend('Recorte indisponível. Exibindo ')
const percent=n=>n.toLocaleString('pt-BR',{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2})
function municipal(){
 const op=$('op').value||'Todas',tech=$('gen').value||'Todas'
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
$('date').textContent='Anatel • arquivo de '+city.data.date.split('-').reverse().join('/')
for(const [name,values] of [['op',rows.map(r=>r[2])],['gen',rows.flatMap(r=>r[4].map(f=>f[0]))]])
 for(const v of [...new Set(values)].sort()) $(name).add(new Option(v,v))
const colors={TIM:'#2977ff',CLARO:'#ff405d',VIVO:'#aa50ff'}
const shared='#00c7a2'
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
 $('info').textContent=group.map(([x,y,op,id,fs])=>op+' • '+id+' · '+y+', '+x+'\n'+fs.map(([g,f])=>g+' · '+(f?f+' MHz':'sem frequência')).join('\n')).join('\n\n')
}
function polygon([x,y],meters,key,color,height){
 const ring=Array.from({length:48},(_,i)=>[x+meters*Math.cos(i*Math.PI/24)/(111320*Math.cos(y*Math.PI/180)),y+meters*Math.sin(i*Math.PI/24)/111320])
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
 map.getCanvas().style.cursor=active?'crosshair':''
}
function draw(){
 municipal()
 clearGrid()
 points=new Map()
 $('list').replaceChildren()
 $('info').textContent='Selecione um ponto ou uma estação da lista.'
 let total=0
 for(const [x,y,o,id,fs] of rows){
  if(!id.includes($('search').value.trim()))continue
  const filtered=fs.filter(([g,f])=>
   (!$('gen').value||g===$('gen').value)&&(!$('freq').value||f===$('freq').value))
  if(!filtered.length||($('op').value&&o!==$('op').value))continue
  const key=x+','+y
  if(!points.has(key))points.set(key,[])
  points.get(key).push([x,y,o,id,filtered]); total++
  const button=document.createElement('button')
  button.textContent=o+' · '+id
  button.style.borderColor=colors[o]
  button.onclick=()=>{show(key);map?.flyTo({center:[x,y],zoom:15});$('info').focus()}
  $('list').append(button)
 }
 $('count').textContent=total+' registros em '+points.size+' pontos'
 if(!total)$('info').textContent='Nenhuma estação corresponde aos filtros. Tente limpar os filtros.'
 renderLayers()
}
function renderLayers(){
 readPoint()
 $('radius').disabled=!$('sim').checked
 $('km').textContent=$('radius').value.replace('.',',')
 if(!ready)return
 const pins=[],disks=[]
 for(const [key,group] of points){
  const c=group.length>1?shared:colors[group[0][2]]
  // Base, mastro, painel e baliza são símbolos ampliados.
  for(const [width,base,top,tint] of [[46,0,30,c],[14,30,280,c],[36,220,265,c],[19,280,313,'#f4fcff']]){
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
 draw()
 $('search').focus()
}
$("analyze").onclick=analyze
$("erase").onclick=clearGrid
draw()
const view={center:city.center,zoom:city.zoom,pitch:48,bearing:0}
try{
 map=new maplibregl.Map({container:'map',...view,style:{version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}},layers:[{id:'base',type:'raster',source:'osm',paint:{'raster-saturation':-.75,'raster-brightness-max':.72}}]}})
 map.addControl(new maplibregl.NavigationControl({visualizePitch:true}))
 map.addControl(new maplibregl.ScaleControl({unit:'metric'}),'bottom-left')
 map.on('load',()=>{
  for(const id of ['grid','disks','pins'])map.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}})
  map.addLayer({id:'heat',source:'grid',type:'fill',paint:{'fill-color':['get','color'],'fill-opacity':.58}})
  map.addLayer({id:'area',source:'disks',type:'fill',paint:{'fill-color':['get','color'],'fill-opacity':.14}})
  map.addLayer({id:'tower',source:'pins',type:'fill-extrusion',paint:{'fill-extrusion-color':['get','color'],'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','height']}})
  ready=true;clearGrid();renderLayers()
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
  $('probe').onclick=()=>armProbe($('probe').getAttribute('aria-pressed')!=='true')
  map.on('click',e=>{
   if($('probe').getAttribute('aria-pressed')==='true'){
    clearGrid()
    probePoint=e.lngLat.wrap().toArray()
    marker??=new maplibregl.Marker({color:'#77ffe3'})
    marker.setLngLat(probePoint).addTo(map)
    armProbe(false)
    readPoint()
    $('reading').scrollIntoView({block:'nearest'})
    return
   }
   const hit=map.queryRenderedFeatures(e.point,{layers:['tower']})[0]
   if(hit){show(hit.properties.key);$('info').scrollIntoView({block:'nearest'})}
  })
 })
 $('pitch').onclick=()=>map.easeTo({pitch:map.getPitch()>1?0:55})
 $('reset').onclick=()=>{
  clearGrid()
  marker?.remove()
  probePoint=null
  armProbe(false)
  $('reading').textContent='Escolha um ponto para consultar.'
  map.flyTo(view)
 }
}catch(error){
 map=undefined
 $('map').textContent='Mapa indisponível. Consulte a lista de estações.'
 for(const id of ['pitch','reset','sim'])$(id).disabled=true
}
