// 将軍のパッシブスキル。150種類の定義・抽選・習得・修行・効果の集計・コンピューターの国の判断。画面には依存しない
// 国が取るスキル(data.js の SK)、将軍の特性(TRAIT)、必殺技とは別のしくみ。戦いの計算には engine.js の sim から eff() で1か所だけつながる
(function(G){'use strict';const WU=G.WU,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* ---- 調整する数値は、すべてここ ---- */
const CFG={
 max:3, // 1人が持てる数
 rate:{N:.5,R:.3,SR:.14,SSR:.05,UR:.01}, // レア度ごとの排出確率。戦いと修行で共通
 // 戦いでの習得確率。いまの戦いには引き分けがないので draw は使われない。gap:敵の戦力が自軍の何倍以上なら足すか(高い方だけ) duel:敵将がいる hold:守りきった top:上限
 win:{win:.1,lose:.05,draw:.05,gap:[[2,.1],[1.5,.05]],duel:.02,hold:.03,top:.25},
 months:6, // 修行の月数
 // 修行の費用=base×(国力÷ref)^pow。ref と base は、ゲーム開始時の中ほどの国の国力と、その国の収入の約3か月分
 // lo・hi:費用が、国の1か月の基本の収入の何倍から何倍までに収まるか。軍だけが大きい貧しい国でも払え、豊かな国でも負担になる min・max:費用そのものの下限と上限
 fee:{base:430,ref:23000,pow:.7,lo:1,hi:8,min:60,max:60000},
 // 効果の合計の上限
 cap:{power:.7,loss:.4,exp:1,sea:.8,tacLose:.7,rough:.6,siege:.6,wall:.6,first:.08,chase:.4,take:.15,keep:.2,wound:.2,safe:.6,slip:.8,snare:.15,heal:2,care:.15,scout:.15,dash:.5,spCool:2,spLuck:.15,spGuard:.5,streak:.5,jam:.5},
 spMin:4, // 必殺技の待ち月数は、これより短くならない
 // コンピューターの国。save:毎月の黒字のうち修行に積み立てる割合 small:経済力の小さい国ほど、修行より開発を優先して、積み立てと手持ちから出す分を減らす強さ pay:積み立てに足して使える、手持ちの資金の割合 keep:開始したあとに、軍の維持費と政策などの何か月分を手もとに残すか every:判断する間隔(月)
 // peace・war:平時と戦時に、同時に修行できる将軍の割合 full:3つとも埋まっているときに修行するための、手持ちの資金(費用の何倍か) edge:入れ替えるのに、新しいスキルがどれだけ上回ればよいか
 ai:{save:.12,small:.9,pay:.25,keep:2,every:3,peace:.5,war:.34,full:5,edge:1.05}};
const RAR=['N','R','SR','SSR','UR'],RNAME={N:'ノーマル',R:'レア',SR:'スーパーレア',SSR:'ダブルスーパーレア',UR:'ウルトラレア'};
const CAT={atk:'攻撃強化',def:'防御強化',tac:'戦術強化',ter:'地形適応',los:'兵力・損害軽減',sea:'海上侵攻・遠征',und:'劣勢・逆転',cmd:'指揮・共同作戦',exp:'育成・経験値',sp:'必殺技補助',mix:'特殊・複合'};
/* ---- 条件 ---- c は eff() に渡す戦いの状況。値は、効く割合(0〜1)。n:説明に出す言葉 */
const has=k=>c=>k.includes(c.terr)?1:0,CND={
 at:{n:'攻撃時',f:c=>c.at},df:{n:'防衛時',f:c=>!c.at},
 rush:{n:'突撃を選んだ時',f:c=>c.tac==='rush'},fire:{n:'砲撃を選んだ時',f:c=>c.tac==='fire'},ambush:{n:'伏兵を選んだ時',f:c=>c.tac==='ambush'},
 win:{n:'戦術で有利な時',f:c=>c.tac&&c.vs>0},lose:{n:'戦術で不利な時',f:c=>c.tac&&c.vs<0},even:{n:'戦術が互角の時',f:c=>c.tac&&c.vs===0},
 sp:{n:'必殺技を使った時',f:c=>c.sp},wait:{n:'必殺技の再使用を待つ間',f:c=>!c.sp&&c.wait},esp:{n:'敵が必殺技を使った時',f:c=>c.esp},
 p:{n:'平地',f:has('p')},d:{n:'砂漠',f:has('d')},f:{n:'森林',f:has('f')},j:{n:'密林',f:has('j')},m:{n:'山岳',f:has('m')},a:{n:'寒冷地',f:has('a')},c:{n:'都市',f:has('c')},
 pd:{n:'平地か砂漠',f:has('pd')},fj:{n:'森林か密林',f:has('fj')},ma:{n:'山岳か寒冷地',f:has('ma')},wild:{n:'森林・密林・山岳・寒冷地',f:has('fjma')},
 fort:{n:'砦か防衛施設のある地域',f:c=>c.fort||c.def},
 sea:{n:'海上侵攻時',f:c=>c.at?c.sea||0:0},shore:{n:'敵の上陸を防ぐ時',f:c=>c.at?0:c.sea||0},
 few:{n:'敵の兵力が自軍より多い時',f:c=>c.q<1},few15:{n:'敵の兵力が自軍の1.5倍以上の時',f:c=>c.q*1.5<=1},few2:{n:'敵の兵力が自軍の2倍以上の時',f:c=>c.q*2<=1},over15:{n:'自軍の兵力が敵の1.5倍以上の時',f:c=>c.q>=1.5},
 small:{n:'自軍が1万人以下の時',f:c=>c.m<=1e4},mass:{n:'自軍が5万人以上の時',f:c=>c.m>=5e4},
 ally:{n:'他国の部隊と一緒に戦う時',f:c=>c.ally},dirs2:{n:'2地域以上から同時に攻める時',f:c=>c.at&&c.dirs>1},dirs3:{n:'3地域以上から同時に攻める時',f:c=>c.at&&c.dirs>2},aid:{n:'自国の援軍を受けて守る時',f:c=>!c.at&&c.aid},
 duel:{n:'敵将がいる時',f:c=>c.duel},home:{n:'もとからの自国の領土を守る時',f:c=>!c.at&&c.home},cap:{n:'首都をめぐる戦い',f:c=>c.cap},inv:{n:'祖国防衛の効果中に本国を守る時',f:c=>!c.at&&c.inv},ret:{n:'奪われた本国を取り返す時',f:c=>c.at&&c.ret},
 k2:{n:'2連勝以上の時',f:c=>c.k>1},k3:{n:'3連勝以上の時',f:c=>c.k>2},young:{n:'第2段階までの間',f:c=>c.lv<3},top:{n:'第5段階の時',f:c=>c.lv>4},
 fresh:{n:'開戦から6か月以内',f:c=>c.new},wave:{n:'今月すでに地域を奪っている時',f:c=>c.at&&c.wave},rep:{n:'今月続けて攻められた時',f:c=>!c.at&&c.rep},got:{n:'奪って6か月以内の地域を守る時',f:c=>!c.at&&c.nw},tired:{n:'自国の戦争疲労度が40以上の時',f:c=>c.tired},
 lost:{n:'敗れた戦い',f:c=>c.over===0}};
/* ---- 効果 ---- d:説明(値から作る) 条件との間は、戦力・損害・経験値だけ「の」でつなぎ、ほかは「、」でつなぐ u:コンピューターの国が見る、効果1あたりの値打ち */
const pc=v=>+(v*100).toFixed(1)+'%',pt=v=>+(v*100).toFixed(1)+'ポイント',EFF={
 power:{n:'戦力',d:v=>`戦力+${pc(v)}`,u:1},loss:{n:'自軍の損害',d:v=>`自軍の損害−${pc(v)}`,u:.9},
 sea:{n:'海を渡る不利',d:v=>`海を渡って攻めるときの不利(上陸と距離)−${pc(v)}`,u:.05},tacLose:{n:'戦術の不利',d:v=>`戦術で負けたときの不利益−${pc(v)}`,u:.09},
 rough:{n:'地形の不利',d:v=>`敵が守りやすい地形の効果−${pc(v)}`,u:.08},siege:{n:'敵の砦',d:v=>`敵の砦と防衛施設の効果−${pc(v)}`,u:.1},wall:{n:'自国の砦',d:v=>`自国の砦と防衛施設の効果+${pc(v)}`,u:.08},
 first:{n:'先制',d:v=>`戦いの初めに敵の${pc(v)}を倒す`,u:2},chase:{n:'追い打ち',d:v=>`勝つと、残った敵の${pc(v)}をさらに倒す`,u:.2},
 take:{n:'占領',d:v=>`勝ったときに占領できる確率+${pt(v)}`,u:.35},keep:{n:'確保',d:v=>`敗れても、地域を奪われる確率−${pt(v)}`,u:.2},
 wound:{n:'負傷で済む割合',d:v=>`損害のうち、戦死せず負傷で済む割合+${pt(v)}`,u:.2},dash:{n:'続けて動ける部隊',d:v=>`地域を奪った部隊の${pc(v)}が、同じ月に続けて動ける`,u:.15},
 exp:{n:'獲得経験値',d:v=>`獲得経験値+${pc(v)}`,u:.1},safe:{n:'戦死と負傷',d:v=>`将軍が戦死・負傷する確率−${pc(v)}`,u:.12},slip:{n:'捕虜',d:v=>`敗れても、敵に捕らえられる確率−${pc(v)}`,u:.05},snare:{n:'敵将の捕獲',d:v=>`敵将を捕らえる確率+${pt(v)}`,u:.15},
 heal:{n:'傷の回復',d:v=>`将軍の傷が${v}か月早く治る`,u:.02},care:{n:'負傷兵の復帰',d:v=>`いる地域の負傷兵の毎月の復帰+${pt(v)}`,u:.4},scout:{n:'人材発掘',d:v=>`戦いのあとに新しい将軍が見つかる確率+${pt(v)}`,u:.3},
 spCool:{n:'必殺技の待ち',d:v=>`必殺技の待ち時間−${v}か月(最短${CFG.spMin}か月)`,u:.03},spLuck:{n:'必殺技の大成功',d:v=>`必殺技が大成功する確率+${pt(v)}`,u:.4},spGuard:{n:'必殺技への備え',d:v=>`敵の必殺技の威力−${pc(v)}`,u:.12},
 streak:{n:'連勝の勢い',d:v=>`敗れても、連勝の${pc(v)}(切り捨て)が残る`,u:.05},jam:{n:'敵将のかく乱',d:v=>`敵将のパッシブスキルによる戦力上昇−${pc(v)}`,u:.1}};
/* ---- 150種類の定義 ---- 1行に1つ。ID 名前 レア度 効果…  効果は 種類:値@条件+条件(条件を並べると、すべてそろったときだけ) */
const DEF={
atk:`atk_basics 攻撃心得 N power:.03@at
bold_step 果敢な前進 N power:.06@at+over15
opening_shot 先手の一撃 N first:.01@at
spearhead 先鋒の心得 N power:.06@at+fresh
pursuit_drill 追撃の心得 N chase:.1@at
breaching 破砕訓練 N siege:.12@at
fierce_attack 猛攻撃 R power:.07@at chase:.08@at
hit_and_run 機動打撃 R power:.05@at dash:.15@at
wave_attack 波状攻撃 R power:.12@at+wave
siege_captain 攻城指揮官 R siege:.2@at power:.05@at+fort
general_hunter 敵将狩り R power:.12@at+duel
blitz 電撃戦術 SR power:.12@at power:.05@at+rush
breakthrough 突破の名手 SR power:.1@at siege:.2@at
conqueror 制圧の達人 SR power:.09@at take:.08@at
relentless 息つく間もない攻勢 SR power:.08@at power:.08@at+wave dash:.2@at
military_god 軍神 SSR power:.2@at power:.1@df
annihilator 殲滅の名将 SSR power:.15@at chase:.25@at first:.02@at
world_conqueror 世界征服者 UR power:.25@at power:.1@at+sea`,
def:`def_basics 防衛心得 N power:.03@df
dig_in 陣地防御 N wall:.15@df
alertness 警戒態勢 N first:.01@df
homeland 郷土の守り N power:.05@df+home
tenacity 粘り腰 N keep:.06@df
repulse 撃退の心得 N chase:.1@df
stout_defense 堅守 R power:.07@df keep:.04@df
fortress_captain 要塞指揮官 R power:.07@df+fort wall:.2@df
counter_stance 反撃の構え R power:.06@df chase:.12@df
capital_guard 首都防衛隊長 R power:.15@df+cap
relief_anchor 援軍の要 R power:.1@df+aid
iron_wall 鉄壁の守り SR power:.14@df wall:.1@df
defense_in_depth 縦深防御の名手 SR power:.1@df power:.08@df+rep keep:.06@df
shore_guardian 水際の守護者 SR power:.18@shore first:.02@shore
national_shield 国土の盾 SR power:.1@df+home power:.1@inv
perfect_defense 完全防衛 SSR power:.2@df loss:.1@df
counteroffensive 逆襲の将 SSR power:.16@df chase:.25@df keep:.1@df
invincible 不敗神話 UR power:.3@df power:.1@df+few`,
tac:`rush_drill 突撃指導 N power:.05@rush
fire_drill 砲術指導 N power:.05@fire
ambush_drill 伏兵指導 N power:.05@ambush
mind_reading 読み合い N power:.05@win
composure 冷静沈着 N tacLose:.15
deadlock 膠着打開 N power:.06@even
stealth 隠密行動 N loss:.06@ambush
fire_captain 砲撃指揮官 R power:.1@fire siege:.1@fire+at
rush_captain 突撃の先導者 R power:.1@rush dash:.1@rush+at
ambush_captain 待ち伏せの達人 R power:.1@ambush first:.015@ambush
adaptation 臨機応変 R tacLose:.25 power:.04@even
seize_chance 好機の一手 R power:.1@win chase:.08@win
tactician 戦術研究家 SR power:.15@win tacLose:.1
combined_arms 諸兵科連合 SR power:.09@rush power:.09@fire power:.09@ambush
trickster 策士 SR power:.1@ambush loss:.08@ambush power:.06@win
genius_strategist 天才戦略家 SSR tacLose:.6 power:.1@lose power:.08
artillery_king 火砲の王 SSR power:.2@fire first:.03@fire siege:.2@fire+at
battlefield_ruler 戦場の支配者 UR power:.2 tacLose:.5`,
ter:`plains 平地適応 N power:.05@p
mountains 山岳適応 N power:.05@m
forests 森林適応 N power:.05@f
deserts 砂漠適応 N power:.05@d
jungles 密林適応 N power:.05@j
cold 寒冷地適応 N power:.05@a
urban 市街適応 N power:.05@c
field_master 野戦の達人 R power:.12@at+pd
high_ground 高地の守り手 R power:.12@df+ma
green_hunter 密林の狩人 R power:.08@fj loss:.05@fj
street_captain 市街戦の指揮官 R power:.1@c loss:.04@c
pathfinder 難路踏破 R rough:.3@at
terrain_reader 地形を読む者 SR rough:.25@at power:.1@wild
city_master 都市攻防の名手 SR power:.14@c siege:.15@at+c wall:.15@df+c
sandstorm 砂塵の将 SR power:.14@pd dash:.2@at+pd
all_terrain 全地形の覇者 SSR power:.13 rough:.5@at`,
los:`protect_men 兵士保護 N loss:.03
shelter 退避壕 N loss:.05@df
first_aid 応急処置 N wound:.05
orderly_retreat 整然たる後退 N loss:.07@lose
field_camp 野営の知恵 N care:.03
rescue_system 救護体制 R loss:.06 wound:.05
covering_fire 援護射撃 R loss:.1@fire
armored_shield 装甲の盾 R loss:.12@at+fort
medical_corps 野戦医療隊 R care:.06 wound:.05
field_doctor 戦場の医師 SR loss:.11 wound:.05 care:.05
preserve_force 兵力温存 SR loss:.16@over15
steel_ranks 鋼の隊列 SR loss:.1 power:.07@mass
elite_unit 精鋭部隊 SSR power:.14 loss:.08 first:.01
soldiers_guardian 兵の守り神 SSR loss:.18 care:.08
undying_corps 不死身の軍団 UR loss:.2 power:.14 wound:.12`,
sea:`landing_drill 上陸演習 N power:.05@sea
navigation 航海術 N sea:.12
beach_watch 海岸の見張り N power:.06@shore
marine_command 海兵隊指揮 R power:.1@sea loss:.04@sea
expedition_prep 遠征の備え R sea:.2 loss:.05@sea
port_seizure 港湾制圧 R power:.07@sea take:.06@sea
sea_overlord 海の覇者 SR sea:.3 first:.015@sea
amphibious 水陸両用の将 SR power:.1@sea power:.1@shore sea:.15
sea_control 制海権 SSR sea:.5 power:.1@sea
seven_seas 七つの海の王 UR sea:.7 power:.18@sea loss:.1@sea power:.08`,
und:`fighting_spirit 負けじ魂 N power:.07@at+few
small_elite 少数精鋭 N power:.06@small
stand_ground 踏みとどまる力 N power:.08@df+few15
adversity 逆境 R power:.1@few safe:.15@few
comeback 巻き返し R power:.14@ret power:.05@few
endurance 耐え抜く力 R power:.1@tired loss:.04@tired
indomitable 不屈の精神 SR power:.2@few15
guerrilla 遊撃戦の名手 SR power:.12@small first:.02@small
rearguard 殿の名将 SR power:.1@few loss:.12@few
last_stand 背水の陣 SSR power:.35@few2
giant_killer 大物食い SSR power:.2@few15 power:.1@few15+duel chase:.2@few15
miracle_command 奇跡の指揮 UR power:.45@few2 loss:.15@few2`,
cmd:`cooperation 連携訓練 N power:.05@ally
two_fronts 二方面作戦 N power:.04@dirs2
messengers 伝令の整備 N power:.04@mass
encouragement 鼓舞 N power:.04@k2
liaison 連合の調整役 R power:.08@ally wound:.05@ally
encirclement 包囲の心得 R power:.1@dirs3
large_army 大軍の指揮 R power:.08@mass take:.04@at+mass
chief_of_staff 名参謀 SR power:.15@ally tacLose:.15@ally
converging 分進合撃 SR power:.08@dirs2 power:.08@dirs3 rough:.15@dirs2
allied_marshal 連合軍総司令官 SSR power:.2@ally loss:.1@ally
army_group 大兵団の統率者 SSR power:.16@mass loss:.08@mass take:.06@at+mass
supreme_marshal 元帥の威光 UR power:.16 power:.12@ally power:.08@dirs2`,
exp:`diligence 勤勉 N exp:.1
lesson 敗北の教訓 N exp:.5@lost
rivalry 好敵手 N exp:.25@duel
instructor 熟練教官 R exp:.25 scout:.05
survivor 生存の知恵 R exp:.15 safe:.2
veteran 百戦錬磨 SR exp:.4 power:.06
prodigy 天賦の才 SSR exp:.6 power:.1 power:.08@young
living_legend 生ける伝説 UR exp:.8 power:.16 power:.1@top`,
sp:`next_move 次の一手 N power:.05@wait
showtime 見せ場 N power:.06@sp
steady_breath 呼吸を整える R spCool:1
finishing_stance 必殺の構え R power:.08@sp loss:.06@sp
strong_luck 強運 SR spLuck:.08 power:.08@sp
secret_master 奥義の使い手 SSR spCool:1 spLuck:.06 power:.1@sp
special_breaker 必殺封じ SSR spGuard:.35 power:.2@esp power:.06
awakening 覚醒 UR spCool:2 spLuck:.1 power:.14@wait power:.1@sp`,
mix:`caution 用心深さ N safe:.2
escape_artist 逃げ足 N slip:.3
talent_scout 人材の目利き N scout:.04
tough_body 鍛えた体 N heal:1
winning_air 連勝の風格 R streak:.5 power:.05@k2
captor 生け捕り R snare:.06 power:.06@duel
full_readiness 万全の備え R power:.04 loss:.03 safe:.1
spear_and_shield 矛と盾 SR power:.12@at loss:.12@df
momentum 破竹の勢い SR power:.09@k2 power:.09@k3
occupation_chief 占領地の守将 SR power:.18@got care:.05
info_warfare 情報戦 SR jam:.35 power:.07
battle_ace 歴戦の猛将 SSR power:.13 safe:.4 slip:.5
gale_force 疾風迅雷 SSR power:.15@at dash:.35@at power:.08@at+fresh
psywar 心理戦の大家 SSR jam:.4 spGuard:.2 power:.11
overlord 覇王の器 UR power:.25 loss:.1`};
const effX=e=>{const D=EFF[e.type],no='power loss exp'.includes(e.type),w=e.when.map(k=>CND[k].n).join('かつ');return w?w+(no?'の':'、')+D.d(e.value):D.d(e.value)};
const LIST=[],BY={};for(const cat in DEF)for(const l of DEF[cat].split('\n')){const[id,name,rarity,...E]=l.split(' '),effects=E.map(s=>{const[,type,v,w]=s.match(/^(\w+):([\d.]+)(?:@([\w+]+))?$/);return{type,value:+v,when:w?w.split('+'):[]}});
 const p={id,name,rarity,category:cat,effects,lines:effects.map(effX)};p.description=p.lines.join('、');
 // 適用条件。いつでも効く効果があれば「常時」も並べる
 p.condition=[...new Set(effects.map(e=>e.when.length?e.when.map(k=>CND[k].n).join('かつ'):e.type==='sea'?'海上侵攻時':'常時'))].join(' / ');LIST.push(p);BY[id]=p}
const POOL=Object.fromEntries(RAR.map(r=>[r,LIST.filter(p=>p.rarity===r).map(p=>p.id)])),rank=id=>RAR.indexOf(BY[id].rarity);
const own=g=>g&&g.pa||[];
/* ---- 効果の集計 ---- */
// 将軍 g の、状況 c での効果の合計。同じ種類は足し合わせ、CFG.cap で止める。on:いま効いているもの [[スキル,種類,値],…]。修行中は何も効かない
// 予測も実際の戦いもこの関数だけを使うので、両方の補正はいつも同じになる
const NONE=Object.freeze(Object.fromEntries([...Object.keys(EFF).map(k=>[k,0]),['on',Object.freeze([])]]));
function eff(g,c={}){if(!g||!g.pa||!g.pa.length||g.tn)return NONE;const z={...NONE,on:[]};
 for(const id of g.pa){const p=BY[id];if(!p)continue;for(const e of p.effects){let x=1;for(const k of e.when){const v=CND[k].f(c);x*=typeof v==='number'?clamp(v,0,1):v?1:0}if(x>0){z[e.type]+=e.value*x;z.on.push([id,e.type,e.value*x])}}}
 for(const k in EFF)z[k]=Math.min(z[k],CFG.cap[k]);return z}
// 画面に見せる、この戦いで実際に効いたスキル。z:eff() の値 i:戦いの結果({at:攻め手か,won:勝ったか,…})。条件がそろっても、効く場面がなかった効果(負けたときの追い打ちなど)は除く
// 返す値:[{id,fx:[[種類,値],…]}]。同じスキルは1つにまとめる
const USED={power:()=>1,first:()=>1,safe:()=>1,loss:i=>i.lost>0,wound:i=>i.lost>0,sea:i=>i.at&&i.sea,tacLose:i=>i.vs<0,rough:i=>i.at&&i.rough,siege:i=>i.at&&i.fort,wall:i=>!i.at&&i.fort,chase:i=>i.won,take:i=>i.at&&i.won,keep:i=>!i.at&&!i.won,dash:i=>i.took,exp:i=>i.exp,slip:i=>i.real&&!i.won,snare:i=>i.real&&i.won&&i.duel,heal:i=>i.hurt,care:i=>i.care,scout:i=>i.real,spCool:i=>i.sp,spLuck:i=>i.sp,spGuard:i=>i.esp,streak:i=>!i.won&&i.k>1,jam:i=>i.duel&&i.jam};
function fired(z,i){const M=new Map();for(const[id,k,v]of z.on)if(USED[k](i)){const L=M.get(id)||M.set(id,[]).get(id),e=L.find(e=>e[0]===k);e?e[1]+=v:L.push([k,v])}return[...M].map(([id,fx])=>({id,fx}))}
// 戦いの状況。F:こちらの部隊 E:相手の部隊 ctx:ctxOf の値 a0,b0:はじめの兵の数(自軍,敵軍) vs:戦術の相性(こちらから見て)
function scene(F,E,ctx,at,a0,b0,vs){const g=F.gen;if(!g||!g.pa||!g.pa.length)return null;const S=WU.S,co=F.co||[];
 return{at,tac:F.tac,sp:F.sp,vs,esp:E.sp,terr:ctx.terr,fort:ctx.fort,def:ctx.def,sea:ctx.sea,q:b0?a0/b0:99,m:a0,ally:co.some(z=>z.n!==F.n&&z.m>0),aid:co.some(z=>z.n===F.n&&z.m>0),dirs:ctx.dirs||1,duel:!!E.gen,home:ctx.home,cap:ctx.cap,inv:ctx.inv,ret:ctx.ret,k:g.k||0,lv:g.lv,new:ctx.new,wave:ctx.wave,rep:ctx.rep,nw:ctx.nw,wait:!!S&&(g.sp||0)>S.t,tired:!!S&&!!S.N[F.n]&&S.N[F.n].we>=40}}
// 敵の必殺技の威力を弱める。x:spEff の値
const soften=(x,v)=>v?{p:x.p**(1-v),hit:1-(1-x.hit)*(1-v),cut:x.cut**(1-v)}:x;
/* ---- 抽選と習得 ---- 乱数は、この仕組みだけの列(S.pv.sd)を使う。戦いや外交の乱数の並びは変わらない */
// S.pv={sd:乱数,k:通し番号,got:{自国が習得したスキル:はじめて習得した月},nw:[まだ画面で知らせていない習得]}
const rnd=()=>WU.seq(WU.S.pv.sd=(WU.S.pv.sd+0x6D2B79F5)|0);
// レア度を引いてから、その中の、まだ持っていないスキルを1つ選ぶ。候補のないレア度は除いて、確率を割り直す
function draw(g,r=rnd){const no=new Set([...own(g),...(g.pq||[]).map(q=>q.p)]),L=RAR.map(k=>[CFG.rate[k],POOL[k].filter(id=>!no.has(id))]).filter(x=>x[1].length);if(!L.length)return null;
 let z=r()*L.reduce((a,x)=>a+x[0],0),C=L[L.length-1][1];for(const[w,ids]of L){if((z-=w)<0){C=ids;break}}return C[Math.floor(r()*C.length)]}
const find=(n,id)=>WU.gens(n).find(g=>g.id===id),full=g=>own(g).length>=CFG.max;
const mark=(n,id)=>{const v=WU.S.pv;if(n===WU.S.me&&BY[id]&&v.got[id]===undefined)v.got[id]=WU.S.t};
const tagX=id=>`「${BY[id].name}」(${BY[id].rarity})`;
function put(n,g,id){if(!BY[id]||own(g).includes(id)||full(g))return false;(g.pa=g.pa||[]).push(id);mark(n,id);return true}
// g が id を習得する。枠がいっぱいのとき、自国なら g.pq に預けて選ぶのを待ち、コンピューターの国はその場で入れ替えるかを決める。by:'b'=戦い 't'=修行
// g.pq=[{p:スキル,k:順番,t:月,by}]。選ぶまでは効かない
function learn(n,g,id,by){if(!id||own(g).includes(id))return null;const S=WU.S,me=n===S.me,k=++S.pv.k;
 if(put(n,g,id)){if(me){S.pv.nw.push({g:g.id,p:id,k,by,t:S.t});WU.log(`将軍${WU.gname(g)}が${by==='t'?'修行を終え、':'戦いの中で'}パッシブスキル${tagX(id)}を習得した`,1,[n])}return{id,k}}
 if(me){(g.pq=g.pq||[]).push({p:id,k,t:S.t,by});WU.log(`将軍${WU.gname(g)}が${by==='t'?'修行を終え、':'戦いの中で'}パッシブスキル${tagX(id)}をつかみかけている。枠がいっぱいなので、入れ替えるかを選べる`,1,[n]);return{id,k,full:1}}
 const w=worst(n,g);if(score(n,g,id)>w[1]*CFG.ai.edge){forget(n,g.id,w[0]);put(n,g,id);return{id,k}}return null}
// 忘れる。すぐに効かなくなり、枠が1つ空く
function forget(n,gid,id){const g=find(n,gid);if(!g||!own(g).includes(id))return false;g.pa=g.pa.filter(x=>x!==id);if(n===WU.S.me)WU.log(`将軍${WU.gname(g)}がパッシブスキル${tagX(id)}を忘れた`,0,[n]);return true}
// 選ぶのを待っている習得。古い順。自国の将軍だけ
const pending=()=>WU.gens(WU.S.me).flatMap(g=>(g.pq||[]).map(q=>({g,...q}))).sort((a,b)=>a.k-b.k);
// 待っている習得 k を受ける。枠がいっぱいなら、drop を忘れて入れ替える
function accept(gid,k,drop){const n=WU.S.me,g=find(n,gid),q=g&&(g.pq||[]).find(q=>q.k===k);if(!q||full(g)&&!own(g).includes(drop))return false;if(full(g))forget(n,gid,drop);
 g.pq=g.pq.filter(x=>x!==q);if(!put(n,g,q.p))return false;WU.log(`将軍${WU.gname(g)}がパッシブスキル${tagX(q.p)}を習得した`,1,[n]);return true}
function decline(gid,k){const n=WU.S.me,g=find(n,gid),q=g&&(g.pq||[]).find(q=>q.k===k);if(!q)return false;g.pq=g.pq.filter(x=>x!==q);WU.log(`将軍${WU.gname(g)}は、パッシブスキル${tagX(q.p)}の習得を見送った`,0,[n]);return true}
const seenIt=k=>{const v=WU.S.pv;v.nw=v.nw.filter(q=>q.k!==k)};
// 戦いで習得する確率。r:'win'|'lose'|'draw' gap:敵の戦力÷自軍の戦力 duel:敵将がいる def:守る側
const chance=(r,gap=1,duel,def)=>{const W=CFG.win;let p=W[r];if(r==='win'){p+=(W.gap.find(x=>gap>=x[0])||[0,0])[1];if(def)p+=W.hold}return Math.min(W.top,p+(duel?W.duel:0))};
// 戦いが終わったあとの抽選。1回の戦いで、率いた将軍1人につき1回だけ。戦死した将軍、捕まった将軍、国がなくなった将軍は引かない
const battle=(n,g,r,gap,duel,def)=>!g||g.tn||!WU.S.N[n].al||!WU.gens(n).includes(g)||rnd()>=chance(r,gap,duel,def)?null:learn(n,g,draw(g),'b');
/* ---- 修行 ---- g.tn={t:始めた月,e:終わる月,c:払った費用} */
// 費用は国力(ランキングと同じ値)で決まり、始めたときに払って確定する
function cost(n){const F=CFG.fee,b=Math.max(0,WU.income(n).base)||0,pw=Math.max(1,+WU.pwr(n)||1);return Math.round(clamp(clamp(F.base*(pw/F.ref)**F.pow,b*F.lo,Math.max(F.min,b*F.hi)),F.min,F.max)/10)*10}
// 始められない理由。始められるなら空。c:費用
function trainNo(n,g,c=cost(n)){const S=WU.S;return!g?'将軍がいない':g.tn?'修行中':g.at<0?'移動中':g.h>S.t?'負傷の療養中':g.f===S.t?'今月は行動済み':S.N[n].mo<c?'資金が足りない':''}
function train(n,gid,c=cost(n)){const S=WU.S,g=find(n,gid);if(trainNo(n,g,c))return false;S.N[n].mo-=c;g.tn={t:S.t,e:S.t+CFG.months,c};if(n===S.me)WU.log(`将軍${WU.gname(g)}が修行を始めた(資金${WU.fmt(c)}・${CFG.months}か月)`,0,[n]);return true}
// 中断。費用も進み具合も戻らない
function abort(n,gid){const g=find(n,gid);if(!g||!g.tn)return false;g.tn=null;if(n===WU.S.me)WU.log(`将軍${WU.gname(g)}が修行を中断した`,0,[n]);return true}
const left=g=>g.tn?Math.max(0,g.tn.e-WU.S.t):0;
// 月が進んだあとに1回。終わった修行ごとに、必ず1つ習得する
function step(){const S=WU.S;for(const n in S.G)for(const g of S.G[n])if(g.tn&&g.tn.e<=S.t){g.tn=null;learn(n,g,draw(g),'t')}}
/* ---- コンピューターの国 ---- */
// 条件がそろう見込み。将軍の特性と、国に海があるかで変わる
const PROB={at:.55,df:.45,rush:.33,fire:.33,ambush:.33,win:.3,lose:.3,even:.3,sp:.15,wait:.3,esp:.12,p:.4,d:.1,f:.15,j:.1,m:.12,a:.08,c:.12,pd:.5,fj:.22,ma:.2,wild:.42,fort:.3,sea:.12,shore:.1,few:.4,few15:.25,few2:.15,over15:.5,small:.4,mass:.3,ally:.12,dirs2:.6,dirs3:.35,aid:.3,duel:.4,home:.7,cap:.12,inv:.4,ret:.15,k2:.3,k3:.2,young:.4,top:.2,fresh:.25,wave:.3,rep:.15,got:.2,tired:.2,lost:.4};
const LIKE={assault:{at:1.6,df:.4},guard:{at:.4,df:1.7},plain:{p:1.7,d:1.7,pd:1.6},wild:{f:1.9,j:1.9,m:1.9,a:1.9,fj:1.9,ma:1.9,wild:1.6},city:{c:2.5,fort:1.7},sea:{sea:3.5,shore:1.5,at:1.3},supply:{},people:{}};
// 将軍 g にとっての、スキル id の値打ち。レア度そのものは見ず、効果と、その条件がそろう見込みで決める
function score(n,g,id){const S=WU.S,L=LIKE[g.tr]||{},m=WU.men?WU.men(n):5e4,cst=WU.CAP0?WU.regs(n).some(i=>WU.coast(i)):true;
 const pr=k=>{let p=PROB[k]*(L[k]||1);if((k==='sea'||k==='shore')&&!cst)p=0;if(k==='small')p=m<4e4?.9:.15;if(k==='mass')p=m<8e4?.05:m<4e5?.35:.7;return Math.min(1,p)};
 let v=0;for(const e of BY[id].effects){let q=e.value*EFF[e.type].u;for(const k of e.when)q*=pr(k);if(e.type==='sea')q*=pr('sea')*5;if(e.type==='loss'&&g.tr==='supply'||e.type==='care'&&g.tr==='people')q*=1.3;if(e.type==='exp'&&g.lv>4)q=0;v+=q}return v}
// いちばん値打ちの低いスキル [ID,値打ち]
const worst=(n,g)=>own(g).map(id=>[id,score(n,g,id)]).sort((a,b)=>a[1]-b[1])[0];
// 毎月1回。平和なあいだに黒字の一部を積み立て(S.N[n].tv)、足りると将軍を1人修行に出す。戦争中は、前線にいない将軍だけを、手もとに多くを残して出す。難しさによる値引きや、確率の上乗せはない
function ai(n){const S=WU.S,x=S.N[n],A=CFG.ai;if(n===S.me||!x.al)return;if((S.t+WU.CODES.indexOf(n))%A.every)return;const L=WU.gens(n);if(!L.length)return;
 const i=WU.income(n),back=()=>{if(x.tv){x.mo+=x.tv;x.tv=0}};if(i.net<=0)return back();
 const war=WU.enemies(n).length>0||WU.preps(n).length>0||!!S.rd[n],on=L.filter(g=>g.tn).length,lim=Math.floor(L.length*(war?A.war:A.peace)),big=1-Math.min(1,(1-WU.devRate(WU.devEco(n)))*A.small);
 if(!war){const v=Math.min(x.mo*.5,i.net*A.save*A.every)*big;x.mo-=v;x.tv=(x.tv||0)+v}if(on>=lim)return;
 const c=cost(n);x.tv=x.tv||0;const keep=(i.up+i.pol+i.land)*A.keep*(war?2:1),free=Math.min(x.mo*A.pay*big,x.mo-keep);if(x.tv+Math.max(0,free)<c)return;
 // 空きのある将軍を先に、同じなら段階の高い将軍から。3つとも埋まっている将軍は、資金がありあまっているときだけ
 const g=L.filter(g=>!g.tn&&g.at>=0&&g.h<=S.t&&g.f!==S.t&&(!war||!WU.threat(n,g.at))&&(!full(g)||x.mo+x.tv>c*A.full)).sort((a,b)=>own(a).length-own(b).length||b.lv-a.lv)[0];if(!g)return;
 x.mo+=x.tv;x.tv=0;train(n,g.id,c)}
/* ---- 保存 ---- */
// 前の版の保存データに、空のスキル・修行なし・待ちなし・空の図鑑を足す。いまの版にないスキルのIDや、壊れた記録は捨てる
function fill(o){const v=o.pv=o.pv&&typeof o.pv==='object'?o.pv:{};if(!Number.isFinite(v.sd))v.sd=((o.sd||0)^0x5bd1e995)|0;if(!Number.isFinite(v.k))v.k=0;if(!v.got||typeof v.got!=='object')v.got={};for(const id in v.got)if(!BY[id])delete v.got[id];v.nw=Array.isArray(v.nw)?v.nw.filter(q=>q&&BY[q.p]):[];
 for(const g of[...Object.values(o.G||{}).flat(),...(o.jl||[]).map(p=>p.g)]){g.pa=[...new Set(Array.isArray(g.pa)?g.pa:[])].filter(id=>BY[id]).slice(0,CFG.max);const t=g.tn;g.tn=t&&Number.isFinite(t.t)&&Number.isFinite(t.e)?t:null;g.pq=Array.isArray(g.pq)?g.pq.filter(q=>q&&BY[q.p]&&!g.pa.includes(q.p)):[]}}
WU.PS={CFG,RAR,RNAME,CAT,CND,EFF,LIST,BY,POOL,NONE,own,rank,eff,fired,USED,scene,soften,draw,learn,forget,pending,accept,decline,seenIt,chance,battle,cost,trainNo,train,abort,left,step,ai,score,worst,fill,mark,full,find,tagX};
})(globalThis);
