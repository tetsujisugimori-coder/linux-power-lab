# LPL-INSTALL-20261216-03 — 内蔵SSD導入・通常起動・ネットワーク受入
2026-12-16 JST / Linux Power Lab / 先行 LPL-BOOT-20261216-02（#6、#5）の追補。実機操作・観測：所有者（新Linux PC）。整理・検証・GitHub登録：Work Cloud。総合PARTIAL。基本導入は限定PASS、正式受入はHOLD。

## 1. 導入まで
- Japanese (JIS)設定と縦棒入力、ひらがな送信、音声出力をライブ環境で所有者確認。漢字変換とSSD導入後の音声・IME再試験は未確認。
- CPU Ryzen 7 7700、8コア16スレッド、AMD-V、AVX2/AVX-512認識。RAM total 30 GiB / available 26 GiB / zram 8 GiB。構成認識はPASS、メモリ全域・負荷・長時間安定性は未試験。
- lsblk: nvme0n1 WD Blue SN5100 1TB 931.5 GiB nvme / sda Victor USB 3.0 28.9 GiB usb。外付け2TB不在。ディスクの全域使用と既存データ消去を所有者が個別承認。
- ライブ環境のWi-Fiは初めSoft blocked yes、Hard blocked no。nmcli radio wifi on → 双方no → 一覧表示。一度空一覧へ戻った。nmtuiのActivate a connectionで接続成功。ブラウザ利用確認。
- インストール完了画面（14.12秒と表示。OS導入全体の時間ではない）と23:02台のデスクトップ画面を確認。ディスク選択画面・媒体の抜去写真は未取得。後続ルート引数が導入環境の根拠。

## 2. 通常起動時の診断（23:25 JST）
cat /proc/cmdline に nomodeset が存在せず、root=/dev/mapper/root、rootfstype=btrfs、rootflags=subvol=@、暗号化ルート関連引数を観測。個体識別子は非掲載。

| 項目 | 出力 |
|---|---|
| GPU | NVIDIA GeForce RTX 5060 |
| NVIDIA-SMI/KMD | 620.85.02 / 620.85.02 |
| CUDA UMD | 13.5（CUDA実演算は未試験） |
| Disp.A | On |
| GPU温度 / 消費電力 | 30℃ / 9W（上限表示145W） |
| VRAM | 458/8151 MiB |
| GPU-Util | 0%（瞬時） |
| GPUプロセス | Hyprland 114 MiB、quickshell 79 MiB、Xwayland 2 MiB、名称省略C+G 90MiB |

USB上ではnomodesetで回避した黒画面が、導入後の通常起動では発生していない。根因確定ではない。ドライバ更新・KMS比較・負荷・実CUDA・永続設定詳細は未試験。

## 3. 再起動後のネットワーク
- 接続プロファイルのAUTOCONNECT=はい（PASS）。再起動直後に所有者が未接続を報告、その後23:33の写真でWi-Fi有効、接続済み、Soft/Hard blocked no。
- 起動時の遅延は推測。接続までの秒数、手動介入なしの確証、反復試験は未取得。接続到達はPASS、自動接続実証は限定/未確定。
- ping 1.1.1.1（IPv4）4/4、損失0%、平均4.873ms。ping google.com（IPv6解決）4/4、損失0%、平均7.122ms。DNS名前解決を含む短時間通信であって帯域・長時間安定性ではなく、別宛先の数値からIPv4/IPv6の性能優劣は判断しない。

## 4. 保全と判定
- 追加写真IMG_0656–0667（12件）を添付時のバイト列のまま保全。会話に貼られた診断出力の選択転記、出所台帳、SHA-256一覧を合わせて15 ZIP entries。完全なOS生ログ、カメラ直接原本の再照合ではない。
- ZIP 4,950,724 bytes / SHA-256 c829ac25a1ee1a4f05d44c76e7166d89bc9877a8409402dea565629229a638b7 / CRC 15/15。Libraryと本人限定Driveから別々に再取得してバイト一致。既存原証拠ZIPを上書きしていない。
- SSID、MAC、BSSID、UUID、写真、保全先の非公開リンクは公開しない。中央EAM認定、物理Vault・独立媒体への移送、独立検証者による審査はHOLD。
- 手引きv0.3はv0.1/v0.2を残した追加。18章、Markdown/HTMLコード44/44、目次19/19、Bash構文28/28。Cloud Chromium実体欠損により実ブラウザ検査HOLD。
- GitHub操作はCloud連携。新PCでのGitHubアクセス・git/gh認証確認、Git・Codex・Node/Python・Ollama/CUDA、更新、起動復旧・3方式診断、独立保全研究へ進む。main直変更・マージ・正式認定なし。6部門と共同研究計画を継続。
