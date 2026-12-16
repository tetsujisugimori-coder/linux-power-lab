# Linux Power Lab — 初回UEFI起動・UI観測記録
観測ID: LPL-BOOT-20261216-01（本記録で付与）
観測日: 2026年12月16日（写真内のBIOS表示時刻、JSTとして記録。時計同期未確認）
## 1. 実機観測
OS導入前の実機画面を撮影した記録。画面で確認できた認識・表示値を記載する。実機負荷試験や部品の健全性を保証しない。
| 項目 | 観測値 |
|---|---|
| UEFI | ASRock B850 TW 4.60.W01 |
| CPU | AMD Ryzen 7 7700 8-Core Processor |
| BIOS表示のMax Speed | 5350 MHz（実測周波数ではない） |
| メモリ | 合計32GB、A2/B2各16GB、DDR5-5600モジュール、5200 MHz表示 |
| CPU温度 / マザーボード温度 | 34.0℃ / 21.0℃ |
| CPU電圧 | 1.184 V |
| ファン | CPU_FAN1 493、CHA_FAN3 627、CHA_FAN4 280 rpm |
| NVMe | WD Blue SN5100 1TB（識別表示） |
| Boot Priority | 表示欄が空 |
| 未確認 | GPU、無線LAN、外付けSSD、負荷時の温度、SSD健全性、OS導入 |
## 2. UIデザイン観測
### Advanced Mode（13:13:30）
![Advanced Mode — 個体識別番号を除いた画面写真](bios-advanced-public.jpg)
- 機能別の水平タブと左側の情報領域、右側のDescription領域。
- 詳細設定へ移動できる階層的構造、F6によるモード切替。
- 観測対象はMainタブのみ。他タブの挙動は未試験。
### Easy Mode（13:44）
![Easy Mode — 画面領域を抽出した写真](bios-easy-public.jpg)
- 温度、ファン、ストレージ、起動優先順位を同一画面に配置する監視ダッシュボード型。
- 黄色の見出しと白の値、CPU温度の小型グラフ、時計、F6切替ボタン。
- この時点の静止画から確認した設計。更新頻度・操作性・可読性の比較は未実測。
## 3. 研究への展開候補
- 初心者向けの状況把握と専門家向けの詳細設定を分ける二層型UI。
- 設定変更前の状態把握、未認識・未試験・異常の区別、モード切替時の状態維持を研究する。
- Visual Presentation Lab / Intelligent UI Museum の既存Design Libraryと連携する参考事例候補。実装承認・共同研究登録そのものではない。既存製品画面の完全複製は行わない。
## 4. 公開画像と原本の区別
公開画像は画面範囲のみを抽出し、撮影角度を補正して1120×630に再エンコードした参照画像。Advanced Modeの機体シリアル番号は不透明黒で除去し、写真に写る室内・バーコード等と、EXIF等の撮影メタデータを公開版に含めない。AIによる画像再生成は行っていない。表示時刻や他のハードウェア観測値は残した。
添付された未加工写真2枚・従来のREADME・SHA256SUMSを含む原本ZIPは所有者限定のLibraryとGoogle Driveに保全した。公開リポジトリには原本ZIP・写真・非公開保全先のリンクを掲載しない。
原本ZIPの容量: 1,091,253 B。SHA-256: `055c96139bdfc88884a732b6fb77e2730038f1a8ca85a874df0cf0ebf6062a4b`。
添付写真とZIP内写真は2/2バイト一致、原本ZIPはCRC 4/4合格。Google Driveから再取得したZIPも元のZIPとバイト一致・CRC 4/4合格。Windows実機Vaultへの追加保全・独立監査・EAM正式認定は未実施。
## 5. 公開版チェックサム
eb371601b0bffd38120e2a25fa5881f8da4f49701fbe9c95624d2d88bb9f1933  bios-advanced-public.jpg
c760f831f1452e35640cc99812655fad4e2cbd6279480aad486675c028682685  bios-easy-public.jpg

作業環境: Work Cloud（写真撮影・BIOS操作は所有者の物理PC。クラウド側では写真観測・加工・保全確認のみ）。
