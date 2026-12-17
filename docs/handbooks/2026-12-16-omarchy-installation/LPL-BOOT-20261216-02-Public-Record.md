# LPL-BOOT-20261216-02：Omarchyライブ起動到達・次期研究登録
2026-12-16 JST。所有者承認済みの技術的中間成果。主担当 Linux Power Lab。

## 判定と観測
**PARTIAL**：Omarchy 4.6.1 x86のライブ起動／Hyprlandデスクトップ到達は診断条件付きPASS。RTX 5060 8GBとNVIDIAドライバ稼働、およびnvidia-smi上でHyprland等のGPU利用を確認（限定PASS）。実機への正式インストール・常用・起動時黒画面の根因確定・通常構成でのGPU性能確認はHOLD。新PC Ryzen 7 7700 / 32GB / NVMe 1TB。外付けSSD 2TBは導入時に外す。
- 公式ISOの事前SHA-256と署名指紋照合は先行記録。専用32GB USBでOmarchy・Ubuntuのコピー後SHA-256も一致。
- Rufus DD・Etcherの黒画面、Ventoy normal/grub2でも黒画面。Ctrl+Alt+F2反応なし（所有者報告）。
- Ventoy 1.1.19のUEFI起動・ISO選択メニューはPASS。Boot Conf ReplaceによりOmarchyのGRUB文字表示を可視化。元のカーネル行で黒画面、同条件でnomodeset追加後は歓迎画面→Space→ライブデスクトップに到達。
- /proc/cmdline、lspci -nnk、nvidia-smiの写真。GPUの全機能・KMS・CUDA計算・永続導入後の再起動は未検証。
- 日本語物理キーボードに対しUS配列を観測。日本語配列・日本語IMEは別途。
- Omarchy Issue [#7045](https://github.com/omacom/omarchy/issues/7045)にRTX 5060 Tiで類似症状の報告。同じ根因の確定ではない。

## 保全
本人限定の写真・スクリーンショット11点をZIP化。取得元とのSHA-256照合11/11、ZIP内写真のバイト一致11/11、CRC14/14。Library・本人限定Driveの2か所へ保存し、両方から再取得した元ZIPの全バイト・SHA-256・CRCが一致。保全先の権限確認済み。紙・撮影端末原本・Windows Vault・中央EAM認定は未実施。公開用に原写真、個人情報、バックアップ先URL、撮影場所を収録しない。本記録は実機試験を実施した所有者報告・添付画面の範囲であり、Cloud担当による物理再現・別担当審査ではない。

## 所有者承認済み次工程（実装・試験は未済）
1. ライブ受入：GPU詳細、解像度、キーボード、ネット、音声、SSD識別、起動・ドライバの生ログを採取。個人情報を非公開管理。
2. 3方式診断メニュー研究：Normal / Safe Graphics (nomodeset) / Verbose Diagnostic Boot。元ISOと成功設定を固定、変数分離、検証・戻し手順。診断メニューの新規実装は未済。
3. インストール後起動不能時の復旧手順を先に確立。内蔵1TBの個別消去承認前の書込み禁止。正式受入はインストール後再起動・GPU確認・バックアップを含め別判定。
4. 開発環境：Git/GitHub、Codex、Node/Python、Ollama/CUDA、Windows連携を段階導入。
5. 6研究部門：ハードウェアとドライバ／Linux基礎／起動復旧／Omarchy・UI／開発ローカルAI／独立保全運用。
6. 横断共同研究候補：Intelligent UI Museum（通知・操作体系）、Visual Presentation Lab（テーマ・演出）、Loading Museum（起動演出）、Execution Trust Lab（段階別起動診断）、Git Preservation Gate（ISO・証拠）、Storage Reliability Lab（保存・復旧）。主担当はLinux Power Lab。個別リポジトリの実装・採用は別承認。

関連：Draft PR #2、#3、#4、#5。手引きv0.2で検証手順と診断設定を追補。mainへの直接変更・マージ・正式CIは未実施。

## 文書検証
MarkdownとHTMLのコードブロック33/33一致、14章見出し・目次リンク15/15、Bash構文17/17 PASS。実機で実施したPowerShellコマンドは記録に基づく。Cloud側にPowerShell実行環境なし。Chromium起動試行は実体バイナリ欠損により未成立（HTML実ブラウザ・iPhone表示はHOLD）。正式CI未実行。文書検査・初期観測は製品採用やGPU原因確定ではない。
