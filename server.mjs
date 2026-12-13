import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const data=JSON.parse(readFileSync(new URL('docs/data.js',import.meta.url),'utf8').slice(14,-1))
const tool={name:'estacoes_palmas',description:'Consulta SMP por operadora. Cada linha contém longitude, latitude, operadora, estação e pares de geração e MHz TX.',inputSchema:{type:'object',properties:{operadora:{type:'string',enum:['CLARO','TIM','VIVO']}},required:['operadora']}}
for await(const line of createInterface({input:process.stdin})){
 let req
 try{req=JSON.parse(line)}catch{continue}
 const {id,method,params}=req
 if(id===undefined)continue
 let result
 if(method==='initialize')result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'sinal-brasil',version:'0.1.0'}}
 if(method==='ping')result={}
 if(method==='tools/list')result={tools:[tool]}
 if(method==='tools/call'&&params?.name===tool.name&&tool.inputSchema.properties.operadora.enum.includes(params.arguments?.operadora))
 result={content:[{type:'text',text:JSON.stringify({date:data.date,sites:data.sites.filter(r=>r[2]===params.arguments.operadora)})}]}
 console.log(JSON.stringify({jsonrpc:'2.0',id,...(result?{result}:{error:{code:-32601,message:'Método ou consulta inválida'}})}))
}
