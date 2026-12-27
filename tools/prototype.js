// 画面の試作。[もとの画面(*はどこでも), 押す所, 行き先]
const LINK=[
['title','#title [data-a=cont]','map'],['title','#title [data-a=tonew]','pick'],['pick','#title [data-a=start]','map'],
['demo','[data-a=pback]','nation'],['nat','[data-a=pback]','dip'],['gone','[data-a=pback]','gen'],
['nation','[data-a=demo]','demo'],['dip','[data-a=nat]','nat'],['far','[data-a=nat]','nat'],['gen','[data-a=gone]','gone'],
['nat','[data-a=act][data-v=war]','declare'],['declare','#modal .red','paper'],['declare','#modal .btn:not(.red)','nat'],['paper','#modal [data-m]','atk'],
['atk','[data-a=back]','far'],['atk','[data-a=doatk]','result'],['result','#battle [data-s]','map'],
['*','#panel [data-a=shut],#sheet [data-a=unsel]','map'],['map','#map','own'],['own','#map','far'],['far','#map','own'],
['*','#nav [data-v=nation]','nation'],['*','#nav [data-v=skill]','skill'],['*','#nav [data-v=gen]','gen'],['*','#nav [data-v=dip]','dip'],['*','#nav [data-v=wars]','wars'],['*','#nav [data-v=log]','log'],
];
const $=s=>document.querySelector(s),shots=[...document.querySelectorAll('.shot')],seen=[];let now;
for(const s of shots)for(const[f,q,t]of LINK)if(f==='*'||s.id==='p-'+f)for(const e of s.querySelectorAll(q))if(!e.dataset.go){e.dataset.go=t;e.classList.add('pgo')}
const show=(n,back)=>{if(now&&!back)seen.push(now);now=n;for(const s of shots)s.hidden=s.id!=='p-'+n;$('#nm').textContent=$('#p-'+n).dataset.name;$('#bk').disabled=!seen.length;scrollTo(0,0)};
document.addEventListener('click',ev=>{const s=ev.target.closest('.shot');if(!s)return;ev.preventDefault();const g=ev.target.closest('.pgo');if(g)show(g.dataset.go);else{s.classList.add('hot');setTimeout(()=>s.classList.toggle('hot',$('#hs').checked),500)}},true);
$('#bk').onclick=()=>show(seen.pop(),1);$('#hs').onchange=e=>shots.forEach(s=>s.classList.toggle('hot',e.target.checked));show('title');
