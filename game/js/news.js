// 新聞。自国の戦争が始まったときと終わったときに、1面の見出し・記事・写真を作る
(function(G){'use strict';const WU=G.WU,{NAT,M,nm}=WU;
// 新聞の名前。国ごとの名所・自然・象徴に「新報」をつける。すべて架空の新聞
const NAME={};for(const x of `USA自由の鐘 CHN長城 RUS白樺 INDガンジス JPN桜花 KORむくげ PRK白頭山 TWN玉山 MON草原 GER黒鷲 FRAセーヌ UKテムズ ITAコロッセオ ESPフラメンコ POR大航海 NED風車 BELアルデンヌ LUXモーゼル IREシャムロック ICE氷河 SUIマッターホルン AUTワルツ LIEファドゥーツ MCOグランプリ ANDピレネー SMRティターノ VATサンピエトロ MLT騎士団 DEN人魚 NORフィヨルド SWE北極星 FIN湖水 ESTつばめ LAT琥珀 LITこうのとり POL白鷲 CZEプラハ城 SLOタトラ HUNドナウ ROMカルパチア BULばらの谷 MDAぶどう畑 GREオリンポス ALB鷲の国 SRBベオグラード HRVアドリア SVNトリグラウ BIHモスタル MNE黒い山 KOSプリシュティナ MKDオフリド CYPアフロディーテ UKRひまわり BLR矢車菊 GEOカズベギ ARMあんず AZE火の国 TUR三日月 SYRダマスカス LBNレバノン杉 ISRやつがしら PSEオリーブ JORペトラ IRQチグリス IRNペルセポリス KWTダウ船 SAUなつめやし BHR真珠 QATドーハ UAEはやぶさ OMA乳香 YEMモカ KAZ大草原 UZBサマルカンド TKMカラクム KGZイシククル TJKパミール AFGヒンドゥークシュ PAKインダス NEPエベレスト BHU雷龍 BGDベンガル LKAセイロン MDV環礁 MMRパゴダ THA白象 LAOメコン CAMアンコール VIE蓮の花 MASハイビスカス SGPマーライオン BRN金のモスク IDNガルーダ TLSディリ PHLマニラ湾 PNG極楽鳥 AUS南十字 NZLキーウィ FJIビチレブ SLBホニアラ VUTヤスール WSMアピア TONくじらの海 KIR日付変更線 TUVフナフチ NRUヤレン MHLマジュロ FSMナンマトル PLWロックアイランド CANメープル MEXアステカ GUAケツァール BLZブルーホール HONコパン ELSイサルコ NICニカラグア湖 COSプラビダ PAN運河 CUBハバナ HAIシタデル DOMサントドミンゴ JAMレゲエ BAHフラミンゴ TTOスチールパン BRBとびうお GRDナツメグ VCTグレナディーン LCAピトン DMAシセロウ ATGセントジョンズ KNAブリムストーン COLエメラルド VENオリノコ GUYカイエトゥール SURパラマリボ ECUガラパゴス PERマチュピチュ BOLチチカカ PARグアラニー CHLアタカマ ARGパンパ URUラプラタ BRAコルコバード EGYピラミッド LBYサハラ TUNカルタゴ ALGカスバ MARアトラス MRTシンゲッティ MLIトンブクトゥ NIGアガデス TCDチャド湖 SDNハルツーム SSDジュバ ERIアスマラ ETHアクスム DJIアッサル湖 SOMアフリカの角 SENバオバブ GMBバンジュール GNBビサゴス GINコナクリ SLEフリータウン LBRモンロビア CIVカカオ BFAワガドゥグー GHA黒い星 TOGロメ BENコトヌー NGAラゴス CMRカメルーン山 CAFバンギ GNQマラボ GABオゴウェ COGブラザビル STPカカオの島 CPVモルナ CODコンゴ川 UGAかんむりづる RWA千の丘 BDIタンガニーカ KENサバンナ TZAキリマンジャロ ANGルアンダ ZAMザンベジ MWIマラウイ湖 MOZマプト ZIM石の家 BWAオカバンゴ NAMナミブ RSA虹の国 LSO天空の王国 SWZムババーネ MADきつねざる COMシーラカンス MUSドードー SYCぞうがめ`.split(' ')){const[,c,w]=x.match(/^([A-Z]+)(.+)$/);NAME[c]=w+'新報'}
const S=()=>WU.S,me=()=>WU.S.me,D='〇一二三四五六七八九';
// 縦書きの記事に使う漢数字。年は1字ずつ並べる
const kan=n=>n<10?D[n]:n<20?'十'+(n%10?D[n%10]:''):n<100?D[n/10|0]+kan(10+n%10):n<1000?(n<200?'':D[n/100|0])+'百'+(n%100?kan(n%100):''):[...String(n)].map(x=>D[x]).join('');
const ym=t=>`${kan(2027+Math.floor(t/12))}年${kan(t%12+1)}月`,ymd=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`;
// 同じ記事を開き直しても文が変わらないように、月で選ぶ
const pick=(l,t)=>l[t%l.length],more=E=>E.length>1?`など${kan(E.length)}か国`:'';
/* 記事 {h:[見出しの列],s:小見出し,x:本文,p:写真の種類,c:写真の説明} */
// q:S.nw の1件(engine.js の newsOpen)
function open(q){const n=me(),a=q.by,b=q.to,E=q.E,foe=E.includes(a)?a:E.includes(b)?b:E[0],N=nm(n),F=nm(foe),mine=b===n||b&&S().N[b].vs===n;
 const [h,s,x]=a===n?[[F+'に','宣戦布告'],`${N}政府、開戦を決断`,`${N}政府は${ym(q.t)}、${F}に宣戦を布告し、両国は戦争に入った。`]
  :a===foe&&mine?[[F+'が','宣戦布告'],b===n?`${N}、戦争へ`:`属国${nm(b)}への攻撃で`,b===n?`${F}は${ym(q.t)}、${N}に宣戦を布告した。政府はただちに応戦すると発表した。`:`${F}は${ym(q.t)}、${N}の属国である${nm(b)}に宣戦を布告し、${N}も戦争に入った。`]
  :q.sd?[[nm(q.sd)+'側で','参戦'],`${F}と交戦状態に`,`${N}は${ym(q.t)}、同盟国${nm(q.sd)}の求めに応じて参戦し、${F}と交戦状態に入った。`]
  :q.co&&b===n?[['包囲網が','宣戦布告'],`${N}、戦争へ`,`${N}への包囲網を結ぶ国々は${ym(q.t)}、${N}に宣戦を布告した。政府はただちに応戦すると発表した。`]
  :q.co?[[F+'と','開戦'],'包囲網の約束により',`包囲網に加わる${N}は${ym(q.t)}、${F}と交戦状態に入った。`]
  :[[F+'と','交戦状態に'],`${N}、戦争へ`,`${N}は${ym(q.t)}、${F}と交戦状態に入った。`];
 return{h,s,x:x+(E.length>1?`敵に回った国は合わせて${kan(E.length)}か国。`:'')+(q.add?'すでに続いている戦争は、さらに広がることになる。':pick(['駅前では号外を求める人の列ができた。','政府は国民に、落ち着いて行動するよう呼びかけている。','各地の基地では、部隊の出発が続いている。'],q.t)),p:'war',foe,c:'にらみ合う両軍'}}
// r:終わった戦争の記録(S.wd の1件)
function close(r){const n=me(),N=nm(n),E=Object.keys(r.E),foe=E[0],F=nm(foe),v=E.map(e=>r.E[e]),w=v[0],d=r.e-r.t,lost=v.find(x=>x.startsWith('自国が')),len=d?`${kan(d)}か月に及んだ戦争`:'開戦した月のうちに、戦争',all=x=>v.every(y=>y===x);
 const won=!lost&&v.some(x=>x==='滅亡'||x===`${N}に降伏`||x===`${N}の属国に`),lead=`${ym(r.t)}に始まった${F}${more(E)}との戦争は、`,p=lost?'lost':won?'won':'calm';
 let h,s,x;
 if(lost){const z=lost.slice(3);h=[N+'、',z];s='戦争に敗れる';x=`${lead}${N}の敗北で終わった。`}
 else if(E.length>1){h=['戦争','終わる'];s=all('講和')?`${F}など${kan(E.length)}か国と講和`:`${F}など${kan(E.length)}か国との戦い`;x=`${lead}${ym(r.e)}、すべての国との戦いが終わり、幕を閉じた。`}
 else if(w==='講和'){h=[F+'と','講和'];s=r.xs>0?`${N}、有利な条件で合意`:r.xs<0?`${N}、譲歩を受け入れ`:'両国、戦いを終える';x=`${N}と${F}は${ym(r.e)}、講和に合意した。${len}は終わり、占領した地域はそのまま領土となる。${(r.x||[]).map(l=>l.replace(/[\d,]+/g,n=>kan(+n.replace(/,/g,'')))+'。').join('')}`}
 else if(w==='滅亡'){h=[F+'が','滅亡'];s=d?`${kan(d)}か月の戦争に幕`:'戦争に幕';x=`${F}は${ym(r.e)}、すべての領土を失って滅亡した。${len}は終わった。`}
 else if(w.endsWith('に降伏')){h=[F+'が','降伏'];s=won?`${N}、勝利`:`${w.slice(0,-3)}の手に`;x=`${F}は${ym(r.e)}、${w}した。${len}は終わった。`}
 else{h=[F+'、',w];s='戦争に幕';x=`${F}は${ym(r.e)}、${w}なった。${len}は終わった。`;if(w.endsWith('に併合'))x=`${F}は${ym(r.e)}、${w}された。${len}は終わった。`}
 return{h,s,x:x+(lost?'':pick(won?['街には国旗が並び、兵士の帰りを待つ家族が集まった。','前線の兵士たちは、旗を掲げて喜びを分かち合った。']:['前線では銃声がやみ、兵士たちが帰り支度を始めている。','街には、ほっとした表情の人々が戻ってきた。'],r.e)),p,foe,c:{won:`喜ぶ${N}軍の兵士`,calm:'銃声のやんだ前線',lost:'敵の旗が立った戦場'}[p]}}
// a:記事 t:発行した月 more:写真の下に続ける内容
const html=(a,t,more)=>{const k=Math.max(...a.h.map(x=>[...x].length)),z=Math.min(44,Math.floor(238/k)),nn=NAME[me()],nz=Math.min(27,Math.floor(230/[...nn].length/1.15)),sz=Math.min(17,Math.floor(238/[...a.s].length));
 return`<article class="np"><div class="npd"><span>${ymd(t)}</span><b>号外</b></div><div class="npt"><div class="npn" style="font-size:${nz}px">${nn}</div><h2 style="font-size:min(${z}px,11vw)">${a.h.map(x=>`<span>${x}</span>`).join('')}</h2><div class="nps" style="font-size:${sz}px">${a.s}</div><p>${a.x}</p></div><figure><canvas id="npc" role="img" aria-label="${a.c}"></canvas><figcaption>${a.c}</figcaption></figure>${more}</article>`};
// 記事が入りきらない幅の狭い端末や長い国名では、紙面を縦に伸ばす
function fit(el){const p=el.querySelector('.npt p');for(let h=el.querySelector('.npt').clientHeight;p.scrollWidth>p.clientWidth+1&&h<520;)p.parentNode.style.height=(h+=24)+'px'}
/* 写真 */
// 戦闘画面の舞台を、音を止めて少しだけ進めた1枚を使う。敵の装備は、自国から見える部隊の分だけを写す。白黒と網点は style.css
function photo(cv,a){const s=S(),n=me(),R=WU.regs(n),f=R.find(i=>WU.nb(i).some(j=>s.R[j].o===a.foe)),i=f??(s.N[n].cap>=0?s.N[n].cap:M.findIndex((r,j)=>s.own0[j]===n));
 const kit=c=>{const by={};for(const j of WU.regs(c))if(WU.seen(n,j))for(const k in s.R[j].e)if(!k.startsWith('nav')){const g=k.slice(0,-1),x=by[g]=by[g]||[g,1,0];x[1]=Math.max(x[1],+k.slice(-1));x[2]+=s.R[j].e[k]}return[['inf',s.N[c].rs.inf,1],...Object.values(by).filter(x=>x[2]>0)]};
 const calm=a.p==='calm',won=a.p!=='lost',out=WU.snd.out;WU.snd.out=()=>null;
 try{const v=WU.battleScene(cv,{t:M[i].t,seed:i,sea:false,navy:false,atkL:a.p!=='lost',col:[NAT[n][2],NAT[a.foe][2]],kit:[kit(n),calm?[]:kit(a.foe)],men:[1e4,calm?0:1e4],took:!calm&&a.p!=='war',calm:true}),st={dt:.1,sp:1,p:.5,fr:.5,mf:[1,1],al:1,ar:1,over:false,winL:won};
  for(let k=0;k<18;k++)v.frame(st);if(a.p==='won'||a.p==='lost'){Object.assign(st,{over:true,fr:won?.8:.2,mf:won?[1,.2]:[.2,1]});for(let k=0;k<22;k++)v.frame(st)}}
 finally{WU.snd.out=out}}
WU.news={NAME,open,close,html,fit,photo,kan};
})(globalThis);
