# 素材の出どころ

## このゲームのために作ったもの
| 素材 | 場所 | 作り方 |
|---|---|---|
| アイコン78個 | `game/js/icons.js`、`docs/design/icons.svg` | `tools/icons.txt` → `node tools/buildicons.js` |
| 題字「世界統一」 | `game/assets/title/logo.svg` | `node tools/buildlogo.js`。書体は使わず、線を座標で組んだ図形 |
| 表紙の世界地図 | `game/assets/title/world.webp` | `node tools/buildtitle.js`。ゲームの地図データから描画 |
| 表紙の兵器 | `game/assets/title/units.png` | 同上。ゲームのドット絵 `game/js/sprites.js` から描画 |
| 紙の地・鉄の地 | `game/assets/textures/` | `python3 tools/buildtextures.py`。計算で作った模様 |
| 略綬、階級章、印、額 | `game/css/style.css`、`game/js/ui.js` | CSSとSVG |

上の素材は、すべてプログラムで描いた。今回の作業では画像を作る生成AIを使っていない。戦闘のドット絵は前の版からあるもので、作り方は README の「開発」にある。

## 作者から受け取ったもの
| 素材 | 場所 | 扱い |
|---|---|---|
| 将軍のポートレート480人(14地域、30シート) | `game/assets/generals/` | 受け取ったPNGを、1254×1254のままWebPに変えた(`python3 tools/buildportraits.py <PNGのフォルダ>`)。顔の加工、拡大、描き直しはしていない |

## 外から使っているもの(作り直す前から)
| 素材 | 使用条件 |
|---|---|
| Zen Antique、Zen Kaku Gothic New、Oswald(Google Fonts) | SIL Open Font License 1.1 |
| 国旗 [flag-icons](https://github.com/lipis/flag-icons) | MIT License |
| 地図のもと Natural Earth | パブリックドメイン |
| 人口の年齢構成 Google COVID-19 Open Data | CC BY 4.0 |

今回の作り直しで、外の素材と接続先は増やしていない。
