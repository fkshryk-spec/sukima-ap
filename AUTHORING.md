# 自作教材を四択・暗記カード・Ankiに変換する

同じ用語を「定義から思い出す」「実際の場面で選ぶ」の2方向で練習します。1単元に近い用語を4つ入れると、暗記カード4枚と四択8問に展開します。ブラウザーにAIの接続先や秘密情報を登録する必要はありません。

## スマホで試す

1. [すきまAP](https://fkshryk-spec.github.io/sukima-ap/) で「暗記カード → 自分の教材を試す・AI用ひな形」を開きます。
2. 「例を入れる → 内容を確認」で、集合の例を試します。答えの記憶を試すときはカード、使い分けを試すときは四択を選びます。
3. 別のテーマを作るときは「AI用の依頼文を表示」から例をコピーし、希望するテーマを追記して、使いたいAIに渡します。返ってきたJSONLだけを貼り付けて「内容を確認」を押します。
4. 必要なら「Anki用 TSV」で保存します。試用結果は通常の成績に含めません。再読み込みで試用中の教材は消えるため、元のJSONLは手元にも残してください。

## ほかのAIへの依頼例

> 以下の例と同じ項目を使い、「データベースの集約」をテーマに、取り違えやすい用語を4つ選んでオリジナル教材を作ってください。各用語に、短く正確な定義と、誰が何をし、何を確かめたいかが分かる具体的な事例を書いてください。答えの用語は定義と事例の両方で伏せます。4つの選択肢を比較し、別の選択肢でも正しくなる場合は条件を具体化してください。比較の観点は contrast に記します。既存の問題文、画面、個人情報は使いません。根拠を確認できない内容は保留にしてください。出力は1単元1行のJSONLのみ。コードフェンスや説明は付けません。

[そのまま使える見本](sample.jsonl)

```json
{"group":"alg","title":"集合の操作","contrast":"どちらか、両方、片方だけ、左だけを小さな集合で試す。","cards":[["和集合","少なくとも一方の集合に入る要素を集める。","講座Aと講座Bのどちらかに登録した人全員に案内する。"],["積集合","二つの集合の両方に含まれる要素を集める。","英語と数学の両方を受ける人だけを数える。"],["差集合","左側の集合のうち右側にない要素を残す。","招待客の一覧から既に返信した人を除いて連絡する。"],["対称差","二つの集合の片方だけに含まれる要素を集める。","二つの名簿を比較し、どちらか一方にしか載っていない人を調べる。"]]}
```

## データ仕様

UTF-8のJSON Linesで1行1単元。1回につき1〜60単元、全体で25万文字以内です。

| キー | 内容 |
| --- | --- |
| `group` | `alg` 基礎理論、`sys` システム、`net` ネットワーク、`db` データベース、`sec` 情報セキュリティ、`pm` マネジメント、`biz` ストラテジのいずれか |
| `title` | 答えを明かさない単元名。48文字以内 |
| `contrast` | 混同しやすい点を切り分けるための比較。240文字以内 |
| `cards` | ちょうど4組の `[用語, 定義, 事例]`。用語は64文字以内、ほかは各240文字以内。すべて文字列 |

カードの表は定義です。裏には用語・事例・比較を載せます。用語、定義、事例の重複、定義や事例への答えの直接混入、制御文字、山括弧、式として扱われやすい先頭文字などを検査します。書式検査では、同義語によるヒントや誤答、事実関係、利用権限までは判定できません。

## 変換ツールを再利用する

Node.js 24でリポジトリの直下から実行します。出力は未使用のファイル名を指定してください。

```sh
node pack.cjs sample.jsonl
node pack.cjs sample.jsonl my-notes.tsv
node pack.cjs --standard standard.tsv
node pack.cjs sample.jsonl my-notes.json
```

AnkiデスクトップのインポートでTSVを開き、基本のノートタイプで、1列目が表、2列目が裏、3列目がタグであることを確認します。区切りはタブ、HTMLは無効です。カードを移す形式で、解答履歴の同期はしません。[Ankiのテキスト読込み仕様](https://docs.ankiweb.net/importing/text-files.html)

任意でPythonとgenankiを使うと、分野別のデッキをまとめたAPKGにもできます。ノートのIDはシリーズ名、分野、用語を基に維持します。同じ用語に違う教材を作る場合はシリーズ名を分けてください。TSVとAPKGで同じカードを二重に入れないよう、どちらかを選びます。

```sh
python -m pip install genanki==0.13.1
python export_anki.py my-notes.json my-notes.apkg MyStudy
```

JavaScriptからは次のように再利用できます。

```js
const {readFileSync} = require('node:fs')
const {Lessons} = require('./catalog.js')
const input = readFileSync('sample.jsonl', 'utf8')
const {cards, questions} = Lessons.compile(Lessons.parse(input))
console.log(cards.length, questions.length)
```

試用教材のIDはその試用内の位置を表します。標準教材や別の試用教材の履歴と統合しません。標準の問題を変更する場合は、既存の問題ID、正答と選択肢の対応、単元の順番を保ち、[参加ガイド](CONTRIBUTING.md) を確認してください。

## 公開前のチェック

- 公開の許可がある自作内容に限ります。市販本、既存のサービスの設問、個人の記録、AIとの会話全文は含めません。
- 解答を伏せた状態で第三者が1つを選べるか確認します。用語の表記揺れ、略語、時点、単位も点検します。
- 根拠の資料名と該当箇所を手元で記録します。不確かな事実は公開前に確認します。
- `node test.cjs` を実行し、専用の試用画面でカードと四択を確認します。

## English

Use [sample.jsonl](sample.jsonl) as a contract for another model or a local authoring tool. Each line has a group, a neutral title, a contrast and four triples of term, definition and scenario. Keep terms out of cues. Run `node pack.cjs sample.jsonl output.tsv` to validate and export. Review accuracy, licensing and ambiguous alternatives separately. No data is sent to an AI service by this code.
