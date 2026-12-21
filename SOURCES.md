# 教材の範囲と参考資料

すきまAP は [応用情報技術者試験の概要](https://www.ipa.go.jp/shiken/kubun/ap.html) と [試験要綱・シラバスの掲載ページ](https://www.ipa.go.jp/shiken/syllabus/gaiyou.html) を手掛かりにした、基礎を復習するための教材です。問題、数値例、図、選択肢、解説は本プロジェクト用に作成しました。AI 支援を用いた初版で、第三者による全問の校閲はまだです。IPA の過去問題や非公開問題は収録していません。

## 0.2.0 の追加範囲

初版の傾向調査を起点に、用語を場面から選ぶ問題、計算条件を変える練習、短い事例記述を自作しました。問題ごとに過去問の出典が付く構成ではありません。[IPAの応用情報の概要](https://www.ipa.go.jp/shiken/kubun/ap.html)を参考に80問・150分も選べるようにしました。選択したコースごとの収録範囲や短い模試の時間、復習間隔、単元同士のつながりは独自設計です。

用語84枚から定義と場面を1題ずつ、計算・手順の30パターンから3題ずつ生成します。自動テストは件数、ID、選択肢、採点処理、数値の期待値、字数などを確認します。全問についての専門家による校閲や、新たな出題頻度調査は行っていません。

## 初版でテーマを選んだ根拠

[IPA が公開している2025年度の資料](https://www.ipa.go.jp/shiken/mondai-kaiotu/2025r07.html) から、次の部分を参照しました。

| 参照箇所 | 観察した論点 | 今回の練習 |
| --- | --- | --- |
| 午前・春 問25〜27、秋 問26〜29 | 関係の制約、索引、並行処理など | DB-03〜06 で、データの重複をどう減らすか、親行を消したらどうなるか、どの検索に向くかを判断する |
| 午前・春 問30〜32、秋 問30、32 | 通信量とアドレスの範囲 | NET-01、02、04、06 で、単位の換算や範囲の端を自分で計算する |
| 午前・春 問40、秋 問42 | 部品や設定の管理 | SEC-01、05 で、調べたい対象に合う管理手段を選ぶ |
| 午後・春秋の採点講評 問1 | サプライチェーン上の問題。春は復旧、秋は内部不正への対策にも言及 | SEC-01〜04 と記述1で、対策が効く条件を説明する |
| 午後・春秋の採点講評 問5、6 | 名前解決、データモデルや SQL の適用 | NET-03、DB-01 と記述2・3で、観察結果や結合後の行から理由を説明する |

参照した午前問題冊子のページは、[春期](https://www.ipa.go.jp/shiken/mondai-kaiotu/nl10bi0000009lh8-att/2025r07h_ap_am_qs.pdf) の14〜18、21、26、35ページと、[秋期](https://www.ipa.go.jp/shiken/mondai-kaiotu/nl10bi0000009lh8-att/2025r07a_ap_am_qs.pdf) の14〜18、21、25、34ページです。午後は [春期の採点講評](https://www.ipa.go.jp/shiken/mondai-kaiotu/nl10bi0000009lh8-att/2025r07h_ap_pm_cmnt.pdf) と [秋期の採点講評](https://www.ipa.go.jp/shiken/mondai-kaiotu/nl10bi0000009lh8-att/2025r07a_ap_pm_cmnt.pdf) の該当箇所を参照しました。

午前の全問を集計した頻度表ではありません。年度、分野別の割合や将来の出題を予測する用途には使えません。初版で四択の各分野を同数にしたのは練習のためです。記述は短文で条件を整理するための練習で、本試験の長文読解や配点は再現していません。

## 確認用リンク

- IPv4 と名前解決　[RFC 4632](https://www.rfc-editor.org/rfc/rfc4632.html)、[RFC 1034](https://www.rfc-editor.org/rfc/rfc1034.html)、[RFC 2131](https://www.rfc-editor.org/rfc/rfc2131.html)
- データベース　PostgreSQL の [結合と集約](https://www.postgresql.org/docs/current/queries-table-expressions.html)、[制約](https://www.postgresql.org/docs/current/ddl-constraints.html)、[索引の種類](https://www.postgresql.org/docs/current/indexes-types.html)、[多版同時実行制御](https://www.postgresql.org/docs/current/mvcc-intro.html)。製品ごとに詳細な動作は異なります。
- 情報セキュリティ　[NIST の最小権限の定義](https://csrc.nist.gov/glossary/term/least_privilege)、[経済産業省の SBOM 関連資料](https://www.meti.go.jp/policy/netsecurity/wg1/SBOMv2gaiyou.pdf)、[Microsoft の CSPM 解説](https://learn.microsoft.com/ja-jp/azure/defender-for-cloud/concept-cloud-security-posture-management)、[CISA のバックアップに関するガイド](https://www.cisa.gov/sites/default/files/2025-03/StopRansomware-Guide%20508.pdf)

上記は学習用のリンクです。アプリの起動や解答のために外部サイトへ接続する必要はありません。
