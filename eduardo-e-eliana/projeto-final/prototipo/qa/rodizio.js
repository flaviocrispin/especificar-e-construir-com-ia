const fs=require('fs');const path=require('path');const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','Main.dc.html'),'utf8');
const script=html.match(/<script type="text\/x-dc" data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
class DCLogic{constructor(p){this.props=p||{};this.state={}}}
const L=new Function('DCLogic',script+'\nreturn Component;')(DCLogic).L;const T=L.TURNOS;
function gerar(ano,mes,funcs){const dias=L.diasDoMes(ano,mes);const q={},s={};funcs.forEach(f=>{q[f.id]=0;s[f.id]=0});const P=[];
 dias.forEach(d=>{const no=new Set();T.forEach(t=>{const disp=funcs.filter(f=>!no.has(f.id)&&s[f.id]<5).sort((a,b)=>q[a.id]-q[b.id]||s[b.id]-s[a.id]||a.ordem-b.ordem);
  for(let v=0;v<3;v++){const f=disp[v];if(f){no.add(f.id);q[f.id]++;P.push({data:d,funcionarioId:f.id})}}});funcs.forEach(f=>{s[f.id]=no.has(f.id)?s[f.id]+1:0})});return P}
let minWd=9,maxSeq=0;
for(const n of [11,12,13,14,15])for(const [a,m] of [[2026,2],[2026,4],[2026,1],[2028,2],[2026,3],[2026,6]]){const funcs=Array.from({length:n},(_,i)=>({id:i+1,ordem:i+1}));const P=gerar(a,m,funcs);const dias=L.diasDoMes(a,m);
 funcs.forEach(f=>{const tr=new Set(P.filter(p=>p.funcionarioId===f.id).map(p=>p.data));const off=dias.filter(d=>!tr.has(d));minWd=Math.min(minWd,new Set(off.map(L.diaSemana)).size);let k=0;dias.forEach(d=>{if(tr.has(d)){k++;maxSeq=Math.max(maxSeq,k)}else k=0})})}
console.log('menor nº de dias da semana distintos de folga:',minWd,'| maior sequência na geração:',maxSeq);
