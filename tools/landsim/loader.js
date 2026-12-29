// ゲームのフォルダ d のエンジンを読み込む。fast なら、結果を変えずに速くする置きかえを当てる(置きかえる行が変わると止まるので、そのときはここを直すか、fast を false にする)
// 自国を人のいない国 ZZZ にして、197の国をすべてコンピューターが動かす。WU.hook は、宣戦があるたびに呼ばれる(同盟国の参戦では呼ばれない)
const fs=require('fs'),vm=require('vm');
module.exports=(d,fast=true)=>{const run=(f,s)=>vm.runInThisContext(s??fs.readFileSync(d+'/game/js/'+f,'utf8'),{filename:d+'/game/js/'+f});
 for(const f of['map.js','data.js','generals.js','passives.js','demodata.js'])if(fs.existsSync(d+'/game/js/'+f))run(f);const N=WU.NAT;N.ZZZ=N.JPN.slice();N.ZZZ[0]='無人';run('demography.js');if(WU.DEMO0)WU.DEMO0.ZZZ=WU.DEMO0.JPN;
 let s=fs.readFileSync(d+'/game/js/engine.js','utf8');if(fast){const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('patch '+a.slice(0,60)+' '+(s.split(a).length-1));s=s.replace(a,()=>b)};
  rep('const war=(a,b)=>K(a,b) in S.war,','let EW=null,EM=null,WS=null;const eMap=()=>{if(EW!==S.war){EW=S.war;EM=null}if(!EM){EM={};WS={};for(const k in S.war){const i=k.indexOf("|"),a=k.slice(0,i),b=k.slice(i+1);(EM[a]=EM[a]||[]).push(b);(EM[b]=EM[b]||[]).push(a)}for(const a in EM)WS[a]=new Set(EM[a])}return EM};const war=(a,b)=>{eMap();const s=WS[a];return!!s&&s.has(b)},');
  rep('const enemies=n=>listOf(S.war,n),','const enemies=n=>{const L=eMap()[n];return L?L.filter(x=>S.N[x].al):[]},');
  rep('delete S.war[k];delete S.ws[k];ec={};','delete S.war[k];EM=null;delete S.ws[k];ec={};');rep('S.war[k]=S.t;ec={};','const had=k in S.war;S.war[k]=S.t;if(EM&&EW===S.war&&!had){(EM[a]=EM[a]||[]).push(b);(EM[b]=EM[b]||[]).push(a);(WS[a]=WS[a]||new Set()).add(b);(WS[b]=WS[b]||new Set()).add(a)}else EM=null;ec={};');
  rep('const vassals=n=>CODES.filter(x=>S.N[x].al&&S.N[x].vs===n);','let NS=null,NA=null;const vassals=n=>{if(NS!==S.N||NA.length!==CODES.length){NS=S.N;NA=CODES.map(c=>S.N[c])}const L=[];for(let i=0;i<NA.length;i++)if(NA[i].vs===n&&NA[i].al)L.push(CODES[i]);return L};');
  rep('const nb=i=>M[i].a.concat(M[i].s),isSea=(i,j)=>M[i].s.includes(j);','const NB=M.map(r=>r.a.concat(r.s)),nb=i=>NB[i],SX=M.map(r=>new Set(r.s)),isSea=(i,j)=>SX[i].has(j);');
  rep('const dist=(i,j)=>arc(POS[i],POS[j]);','const DC=new Float64Array(M.length*M.length).fill(-1),dist=(i,j)=>{const k=i*M.length+j;let v=DC[k];if(v<0)v=DC[k]=arc(POS[i],POS[j]);return v};');
 }
 {const a='function declare(a,b,how){';if(s.split(a).length!==2)throw Error('declare');s=s.replace(a,()=>a+'if(WU.hook&&!war(a,b))WU.hook(a,b,how);')}
 run('engine.js',s);for(const f of['politicsData.js','partiesData.js','partyNames.js','election.js','politics.js','politicsAI.js'])if(fs.existsSync(d+'/game/js/'+f))run(f);return WU};
