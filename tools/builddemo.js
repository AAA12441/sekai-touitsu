// 国ごとの年齢構成(game/js/demodata.js)の作り直し:node tools/builddemo.js <demographics.csv と health.csv を置いたフォルダ>
// 元データは Google の COVID-19 Open Data(CC BY 4.0)https://github.com/GoogleCloudPlatform/covid-19-open-data の v3/demographics.csv と v3/health.csv。
// 年齢別(10歳きざみ、2020年ごろ)と男女別の人口、平均寿命で、もとは国連の世界人口推計・世界銀行など
// 1歳きざみへ滑らかに分け、男女に分け、2027年まで7年分進めて、5歳きざみの男女別の割合にする。男女の年齢別の内訳、7年分の動き、出生率は推計で、ゲーム用の概数
const fs=require('fs'),path=require('path'),dir=process.argv[2];
require('../game/js/map.js');require('../game/js/data.js');require('../game/js/demography.js');const{NAT,DM}=globalThis.WU;
const ISO=Object.fromEntries(fs.readFileSync(path.join(__dirname,'buildflags.js'),'utf8').match(/const ISO='([^']+)'/)[1].split('/').map(x=>x.split(' ')));
const csv=f=>{const L=fs.readFileSync(path.join(dir,f),'utf8').split(/\r?\n/),h=L[0].split(',');return Object.fromEntries(L.slice(1).filter(l=>/^[A-Z][A-Z],/.test(l)).map(l=>{const c=l.split(',');return[c[0],Object.fromEntries(h.map((k,i)=>[k,c[i]?+c[i]:null]))]}))};
const D=csv('demographics.csv'),H=csv('health.csv'),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// 元データに平均寿命がない国
const E0={TWN:81,MCO:86,AND:83.5,VAT:83,KOS:77,TUV:67,NRU:63};
// 男性が多い国。ほかの国で男性の割合が44〜56%から外れていれば、元データの誤りとみなして使わない
const MIG=['QAT','UAE','KWT','BHR','OMA','SAU','MDV','GNQ'];
// 男女の寿命の差(歳)。書いていない国は5
const GAP={RUS:10,UKR:9.5,BLR:9.5,LIT:9,LAT:9.5,EST:8,KAZ:8,MON:9,MDA:8.5,GEO:8.5,POL:7.5,HUN:6.5,ROM:7,BUL:7,VIE:9,THA:8,KOR:6,JPN:6,ISR:4,ICE:3,NED:3,NOR:3,SWE:3.4,UK:3.7,QAT:2.5,BHR:2,KWT:3,UAE:2.5,PAK:4,AFG:3,IND:3,NGA:2};
// 出生率(1人の女性が生む子どもの数)。近年大きく下がった国など。ほかの国は、0〜9歳の人口から求める
const TFR={KOR:.75,CHN:1.02,TWN:.87,SGP:.95,JPN:1.2,THA:1.2,ITA:1.2,ESP:1.2,GRE:1.3,POR:1.45,GER:1.4,AUT:1.35,SUI:1.4,FRA:1.65,UK:1.55,IRE:1.55,NED:1.45,BEL:1.4,LUX:1.35,DEN:1.5,NOR:1.4,SWE:1.45,FIN:1.28,ICE:1.6,EST:1.35,LAT:1.35,LIT:1.2,POL:1.25,CZE:1.45,SLO:1.5,HUN:1.5,ROM:1.65,BUL:1.7,HRV:1.45,SVN:1.55,SRB:1.45,BIH:1.45,MKD:1.45,MNE:1.75,ALB:1.35,MDA:1.7,MLT:1.1,CYP:1.4,UKR:1,BLR:1.2,RUS:1.42,TUR:1.6,ARM:1.65,GEO:1.75,AZE:1.65,IRN:1.7,USA:1.6,CAN:1.33,AUS:1.6,NZL:1.65,CHL:1.17,ARG:1.5,URU:1.4,BRA:1.6,COL:1.6,CRI:1.3,COS:1.3,MEX:1.85,PER:1.95,CUB:1.45,JAM:1.35,MUS:1.25,LKA:1.95,VIE:1.9,MAS:1.55,IND:1.95,BGD:2.1,NEP:1.95,BHU:1.45,IDN:2.1,PHL:1.9,PRK:1.78,UAE:1.2,QAT:1.7,BHR:1.8,KWT:1.5,SAU:2.3,TUN:1.8,ISR:2.8,NGA:4.3,NIG:5.8,TCD:5.9,SOM:5.9,COD:5.9,CAF:5.8,MLI:5.4,ANG:5,PAK:3.4,EGY:2.7,ETH:3.8,KEN:3.1,TZA:4.5,UGA:4.1,AFG:4.7,YEM:4.5,RSA:2.2,VAT:.6,AND:1.1,SMR:1.15,MCO:2.1};
const T7=['0〜9','10〜19','20〜29','30〜39','40〜49','50〜59','60〜69','70〜79'],out={};
for(const n in NAT){const d=D[ISO[n]],h=H[ISO[n]]||{};if(!d)throw Error('元データがない:'+n);
 const G=T7.map((_,j)=>d[`population_age_${j}0_${j}9`]||0).concat(d.population_age_80_and_older),N=G.reduce((a,b)=>a+b,0);
 // 10歳ごとの合計を保ったまま、1歳きざみに滑らかに分ける
 let a=new Float64Array(101);for(let x=0;x<=100;x++)a[x]=x<80?G[Math.floor(x/10)]/10:G[8]*Math.exp(-.14*(x-80));
 const fit=()=>{for(let j=0;j<9;j++){const lo=j*10,hi=j<8?lo+10:101;let s=0;for(let x=lo;x<hi;x++)s+=a[x];for(let x=lo;x<hi;x++)a[x]*=s?G[j]/s:0}};fit();
 for(let k=0;k<40;k++){const b=a.slice();for(let x=1;x<100;x++)b[x]=(a[x-1]+2*a[x]+a[x+1])/4;a=b;fit()}
 const e=h.life_expectancy||E0[n],gap=GAP[n]??5,eM=e-gap/2,eF=e+gap/2,LM=DM.lifeTable(eM),LF=DM.lifeTable(eF);
 // 男女に分ける。まず生まれたときの男女比と死亡率の差から決め、残りの差は働く世代(移住や出稼ぎ)で合わせる
 let sh=d.population_male/d.population;if(!MIG.includes(n)&&!(sh>.44&&sh<.56))sh=null;
 const w=x=>x<15?0:x<20?(x-15)/5:x<55?1:x<70?(70-x)/15:0,base=x=>Math.log(1.05*LM.l[x]/LF.l[x]),male=k=>{let s=0;for(let x=0;x<=100;x++){const r=Math.exp(base(x)+k*w(x));s+=a[x]*r/(1+r)}return s};
 let k=0;if(sh){let lo=-3,hi=3;for(let i=0;i<50;i++){k=(lo+hi)/2;if(male(k)<sh*N)lo=k;else hi=k}}
 let M=new Float64Array(101),F=new Float64Array(101);for(let x=0;x<=100;x++){const r=Math.exp(base(x)+k*w(x));M[x]=a[x]*r/(1+r);F[x]=a[x]/(1+r)}
 // 出生率。0〜9歳の人口は、その10年に生まれて生き残った子ども
 let wom=0;for(let x=15;x<50;x++)wom+=(F[x]+F[Math.min(100,x+5)])/2*DM.FERT[x];const est=G[0]/10/((LM.l[5]+LF.l[5])/2)/wom,f=TFR[n]||clamp(est*.93,1.1,6);
 // 2020年から2027年まで。戦争や移住は入れない
 for(let y=0;y<7;y++){let b=0;for(let x=15;x<50;x++)b+=F[x]*DM.FERT[x];b*=f;const p=(A,L)=>{const z=new Float64Array(101);for(let x=0;x<=100;x++)z[Math.min(100,x+1)]+=A[x]*Math.exp(-12*L.m[x]);return z};M=p(M,LM);F=p(F,LF);M[0]=b*1.05/2.05;F[0]=b/2.05}
 const five=A=>Array.from({length:18},(_,j)=>{let s=0;for(let x=j*5;x<(j<17?j*5+5:101);x++)s+=A[x];return s}),m=five(M),q=five(F),S=[...m,...q].reduce((x,y)=>x+y,0),r=A=>A.map(x=>Math.round(x/S*1e5)).join(',');
 out[n]=[f.toFixed(2),eM.toFixed(1),eF.toFixed(1),r(m),r(q)].join(' ')}
fs.writeFileSync(path.join(__dirname,'../game/js/demodata.js'),`// 国ごとの2027年の年齢構成。tools/builddemo.js で作る。元データ:Google COVID-19 Open Data(CC BY 4.0。もとは国連の世界人口推計・世界銀行など)
// 1行が1国:記号 出生率 男性の寿命 女性の寿命 男性の人口 女性の人口(0〜4歳、5〜9歳…85歳以上の18区分。男女の合計を100000とした割合)。男女の内訳・出生率・2027年への延長は推計で、ゲーム用の概数
(function(G){'use strict';const WU=G.WU=G.WU||{};WU.DEMO0=Object.fromEntries(\`${Object.entries(out).map(([n,x])=>n+' '+x).join('\n')}\`.split('\\n').map(l=>{const[n,f,m,w,M,F]=l.split(' ');return[n,{f:+f,em:+m,ef:+w,M:M.split(',').map(Number),F:F.split(',').map(Number)}]}));
})(globalThis);
`);console.log(Object.keys(out).length+'か国');
