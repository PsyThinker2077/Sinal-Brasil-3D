const $=id=>document.getElementById(id), rows=dataset.sites
$('date').textContent='Anatel • arquivo de '+dataset.date.split('-').reverse().join('/')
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
function draw(){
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
 $('radius').disabled=!$('sim').checked
 $('km').textContent=$('radius').value.replace('.',',')
 if(!ready)return
 const pins=[],disks=[]
 for(const [key,group] of points){
  const c=group.length>1?shared:colors[group[0][2]]
  pins.push(polygon(group[0],48,key,c,330))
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
draw()
const view={center:[-48.323,-10.22],zoom:11,pitch:48}
try{
 map=new maplibregl.Map({container:'map',...view,style:{version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}},layers:[{id:'base',type:'raster',source:'osm',paint:{'raster-saturation':-.75,'raster-brightness-max':.72}}]}})
 map.addControl(new maplibregl.NavigationControl())
 map.on('load',()=>{
  for(const id of ['disks','pins'])map.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}})
  map.addLayer({id:'area',source:'disks',type:'fill',paint:{'fill-color':['get','color'],'fill-opacity':.14}})
  map.addLayer({id:'tower',source:'pins',type:'fill-extrusion',paint:{'fill-extrusion-color':['get','color'],'fill-extrusion-height':['get','height']}})
  ready=true;renderLayers()
  map.on('click','tower',e=>{show(e.features[0].properties.key);$('info').scrollIntoView({block:'nearest'})})
 })
 $('pitch').onclick=()=>map.easeTo({pitch:map.getPitch()>1?0:55})
 $('reset').onclick=()=>map.flyTo(view)
}catch(error){
 map=undefined
 $('map').textContent='Mapa indisponível. Consulte a lista de estações.'
 for(const id of ['pitch','reset','sim'])$(id).disabled=true
}
