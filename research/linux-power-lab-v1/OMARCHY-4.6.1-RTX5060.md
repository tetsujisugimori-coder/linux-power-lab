# Omarchy 4.6.1 / RTX 5060 8GB：公式情報と当日の確認

**2026-12-16 確認。仕様・配布資料のみ VERIFIED。** ISO実バイト、USB外付けSSDからの起動、実機のディスプレイ・無線、Linux側のGPU学習、AI推論は未実施（NOT_TESTED）。

## 到着日の作業は起動確認から

1. AMD Ryzen 7 7700 は **x86_64**。[v4.6.1公式リリース](https://github.com/omacom/omarchy/releases/tag/v4.6.1)（omacom、タグ短縮 `9cf54d3`、12月10日）に [x86 ISO](https://iso.omarchy.org/omarchy-4.6.1-x86.iso) と SHA-256 `9421056d1963885737e2748ccd8e4c64776a04c335588c8dd70c97b621d4a594`。手元のISOと照合してから書く。RTX Spark (ARM) はこのPCとは別機種。
2. 公式例は Rufus / Etcher / caligula でUSBメディアへ。外付け2TBを使う場合は **既存ファイルを先に別媒体に保存**し、書込み対象の型番・容量を確認。外付けSSDの選択可否と筐体からのUEFI起動可否は未確認。表示されないときは内蔵ディスクを置き換えず停止。Ventoyはこの案の確認済み経路ではない。
3. 公式手順では、対象PCのUEFIで初回メディア起動時だけ Secure Boot を無効にし、TPM 2.0 は有効のまま。TPMクリアは不要。新規PCの起動メニューで外付けメディアのUEFI項目を選び、歓迎画面で **Space** を押す。試用モードでディスプレイ、入力、無線、認識されたSSDを確認する。
4. 環境に納得したら、本人が外付け起動2TBと内蔵インストール先1TBを型番・容量・接続種別で区別してからインストールを確定する。全ディスクモードは選択したディスクを消去。鍵盤はUSB有線か2.4 GHzドングルを用意し、暗号化解除用パスワードを安全に管理。Secure Boot再設定はインストール後の別工程。 [公式Getting Started](https://omarchy.org/manual/getting-started/)

## 何が用意されているか：ソースと実効インストールを分ける

| 種類 | v4.6.1タグの確認結果 |
|---|---|
| 基本 | Arch系Linux、Hyprland、Quickshell、Foot（端末）、Folio（ファイル）、Google Chrome（ブラウザー）、Neovim（エディター） |
| 仕事と連携 | Obsidian、LibreOffice、LocalSend、Git、Node.js、uv、Docker／Podman、Hype、Monologue |
| 日本語・通信 | Fcitx5＋Mozc、Noto CJK、NetworkManager。搭載とIMEの有効化やWi-Fi子機対応は別 |
| 任意 | Ollama、LM Studioはメニューから導入する選択肢。基礎パッケージにある `omarchy-local-ai` は別系統 |
| ハードウェア別 | NVIDIA GSP機では `linux-omarchy-nvidia-open`、`nvidia-utils`、`libva-nvidia-driver`、`nvidia-container-toolkit` を選択。これらはベースではなくタグのオフライン用その他一覧。R580はこの機種向けではない |
 
出典：[固定ベース一覧](https://raw.githubusercontent.com/omacom/omarchy/v4.6.1/install/omarchy-base.packages)／[固定その他一覧](https://raw.githubusercontent.com/omacom/omarchy/v4.6.1/install/omarchy-other.packages)／[固定NVIDIA処理](https://raw.githubusercontent.com/omacom/omarchy/v4.6.1/install/hardware/nvidia.sh)。実効版は `pacman -Q` とアプリの版表示を記録する。公式の [v4.6.1リリース](https://github.com/omacom/omarchy/releases/tag/v4.6.1) は x86カーネル7.3.6-17とNVIDIA 620.85.02表示ドライバ系の修正を記載しているが、本人機へ実際に入った版は未確認。

## GPUとAI：三段階の合否

- **装置とドライバ**: PCI認識は `lspci -nnk` で NVIDIA の表示デバイスと Kernel driver in use を見る。モニターが表示されてもRyzen内蔵GPUを使っているかもしれない。次に `nvidia-smi` で RTX 5060とドライバ版・VRAMを記録する。表示した CUDA Version はドライバ側対応範囲であり、開発用CUDA Toolkitや `nvcc` の導入の証拠ではない。RTX 5060は公式Compute Capability 12.0、[NVIDIA Linux 620.85.02](https://www.nvidia.com/en-us/drivers/details/289214/) にデスクトップ製品として掲載。[NVIDIA Compute Capability](https://developer.nvidia.com/cuda/gpus)／[Ollama hardware](https://docs.ollama.com/gpu)。
- **実行環境**: ドライバが未認識なら先に公式Omarchy経路を確認し、他ディストリビューションのコマンドやNVIDIAの単体.runを混ぜない。Omarchyの内蔵Local ModelsはPodman経由。まず `omarchy models list` で適合・不適合を確認し、大型推奨モデルの自動ダウンロードを始めない。外部共有、Tailscaleペアリング、ローカルAPIの外部公開は初回やらない。[v4.6.1固定AI章](https://raw.githubusercontent.com/omacom/omarchy/v4.6.1/manual/17-ai.md)。
- **実用性**: 任意導入したOllamaで `ollama --version` を先に記録。未実測であり、配布版と同じとは仮定しない。2026-12-16時点の[上流安定版は v0.40.22](https://github.com/ollama/ollama/releases/tag/v0.40.22)（0.40.23-rc0はプレリリース）。通常の推論に開発用CUDA Toolkit一式を先に構成しない。[Linux手順](https://docs.ollama.com/linux)。最初はモデル1点、短い合成テキスト。例：[Qwen3 1.7B Q4_K_M](https://ollama.com/library/qwen3:1.7b-q4_K_M)（約1.4GB、Apache-2.0）を明示指定、十分な回線・容量を見て本人が取得。モデル一覧の容量は重みのダウンロード規模で、実VRAMではない。
- **GPU使用の根拠**: 短文応答の生成後、モデルがまだロードされているうちに `ollama ps` の PROCESSOR と CONTEXT、`nvidia-smi` のVRAM・プロセスを前後で比較。初回ロード込み／2回目以降と、CPUオフロード混在の有無を分ける。8GBでは画面描画とKVキャッシュも消費。4k以下の短い条件で安定を見てから、必要に応じて [Qwen3 4B Instruct Q4](https://ollama.com/library/qwen3:4b-instruct-2507-q4_K_M) を比較。長いコンテキストや複数モデル、大規模エージェント、処理速度は別の判定。[Ollama文脈長説明](https://docs.ollama.com/context-length)。
