# mimi-copi

ギターで耳コピするためのWebアプリ集。iPhone Safariでの利用を想定し、解析はすべて端末内で行う(音声を外部に送らない)。

| ページ | 内容 |
|---|---|
| `chords/` コード耳コピ帳 | 曲ファイル/マイク入力からコード進行(三和音+7th)を推定。キー推定、度数表記、カポ位置の提案、コードダイアグラム |
| `notes/` ギター押さえ方表示 | 曲に合うスケール(キー固定/コードごとのモード、7音/ペンタ)を指板全体に表示し、コード進行を追いながら今のコードの構成音と鳴っている音(Spotify Basic Pitchで複数音認識)を重ねて表示 |

ビルド工程はなく、各HTMLをそのまま配信する。マイク入力はhttpsのページでのみ動作する。

## 同梱ライブラリ

`notes/bp.js`(TensorFlow.js 3.21.0 + @spotify/basic-pitch 1.0.1 をesbuildでまとめたもの)と `notes/model.js`(Basic Pitchの学習済みモデルをbase64で埋め込んだもの)。`notes/chord-core.js` は `chords/index.html` のコード推定処理を切り出したもの。ライセンスは `licenses/` を参照。
