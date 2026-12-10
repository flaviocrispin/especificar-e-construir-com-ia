const fs=require('fs');const path=require('path');const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','Main.dc.html'),'utf8');
const script=html.match(/<script type="text\/x-dc" data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
class DCLogic{constructor(p){this.props=p||{};this.state={}}}
const L=new Function('DCLogic',script+'\nreturn Component;')(DCLogic).L;const T=L.TURNOS;
function gerar(ano,mes,funcs,folgas,cmp,lim){const fs=new Set(folgas.map(f=>f.funcionarioId+'|'+f.data));const dias=L.diasDoMes(ano,mes);const q={},s={};funcs.forEach(f=>{q[f.id]=0;s[f.id]=0});const P=[];
 dias.forEach(d=>{const no=new Set();T.forEach(t=>{const disp=funcs.filter(f=>!fs.has(f.id+'|'+d)&&!no.has(f.id)&&s[f.id]<lim).sort((a,b)=>cmp(a,b,q,s));
  for(let v=0;v<3;v++){const f=disp[v];if(f){no.add(f.id);q[f.id]++;P.push({data:d,turno:t,vaga:v+1,funcionarioId:f.id,status:'OCUPADO',motivo:null})}else P.push({data:d,turno:t,vaga:v+1,funcionarioId:null,status:'LIVRE',motivo:'X'})}});
  funcs.forEach(f=>{s[f.id]=no.has(f.id)?s[f.id]+1:0})});return P}
const atual=[(a,b,q,s)=>q[a.id]-q[b.id]||s[a.id]-s[b.id]||a.ordem-b.ordem,6];
const d6=[(a,b,q,s)=>q[a.id]-q[b.id]||s[b.id]-s[a.id]||a.ordem-b.ordem,5];
const d6b=['HIBRIDO',0];
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
for(const nFol of [0,2,4,8]){console.log('\n== '+nFol+' folgas aprovadas por mês (sorteadas) ==');
for(const n of [11,12,13,15]){const res={};for(const [nome,[cmp,lim]] of Object.entries({atual,'D6 (mais seguidos, teto 5)':d6,'híbrido':d6b}))res[nome]=[0,0,0];
 for(let rep=0;rep<30;rep++){const [a,m]=[[2026,1],[2026,2],[2026,4],[2026,6]][rep%4];const dias=L.diasDoMes(a,m);const funcs=Array.from({length:n},(_,i)=>({id:i+1,ordem:i+1}));
  const folgas=[];for(let k=0;k<nFol;k++)folgas.push({funcionarioId:1+Math.floor(rnd()*n),data:dias[Math.floor(rnd()*dias.length)]});
  for(const [nome,[cmp,lim]] of Object.entries({atual,'D6 (mais seguidos, teto 5)':d6,'híbrido':d6b})){let P; if(cmp==='HIBRIDO'){const A=gerar(a,m,funcs,folgas,atual[0],6),B=gerar(a,m,funcs,folgas,d6[0],5);const lv=x=>x.filter(p=>p.status==='LIVRE').length;P=lv(B)<=lv(A)?B:A}else P=gerar(a,m,funcs,folgas,cmp,lim);res[nome][0]+=P.filter(p=>p.status==='LIVRE').length;
   const e={ano:a,mes:m,plantoes:P};const amostra=P.filter(p=>p.funcionarioId).filter((_,i)=>i%7===0);
   amostra.forEach(p=>{res[nome][2]++;const r=L.ajustarDia(e,p.data,p.funcionarioId,{funcionarios:funcs,folgasAprovadas:folgas.concat([{funcionarioId:p.funcionarioId,data:p.data}])});if(r.substitutos.length)res[nome][1]++})}}
 console.log(n+' func: '+Object.entries(res).map(([k,[l,s,t]])=>k+' → vagas livres/mês '+(l/30).toFixed(1)+', substituição '+(100*s/t).toFixed(0)+'%').join(' | '))}}
