import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
const files={'1721000':'data','1702109':'1702109','1709500':'1709500','1718204':'1718204','1716109':'1716109','1713205':'1713205','1705508':'1705508','1709302':'1709302'}
function readCity(ibge){
 return JSON.parse(readFileSync(new URL('docs/'+files[ibge]+'.js',import.meta.url),'utf8').slice(14,-1))
}
const tool={name:'estacoes_palmas',description:'Consulta SMP por operadora. Cada linha contém longitude, latitude, operadora, estação e pares de geração e MHz TX.',inputSchema:{type:'object',properties:{operadora:{type:'string',enum:['CLARO','TIM','VIVO']}},required:['operadora']}}
const regional=structuredClone(tool)
regional.name='estacoes_municipio'
regional.description='Estações por operadora e IBGE. Palmas 1721000, Araguaína 1702109, Gurupi 1709500, Porto Nacional 1718204, Paraíso do Tocantins 1716109 e Miracema do Tocantins 1713205, Colinas do Tocantins 1705508 e Guaraí 1709302.'
regional.inputSchema.properties.ibge={type:'string',enum:Object.keys(files)}
regional.inputSchema.required.push('ibge')
for await(const line of createInterface({input:process.stdin})){
 let req
 try{req=JSON.parse(line)}catch{continue}
 const {id,method,params}=req
 if(id===undefined)continue
 let result
 if(method==='initialize')result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'sinal-brasil',version:'0.1.0'}}
 if(method==='ping')result={}
 if(method==='tools/list')result={tools:[tool,regional]}
 const code=params?.name===tool.name?'1721000':params?.arguments?.ibge
 if(method==='tools/call'&&[tool.name,regional.name].includes(params?.name)&&typeof code==='string'&&Object.hasOwn(files,code)&&tool.inputSchema.properties.operadora.enum.includes(params.arguments?.operadora)){
 const data=readCity(code)
 result={content:[{type:'text',text:JSON.stringify({date:data.date,sites:data.sites.filter(r=>r[2]===params.arguments.operadora)})}]}
 }
 console.log(JSON.stringify({jsonrpc:'2.0',id,...(result?{result}:{error:{code:-32601,message:'Método ou consulta inválida'}})}))
}
