# 世界統一

現代の装備で戦う、スマホ縦画面のターン制戦略ゲームです。2027年、戦争も同盟もない平和な世界から、197の国と地域の1つを選んで世界統一を目指します。

- 都道府県や州まで分かれた829地域の世界地図
- 隣り合う自国の複数の地域からの合同出兵と、同盟国との出兵交渉
- 徴兵、生産、研究、外交、占領と反乱
- サーバーもログインも不要。途中経過は端末に保存

## 遊び方
`index.html` をブラウザで開くと始まります。ゲーム本体は `game/` にあります。

## 開発
- テスト:`node --test tools/test.js`
- 地図の作り直し:`node tools/buildmap.js <Natural Earth のデータを置いたフォルダ>`(`ne_10m_admin_1_states_provinces.geojson` を `admin1.geojson`、`ne_50m_lakes.geojson` を `lakes.geojson` という名前で置く)
- 制作の元になった指示:[制作プロンプト.md](制作プロンプト.md)

## 注意
国や地域の区切り、人口、兵力はゲーム用に簡略化した概数です。どの国の主張も支持しません。

地図データ:[Natural Earth](https://www.naturalearthdata.com/)(パブリックドメイン)
