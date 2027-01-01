// 画面の中で走る点検。はみ出し・文字切れ・押せる大きさ・文字の濃さ・名前のないボタン
function audit(){
 const out=[],vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'},name=e=>(e.className&&e.className.baseVal===undefined?'.'+e.className:'')+' '+(e.textContent||'').trim().slice(0,16);
 if(document.documentElement.scrollWidth>innerWidth)out.push('ページが横にはみ出す');
 const root=['#title','#battle','#modal','#panel','#sheet'].map(s=>document.querySelector(s)).find(e=>!e.hidden)||document.querySelector('#nav'),paper=!!document.querySelector('#modal:not([hidden]) .np');
 for(const c of document.querySelectorAll('#panel,#sheet,#modal>div,#title,.bb'))if(vis(c)&&c.scrollWidth>c.clientWidth+1)out.push(`横スクロール ${c.id||c.className} ${c.scrollWidth}>${c.clientWidth}`);
 const px=s=>{const m=s.match(/[\d.]+/g).map(Number);return s.startsWith('color(')?[m[0]*255,m[1]*255,m[2]*255,m[3]??1]:[m[0],m[1],m[2],m[3]??1]},lum=c=>{const f=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return f[0]*.2126+f[1]*.7152+f[2]*.0722};
 // 文字の下の地の色。質感の画像は薄いので無視し、不透明なグラデーションは、端の色をすべて候補にして一番読みにくい色で測る
 const bgs=e=>{let s=[],E=null;for(;e;e=e.parentElement){const c=getComputedStyle(e),g=(c.backgroundImage.match(/rgba?\([^)]+\)/g)||[]).map(px).filter(k=>k[3]===1);if(g.length&&/linear-gradient/.test(c.backgroundImage)){E=g;break}const k=px(c.backgroundColor);if(k[3]>0)s.push(k);if(k[3]===1)break}return(E||[[23,26,25]]).map(o=>{for(const k of s.slice().reverse())o=[0,1,2].map(i=>o[i]*(1-k[3])+k[i]*k[3]);return o})};
 const ratio=(f,b)=>{const L=[lum(f.map((v,i)=>i<3?v*f[3]+b[i]*(1-f[3]):v)),lum(b)].sort((x,y)=>y-x);return(L[0]+.05)/(L[1]+.05)};
 for(const b of document.querySelectorAll('button,input,select,summary')){
  const box=['#nav','#tools','#hint'].some(s=>b.closest(s));if(!vis(b)||!(root.contains(b)||box&&root.id==='nav'))continue;const r=b.getBoundingClientRect();
  if(b.type!=='range'&&(r.width<43.5||r.height<43.5)&&!b.closest('.pyr,svg,.grip'))out.push(`小さい ${Math.round(r.width)}×${Math.round(r.height)} ${name(b)}`);
  if(b.tagName==='BUTTON'&&b.scrollWidth>b.clientWidth+2)out.push(`文字切れ ${name(b)}`);
  if(!(b.getAttribute('aria-label')||b.textContent.trim()||b.labels&&b.labels.length||b.getAttribute('aria-labelledby')||b.placeholder))out.push(`名前がない ${b.outerHTML.slice(0,80)}`)}
 if(!paper)for(const e of root.querySelectorAll('*')){if(e.closest('svg,canvas,:disabled,.off')||!vis(e)||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;const c=getComputedStyle(e),f=px(c.color),k=Math.min(...bgs(e).map(b=>ratio(f,b))),big=parseFloat(c.fontSize)>=24||parseFloat(c.fontSize)>=18.6&&c.fontWeight>=700;if(k<(big?3:4.5))out.push(`薄い ${k.toFixed(2)} ${name(e)}`);if(parseFloat(c.fontSize)<12)out.push(`小さい字 ${c.fontSize} ${name(e)}`)}
 return[...new Set(out)]}
module.exports=audit;
