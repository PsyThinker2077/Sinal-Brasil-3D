// Janela local independente de município. Coordenadas em graus, distâncias em km.
const gridSize=25
const cellKm=.2
const rangeKm=5
const palette=['#32ffd5','#43a8ff','#9968ff','#fb52a6','#ffb340','#67728a']
function pixel([lon,lat]){
 const scale=512*1024
 return [Math.floor((lon+180)/360*scale),
  Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*scale/2)]
}
async function demTile(key){
 const response=await fetch('https://tiles.mapterhorn.com/10/'+key+'.webp',{signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error('DEM')
 const image=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'})
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 if(image.width!==512||image.height!==512)throw Error('Tamanho DEM')
 ctx.drawImage(image,0,0)
 image.close()
 return ctx.getImageData(0,0,512,512).data
}
async function elevation(center){
 const [x,y]=pixel(center)
 const tiles=new Map(),jobs=[]
 // 8,6 km no máximo entre centro e estação.
 const margin=Math.ceil(9000/(76*Math.cos(center[1]*Math.PI/180)))
 for(let i=(x-margin)>>9;i<=(x+margin)>>9;i++)
  for(let j=(y-margin)>>9;j<=(y+margin)>>9;j++){
   const key=i+'/'+j
   jobs.push(demTile(key).then(data=>tiles.set(key,data)))
  }
 await Promise.allSettled(jobs)
 return point=>{
  const [u,v]=pixel(point)
  const data=tiles.get((u>>9)+'/'+(v>>9))
  const k=4*((v&511)*512+(u&511))
  return data && data[k+3]===255 ? data[k]*256+data[k+1]+data[k+2]/256-32768 : null
 }
}
function obstruction(a,b,d,z){
 const start=z(a),end=z(b)
 if(start==null||end==null||d<.15)return null
 const steps=Math.ceil(d/.075)
 for(let n=1;n<steps;n++){
  const t=n/steps
  const ground=z([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
  if(ground==null)return null
  if(ground>=(start+30)*(1-t)+(end+1.5)*t)return true
 }
 return false
}
function localGrid(center,sites,z){
 const dx=cellKm/(111.32*Math.cos(center[1]*Math.PI/180)),dy=cellKm/111.32
 const features=[],stats=new Map(),counts=palette.map(()=>0)
 for(const row of sites)stats.set(row[2],{n:0,blocked:0,unknown:0,sum:0})
 for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
  const x=center[0]+i*dx,y=center[1]+j*dy,p=[x,y],byOp=new Map()
  for(const row of sites){
   const d=distanceKm(row,p),op=row[2]
   if(d>rangeKm||d<.01)continue
   const loss=lossDb(row[5],d)
   if(!byOp.has(op)||loss<byOp.get(op).loss)byOp.set(op,{row,d,loss})
  }
  let best
  for(const [op,path] of byOp){
   const s=stats.get(op)
   s.n++
   s.sum+=path.loss
   path.blocked=obstruction(path.row,p,path.d,z)
   if(path.blocked==null)s.unknown++
   else if(path.blocked)s.blocked++
   if(!best||path.loss<best.loss)best=path
  }
  if(!best)continue
  const idx=best.blocked==null?5:best.blocked?4:best.loss<90?0:best.loss<100?1:best.loss<110?2:3
  counts[idx]++
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>[x+u*dx/2,y+v*dy/2])
  features.push({type:'Feature',properties:{color:palette[idx]},geometry:{type:'Polygon',coordinates:[ring]}})
 }
 return {features,stats,counts}
}
let revision=0
function clearGrid(){
 revision++
 if(ready)setGrid([])
 $('report').textContent=''
 $('comparison').textContent=''
 $('analyze').disabled=!ready
}
async function analyze(){
 clearGrid()
 const current=revision
 const center=probePoint||(flat?[flat.getCenter().lng,flat.getCenter().lat]:map.getCenter().wrap().toArray())
 const sites=[...points.values()].flat().filter(r=>distanceKm(center,r)<9)
  .map(r=>[...r,Math.min(...r[4].map(pair=>mhz(pair[1])))])
 if(!sites.length){
  $('report').textContent='Sem estações filtradas próximas. Mova o mapa ou limpe os filtros.'
  return
 }
 $('analyze').disabled=true
 $('report').textContent='Lendo o terreno…'
 try{
  const z=await elevation(center)
  if(current!==revision)return
  const {features,stats,counts}=localGrid(center,sites,z)
  setGrid(features)
  const lines=['625 células · '+(625-features.length)+' sem trajetória elegível',
   counts[4]+' com possível obstrução · '+counts[5]+' sem perfil conclusivo']
  for(const [op,s] of stats){
   lines.push(op+' · '+s.n+' células'+(s.n?' · média '+(s.sum/s.n).toFixed(1).replace('.',',')+' dB · '+s.blocked+' obstruídas · '+s.unknown+' incertas':''))
  }
  const tech=$('gen').value||'Todas'
  const comparison=['Anatel · área municipal · '+official.period+' · '+(tech==='Todas'?'todas as redes':tech)]
  for(const op of stats.keys()){
   const metrics=official.networks[tech]?.[op]
   comparison.push(op+' · '+(metrics?percent(metrics[0]):'sem indicador'))
  }
  comparison.push('A perda local em dB e a área municipal coberta em % têm escalas diferentes.')
  $('comparison').textContent=activeFilters('gen').length===1||activeFilters('gen').length===$('gen').options.length-1?comparison.join('\n'):'Selecione uma rede ou todas para comparar a área municipal.'
  $('report').textContent=lines.join('\n')
  if(features.length && flat)flat.fitBounds(flatGrid.getBounds(),{padding:[15,15]})
  else if(features.length)map.fitBounds([[center[0]-.025,center[1]-.024],[center[0]+.025,center[1]+.024]],{padding:15,pitch:0})
 }catch{
  if(current===revision)$('report').textContent='Falha na análise. Tente novamente.'
 }finally{
  if(current===revision)$('analyze').disabled=false
 }
}
