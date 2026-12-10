const fs=require('fs');const path=require('path');const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','Main.dc.html'),'utf8');
const script=html.match(/<script type="text\/x-dc" data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
class DCLogic{constructor(p){this.props=p||{};this.state={}}}
const L=new Function('DCLogic',script+'\nreturn Component;')(DCLogic).L;
const T=L.TURNOS;
function gerar(ano,mes,funcs,cmp,lim){const dias=L.diasDoMes(ano,mes);const q={},s={};funcs.forEach(f=>{q[f.id]=0;s[f.id]=0});const P=[];
 dias.forEach(d=>{const no=new Set();T.forEach(t=>{const disp=funcs.filter(f=>!no.has(f.id)&&s[f.id]<lim).sort((a,b)=>cmp(a,b,q,s));
  for(let v=0;v<3;v++){const f=disp[v];if(f){no.add(f.id);q[f.id]++;P.push({data:d,turno:t,vaga:v+1,funcionarioId:f.id,status:'OCUPADO',motivo:null})}else P.push({data:d,turno:t,vaga:v+1,funcionarioId:null,status:'LIVRE',motivo:'X'})}});
  funcs.forEach(f=>{s[f.id]=no.has(f.id)?s[f.id]+1:0})});return P}
const V={
 'MAIS seguidos com teto 5':[(a,b,q,s)=>q[a.id]-q[b.id]||s[b.id]-s[a.id]||a.ordem-b.ordem,5],
 'MAIS seguidos com teto 4':[(a,b,q,s)=>q[a.id]-q[b.id]||s[b.id]-s[a.id]||a.ordem-b.ordem,4],
 'MAIS seguidos primeiro (antes de menos plantões), teto 5':[(a,b,q,s)=>s[b.id]-s[a.id]||q[a.id]-q[b.id]||a.ordem-b.ordem,5],
};
const casos=[];[11,12,13,14,15].forEach(n=>[[2026,2],[2026,4],[2026,1],[2028,2]].forEach(([a,m])=>casos.push([n,a,m])));
for(const [nome,[cmp,lim]] of Object.entries(V)){
 const porN={};let livres=0,viol=0,rod=0;
 casos.forEach(([n,a,m])=>{const funcs=Array.from({length:n},(_,i)=>({id:i+1,ordem:i+1}));const P=gerar(a,m,funcs,cmp,lim);
  livres+=P.filter(p=>p.status==='LIVRE').length;const dias=L.diasDoMes(a,m);
  const tr={};P.forEach(p=>{if(p.funcionarioId)(tr[p.funcionarioId]=tr[p.funcionarioId]||new Set()).add(p.data)});
  funcs.forEach(f=>{let k=0;dias.forEach(d=>{if(tr[f.id].has(d)){k++;if(k>6)viol++}else k=0});const off=dias.filter(d=>!tr[f.id].has(d));if(off.length>=2&&new Set(off.map(L.diaSemana)).size<2)rod++});
  const e={ano:a,mes:m,plantoes:P};let tot=0,sub=0;
  dias.forEach(d=>P.filter(p=>p.data===d&&p.funcionarioId).forEach(p=>{tot++;const r=L.ajustarDia(e,d,p.funcionarioId,{funcionarios:funcs,folgasAprovadas:[{funcionarioId:p.funcionarioId,data:d}]});if(r.substitutos.length)sub++}));
  porN[n]=porN[n]||[0,0];porN[n][0]+=sub;porN[n][1]+=tot});
 console.log('\n'+nome+'  | vagas livres na geração: '+livres+' | violações 6 dias: '+viol+' | rodízio quebrado: '+rod);
 Object.entries(porN).forEach(([n,[s,t]])=>console.log('   '+n+' func: folga aprovada com substituto em '+(100*s/t).toFixed(0)+'% dos casos'));
}
// exemplo 4.5a da spec: 12 func, janeiro/2026, quem tem plantão em 20/01
{const cmp=(a,b,q,s)=>q[a.id]-q[b.id]||s[b.id]-s[a.id]||a.ordem-b.ordem;const funcs=Array.from({length:12},(_,i)=>({id:i+1,ordem:i+1}));
const P=gerar(2026,1,funcs,cmp,5);const e={ano:2026,mes:1,plantoes:P};
const ids=[...new Set(P.filter(p=>p.data==='2026-01-20'&&p.funcionarioId).map(p=>p.funcionarioId))];
console.log('\n4.5a (12 func, 20/01): pessoas com plantão que, ao folgar, têm substituto:',ids.filter(id=>L.ajustarDia(e,'2026-01-20',id,{funcionarios:funcs,folgasAprovadas:[{funcionarioId:id,data:'2026-01-20'}]}).substitutos.length).length,'de',ids.length);}
