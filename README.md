# 世界統一

現代の装備で戦う、スマホ縦画面のターン制戦略ゲームです。2027年、戦争も同盟もない平和な世界から、197の国と地域の1つを選んで世界統一を目指します。

- 都道府県や州まで分かれた829地域の世界地図
- 隣り合う自国の複数の地域からの合同出兵と、同盟国との出兵交渉
- 兵士は自国の領土と占領地ならどこへでも移動。遠さと海越えでかかるターンが変わる
- 国ごとに固有の将軍(すべて架空)。戦いで成長し、戦死することもあり、兵の中から新しい将軍が見つかる
- 大きくなりすぎた国には、ほかの国が包囲網を結ぶ
- 徴兵、生産、研究、外交、占領
- サーバーもログインも不要。途中経過は端末に保存
- 病院や防衛施設など5種類の建物。勝っても占領しきれないことがある。戦いの損害は戦死と負傷に分かれ、負傷兵は療養して戻る
- 世界で起きている戦争を陣営ごとにまとめて見られる「戦況」

## 遊び方
`index.html` をブラウザで開くと始まります。ゲーム本体は `game/` にあります。

## 戦闘の表示
攻撃すると、地形に合わせたドット絵の戦場で両軍が戦う様子が流れます。兵や車両は、実際の兵数と戦力の減り方に合わせて倒れます。

## 開発
- 戦闘の絵:兵士・兵器・草木・爆発は `game/js/pixelart.js`、舞台と動きは `game/js/battlescene.js`。画像ファイルは使わず、起動後に点を打って作る
- 兵器の絵:`game/js/weapons.js`。名前と世代から42種類の絵を選ぶ。形を直すときは `tools/buildweapons.js` を編集し、`npm i --no-save polygon-clipping` のあと `node tools/buildweapons.js` で書き出す
- テスト:`node --test tools/test.js`
- 地図の作り直し:`node tools/buildmap.js <Natural Earth のデータを置いたフォルダ>`(`ne_10m_admin_1_states_provinces.geojson` を `admin1.geojson`、`ne_50m_lakes.geojson` を `lakes.geojson` という名前で置く)
- 制作の元になった指示:[制作プロンプト.md](制作プロンプト.md)

## 注意
国や地域の区切り、人口、兵力はゲーム用に簡略化した概数です。どの国の主張も支持しません。

国旗:[flag-icons](https://github.com/lipis/flag-icons)(MIT License)。作り直しは `node tools/buildflags.js <flag-iconsのフォルダ>`

地図データ:[Natural Earth](https://www.naturalearthdata.com/)(パブリックドメイン)
