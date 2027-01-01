// 新聞。自国の開戦と終戦の号外と、毎年1月の特別号の中身を作る。紙面の組み方と絵は newspage.js
(function(G){'use strict';const WU=G.WU,{NAT,M,nm}=WU;
// 新聞の名前。国ごとの名所・自然・象徴に「新報」をつける。すべて架空の新聞
const NAME={};for(const x of `USA自由の鐘 CHN長城 RUS白樺 INDガンジス JPN桜花 KORむくげ PRK白頭山 TWN玉山 MON草原 GER黒鷲 FRAセーヌ UKテムズ ITAコロッセオ ESPフラメンコ POR大航海 NED風車 BELアルデンヌ LUXモーゼル IREシャムロック ICE氷河 SUIマッターホルン AUTワルツ LIEファドゥーツ MCOグランプリ ANDピレネー SMRティターノ VATサンピエトロ MLT騎士団 DEN人魚 NORフィヨルド SWE北極星 FIN湖水 ESTつばめ LAT琥珀 LITこうのとり POL白鷲 CZEプラハ城 SLOタトラ HUNドナウ ROMカルパチア BULばらの谷 MDAぶどう畑 GREオリンポス ALB鷲の国 SRBベオグラード HRVアドリア SVNトリグラウ BIHモスタル MNE黒い山 KOSプリシュティナ MKDオフリド CYPアフロディーテ UKRひまわり BLR矢車菊 GEOカズベギ ARMあんず AZE火の国 TUR三日月 SYRダマスカス LBNレバノン杉 ISRやつがしら PSEオリーブ JORペトラ IRQチグリス IRNペルセポリス KWTダウ船 SAUなつめやし BHR真珠 QATドーハ UAEはやぶさ OMA乳香 YEMモカ KAZ大草原 UZBサマルカンド TKMカラクム KGZイシククル TJKパミール AFGヒンドゥークシュ PAKインダス NEPエベレスト BHU雷龍 BGDベンガル LKAセイロン MDV環礁 MMRパゴダ THA白象 LAOメコン CAMアンコール VIE蓮の花 MASハイビスカス SGPマーライオン BRN金のモスク IDNガルーダ TLSディリ PHLマニラ湾 PNG極楽鳥 AUS南十字 NZLキーウィ FJIビチレブ SLBホニアラ VUTヤスール WSMアピア TONくじらの海 KIR日付変更線 TUVフナフチ NRUヤレン MHLマジュロ FSMナンマトル PLWロックアイランド CANメープル MEXアステカ GUAケツァール BLZブルーホール HONコパン ELSイサルコ NICニカラグア湖 COSプラビダ PAN運河 CUBハバナ HAIシタデル DOMサントドミンゴ JAMレゲエ BAHフラミンゴ TTOスチールパン BRBとびうお GRDナツメグ VCTグレナディーン LCAピトン DMAシセロウ ATGセントジョンズ KNAブリムストーン COLエメラルド VENオリノコ GUYカイエトゥール SURパラマリボ ECUガラパゴス PERマチュピチュ BOLチチカカ PARグアラニー CHLアタカマ ARGパンパ URUラプラタ BRAコルコバード EGYピラミッド LBYサハラ TUNカルタゴ ALGカスバ MARアトラス MRTシンゲッティ MLIトンブクトゥ NIGアガデス TCDチャド湖 SDNハルツーム SSDジュバ ERIアスマラ ETHアクスム DJIアッサル湖 SOMアフリカの角 SENバオバブ GMBバンジュール GNBビサゴス GINコナクリ SLEフリータウン LBRモンロビア CIVカカオ BFAワガドゥグー GHA黒い星 TOGロメ BENコトヌー NGAラゴス CMRカメルーン山 CAFバンギ GNQマラボ GABオゴウェ COGブラザビル STPカカオの島 CPVモルナ CODコンゴ川 UGAかんむりづる RWA千の丘 BDIタンガニーカ KENサバンナ TZAキリマンジャロ ANGルアンダ ZAMザンベジ MWIマラウイ湖 MOZマプト ZIM石の家 BWAオカバンゴ NAMナミブ RSA虹の国 LSO天空の王国 SWZムババーネ MADきつねざる COMシーラカンス MUSドードー SYCぞうがめ`.split(' ')){const[,c,w]=x.match(/^([A-Z]+)(.+)$/);NAME[c]=w+'新報'}
const D_=()=>WU.news.desk,S=()=>WU.S,me=()=>WU.S.me,D='〇一二三四五六七八九';
// 縦書きの記事に使う漢数字。年は1字ずつ並べる
const kan=n=>n<10?D[n]:n<20?'十'+(n%10?D[n%10]:''):n<100?D[n/10|0]+kan(10+n%10):n<1000?(n<200?'':D[n/100|0])+'百'+(n%100?kan(n%100):''):[...String(n)].map(x=>D[x]).join('');
const ym=t=>`${kan(2027+Math.floor(t/12))}年${kan(t%12+1)}月`,ymd=t=>`${2027+Math.floor(t/12)}年${t%12+1}月`;
// 同じ記事を開き直しても文が変わらないように、月で選ぶ
const pick=(l,t)=>l[t%l.length],more=E=>E.length>1?`など${kan(E.length)}か国`:'';
// 縦書きの記事に使う、おおよその数
const kanm=n=>n>=1e8?`約${kan(Math.round(n/1e8))}億`:n>=9999500?`約${kan(Math.round(n/1e6))}百万`:n>=9500?`約${kan(Math.round(n/1e4))}万`:n>=950?`約${kan(Math.round(n/1e3))}千`:n>=95?`約${kan(Math.round(n/1e2)*100)}`:kan(Math.round(n));
const motif=()=>NAME[me()].slice(0,-2),names=L=>L.slice(0,3).join('、')+(L.length>3?'など':'');
const sum=(X,f)=>X.reduce((a,x)=>a+f(x),0);
// 自国と F の国境。[自国の地域の一覧,相手の地域の一覧]
const front=F=>{const A=new Set,B=new Set;for(const i of WU.regs(me()))for(const j of WU.nb(i))if(F.includes(S().R[j].o)){A.add(i);B.add(j)}return[[...A],[...B]]};
/* ---- 囲み記事 ---- */
const TALK={open:{assault:'先に動いた者が勝つ。合図があれば、いつでも出られる。',guard:'一歩も通さない。国境は我々が守りぬく。',plain:'広い土地こそ我々の庭だ。速さで勝負する。',wild:'森も山も味方につける。地の利を生かして戦う。',city:'どんな城壁にも、必ず弱いところがある。',sea:'海は道だ。船の用意はもうできている。',supply:'腹が減っては戦えない。荷の用意から始めている。',people:'一人でも多く、家族のもとへ帰したい。'},
 won:['勝てたのは皆の力だ。まず、よく休んでほしい。','つらい戦いだった。兵たちを誇りに思う。','旗を見上げたとき、ようやく終わったと思った。'],calm:['銃を置ける日が来た。それが何よりだ。','帰ったら、まず兵の家族に会いに行く。','終わらせることも、将の仕事だ。'],lost:['力が及ばなかった。責めは私にある。','兵たちは最後まで持ち場を離れなかった。']};
const REACT={open:{ally:['我々は友人とともにある','必要な助けは惜しまない'],good:['一日も早い終結を願う','あなた方の無事を祈る'],mid:['双方に自制を求める','成り行きを注意深く見守る','自国の民間人に退避を呼びかける','話し合いの場を用意したい'],bad:['争いの責任を重く見る','強く非難する']},
 end:{ally:['ともに平和を喜びたい','復興への協力を約束する'],good:['戦いの終わりを歓迎する','平和が長く続くことを願う'],mid:['合意が守られるか見守る','地域の安定に期待する','貿易の再開を急ぎたい','復興の費用が気がかりだ'],bad:['新しい力の均衡を警戒する','手放しでは喜べない']}};
const COL={open:['戦いは、始めるよりも終えるほうがずっと難しい。地図の上の一本の線の向こうにも、朝の食卓があり、学校へ向かう子どもがいる。勝ち負けを数える前に、そのことを覚えておきたい。','号外の文字は大きい。だが、本当に大切な知らせはいつも小さな字で届く。前線からの短い手紙が、一通でも多く家に着くことを願う。','古い地図を広げると、今はない国の名がいくつも見つかる。国境は動き、名は消える。それでも川は同じところを流れている。'],
 end:['静けさにも音がある。砲声がやんだ朝、最初に聞こえたのは鳥の声だったという。その静けさを守ることが、これからの仕事になる。','戦いが終わると、数字が残る。だが、一人ひとりには名前があった。帰らなかった人の席を空けたまま、町はまた動きはじめる。','畑は一年で荒れ、三年かけて戻るという。橋も学校も、壊すのは一日、建てるのは一年。急がず、休まず、直していきたい。'],
 year:['新しい年の地図が刷り上がった。去年の地図と重ねると、ずれた線の数だけ物語がある。来年の今ごろ、この線はどこを通っているだろうか。','年の初めに願うことは、どの国でもよく似ている。家族の健康と、穏やかな毎日。願いが同じなら、話し合う余地もきっとある。','一年を振り返る記事は、書き終えるそばから古くなる。世界は待ってくれない。だからこそ、立ち止まって眺める日が一日はほしい。']};
const ADS=[[()=>motif()+'まんじゅう','名物。おみやげにどうぞ'],[()=>'双眼鏡','遠くまでよく見える。衛星にはかなわない'],[()=>'行軍の長ぐつ','ぬかるみに強い。底が減らない'],[()=>'地図の店','国境が変わるたび、刷り直します'],[()=>'毛糸のくつ下','三足組。寒い前線への贈り物に'],[()=>'時計の修理','一か月は、あっという間'],[()=>'将棋教室','三手先を読む力がつく'],[()=>'携帯ラジオ','講和の知らせも、いち早く'],[()=>'喫茶 '+motif(),'本紙をお持ちの方に、一杯目を半額で'],[()=>'便せんと封筒','遠くのあの人へ、ひとこと']];
const ads=k=>[0,3,7].slice(0,2).map(d=>ADS[(k*3+d)%ADS.length]).map(([a,b])=>[a(),b]);
const column=(k,t)=>({k:'col',h:motif()+'抄',x:pick(COL[k],t)});
// 海外の反応。同盟国、仲のよい国、悪い国、大きな国から1つずつ
function voices(k,foes,t){const n=me(),L=WU.alive().filter(c=>c!==n&&!foes.includes(c)&&!WU.war(c,n)).sort((a,b)=>S().N[b].v-S().N[a].v),big=L.slice(0,40),used=[],out=[],add=(c,g)=>{if(c&&!used.includes(c)){used.push(c);out.push([c,pick(REACT[k][g],t+out.length)])}},by=big.slice().sort((a,b)=>WU.rel(b,n)-WU.rel(a,n));
 add(L.find(c=>WU.friend(c,n)),'ally');add(by.find(c=>WU.rel(c,n)>20),'good');add(big.find(c=>Math.abs(WU.rel(c,n))<=20),'mid');const z=by[by.length-1];if(z&&WU.rel(z,n)<-15)add(z,'bad');for(const c of big.filter(c=>Math.abs(WU.rel(c,n))<=20))if(out.length<3)add(c,'mid');return out.length?{k:'voice',h:'海外の反応',L:out}:null}
const talk=(g,h,x)=>({k:'talk',c:g.c,g:g.x,nm:WU.gname(g),tr:WU.TRAIT[g.tr].n,h,x});
/* ---- 地図 ---- */
// 自国は濃い色、敵は斜線、奪った地域は点、ほかは白
function warMap(foes,mk,z={}){const n=me(),s=S(),[A,B]=front(foes),W=Object.keys(z).map(Number),near=[...A,...B,...mk,...W],ids=near.length?near:[n,...foes].map(c=>s.N[c].cap>=0?s.N[c].cap:M.findIndex((r,i)=>s.own0[i]===c));
 return{ids,mk,ink:i=>z[i]===1&&s.R[i].o===n?'dots':s.R[i].o===n?'#77746a':foes.includes(s.R[i].o)||z[i]===-1?'hatch':'#fbfaf5',lab:[n,...foes].slice(0,5).map(c=>[nm(c),WU.regs(c)])}}
/* ---- 1面 ---- */
/* {b:横見出し,h:[縦見出しの列],s:小見出し,x:本文,p:写真の種類,c:写真の説明,k:号の種類,map:地図,mc:地図の説明,L:[下に続く記事]} */
// q:S.nw の1件(engine.js の newsOpen)
function open(q){return WU.news.file(q,open0(q))}
function open0(q){if(q.uni)return united(q);if(q.y)return yearly(q);if(q.ww)return world(q);if(q.bf)return bulletin(q);if(q.mg)return merged(q);const n=me(),a=q.by,b=q.to,E=q.E,foe=E.includes(a)?a:E.includes(b)?b:E[0],N=nm(n),F=nm(foe),mine=b===n||b&&S().N[b].vs===n;
 const [h,s,x]=a===n&&q.sn?[[F+'に','奇襲攻撃'],`${N}、準備期間を待たず`,`${N}政府は${ym(q.t)}、宣戦の準備期間を待たずに${F}へ奇襲をかけ、両国は戦争に入った。各国からは非難の声が上がっている。`]
  :a===foe&&mine&&q.sn?[[F+'が','奇襲攻撃'],b===n?`${N}、戦争へ`:`属国${nm(b)}への攻撃で`,`${F}は${ym(q.t)}、宣戦の準備期間を待たずに${b===n?N:`${N}の属国である${nm(b)}`}へ奇襲をかけた。${b===n?'政府はただちに応戦すると発表した。':`${N}も戦争に入った。`}`]
  :(a===n||a===foe&&mine)&&q.hd?[[F+'と','開戦'],`${N}、戦争へ`,`${nm(a)}が${nm(b)}に宣戦を布告してから${kan(WU.PREP.k)}か月。準備期間が終わり、${N}と${F}は${ym(q.t)}、戦争に入った。`]
  :a===n?[[F+'に','宣戦布告'],`${N}政府、開戦を決断`,`${N}政府は${ym(q.t)}、${F}に宣戦を布告し、両国は戦争に入った。`]
  :a===foe&&mine?[[F+'が','宣戦布告'],b===n?`${N}、戦争へ`:`属国${nm(b)}への攻撃で`,b===n?`${F}は${ym(q.t)}、${N}に宣戦を布告した。政府はただちに応戦すると発表した。`:`${F}は${ym(q.t)}、${N}の属国である${nm(b)}に宣戦を布告し、${N}も戦争に入った。`]
  :q.ss?[['大戦に','参戦'],`${q.ss}の側に立つ`,`${N}は${ym(q.t)}、陣営どうしの大戦に${q.ss}の側で加わると発表し、${F}と交戦状態に入った。中立の時代は終わった。`]
  :q.sd?[[nm(q.sd)+'側で','参戦'],`${F}と交戦状態に`,`${N}は${ym(q.t)}、${q.bl?`同じ${q.bl}に加わる`:'同盟国'}${nm(q.sd)}の求めに応じて参戦し、${F}と交戦状態に入った。`]
  :q.co&&b===n?[['包囲網が','宣戦布告'],`${N}、戦争へ`,`${N}への包囲網を結ぶ国々は${ym(q.t)}、${N}に宣戦を布告した。政府はただちに応戦すると発表した。`]
  :q.co?[[F+'と','開戦'],'包囲網の約束により',`包囲網に加わる${N}は${ym(q.t)}、${F}と交戦状態に入った。`]
  :[[F+'と','交戦状態に'],`${N}、戦争へ`,`${N}は${ym(q.t)}、${F}と交戦状態に入った。`];
 return{k:'号外',no:q.no,b:h.join(''),h,s,x:x+(E.length>1?`敵に回った国は合わせて${kan(E.length)}か国。`:'')+(q.sd||q.co||q.ss?'':side(E))+why0(q,n)+(q.add?'すでに続いている戦争は、さらに広がることになる。':pick(['駅前では号外を求める人の列ができた。','政府は国民に、落ち着いて行動するよう呼びかけている。','各地の基地では、部隊の出発が続いている。'],q.t)),p:'go',foe,c:`前線へ向かう${N}軍の部隊`,map:warMap(E,[]),...after(q,E,foe)}}
// 宣戦した国の大義名分。cs のない号(前の版の保存データや、ほかのいきさつの開戦)には出さない
const why0=(q,n)=>q.cs===undefined||q.by!==n&&q.to!==n&&!(S().N[q.to]&&S().N[q.to].vs===n)?'':q.cs?`${nm(q.by)}は「${q.cs}」を大義に掲げている。`:`${nm(q.by)}は攻める理由を示しておらず、各国から侵略だとの批判が出ている。`;
const side=E=>{const n=me(),L=WU.alive().filter(c=>c!==n&&!E.includes(c)&&WU.friend(c,n));return L.length?`${nm(n)}の側には、${names(L.map(nm))}がつく。`:`${nm(n)}に同盟国はなく、一国での戦いとなる。`};
function after(q,E,foe){const n=me(),N=nm(n),F=nm(foe),[A,B]=front(E),near=l=>l.slice().sort((a,b)=>M[b].v-M[a].v).map(i=>M[i].n),W=WU.wars().filter(w=>![...w.A,...w.B].includes(n)).length,rl=q.rl;
 const why=(rl===undefined?'':rl>30?`友好国だったはずの両国の関係は、一転して最悪のものとなった。`:rl<-20?`両国の関係はかねてから冷えこんでおり、衝突を心配する声が出ていた。`:q.hd?`両国は準備期間のあいだ、国境へ兵を集めてきた。`:`両国のあいだに目立った対立はなく、突然の開戦に驚きが広がっている。`)
  +(A.length?`国境で向き合うのは${N}の${kan(A.length)}地域と、敵の${kan(B.length)}地域。${names(near(A))}が最前線となる。`:`両国は隣り合っていない。軍の専門家は「戦うには、まず足がかりとなる土地が必要だ」と話す。`)+(W?`世界ではほかに${kan(W)}つの戦争が続いている。`:'いま世界で起きている戦争は、これだけだ。');
 const atk=q.by===n,seed=(q.no||0)*5+q.t*3+E[0].charCodeAt(1),spot=near(A).length?A.slice().sort((a,b)=>M[b].v-M[a].v)[0]:-1;
 const g=WU.gens(n).filter(g=>g.at>=0).sort((a,b)=>b.lv-a.lv||b.w-a.w)[0],e=WU.gens(foe).slice().sort((a,b)=>b.lv-a.lv)[0];
 return{mc:A.length?'濃い部分が自国、斜線が敵国':'両国の位置。濃い部分が自国、斜線が敵国',L:[{k:'art',top:1,h:['なぜ','戦争に'],x:why},{k:'map'},{k:'force',E},{k:'more'},...D_().form(bigNow(E)),{k:'art',h:['戦力を','読む'],x:D_().outlook(E,A,B)},A.length&&{k:'photo',ph:{p:'calm',n,foe,i:spot},c:`開戦の朝の${M[spot].n}`},A.length&&{k:'art',h:['国境の町は','いま'],x:D_().border(spot,seed)},g&&talk(g,'将軍に聞く',TALK.open[g.tr]),e&&{k:'note',h:'敵の将',x:`${F}軍を率いるのは${WU.gname(e)}将軍とみられる。得意は「${WU.TRAIT[e.tr].n}」。${WU.TRAIT[e.tr].d}。`},voices('open',E,q.t),...WU.news.chorus(q.sd||q.ss||q.co&&q.to!==n?'joined':atk?'attack':'defend',q,q.vn||q.no||q.t,{E,at:B}),D_().edit(q.sd||q.ss||q.co&&q.to!==n?'joined':atk?'attack':'defend',{k:seed,F,r:WU.men(n)/Math.max(1,sum(E,WU.men)),al:WU.alive().some(c=>c!==n&&WU.friend(c,n))}),column('open',q.t+E[0].charCodeAt(0)),{k:'ads',L:ads(q.no||q.t)}].filter(Boolean)}}
// r:終わった戦争の記録(S.wd の1件)
function close(r){return WU.news.file(r,close0(r))}
function close0(r){const n=me(),N=nm(n),E=Object.keys(r.E),foe=E[0],F=nm(foe),v=E.map(e=>r.E[e]),w=v[0],d=r.e-r.t,lost=v.find(x=>x.startsWith('自国が')),len=d>5?`${kan(d)}か月に及んだ戦争`:d?`わずか${kan(d)}か月で、戦争`:'開戦した月のうちに、戦争',all=x=>v.every(y=>y===x);
 const won=!lost&&v.some(x=>x==='滅亡'||x===`${N}に降伏`||x===`${N}の属国に`||(r.dv||{})[foe]&&r.dv[foe].some(z=>z[0]===n)),lead=`${ym(r.t)}に始まった${F}${more(E)}との戦争は、`,p=lost?'lost':won?'won':'calm';
 let h,s,x;
 if(lost){const z=lost.slice(3);h=[N+'、',z];s='戦争に敗れる';x=`${lead}${N}の敗北で終わった。`}
 else if(E.length>1){h=['戦争','終わる'];s=all('講和')?`${F}など${kan(E.length)}か国と講和`:`${F}など${kan(E.length)}か国との戦い`;x=`${lead}${ym(r.e)}、すべての国との戦いが終わり、幕を閉じた。`}
 else if(w==='講和'){h=[F+'と','講和'];s=r.xs>0?`${N}、有利な条件で合意`:r.xs<0?`${N}、譲歩を受け入れ`:'両国、戦いを終える';x=`${N}と${F}は${ym(r.e)}、講和に合意した。${len}は終わり、占領した地域はそのまま領土となる。${(r.x||[]).map(l=>l.replace(/[\d,]+/g,n=>kan(+n.replace(/,/g,'')))+'。').join('')}`}
 else if(w==='滅亡'){h=[F+'が','滅亡'];s=d?`${kan(d)}か月の戦争に幕`:'戦争に幕';x=`${F}は${ym(r.e)}、すべての領土を失って滅亡した。${len}は終わった。`}
 else if(w.endsWith('に降伏')){h=[F+'が','降伏'];s=won?`${N}、勝利`:`${w.slice(0,-3)}の手に`;x=`${F}は${ym(r.e)}、${w}した。${len}は終わった。${((r.dv||{})[foe]||[]).length>1?`${F}の領土は、戦いへの貢献に応じて、${names(r.dv[foe].map(z=>nm(z[0])))}${r.dv[foe].length>3?`${kan(r.dv[foe].length)}か国`:''}のあいだで分けられた。`:''}${(r.kp||{})[foe]?`残った${kan(r.kp[foe])}地域は${F}に戻り、国は続く。`:''}`}
 else{h=[F+'、',w];s='戦争に幕';x=`${F}は${ym(r.e)}、${w}なった。${len}は終わった。`;if(/に(併合|統合)$/.test(w))x=`${F}は${ym(r.e)}、${w}された。${len}は終わった。`}
 const H=history(r,E,p),B0=(r.b||[]).filter(b=>p==='lost'?!b.w:b.w).slice(-1)[0],K=r.k,toll=K&&K.me[0]+K.en[0]?`戦死者は${N}軍が${kanm(K.me[0])}人、敵軍が${kanm(K.en[0])}人にのぼった。`:'';
 return{k:'号外',no:r.no,b:h.join(''),h,s,x:x+toll+(lost?'':pick(won?['街には国旗が並び、兵士の帰りを待つ家族が集まった。','前線の兵士たちは、旗を掲げて喜びを分かち合った。']:['前線では銃声がやみ、兵士たちが帰り支度を始めている。','街には、ほっとした表情の人々が戻ってきた。'],r.e)),p,foe,ph:B0?{i:B0.i,sea:B0.s}:{},c:{won:`喜ぶ${N}軍の兵士`,calm:'銃声のやんだ前線',lost:'敵の旗が立った戦場'}[p],map:warMap(E,H.mk,r.z),...H}}
function history(r,E,p){const n=me(),N=nm(n),B=r.b||[],got=Object.keys(r.z||{}).filter(i=>r.z[i]===1),gone=Object.keys(r.z||{}).filter(i=>r.z[i]===-1),top=B.slice().sort((a,b)=>b.m-a.m)[0];
 const act=b=>b.o?`を${nm(b.o)}のために奪い返す`:b.k?b.a?'を占領':'を奪われる':b.w?b.a?'で勝利':'を守りぬく':b.a?'への攻撃は失敗':'で敗れる',kept=b=>b.k&&(r.z||{})[b.i]===(b.a?1:-1),by=B.slice().sort((a,b)=>b.m-a.m),last=b=>!B.slice(B.indexOf(b)+1).some(q=>q.i===b.i&&q.k),key=new Set([B[0],...by.slice(0,2),...by.filter(b=>kept(b)&&last(b)).slice(0,4)].filter(Boolean)),mk=[...new Set(B.filter(b=>key.has(b)).map(b=>b.i))],T=[[r.t,'開戦'],...B.filter(b=>key.has(b)).map(b=>[b.t,M[b.i].n+act(b),mk.indexOf(b.i)+1]),[r.e,p==='lost'?'敗戦':'終戦']];
 const G=Object.entries(r.g||{}).map(([id,g])=>({id:+id,...g})),hero=G.filter(g=>g.w>0&&WU.gens(n).some(q=>q.id===g.id)).sort((a,b)=>b.w-a.w)[0]||null,dead=G.filter(g=>g.d);
 const t=r.e+E[0].charCodeAt(0),K=r.k;
 return{mk,mc:(top?'番号は「戦争の歩み」の戦いの場所':'濃い部分が自国')+(got.length?'、点の部分は得た土地':''),L:[{k:'time',h:'戦争の歩み',L:T.map(([a,b,c])=>[ymd(a),b,c])},{k:'map'},{k:'art',top:1,h:['検証','この戦争'],x:D_().review(r,E,p)},...(top?[{k:'photo',ph:{p:'war',n,foe:top.e||E[0],i:top.i,sea:top.s,atk:top.a},c:`激戦となった${M[top.i].n}(${ymd(top.t)})`},{k:'art',h:[M[top.i].n+'の','激戦'],x:D_().battle(top,t)}]:[]),B.length>1&&(r.y||[]).length>2&&{k:'line',h:'戦線の動き',Y:[[r.t,0],...r.y,[r.e,r.y[r.y.length-1][1]]],c:'戦いで得た地域から、失った地域を引いた数'},hero&&talk(hero,p==='lost'?'敗戦の弁':`この戦争で${hero.w}勝`,pick(TALK[p],t)),r.wy&&r.wy.hi>=20&&{k:'art',h:['疲れた','国民'],x:`戦争のあいだに、国民の疲れは${r.wy.hi>=80?'限界に近づいた':r.wy.hi>=60?'深刻になった':r.wy.hi>=40?'広く深まった':'少しずつ積もっていった'}。${r.wy.d>=r.wy.l&&r.wy.d>=3?'最も重かったのは、帰らない人の多さである。':r.wy.l>=3?'最も重かったのは、終わりの見えない月日の長さである。':''}${WU.enemies(n).length?'ほかの戦争はまだ続いており、立て直しに入れるのは先になる。':p==='lost'?'':'国民は、これから復興に向かう。'}`},(r.x||[]).length&&{k:'terms',h:'講和の条件',L:r.x},dead.length&&{k:'note',h:'悼む',x:`${dead.map(g=>WU.gname(g)+'将軍').join('、')}がこの戦争で命を落とした。部下からは惜しむ声が絶えない。`},{k:'more'},p!=='lost'&&voices('end',E,t),...WU.news.chorus(p,r,r.vn||r.no||t,{E,at:[...new Set([...B.map(b=>b.i),...Object.keys(r.z||{}).map(Number)])],dead:K?K.me[0]:0}),D_().edit(p,{k:r.no||t,d:K?K.me[0]:0,costly:K&&K.me[0]>K.en[0]&&K.me[0]>=1e4,got:got.length}),p!=='lost'&&column('end',t),{k:'ads',L:ads(r.no||t)}].filter(Boolean)}}
/* ---- 世界大戦の号外 ---- */
// q:S.nw の ww が付いた1件。1なら始まり、2なら終わり。自国が中立でも出る
const ordk=n=>`第${kan(n)}次`;
const camps=q=>{const[x,y]=q.a.n===WU.SIDES[0]?[q.a,q.b]:[q.b,q.a];return x.b&&x.n===WU.SIDES[0]?`宣戦した${x.b}の側は枢軸国、宣戦された${y.b}の側は同盟国と呼ばれ${q.ww===2?'た':'る'}。`:''};
// 参加国の一覧。国力の大きい順
const roll=(L,end)=>({k:'roll',h:end?'大戦を戦った国々':'大戦の参加国',L:L.map(([x,l])=>[x,l.slice().sort((a,b)=>S().N[b].v-S().N[a].v)])});
function world(q){const s=S(),n=me(),N=nm(n),end=q.ww===2,all=[...q.a.L,...q.b.L],live=c=>s.N[c]&&s.N[c].al,mine=q.a.L.includes(n)?q.a:q.b.L.includes(n)?q.b:null,foe=mine===q.a?q.b:q.a,men=L=>sum(L.filter(live),WU.men),list=X=>`${names(X.L.slice().sort((a,b)=>s.N[b].v-s.N[a].v).map(nm))}${kan(X.L.length)}か国`,gone=all.filter(c=>!live(c)),d=q.t-q.t0,free=WU.alive().filter(c=>!all.includes(c)),[big,sml]=men(q.a.L)>=men(q.b.L)?[q.a,q.b]:[q.b,q.a],W=ordk(q.n)+'世界大戦';
 const x=end?`${W}は${ym(q.t)}、終わった。${d?`${kan(d)}か月にわたり、`:''}${kan(all.length)}か国が戦った。世界大戦になってからの世界の戦死者は${kanm(Math.max(0,q.dd))}人にのぼる。${gone.length?`${names(gone.map(nm))}${gone.length>3?`${kan(gone.length)}か国`:''}が独立を失った。`:'地図から消えた国はなかった。'}`
  :`${q.a.b||q.a.n}と${q.b.b||q.b.n}の大戦は${ym(q.t)}、${kan(all.length)}か国を巻き込む${W}となった。いま存在する国の${kan(Math.round(all.filter(live).length/WU.alive().length*100))}パーセントが戦っている。中立を守る国は、もう少ない。`;
 const own=end?mine?`${N}は${mine.n}の側で大戦を戦った。${WU.enemies(n).length?'だが、わが国の戦争はまだ終わっていない。':'兵士たちの帰りを待つ家族が、駅や港に集まりはじめている。'}`:`${N}は最後まで大戦に加わらなかった。戦火を避けた国として、国々の立て直しにどう力を貸すかが問われる。`
  :mine?`${N}は${mine.n}の側で戦っている。相手は${foe.n}の側の${kan(foe.L.length)}か国。敵も味方もこれから増える恐れがあり、一つの前線だけを見ていては戦えない。`:`${N}はまだ、どちらの側にも加わっていない。両方の陣営から誘いが来ることも考えられる。中立を守るにも、国境の備えは欠かせない。`;
 const lead={k:'photo',ph:{p:end?'calm':'war',n:q.a.h,foe:q.b.h,i:-1},c:end?'砲声のやんだ前線':`戦う${nm(q.a.h)}軍と${nm(q.b.h)}軍`};
 return{k:'世界大戦号外',no:q.no,b:end?'世界大戦終わる':'世界大戦始まる',h:[ordk(q.n),end?'終わる':'世界大戦'],h2:end?[W,'終わる']:undefined,s:end?`${kan(d)}か月の戦いに幕`:`${kan(all.length)}か国が参戦`,x,p:null,
  map:{b:[-172,-92,192,62],mk:[],ink:i=>{const o=s.R[i].o;return q.a.L.includes(o)?'#1c1b18':q.b.L.includes(o)?'hatch':'#fbfaf5'},lab:[]},mc:`黒が${q.a.n}の側、斜線が${q.b.n}の側、白は中立の国`,mw:1,
  L:[{k:'map'},{k:'art',top:1,h:['二つの','陣営'],x:`${camps(q)}${q.a.n}の側には${list(q.a)}、${q.b.n}の側には${list(q.b)}が${end?'ついた':'つく'}。${end?'いま残る兵力':'兵力'}は${big.n}の側が${kanm(men(big.L))}人、${sml.n}の側が${kanm(men(sml.L))}人。${end?'':men(big.L)>men(sml.L)*1.5?`数では${big.n}の側が大きく上回るが、新しく加わる国しだいで流れは変わる。`:'力の差は小さく、長い戦いになるとの見方が強い。'}${!end&&q.M?`${q.a.n}の側は${q.M[0].map(nm).join('、')}、${q.b.n}の側は${q.M[1].map(nm).join('、')}が戦いの柱となる。どちらかの主要国がすべて降伏するか、戦線が止まるまで、講和の道は開けそうにない。`:''}`},roll([[q.a.n,q.a.L],[q.b.n,q.b.L]],end),...D_().form(q.f,end),lead,{k:'art',h:[N+'の','立場'],x:own},{k:'note',h:end?'これから':'中立の国々',x:end?'講和で武器は置かれたが、大きくふくらんだ陣営には、すでに分け前をめぐる不満がくすぶる。次の争いの種を残さないことが、勝った側にも負けた側にも求められる。':`いまも中立を守る国は${kan(free.length)}か国。どちらの側につくかで、大戦の行方は大きく変わる。`},voices(end?'end':'open',all,q.t),...WU.news.chorus(end?'wwend':'ww',q,q.no,mine?{E:foe.L.filter(live).length?foe.L.filter(live):[foe.h]}:{base:[q.a.h,q.b.h]}),column(end?'end':'open',q.t+q.no),{k:'ads',L:ads(q.no+q.t)}].filter(Boolean)}}
/* ---- 大戦の特報 ---- */
// 自国の新しい敵 E が、大戦の相手の側の国なら、その大戦の形勢
const bigNow=E=>{const f=WU.formTop(),i=f?f.L.findIndex(l=>l.includes(me())):-1;return i>=0&&E.some(e=>f.L[1-i].includes(e))?f:null};
// q:S.nw の bf が付いた1件。大戦が続くあいだ、毎年7月に形勢を伝える。自国が中立でも出る
function bulletin(q){const s=S(),n=me(),N=nm(n),f=q.bf,all=f.L.flat(),mine=f.L.findIndex(l=>l.includes(n)),d=q.t-f.t0,[a,b]=f.n,rest=WU.alive().filter(c=>!all.includes(c)),out=f.L.map(l=>l.filter(c=>s.N[c].al)),E=mine<0?[]:out[1-mine];
 return{k:'大戦特報',no:q.no,b:f.x?'世界大戦の形勢':'大戦の形勢',h:D_().balHead(f),s:f.lv===3?'勝敗は見えたか':f.lv===2?'差が開く戦場':f.lv?'わずかに傾く天秤':'決め手を欠く両陣営',p:null,
  x:`${ym(q.t)}、${WU.warName(f)}は${d?`開戦から${kan(d)}か月を迎えた`:'なお続いている'}。${f.lv?`本紙が両陣営の力を比べたところ、${WU.formX(f)}とわかった。`:'本紙が両陣営の力を比べたところ、差はほとんどなかった。'}戦っているのは合わせて${kan(all.length)}か国。`,
  map:{b:[-172,-92,192,62],mk:[],ink:i=>{const o=s.R[i].o;return f.L[0].includes(o)?'#1c1b18':f.L[1].includes(o)?'hatch':'#fbfaf5'},lab:[]},mc:`黒が${a}の側、斜線が${b}の側、白は中立の国`,mw:1,
  L:[...D_().form(f),{k:'map'},roll([[a,f.L[0]],[b,f.L[1]]]),{k:'photo',ph:{p:'war',n:f.h[0],foe:f.h[1],i:-1},c:`戦う${nm(f.h[0])}軍と${nm(f.h[1])}軍`},{k:'note',h:'中立の国々',x:rest.length?`いまも中立を守る国は${kan(rest.length)}か国。どちらの側につくかで、形勢は変わりうる。`:'中立を守る国は、もうない。'},voices('open',all,q.t),...WU.news.chorus('ww',q,q.no,E.length?{E}:{base:f.h}),column('open',q.t+q.no),{k:'ads',L:ads(q.no+q.t)}].filter(Boolean)}}
/* ---- 年始の特別号 ---- */
// q:S.nw の y が付いた1件
const HEAD=[[/が統合し、「(.+?)」が誕生した$/,a=>[a,'誕生']],[/^(.+?)が(.+?)に自主的に併合された$/,(a,b)=>[a+'、',b+'へ']],[/^(.+?)が.+から独立し、国として復活した$/,a=>[a+'が','復活']],[/、(第.+?)世界大戦が始まった$/,a=>[a,'世界大戦']],[/^(第.+?)世界大戦が終わった$/,a=>[a+'世界大戦','終わる']],[/が(.+?)の側で大戦に参戦した(?:。決め手は.+)?$/,a=>[a+'に','味方が加わる']],[/大戦に突入した$/,()=>['陣営どうしの','大戦始まる']],[/の大戦が終わった$/,()=>['大戦','終わる']],[/^(.+?)が分裂し、/,a=>[a+'が','分裂']],[/を盟主とする(.+?)を結成した$/,a=>[a+'が','発足']],[/^.+が(.+?)を解散した$/,a=>[a+'が','解散']],[/^(.+?)は、?.*解散した$/,a=>[a+'が','解散']],[/^(.+?)が.*?([^、がれ]+?)を脱退した$/,(a,b)=>[a+'、',b+'を脱退']],[/^(.+?)が滅亡した$/,(a)=>[a+'が','滅亡']],[/^(.+?)が(.+?)に降伏した$/,(a,b)=>[a+'、',b+'に降伏']],[/^(.+?)が(.+?)を併合した$/,(a,b)=>[a+'が',b+'を併合']],[/^(.+?)が首都を.+から(.+?)へ移した$/,(a,b)=>[a+'が','首都を移す']],[/^(.+?)の首都.+$/,a=>[a+'の','首都陥落']],[/^(.+?)が(.+?)の属国になった$/,(a,b)=>[a+'、',b+'の属国に']],[/^包囲網が(.+?)に宣戦布告した$/,a=>['包囲網、',a+'と開戦']],[/^(.+?)が(.+?)に宣戦布告した$/,(a,b)=>[a+'、',b+'に宣戦']],[/^(.+?)と(.+?)が講和した/,(a,b)=>[a+'と',b+'が講和']],[/^(.+?)と(.+?)が同盟を結んだ$/,(a,b)=>[a+'と',b+'が同盟']]];
const headOf=x=>{for(const[r,f]of HEAD){const m=x.match(r);if(m)return f(...m.slice(1))}return['世界','動く']};
// 人口の記事。g:engine.js の demoNews が選んだ材料
function demoArt(g){if(!g)return null;const N=nm(g.n),A=(WU.AGEL||[])[g.l]||{},m=kanm;const T={
 age:()=>[['徴兵の年齢','広がる'],`${N}政府は、兵を集める年齢を${kan(A.lo)}歳から${kan(A.hi)}歳までとした。工場や商店では働き手が抜け、家族を送り出す家も増えている。年齢の高い兵が増えれば、戦う力も落ちるとみられる。`],
 few:()=>[['若者が','足りない'],`${N}で、これから徴兵できる人が残り少なくなった。いまの制度で集められるのは、あと${m(g.c)}人。上限の${kan(g.q)}パーセントにすぎない。次の世代が育つには長い年月がかかる。`],
 lost:()=>[['失われた','世代'],`${N}では、十八歳から四十歳の男性のうち${kan(g.p)}パーセントが戦争で命を落とした。戦死者は合わせて${m(g.c)}人。この世代の空白は、戦争が終わっても年を追うごとに上の年齢へ移っていき、すぐには埋まらない。`],
 fewer:()=>[['産声が','減った'],`この一年に${N}で生まれた子どもは${m(g.c)}人。人口に対する割合は、前の年より${kan(g.p)}パーセント低い。${g.w?'長引く戦争で、結婚や出産を先に延ばす人が増えているという。':'親になる世代そのものが減っている。'}`],
 baby:()=>[['産声','ふたたび'],`この一年に${N}で生まれた子どもは${m(g.c)}人。人口に対する割合は、前の年より${kan(g.p)}パーセント高い。産院はにぎわいを取り戻している。ただし、この子たちが大人になるのは十八年後のことだ。`],
 post:()=>[['戦後生まれが','十八歳に'],`戦争で減った出生が${N}で戻りはじめたのは${kan(g.y)}年。そのころに生まれた子どもたちが、兵となる年齢を迎えた。いま十八歳の男性は${m(g.c)}人。戦争を知らない世代が、国の将来を担いはじめる。`],
 pol:()=>[['人口減に','政府が手'],`亡くなる人が生まれる子どもを年に${m(g.c)}人上回るなか、${N}政府は${['出生奨励','子育て支援','出生奨励と子育て支援'][g.w]}を続けている。国の支出は増えるが、効き目が働き手や兵の数に表れるのは、早くても十八年後になる。`],
 old:()=>[['高齢化','さらに'],`${N}で六十五歳以上の人の割合が${kan(g.p)}パーセントを超えた。働く世代の負担は重くなり、兵に向く若者も減っていく。子育てへの支えと、年を重ねても働ける場づくりが課題となる。`],
 work:()=>[['働き手が','足りない'],`${N}の働き手は、本来いるはずの人数の${kan(g.p)}パーセントまで減った。多くの人が兵となり、また戦場から帰らなかったためだ。畑も工場も、残った人たちが支えている。`],
 abroad:()=>[[N+'の','若者たち'],`${N}では、十八歳から四十歳の男性のおよそ${kan(g.p)}パーセントが戦死したとみられる。どの村にも帰らぬ人がいる。戦争が終わったあとも、働き手と子どもの少ない時代が長く続きそうだ。`],
 world:()=>[['世界の','人口'],`世界の人口は${m(g.c)}人となった。最も多いのは${N}${g.m?`、次いで${nm(g.m)}`:''}。${g.d===null?'':`わが国では、この一年に亡くなった人${g.d<0?'が、生まれた子どもより':'より、生まれた子どもが'}${m(Math.abs(g.d))}人多かった。`}`]}[g.k];if(!T)return null;const[h,x]=T();return{k:'art',h,x}}
// 戦争疲労度の記事。g:engine.js の wearNews が選んだ材料。h:攻めこまれて戦っているか
const WHEAD=[['長引く戦争','暮らしに影'],['戦死者増え','厭戦の声'],['国内経済に','深刻な打撃'],['終戦を','求める声'],['総力戦の','限界']];
function wearArt(g){if(!g)return null;const N=nm(g.n),d=g.c?`この間の戦死者は${kanm(g.c)}人。`:'',m=g.m?`戦争が始まって${kan(g.m)}か月。`:'',i=g.i?`国の収入は、疲れのない時より${kan(g.i)}パーセント少ない。`:'';
 const T={0:()=>`${m}${N}では、品物が減り、値上がりが続いている。${d}${g.h?'それでも「国を守るためなら」と話す人は多い。':'早い決着を望む声が、少しずつ聞かれるようになった。'}`,
  1:()=>`${m}${d}${g.h?'侵略に立ち向かう気持ちは変わらないが、戦いの長さが人々に重くのしかかっている。':'なぜ戦い続けるのかと問う集まりが、各地で開かれている。'}${i}`,
  2:()=>`${m}${i}働き手も資材も戦場に送られ、閉まったままの店が増えた。${d}政府は、戦いを続ける理由と終わらせ方の両方を問われている。`,
  3:()=>`${m}${d}各地の広場に、終戦を求める人々が集まっている。${g.h?'国を守る決意と、もう終わらせたいという願いが、同じ町に並んでいる。':'兵の集まりは悪くなり、前線の勢いも落ちている。'}${i}`,
  4:()=>`${m}国の力は使い果たされようとしている。${d}${i}軍の中からも、攻撃を続けるのは難しいとの声が出ている。講和への道を探る時が来ている。`,
  end:()=>`長い戦争が終わり、${N}の人々は町の立て直しを始めた。疲れはすぐには消えないが、平和が続けば、暮らしは少しずつ戻っていく。`,
  back:()=>`${N}の町に、戦争前のにぎわいが戻ってきた。閉じていた店が開き、工場の煙突からは煙が上がる。戦争の傷跡は、ようやく薄れつつある。`,
  abroad:()=>`長い戦争を続ける${N}で、国民の疲れが限界に近づいている。終戦を求める声が高まり、政府が講和に動くとの見方も出ている。`}[g.k];
 return T?{k:'art',h:g.k==='end'?['戦争終わり','復興へ']:g.k==='back'?['傷跡から','立ち直る']:g.k==='abroad'?[N+'に','終戦の声']:WHEAD[g.k],x:T()}:null}
function yearly(q){const s=S(),n=me(),N=nm(n),p=q.p,A=WU.alive(),Y=2027+Math.floor((q.t-1)/12),ev=q.ev,dead=Math.max(0,s.dd-p.dd),W=WU.wars(),busy=new Set(W.flatMap(w=>[...w.A,...w.B])),v=c=>Math.round(s.N[c].v),L=A.slice().sort((a,b)=>s.N[b].v-s.N[a].v),rank=L.indexOf(n)+1,pr=Object.keys(p.v).sort((a,b)=>p.v[b]-p.v[a]),regs=c=>WU.regs(c).length;
 const big=ev[0],h=big?headOf(big.x):['争いのない','一年'],ten=s.ten,mood=ten>=70?'世界の緊張はかつてなく高い':ten>=40?'世界の緊張は高まっている':ten>=20?'世界にはなお不安が残る':'世界はおおむね穏やかだ';
 const x=big?`${kan(Y)}年の世界では${p.w?`${kan(p.w)}件の宣戦布告があり、`:''}${p.f?`${kan(p.f)}か国が地図から消えた。`:'なくなった国はなかった。'}${dead?`戦死者は${kanm(dead)}人にのぼる。`:'戦死者は出なかった。'}${W.length?`${kan(W.length)}つの戦争が続いたまま年が明けた。`:'すべての戦争が終わり、静かに年が明けた。'}`
  :`${kan(Y)}年の世界では、大きな出来事は記録されなかった。${kan(A.length)}の国と地域が、${W.length?`${kan(W.length)}つの戦争を抱えながら`:'争いのないまま'}新しい年を迎えた。${mood}。`;
 const dr=c=>regs(c)-(p.r[c]??regs(c)),mv=A.filter(c=>c in p.r).sort((a,b)=>dr(b)-dr(a)),up=mv.filter(c=>dr(c)>0).slice(0,3),dn=mv.slice().reverse().filter(c=>dr(c)<0).slice(0,3);
 const move=up.length||dn.length?(up.length?`この一年で最も領土を広げたのは${nm(up[0])}。新たに${kan(dr(up[0]))}地域を加え、${kan(regs(up[0]))}地域を治める。${up.length>1?`${up.slice(1).map(nm).join('、')}も領土を広げた。`:''}`:'')+(dn.length?`一方、${nm(dn[0])}は${kan(-dr(dn[0]))}地域を失った。${dn.length>1?`${dn.slice(1).map(nm).join('、')}も領土を減らした。`:''}`:''):'この一年、世界の国境は一本も動かなかった。各国は国づくりに力を注いだ。';
 const dv=v(n)-Math.round(p.v[n]??v(n)),r0=pr.indexOf(n)+1,own=`${N}の経済力は${kan(v(n))}。${dv>0?`一年で${kan(dv)}伸び、`:dv<0?`一年で${kan(-dv)}減り、`:'一年前と変わらず、'}世界で${kan(rank)}番目${r0&&r0!==rank?`(前の年は${kan(r0)}番目)`:''}につける。治める地域は${kan(regs(n))}。${WU.enemies(n).length?`${nm(WU.enemies(n)[0])}${WU.enemies(n).length>1?'など':''}との戦争は、年をまたいで続いている。`:'戦火を交えることなく、新しい年を迎えた。'}`;
 const inf=c=>WU.infl(c),lim=WU.coalLim(),lead=A.filter(c=>!s.N[c].vs).sort((a,b)=>inf(b)-inf(a))[0],co=s.co&&s.co.st?`${nm(s.co.h)}に対する包囲網の動きから目が離せない。`:inf(lead)>lim*.6?`${nm(lead)}の力が大きくなりすぎれば、各国が包囲網を結ぶ恐れがある。`:`いまのところ、世界をおびやかすほど大きな国はない。`,big2=W[0],next=co+(big2?`${nm(big2.A[0])}と${nm(big2.B[0])}の戦争の行方も、世界の今後を左右しそうだ。`:'平和がいつまで続くかが、一番の見どころとなる。');
 const t=q.t/12+n.charCodeAt(0),side=big2&&{n:big2.A[0],foe:big2.B[0]};
 return{k:'年始特別号',no:q.no,b:h.join(''),h:['世界','この一年'],s:big?`${kan(Y)}年を振り返る`:'平和のうちに年明け',x,p:null,
  map:{b:[-172,-92,192,62],mk:[],ink:i=>{const o=s.R[i].o;return o===n?'#1c1b18':busy.has(o)?'hatch':'#fbfaf5'},lab:[]},mc:`${ymd(q.t)}の世界。黒が${N}${busy.size?'、斜線が戦争中の国':''}`,mw:1,
  L:[{k:'map'},...D_().form(q.f),big&&{k:'art',h:D_().focus(big,p)[0],x:D_().focus(big,p)[1]},side&&{k:'photo',ph:{p:'war',...side,i:-1},c:`続く${nm(side.n)}と${nm(side.foe)}の戦争`},ev.length&&{k:'time',h:ev.length>4?`${Y}年 世界の${kan(ev.length)}大ニュース`:`${Y}年 世界のニュース`,n:1,L:ev.map(l=>[`${l.t%12+1}月`,l.x,l.d===undefined?'':l.d?`開戦から${l.d}か月。${/滅亡/.test(l.x)&&l.w[1]!==l.w[0]&&s.N[l.w[1]]?`${nm(l.w[1])}が攻め落とした`:'抵抗を終えた'}`:'開戦したその月のうちに決着'])},W.length&&{k:'wars',L:D_().wars(q.t)},{k:'art',h:['動く','国境'],x:move+`いま独立を保つのは${kan(A.length)}の国と地域。${mood}。`},D_().blocs(),{k:'rank',h:'国力番付',L:L.slice(0,10).concat(rank>10?[n]:[]).map(c=>{const o=pr.indexOf(c)+1,k=L.indexOf(c)+1;return[k,c,v(c),regs(c),o?o-k:0]})},{k:'art',h:[N+'の','一年'],x:own},s.hist.length>6&&{k:'line',h:N+'の経済力',Y:s.hist.slice(0,q.t+1).map((y,i)=>[i,Math.round(y[0])]).slice(-37),c:q.t>36?'この三年の移り変わり':'指揮を始めてからの移り変わり'},WU.pv&&WU.pv.yearBox(q.t-12,q.t),demoArt(q.pn),wearArt(q.wn),{k:'note',h:'今年の注目',x:next.replace(/一番の見どころ/,'今年の見どころ')},...WU.news.chorus(WU.enemies(n).length?'warry':'calmy',q,q.t/12,{E:WU.enemies(n)}),D_().edit(WU.enemies(n).length?'warry':'calmy',{k:q.t/12,al:A.some(c=>c!==n&&WU.friend(c,n))}),column('year',q.t/12),{k:'ads',L:ads(q.no||q.t)}].filter(Boolean)}}
/* ---- 国の統合の号外 ---- */
// q:S.nw の mg が付いた1件。1=コンピューターの国どうしの統合 2=自国への自主併合。数字は、その月の実際の値を nations.js が写しておいたもの。国の名前も当時のまま
function merged(q){const s=S(),n=me(),N=nm(n),j=q.mg===2,a=q.a,R=new Set(WU.regs(a)),W=q.was,k=W.slice(j?0:1),c=W.length,old=j?k:W,foe=q.war;
 return{k:'号外',no:q.no,b:j?'自主併合':'国家統合',h:j?[c>1?'国々が':k[0]+'が','加わる']:['新しい','大国誕生'],s:j?`${names(k)}、${q.hn}へ`:`「${q.n}」が発足`,p:null,
  x:j?`${ym(q.t)}、${names(old)}${c>3?`の${kan(c)}か国`:''}は、自らの意思で${q.hn}の一員となった。戦いのないまま国境が消え、人々と軍は${q.hn}に受けつがれた。`:`${ym(q.t)}、${names(old)}${c>3?`の${kan(c)}か国`:'の政府'}は国を一つにまとめ、「${q.n}」の発足を宣言した。力を合わせ、世界の国力の${kan(q.hs)}%を占める${q.hn}に向き合う構えだ。`,
  map:{b:[-172,-92,192,62],mk:[],ink:i=>R.has(i)?'#1c1b18':s.R[i].o===n&&a!==n?'hatch':'#fbfaf5',lab:[]},mc:`黒が${q.n}${a!==n?`、斜線が${N}`:''}`,mw:1,
  L:[{k:'map'},{k:'time',h:`${q.n}の姿`,L:[['順位',`国力は世界${q.rk}位`,`世界全体の${q.sh}%`],['人口',`${WU.man(q.pop)}人`,''],['兵力',`${WU.man(q.men)}人`,`将軍${q.gen}人`],['領土',`${q.land}地域`,'']]},{k:'art',h:j?['銃声の','ない統合']:['なぜ','一つに'],x:j?`${q.hn}の力は、世界の中で大きく抜け出ている。独立を保つより、その中で暮らしを守る道を選ぶ国が出てきた。役所の看板は掛けかえられ、兵士はこれまでと同じ場所で任務を続ける。`:`${names(k)}は、国境と通貨の壁をなくし、軍を一つの指揮のもとに置く。背景には、${q.hn}の国力が突出したことへの警戒がある。単独では向き合えないと見た国々が、まとまる道を選んだ。${foe?`${N}との戦争は、新しい国が引きつぐ。`:`${N}との関係は、これから決まっていく。`}`},{k:'note',h:j?'加わった国':'参加した国',x:`${old.join('、')}。`},voices('open',[a],q.t),...WU.news.chorus(WU.enemies(n).length?'warry':'calmy',q,q.no,{E:WU.enemies(n)}),column('year',q.t+q.no),{k:'ads',L:ads(q.no+q.t)}].filter(Boolean)}}
/* ---- 世界統一の特別号 ---- */
// q:S.nw の uni が付いた1件。世界統一を果たした月に一度だけ出る
function united(q){const s=S(),n=me(),N=nm(n),R=WU.regs(n),vas=WU.alive().filter(c=>c!==n),g=WU.gens(n).slice().sort((a,b)=>b.w-a.w||b.lv-a.lv)[0],H=s.hist||[],r0=H[0]?H[0][1]:R.length,wars=s.vc||0,dead=s.N[n].kd||0,nat=new Set(R.map(i=>WU.hm(i))).size,lost=(s.gd||[]).length;
 return{k:'世界統一特別号',no:q.no,b:'世界統一',h:['世界','一つに'],s:`${N}、統一を果たす`,p:'won',foe:WU.hm(R.find(i=>WU.hm(i)!==n)??R[0]),c:`各地に集まった${N}の兵士`,
  x:`${ym(q.t)}、${N}は世界の統一を果たした。${q.t?`指揮が始まってから${kan(q.t)}か月。`:''}${vas.length?`${kan(vas.length)}の国が属国として残るが、`:''}争う相手は、もうどこにもいない。`,
  map:{b:[-172,-92,192,62],mk:[],ink:i=>s.R[i].o===n?'#1c1b18':'dots',lab:[]},mc:`黒が${N}${vas.length?'、点が属国':''}`,mw:1,
  L:[{k:'map'},{k:'art',h:['ここまでの','道のり'],x:`はじめに治めていたのは${kan(r0)}地域。それがいま、${kan(R.length)}地域となった。もとは${kan(nat)}の国と地域に分かれていた土地である。${wars?`この間に終えた戦争は${kan(wars)}。`:''}${dead>=1?`${N}軍の戦死者は${kanm(dead)}人にのぼる。`:''}${lost?`${kan(lost)}人の将軍も、この日を見ることなく世を去った。`:''}`},H.length>6&&{k:'line',h:'治める地域の数',Y:H.map((y,i)=>[i,y[1]]).filter((y,i,a)=>a.length<120||i%Math.ceil(a.length/100)===0||i===a.length-1),c:'指揮を始めてからの移り変わり'},g&&talk(g,'将軍に聞く','長い道のりだった。勝った日のことより、帰らなかった部下の名を覚えていたい。'),{k:'note',h:'これから',x:'国境のない地図には、まだ何も書かれていない。言葉も暮らしも違う人々が、一つの政府のもとでどう生きるのか。答えは、今日から始まる毎日の中にある。'},...WU.news.chorus('uni',q,q.no||q.t),{k:'col',h:motif()+'抄',x:'本紙は長く、国境の動きを伝えてきた。明日からは、線の消えた地図の上で起きることを伝えていく。最初の記事は、どこかの町の朝の話になるだろう。'},{k:'ads',L:ads(q.no||q.t)}].filter(Boolean)}}

WU.news={NAME,open,close,kan,kanm};
})(globalThis);
