// 終盤の仕組み(国家の統合・超大国・降伏勧告・自主併合・自動侵攻)の数字と名前。つりあいを変えるときは、ここだけを直す
(function(G){'use strict';const WU=G.WU=G.WU||{};
// 世界国力シェア:その国(属国も入れる)の国力を、生きている国の国力の合計で割った割合。計算は engine.js の infl
const LATE={
 /* 超大国(コンピューターの国どうしの統合) */
 // from:首位の国のシェアがこれ以上で検討を始める p:[シェア,1回の判定で統合の話がまとまる確率] every:判定する間隔(月) size:[参加国の最少,最多]
 // rest:統合した国が、次に統合するまでの月数 calm:世界のどこかで統合があってから、次の統合までの月数 max:同時に存在できる統合国家の数 first:始めの月から統合が起きない月数
 // top:統合したあとの国力が、首位の国の何倍までか min:統合したあとの世界シェアの下限 cand:中心になる国の候補の数 want:加わる国に必要な意欲
 union:{from:.4,p:[[.4,.3],[.5,.6],[.6,.85]],every:6,size:[2,5],rest:36,calm:12,max:4,first:24,top:1.1,min:.02,cand:14,want:30,rich:.35},
 /* 降伏勧告 */
 // ratio:勧告に必要な国力の倍率 cool:断られてから、同じ国に次の勧告ができるまでの月数 lo・hi:受諾の見込みの下限と上限(%)
 // 残りは見込みに足し引きする点。国力差は log2(倍率/ratio)×power で powerMax まで
 call:{ratio:3,cool:6,lo:1,hi:95,power:13,powerMax:42,econ:3,econMax:10,army:14,cap:20,lost:45,tired:.28,around:10,alone:6,long:5,longAt:24,friend:70,friendMax:35,winning:14,capHeld:12,intact:12,fresh:8,big:160,bigMax:40},
 /* 自主併合 */
 // from:自国のシェア ratio:相手に対する国力の倍率 p:基本の確率(毎月) max:1か月に届く申し出の上限 hold:断ったあと、同じ国から届かない月数 keep:返事を待つ月数 cap:1か月の確率の上限
 // hate・awe:友好度が hate より低い国は、国力の差が awe 倍以上のときだけ申し出る cold:仲の悪い国の確率の下限(倍率) grow:[シェア from のときの倍率,シェア1あたりの増え方,上限]
 join:{from:.6,ratio:15,p:.012,max:3,hold:24,keep:6,cap:.12,hate:-40,awe:60,cold:.3,grow:[.5,6,2.6]},
 /* 自動侵攻 */
 // odds:攻撃する勝率の下限 sea:海からの上陸をする勝率の下限 most:1か月の攻撃の上限(国ごと) all:全部の侵攻を合わせた上限 look:1つの国で調べる地域の数の上限 plans:全部の侵攻を合わせて調べる数の目安 cool:攻撃に失敗した地域を、次に攻めるまでの月数(続けて失敗した回数の順)
 // keep:残す資金の割合 near:まず兵を集める範囲(着くまでの月数) far・lump:足りないときに呼ぶ範囲(月数)と、1か所から出す余った兵の下限 hold・stick:兵を集めている目標を変えない月数と、その重み many:敵の何倍まで集めるか back:送った兵を逆向きに戻さない月数 share:地域の値打ちの重み
 drive:{odds:.72,sea:.85,most:6,all:10,look:16,plans:48,cool:[0,1,2,4],keep:.25,near:4,far:10,lump:2000,hold:10,stick:2.5,many:4,back:3,cap:1.15}};
/* ---- 地域 ---- 隣:統合の相手になりうる、つながりの深い地域 */
const AREA={
 north:{n:'北ヨーロッパ',c:'eu',near:['west','east'],u:['北欧連邦','北海連邦'],m:'DEN NOR SWE FIN ICE EST LAT LIT'},
 west:{n:'西ヨーロッパ',c:'eu',near:['north','south','east'],u:['西ヨーロッパ連邦','西欧共同体'],m:'GER FRA UK IRE NED BEL LUX SUI AUT LIE MCO'},
 south:{n:'南ヨーロッパ',c:'eu',near:['west','east'],u:['南ヨーロッパ連邦','地中海連邦'],m:'ITA ESP POR AND SMR VAT MLT GRE CYP ALB SRB HRV SVN BIH MNE KOS MKD'},
 east:{n:'東ヨーロッパ',c:'eu',near:['west','south','north'],u:['東ヨーロッパ連邦','東欧共同体'],m:'POL CZE SLO HUN ROM BUL MDA UKR BLR RUS'},
 cauc:{n:'カフカス',c:'ca',near:['mid','cent','east'],u:['カフカス連邦'],m:'GEO ARM AZE'},
 mid:{n:'中東',c:'me',near:['nafr','cauc'],u:['中東連邦','西アジア連邦'],m:'TUR SYR LBN ISR PSE JOR IRQ IRN KWT SAU BHR QAT UAE OMA YEM'},
 cent:{n:'中央アジア',c:'ca',near:['cauc','sasia'],u:['中央アジア連邦','シルクロード連邦'],m:'KAZ UZB TKM KGZ TJK AFG MON'},
 sasia:{n:'南アジア',c:'as',near:['cent','seas'],u:['南アジア連邦','インド洋連邦'],m:'IND PAK NEP BHU BGD LKA MDV'},
 easia:{n:'東アジア',c:'as',near:['seas'],u:['東アジア共同体','東アジア連邦'],m:'CHN JPN KOR PRK TWN'},
 seas:{n:'東南アジア',c:'as',near:['easia','sasia','ocea'],u:['東南アジア連邦','東南アジア共同体'],m:'MMR THA LAO CAM VIE MAS SGP BRN IDN TLS PHL'},
 ocea:{n:'オセアニア',c:'oc',near:['seas'],u:['オセアニア連邦','南太平洋連邦'],m:'AUS NZL PNG FJI SLB VUT WSM TON KIR TUV NRU MHL FSM PLW'},
 nam:{n:'北アメリカ',c:'am',near:['cam'],u:['北米連邦','北アメリカ連合国'],m:'USA CAN MEX'},
 cam:{n:'中央アメリカ',c:'am',near:['nam','sam'],u:['中米・カリブ連邦','カリブ共同体'],m:'GUA BLZ HON ELS NIC COS PAN CUB HAI DOM JAM BAH TTO BRB GRD VCT LCA DMA ATG KNA'},
 sam:{n:'南アメリカ',c:'am',near:['cam'],u:['南米連邦','南アメリカ共同体'],m:'COL VEN GUY SUR ECU PER BOL PAR CHL ARG URU BRA'},
 nafr:{n:'北アフリカ',c:'af',near:['mid','wafr','eafr'],u:['北アフリカ連邦','マグリブ連邦'],m:'EGY LBY TUN ALG MAR MRT SDN'},
 wafr:{n:'西アフリカ',c:'af',near:['nafr','cafr'],u:['西アフリカ連邦','西アフリカ共同体'],m:'MLI NIG SEN GMB GNB GIN SLE LBR CIV BFA GHA TOG BEN NGA CPV'},
 cafr:{n:'中部アフリカ',c:'af',near:['wafr','eafr','safr'],u:['中部アフリカ連邦'],m:'TCD CMR CAF GNQ GAB COG STP COD'},
 eafr:{n:'東アフリカ',c:'af',near:['nafr','cafr','safr'],u:['東アフリカ連邦','東アフリカ共同体'],m:'SSD ERI ETH DJI SOM UGA RWA BDI KEN TZA COM SYC'},
 safr:{n:'南部アフリカ',c:'af',near:['cafr','eafr'],u:['南部アフリカ連邦'],m:'ANG ZAM MWI MOZ ZIM BWA NAM RSA LSO SWZ MAD MUS'}};
// 2つ以上の地域にまたがる統合の名前。大陸の中なら大陸の名前、大陸をまたぐなら、その2つに合う名前
const LAND={eu:['ヨーロッパ連邦','欧州連合国','大ヨーロッパ共同体'],as:['アジア連邦','アジア共同体'],am:['アメリカ大陸連邦','汎アメリカ共同体'],af:['アフリカ連合国','アフリカ連邦'],ca:['中央ユーラシア連邦'],oc:['オセアニア連邦'],me:['中東連邦']},
 SPAN={'eu|me':['東地中海連邦','ユーラシア連邦'],'af|me':['中東・アフリカ連邦','アラブ・アフリカ共同体'],'ca|me':['西・中央アジア連邦'],'cent|sasia':['中央・南アジア連邦'],'as|oc':['アジア太平洋連邦','環太平洋共同体'],'ca|eu':['ユーラシア連邦','東方共同体']};
const IN={};for(const k in AREA)for(const c of AREA[k].m.split(' '))IN[c]=k;
Object.assign(WU,{LATE,AREA,AREAOF:IN,LANDNAME:LAND,SPANNAME:SPAN});
})(globalThis);
