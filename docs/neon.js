const catalog={
 '1705508':{center:[-48.476,-8.058],zoom:13.6,file:'1705508'},
 '1709302':{center:[-48.51,-8.835],zoom:13.6,file:'1709302'},
 '1721000':{center:[-48.323,-10.22],zoom:13.6,file:'data'},
 '1702109':{center:[-48.21,-7.19],zoom:13.6,file:'1702109'},
 '1709500':{center:[-49.07,-11.73],zoom:13.6,file:'1709500'},
 '1716109':{center:[-48.88,-10.175],zoom:13.6,file:'1716109'},
 '1713205':{center:[-48.395,-9.565],zoom:13.6,file:'1713205'},
 '1718204':{center:[-48.42,-10.71],zoom:13.6,file:'1718204'}
}
const requested=new URLSearchParams(location.search).get('ibge')
const ibge=Object.hasOwn(catalog,requested)?requested:'1721000'
const city=catalog[ibge]
const load=document.createElement('script')
load.src=city.file+'.js'
load.onload=()=>{
 const app=document.createElement('script')
 app.src='app.js'
 document.body.append(app)
}
load.onerror=()=>document.getElementById('count').textContent='Falha ao carregar estações. Recarregue a página.'
document.body.append(load)

const baseLayer=(id,sourceLayer,type,paint,minzoom=0)=>({id,type,source:'osm','source-layer':sourceLayer,paint,minzoom})
const neonStyle={version:8,sources:{osm:{type:'vector',url:'https://tiles.openfreemap.org/planet',
 attribution:'<a href="https://openfreemap.org/">OpenFreeMap</a> © <a href="https://openmaptiles.org/">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}},
 layers:[
 {id:'night',type:'background',paint:{'background-color':'#152332'}},
 baseLayer('parks','landcover','fill',{'fill-color':'#103333'}),
 baseLayer('lake','water','fill',{'fill-color':'#021636'}),
 baseLayer('coast','water','line',{'line-color':'#168bb5','line-width':1.4}),
 baseLayer('bloom','transportation','line',{'line-color':'#405478','line-width':7,'line-blur':6,'line-opacity':.5},10),
 baseLayer('roads','transportation','line',{'line-color':['match',['get','class'],['motorway','trunk','primary','secondary'],'#b9b4d6','#536986'],'line-width':['interpolate',['linear'],['zoom'],10,.35,14,1.6,18,6]}),
 baseLayer('blocks','building','fill-extrusion',{'fill-extrusion-color':'#304357','fill-extrusion-height':['coalesce',['get','render_height'],6],'fill-extrusion-opacity':.85},13)
 ]}
function icon(color){
 return '<svg viewBox="0 0 48 66" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round"><path d="M12 62L24 17L36 62M14 54H34L18 39H30L21 29H27M14 54L30 39M18 39L27 29M11 62H37M17 9Q10 16 17 23M31 9Q38 16 31 23M11 4Q0 16 11 28M37 4Q48 16 37 28"/><circle cx="24" cy="16" r="3" fill="'+color+'"/></svg>'
}
let symbols=[]
function symbolsForStations(){
 for(const m of symbols)m.remove()
 symbols=[]
 if(!ready)return
 for(const [key,group] of points){
  const chosen=selected && selected.join(',')===key
  const color=stationColor(key,group)
  const el=document.createElement('button')
  el.className='mast'+(chosen?' chosen':'')
  el.style.color=color
  el.innerHTML=icon(color)
  el.title=group.map(r=>r[2]+' · '+r[3]).join(' / ')
  el.setAttribute('aria-label',el.title)
  el.tabIndex=-1
  if(chosen){
   const tag=document.createElement('span')
   tag.textContent=[...new Set(group.map(r=>r[2]))].join(' / ')+' · '+[...new Set(group.flatMap(r=>r[4].map(pair=>pair[0])))].sort().join('/')
   el.append(tag)
  }
  el.onclick=e=>{
   e.stopPropagation()
   if($('probe').getAttribute('aria-pressed')==='true')setProbe(group[0].slice(0,2))
   else {show(key);$('info').scrollIntoView({block:'nearest'})}
  }
  const position=group[0].slice(0,2)
  symbols.push(flat?L.marker(latLng(position),{keyboard:false,zIndexOffset:chosen?1000:0,icon:L.divIcon({className:'pinbox',html:el,iconSize:[0,0]})}).addTo(flat)
   :new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat(position).addTo(map))
 }
 declutter()
}

function setupNeon(){
 const select=$('cities')
 for(const [code,c] of Object.entries(coverageByIBGE))if(catalog[code])select.add(new Option(c.name+', '+c.uf,code))
 select.value=ibge
 select.onchange=()=>{const u=new URL(location.href);u.searchParams.set('ibge',select.value);location.assign(u)}
 if(limits[ibge].outside.length){
  $('quality').hidden=false
  $('quality').textContent='Guaraí · Estação 1000840686 fora da divisa do IBGE. Coordenada da Anatel em revisão.'
 }
 $('sources').href=media[ibge][0]
 $('recent').href=media[ibge][1]
 $('recent').textContent='Menos nuvens · '+media[ibge][2]
 $('go').onclick=()=>{$('analysis').open=true;$('analyze').scrollIntoView({block:'center'});$('analyze').click()}
 for(const id of ['op','gen']){
  const set=$(id+'Choices')
  for(const option of [...$(id).options].slice(1)){
   const box=document.createElement('input'),label=document.createElement('label')
   box.type='checkbox';box.checked=true;box.value=option.value
   box.onchange=()=>{
    const active=[...set.querySelectorAll(':checked')]
    $(id).value=active.length===1?active[0].value:''
    draw()
   }
   if(id==='op')label.style.setProperty('--op',colors[option.value])
   label.append(box,option.text)
   set.append(label)
  }
 }
}
function activeFilters(id){
 return [...$(id+'Choices').querySelectorAll(':checked')].map(box=>box.value)
}
const media={"1721000": ["https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GP/2026/12/S2B_22LGP_20261212_0_L2A/preview.jpg", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GP/2026/12/S2B_22LGP_20261202_0_L2A/preview.jpg", "2026-12-02"], "1702109": ["https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/M/GT/2026/12/S2B_22MGT_20261212_0_L2A/preview.jpg", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/M/GT/2026/12/S2C_22MGT_20261207_0_L2A/preview.jpg", "2026-12-07"], "1709500": ["https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GN/2026/12/S2B_22LGN_20261212_0_L2A/preview.jpg", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GN/2026/12/S2B_22LGN_20261202_0_L2A/preview.jpg", "2026-12-02"], "1718204": ["https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GP/2026/12/S2B_22LGP_20261212_0_L2A/preview.jpg", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GP/2026/12/S2B_22LGP_20261202_0_L2A/preview.jpg", "2026-12-02"]}
media["1716109"]=media["1721000"]
media["1713205"]=media["1721000"].map(s=>s.replaceAll("GP","GQ"))
media["1705508"]=["https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/M/GS/2026/12/S2B_22MGS_20261212_0_L2A/preview.jpg", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/M/GS/2026/12/S2A_22MGS_20261209_0_L2A/preview.jpg", "2026-12-09"]
media["1709302"]=["https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GR/2026/12/S2B_22LGR_20261212_0_L2A/preview.jpg", "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/22/L/GR/2026/12/S2B_22LGR_20261202_0_L2A/preview.jpg", "2026-12-02"]
function selectCentral(){
 if(!points.size)return
 const closest=[...points].sort((a,b)=>distanceKm(a[1][0],city.center)-distanceKm(b[1][0],city.center))[0]
 show(closest[0])
}
function declutter(){
 const positions=[]
 const project=p=>flat?flat.latLngToContainerPoint(latLng(p)):map.project(p)
 if(selected)positions.push(project(selected))
 for(const m of symbols){
  const el=flat?m.getElement()?.firstChild:m.getElement()
  if(!el||el.classList.contains('chosen'))continue
  const p=flat?flat.latLngToContainerPoint(m.getLatLng()):map.project(m.getLngLat())
  const near=positions.some(q=>Math.abs(p.x-q.x)<58&&Math.abs(p.y-q.y)<65)
  el.classList.toggle('dot',near)
  if(!near)positions.push(p)
 }
}
