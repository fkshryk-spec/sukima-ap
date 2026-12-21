# すきまAP　/　Sukima AP

**通勤中に5問。翌日は、思い出せるかを試す。**

応用情報技術者試験（AP）を勉強する人のための、日本語の短時間演習ツールです。
勉強にまとまった時間を取りにくい人が、移動中や休憩中に一問ずつ進められるように作っています。
無料で、アカウントも外部サービスの契約も必要ありません。

## 使い始める

1. GitHub の **Code → Download ZIP** で入手し、ZIP を展開します。
2. 展開したフォルダーの **index.html** をブラウザーで開きます。他のファイルも同じ場所に置いてください。
3. **学習を始める** を押します。初期設定は5問です。先に「3問」「10問」「全問」も選べます。

スマートフォンでは、端末がローカル HTML の JavaScript 実行に対応している必要があります。ファイルのプレビューで動かない場合は、パソコンのブラウザーか、下記の単体版を実行できる環境を使ってください。

## 何を練習できるか

| 練習 | 内容 |
| --- | --- |
| 四択42問 | 基礎理論・アルゴリズム、コンピュータシステム、ネットワーク、データベース、情報セキュリティ、マネジメント、ストラテジを各6問 |
| ミニ記述4問 | バックアップ、名前解決、外部結合、障害時の対応。字数の確認、解答例、各2項目の自己評価 |
| 振り返り | 四択の全選択肢に理由を掲載。間違いだけの解き直し、しおり、分野選択、キーワード検索、解答途中の再開 |
| 学習記録 | 分野別の正答率、解答時間、予定した間隔ごとの復習成績、CSV 出力、JSON バックアップ |

### 例題

空のスタックに対して、順番に `PUSH 2 → PUSH 7 → POP → PUSH 4 → POP` を実行します。最後に取り出す値は何でしょうか。

<details>
<summary>答えと考え方</summary>

答えは **4**。最初の POP で 7 を取り出すと、底に 2 が残ります。その上に 4 を積んでから、最後の POP で 4 を取り出します。後に入れたものほど先に出ます。

</details>

## 復習の考え方

- 初回の翌日が最初の復習日です。復習日以降の正解で、次の間隔が7日、30日と延びます。以降は30日間隔です。
- 間違えたら翌日に戻ります。予定日前にもう一度正解しても、次回予定は延びません。
- おまかせ出題は、期限を迎えた問題、未回答、前回の誤答、その他の順です。選択肢の並びはセットごとに変わります。
- 「復習で解けた割合」は、直前が正解で、かつ復習日以降に答えた回だけを数えます。遅れた場合も予定間隔で分類します。厳密に何日後かは CSV の実日数で確認できます。
- 四択の合計には解き直しも含みます。時間は問題が表示されてから解答までで、中断・非表示・解説は除きます。記述は自己評価で、四択の成績に含めません。

間隔はこの試作版の設計値です。学習効果、得点、合格を保証するものではありません。

## 保存とアクセシビリティ

履歴と下書きはブラウザーの `localStorage` に保存します。外部に自動送信しません。複数タブの同時利用は避けてください。
ファイルの移動、プライベートモード、ブラウザーの設定やデータ消去で記録が使えなくなる場合があります。
**学習記録 → バックアップを保存** で移行できます。復元は今の記録を置き換えます。CSV は分析用です。

キーボードの 1〜4 で解答、解答直後に Enter で次へ進めます。読み上げには端末内の日本語音声を使います。利用できる音声や記号の読み方は環境によります。

## 開発と教材の追加

利用時はビルド不要です。テストと単体 HTML の生成には Node.js 24 を使えます。パッケージのインストールは不要です。

```sh
node test.cjs
node bundle.mjs sukima-ap.html
```

単体版は CSS、JavaScript、ライセンスを内包します。生成先に同名ファイルがある場合は別名を指定してください。

| ファイル | 役割 |
| --- | --- |
| `questions.js` | 分野・問題・解説・短い記述課題 |
| `study.js` | 復習日、出題順、採点、記録の形式 |
| `index.html`、`style.css`、`app.js` | 画面と操作 |
| `test.cjs`、`bundle.mjs` | 自動テストと単体版生成 |

問題の修正や機能提案は [参加方法](CONTRIBUTING.md) を参照してください。[変更履歴](CHANGELOG.md) と [教材の根拠・対象範囲](SOURCES.md) も公開しています。

## English

Sukima AP is a small, offline study tool for working adults preparing for Japan’s Applied Information Technology Engineer Examination. Learners can try five questions between commitments, read why each choice is right or wrong, and revisit the material on a later day. The Japanese practice set includes 42 original multiple-choice questions and four short writing exercises with self-assessment rubrics.

Download the ZIP, extract it, and open **index.html** in a browser. No account, build step, server or tracking is required. Records stay in the browser. Use the JSON backup to move between devices and the CSV export to examine review outcomes. The first version targets a subset of AP topics. Contributions that clarify an explanation or make a short session easier to complete are welcome.

## ライセンス

本プロジェクトのコード、オリジナル教材、図、文書は [MIT License](LICENSE) で提供します。リンク先の第三者資料は対象外です。IPA の公式教材ではありません。
