# mimi-copi

ギターで耳コピするためのWebアプリ集。iPhone Safariでの利用を想定し、解析はすべて端末内で行う(音声を外部に送らない)。

| ページ | 内容 |
|---|---|
| `chords/` コード耳コピ帳 | 曲ファイル/マイク入力からコード進行(三和音+7th)を推定。キー推定、度数表記、カポ位置の提案、コードダイアグラム |
| `notes/` ギター押さえ方表示 | 曲ファイル/マイク入力から複数音を同時に認識(Spotify Basic Pitch)し、指板とTAB譜で押さえる位置を表示 |

ビルド工程はなく、各HTMLをそのまま配信する。マイク入力はhttpsのページでのみ動作する。

## 同梱ライブラリ

`notes/bp.js`(TensorFlow.js 3.21.0 + @spotify/basic-pitch 1.0.1 をesbuildでまとめたもの)と `notes/model.js`(Basic Pitchの学習済みモデルをbase64で埋め込んだもの)。ライセンスは `licenses/` を参照。
