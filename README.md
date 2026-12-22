# 世界統一

現代の装備で戦う、スマホ縦画面のターン制戦略ゲームです。2027年、戦争も同盟もない平和な世界から、197の国と地域の1つを選んで世界統一を目指します。

- 都道府県や州まで分かれた829地域の世界地図
- 隣り合う自国の複数の地域からの合同出兵と、同盟国との出兵交渉
- 兵士は自国の領土と占領地ならどこへでも移動。遠さと海越えでかかるターンが変わる
- 徴兵、生産、研究、外交、占領
- サーバーもログインも不要。途中経過は端末に保存
- 病院や防衛施設など5種類の建物。勝っても占領しきれないことがある。戦いの損害は戦死と負傷に分かれ、負傷兵は療養して戻る
- 世界で起きている戦争を陣営ごとにまとめて見られる「戦況」

## 遊び方
`index.html` をブラウザで開くと始まります。ゲーム本体は `game/` にあります。

## 戦闘の表示
攻撃すると、地形に合わせた立体の戦場で両軍が戦う様子が流れます。兵や車両は、実際の兵数と戦力の減り方に合わせて倒れます。WebGLが使えない端末では平面の絵になります。

## 開発
- 戦闘の立体表示は `game/js/scene3d.js`。`game/js/three.min.js` は [three.js](https://threejs.org/) 0.188.0(MIT)から必要な部品だけを取り出したもので、部品を足すときは `tools/three-entry.js` を直し、`npm i three@0.188.0 esbuild` のあと `npx esbuild tools/three-entry.js --bundle --minify --format=iife --global-name=THREE --target=es2020 --outfile=game/js/three.min.js` で作り直す
- テスト:`node --test tools/test.js`
- 地図の作り直し:`node tools/buildmap.js <Natural Earth のデータを置いたフォルダ>`(`ne_10m_admin_1_states_provinces.geojson` を `admin1.geojson`、`ne_50m_lakes.geojson` を `lakes.geojson` という名前で置く)
- 制作の元になった指示:[制作プロンプト.md](制作プロンプト.md)

## 注意
国や地域の区切り、人口、兵力はゲーム用に簡略化した概数です。どの国の主張も支持しません。

地図データ:[Natural Earth](https://www.naturalearthdata.com/)(パブリックドメイン)
