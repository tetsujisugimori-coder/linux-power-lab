# Omarchy導入 実践手引き
Linux Power Lab / 初期導入編・完成候補 v1.0 / 2026年12月17日

**初めてのLinux導入から、黒画面の診断、SSD起動、基本操作まで。** 2026年12月16日の実機導入に基づき、初期導入編を全20章に統合。黒画面なら第01・11・12章から読む。元ISOを保持し、再現のための手順と実測事実、未実施の確認を区別する。v0.1〜v0.3は履歴として保存する。

対象：Omarchy 4.6.1 x86、Ryzen 7 7700、RTX 5060 8GB、RAM 32GB、WD Blue SN5100 1TB、32GB USBメモリ。違う版や機種では公式資料・実際の設定を確認してから適用する。導入・通常デスクトップ・短時間通信は実機で確認済み。正式受入、長時間・独立再現・CIはHOLD。


## 01　黒画面に遭遇したら：最初の判断票

**最優先：黒画面だけではGPU故障とは判断できない。** 画面が出なくても、Linuxが裏で起動している場合がある。設定・接続・媒体を一度に変えない。既存OSやデータの消去、BIOS更新、GPUドライバの強制入替え、TPM初期化はここでは行わない。インストール・更新・ディスク処理中は強制終了しない。

| 最後に見えた画面 | 今いる可能性が高い段階 | 最初に試すこと | 次 |
|---|---|---|---|
| 何も出ない／モニターに信号なし | 物理接続・電源・POST | モニター電源・入力切替・ケーブル・GPU側端子を確認。電源を切ってから接続を点検 | 第09章 |
| ASRockロゴ／UEFI | ファームウェア | F11でUEFI起動候補。USBがなければ媒体識別・接続・設定 | 第09章 |
| Ventoyメニュー | USB起動成功 | 検証済みISOを選ぶ。normal mode。別途Ubuntu Safe graphicsは対照試験 | 第10章 |
| ISO選択後、GRUBが見えず黒画面 | ISOの起動設定、または後続の起動段階（未特定） | GRUBの文字化・自動起動停止を試す | 第11章 |
| GRUBが見えるがEnter後に黒画面 | GRUBからLinuxへ引渡し以降 | Eでlinux行末に一時的にnomodeset | 第11章 |
| Linuxロゴ／暗号解除／ログイン後に黒画面 | カーネル・ログイン・表示系 | ログイン端末に切り替えられるか確認、ログ・GPU認識を採取 | 第12章 |
| SSD導入済みで更新後に黒画面 | 永続環境の起動 | 実際のブートローダー・利用可能なスナップショットを確認 | 第12章 |

### 今回の成功経路（Omarchy 4.6.1 x86／RTX 5060）
~~~text
ASRock UEFI (F11)
  ↓ UEFI: Victor USB ... Partition 2
Ventoy 1.1.19
  ↓ Omarchy ISO → Boot in normal mode
GRUB文字メニュー (設定置換で表示)
  ↓ E → linux行の論理的末尾に空白＋nomodeset
  ↓ Ctrl+X または F10
Omarchy歓迎画面
  ├─ Space  → 試用（ディスクを選択・消去しない）
  └─ Return → インストール設定（消去承認を個別確認）
~~~

画面例は実際の選択項目を説明する文字模型であり、スクリーンショットではない。USBの起動メニューで**Ventoyのnormal mode**を選ぶ点と、**GRUB内のInstall項目でEを押す**点は別の操作。GRUBが見えない場合は先に第11章の設定置換を行う。

**成功の判断**：歓迎画面到達→試用デスクトップ到達→GPU・SSD・ネットワーク確認→対象SSDの明示承認→SSD導入→USBを外した状態の起動確認。1つの成功を全工程の成功とみなさない。

**調査記録の基本**：最後に見えた画面、起動媒体・モード、最後の操作、待った時間、表示エラー、一度だけ変えた条件、その結果を記録。画面が出ない場合にパスワードを盲目的に入力しない。現在作業中のファイルと回復手段を保護する。

## 02　全体像とシェルの選択

| 工程 | 判断の基準 | 次へ進む条件 |
|---|---|---|
| 取得 | 公式URL、CPU、リリース番号 | ISOと検証情報を取得 |
| 検証 | SHA-256、GPG署名、公開鍵の指紋 | 必要な検証条件を満たす |
| 書込み | USBの型番・容量・接続方式 | 他ディスクと区別でき、消去を承認 |
| 起動 | UEFI → GRUB → Linux → 画面 | ライブ環境で確認 |
| 導入 | 内蔵SSD・バックアップの確認 | 対象・方式の明示確認後のみ |
| 保全 | ISO、検証ログ、実機記録 | 原本と加工版を区別、独立保存 |

**停止条件：** ハッシュ不一致、BAD signature、鍵指紋未確認、ディスク識別不能、インストール対象不明のいずれかなら、その先の破壊的操作をしない。

### 3種類のシェル

| シェル | 画面の目印 | 主なコマンド |
|---|---|---|
| PowerShell（Windows） | PS C:\Users\…> | Get-FileHash、Get-Disk、Mount-DiskImage |
| Git Bash（Windows） | MINGW64 ~/Downloads、$ | cd、ls、sha256sum、curl、gpg |
| Linux端末（Ubuntu等） | ubuntu@ubuntu:~$ | cat、lsblk、lspci、ubuntu-drivers |

各コード枠に記載されたシェルで実行する。画面のプロンプト（$、PS …>）自体は入力しない。一行ずつ実行し、結果を確認する。Git Bashの ~/Downloads は通常、WindowsのユーザーのDownloadsフォルダーに対応する。

**Git Bashの基本操作**

~~~bash
pwd
ls -lh
cd ~/Downloads
ls omarchy*
~~~

pwdは現在地、lsは一覧、cdは移動。PowerShellでは Get-Location、Get-ChildItem、Set-Location。ファイル名やフォルダー名を誤ったら、その先には進まない。

## 03　公式サイトからダウンロード

1. [Omarchy公式サイト](https://omarchy.org/) の Install を開く。
2. PCのCPUに合った項目を選ぶ。Ryzen 7 7700は **x86 PC / x86_64**。NVIDIA GPUを搭載しても、AMD/Intelの一般PCにはARM版を選ばない。
3. ISO、SHA-256の値、Signature（.sig）を同じリリースから取得する。[公式リリース](https://github.com/omacom/omarchy/releases)でもファイル名とSHA-256を確認。
4. ISOと署名を同じ専用フォルダーに置き、元ISOを変更しない。

### 今回の実例：Omarchy 4.6.1

| 項目 | 固定値 |
|---|---|
| ISO | omarchy-4.6.1-x86.iso |
| 容量（Windows観測） | 6,427,947,008 bytes |
| SHA-256 | 9421056d1963885737e2748ccd8e4c64776a04c335588c8dd70c97b621d4a594 |
| 署名 | omarchy-4.6.1-x86.iso.sig |

[ISOの直接リンク](https://iso.omarchy.org/omarchy-4.6.1-x86.iso) / [署名の直接リンク](https://iso.omarchy.org/omarchy-4.6.1-x86.iso.sig)（今回の版）

通常はブラウザで取得すればよい。Git Bashで取得する場合の例。新しい空の作業フォルダーを作り、既存原本を上書きしない。

**Git Bash（説明用の取得例）**

~~~bash
mkdir ~/Downloads/Omarchy-4.6.1-verification
cd ~/Downloads/Omarchy-4.6.1-verification
curl -fLO https://iso.omarchy.org/omarchy-4.6.1-x86.iso
curl -fLO https://iso.omarchy.org/omarchy-4.6.1-x86.iso.sig
ls -lh
~~~

mkdir、cd、curlのどれかが失敗したら、次を実行しない。以後はISOと署名を置いたフォルダーに移動して確認する。当日の実例はDownloads直下で作業した。

## 04　SHA-256でファイルを照合

ハッシュ値はファイルの内容から計算した固定長の指紋。1文字でも内容が変われば通常は別の値になる。**正しい配布元から取得した期待値**と一致するか比較する。ハッシュ一致だけで配布元の本人性や安全性を保証するわけではない。

### PowerShell（Windows標準）

~~~powershell
Set-Location "$HOME\Downloads"
Get-ChildItem omarchy*
Get-FileHash -Algorithm SHA256 -LiteralPath ".\omarchy-4.6.1-x86.iso"
~~~

期待値と機械的に比較する例（4.6.1専用）。

~~~powershell
$expected = '9421056d1963885737e2748ccd8e4c64776a04c335588c8dd70c97b621d4a594'
$actual = (Get-FileHash -Algorithm SHA256 -LiteralPath ".\omarchy-4.6.1-x86.iso").Hash
$actual -eq $expected
~~~

正常なら True。Falseまたはエラーなら停止。PowerShellの表示は大文字でも同じ16進数値である。別の版では期待値を公式の値に更新する。

### Git Bash / Linux

~~~bash
cd ~/Downloads
ls -lh omarchy*
sha256sum omarchy-4.6.1-x86.iso
~~~

今回の期待値との機械的照合例。

~~~bash
printf '%s  %s\n' \
  '9421056d1963885737e2748ccd8e4c64776a04c335588c8dd70c97b621d4a594' \
  'omarchy-4.6.1-x86.iso' | sha256sum -c -
~~~

正常時の表示例：omarchy-4.6.1-x86.iso: OK。

### 小さな練習：1文字の差を確かめる（Git Bash / Linux）

次は新しい一時フォルダーの2つのテキストファイルだけを作る。OSやUSBには触れない。

~~~bash
work=$(mktemp -d)
printf 'Linux Power Lab\n' > "$work/one.txt"
printf 'Linux Power Lab!\n' > "$work/two.txt"
sha256sum "$work/one.txt" "$work/two.txt"
~~~

感嘆符1つの違いでSHA-256が変化することを確認。練習後は自分で一時フォルダーを確認し、不要なら削除する。

## 05　GPG署名で配布元を確かめる

開発者が秘密鍵で作成した署名を、利用者が公開鍵で検証する。公開鍵は誰でも取得できる。**公式の開発者の鍵かどうかは、独立に確認した公式指紋（fingerprint）と照合して判断する。** 鍵の名前やメールアドレスだけを根拠にしない。

### GnuPGを使えるか確認（Git Bash）

~~~bash
gpg --version
~~~

PowerShellでgpgが見つからなくても、Git Bashでは使える場合がある。今回はGit for WindowsのGit BashにGnuPG 2.4.9が存在した。無い場合は[Git for Windows公式](https://gitforwindows.org/)または[GnuPG公式](https://gnupg.org/download/)から適切な方法で準備する。既存鍵の設定を削除しない。

### 鍵取得と指紋の照合（Git Bash）

今回、[Omarchy公式Securityマニュアル](https://omarchy.org/manual/security/)に掲載された主鍵指紋。

~~~text
40DF B630 FF42 BCFF B047 046C F013 4EE6 80CA C571
~~~

~~~bash
gpg --keyserver hkps://keys.openpgp.org --recv-keys 40DFB630FF42BCFFB047046CF0134EE680CAC571
gpg --fingerprint 40DFB630FF42BCFFB047046CF0134EE680CAC571
~~~

出力の40桁すべてを公式マニュアルの指紋と見比べる。今回の表示名は Omarchy <pkgs@omarchy.org>。表示名だけでは正当性を判断できない。将来の鍵更新・失効に注意する。

### ISOを署名検証（Git Bash）

ISOと署名を置いたフォルダーで実行する。

~~~bash
ls -lh omarchy*
gpg --verify omarchy-4.6.1-x86.iso.sig omarchy-4.6.1-x86.iso
echo $?
~~~

実際の観測（抜粋）：

~~~text
gpg: Good signature from "Omarchy <pkgs@omarchy.org>" [unknown]
gpg: WARNING: This key is not certified with a trusted signature!
Primary key fingerprint: 40DF B630 FF42 BCFF B047 046C F013 4EE6 80CA C571
~~~

| 結果 | 読み方・対応 |
|---|---|
| Good signature | 対応する鍵で暗号学的検証に成功。公式主鍵指紋の一致も別途確認 |
| [unknown] / not certified | ローカルの信頼モデルで本人確認済みとされていない。公式指紋を照合する。安易な信頼設定変更は不要 |
| BAD signature / No public key | 停止。対象ファイル・署名・公式鍵を再確認 |
| 失効・期限・不明な鍵等の警告 | 停止して公式の鍵情報を確認 |
| 終了コード0 | コマンド成功の目安。指紋・表示・警告内容も確認 |

今回はGood signatureと公式指紋の一致を観測した。終了コードはその場で記録していなかったため、実測済みとはしない。ISOと署名はセットで保持する。

## 06　別方式：Ubuntuの署名付きハッシュリスト

OmarchyではISOそのものを直接検証した。一方、今回のUbuntuの手順では **SHA256SUMSファイルの署名を先に確認し、認証されたハッシュリストでISOを照合**した。

[Ubuntu Desktop公式](https://ubuntu.com/download/desktop)から対象ISOを入手。[公式の検証手順](https://ubuntu.com/tutorials/how-to-verify-ubuntu)に従う。以下は26.04.1 amd64用。ISO・ハッシュリスト・その署名を同じ専用フォルダーに置く。既存のリストを上書きしない。

### 取得・公開鍵の取得（Git Bash）

~~~bash
curl -fLO https://releases.ubuntu.com/26.04.1/SHA256SUMS
curl -fLO https://releases.ubuntu.com/26.04.1/SHA256SUMS.gpg
gpg --keyserver hkps://keyserver.ubuntu.com --recv-keys 843938DF228D22F7B3742BC0D94AA3F0EFE21092
gpg --fingerprint 843938DF228D22F7B3742BC0D94AA3F0EFE21092
~~~

今回の公式主鍵指紋：8439 38DF 228D 22F7 B374 2BC0 D94A A3F0 EFE2 1092。

### リストの署名→ISOの照合（Git Bash）

~~~bash
gpg --verify SHA256SUMS.gpg SHA256SUMS
echo $?
~~~

Good signatureと公式主鍵指紋、警告内容を確認してから次へ進む。

~~~bash
sha256sum -c --ignore-missing SHA256SUMS
~~~

今回の出力：ubuntu-26.04.1-desktop-amd64.iso: OK。

--ignore-missingは持っていない別のISOを無視するだけ。目的のISOの名前とOKが表示されたことを確認する。全ファイルの照合を意味しない。

今回のISO SHA-256：601e30fbf5d97759367c632e2c33630665039b7e2158fd068403da3ccf1bda1f。[公式SHA256SUMS](https://releases.ubuntu.com/26.04.1/SHA256SUMS)

## 07　USB書込み前にディスクを識別する

**書き込みツールは選択した媒体のデータを失わせる。** USBの型番・容量・接続方式の3点を照合。必要データは別媒体にバックアップ・復元確認し、消去可能な媒体を選ぶ。内蔵SSDやバックアップSSDを誤選択しない。不要な外部ストレージは外す。

### PowerShell（読み取りだけ）

~~~powershell
Get-Disk | Format-Table Number,FriendlyName,BusType,Size,OperationalStatus
~~~

今回のWindows側の例：

| Number | FriendlyName | 接続 | 容量 |
|---|---|---|---|
| 0 | WD_BLACK SN850X 1000GB | NVMe | 約1TB・Windows内蔵、触らない |
| 1 | ADATA SC750 | USB | 約2TB・外付け |

**番号・ドライブ文字は差し直しで変わり得る。** 上の1やD:を決め打ちしない。USB接続前後で比較する。Get-Diskに存在しないなら、接続・端子・差し込みを確認する。

対象を目視で特定した後、パーティションとボリュームを確認する。

~~~powershell
$n = Read-Host '確認したUSBのDisk Number'
Get-Disk -Number ([int]$n) | Format-List Number,FriendlyName,BusType,Size
Get-Partition -DiskNumber ([int]$n) | Get-Volume |
  Format-Table DriveLetter,FileSystemLabel,FileSystem,Size,SizeRemaining
~~~

当時のD:の例。現在のドライブ文字を確認してから入力する。

~~~powershell
Get-ChildItem D:\ -Force
~~~

隠しフォルダーのみ表示されても、他パーティションや旧データがない証明ではない。消去の承認は別に必要。

### Git BashからWindowsコマンドを呼び出す

~~~bash
powershell.exe -NoProfile -Command "Get-Disk | Format-Table Number,FriendlyName,BusType,Size,OperationalStatus"
~~~

## 08　オープンソースの書込みツールを使い分ける

| ツール | 主な用途 | 今回の実績 |
|---|---|---|
| [Rufus](https://rufus.ie/ja/) | ISOから起動USBを作成。設定を確認しやすい | OmarchyをDDモードで書込み完了表示、起動未成功 |
| [Etcher](https://etcher.io/) | ISO選択→媒体選択→書込み | OmarchyとUbuntuの完了表示を確認 |
| [Ventoy](https://www.ventoy.net/en/doc_start.html) | 専用USBに複数のISOを置き、選んで起動 | 1.1.19 UEFI起動・ISO照合PASS。標準起動FAIL、設定置換＋nomodesetで限定PASS |

### Rufus（Windows・今回4.16.2445）

1. 公式からWindows x64用を取得し、起動する。
2. デバイスの型番・容量を再確認。ブートの種類から検証済みISOを指定。
3. 今回はハイブリッドISO検出後、DDイメージモードを選択した。他のOSではそのOSの公式手順に従う。
4. 対象の消去を明示確認してから開始。緑の完了表示を確認。
5. 書込み後Windowsがフォーマットを求めても、起動メディアとして使用中はキャンセルする。完了は実機起動の保証ではない。

Alt+F / USB HDD一覧表示は例外的な設定。[Rufus FAQ](https://github.com/pbatard/rufus/wiki/FAQ)では、通常は誤消去防止のためUSB HDDを非表示にしていると説明されている。今後は専用USBメモリを標準とする。

### Etcher（Windows）

Flash from file → 検証済みISO、Select target → 型番・容量確認、Flash! → 対象のデータ消去に同意できる場合のみ実行。Flash Completed / Successful target表示と検証設定を記録する。完了表示だけから独立した読戻し検証を実施したと断定しない。

### Ventoy（実機追試済み）

[公式ダウンロード](https://www.ventoy.net/en/download.html)からZIPを取得し、掲載ハッシュを確認して展開。空の専用USBを準備してVentoy2Diskで対象を確認し、消去承認後に初期導入する。その後データ領域にISOをコピーし、起動時に選択。コピー前後のSHA-256照合も行う。元ISOを保持する。実機での検証結果と診断設定については第11章を参照。

## 09　UEFIからライブ起動・受入確認

1. UEFIで起動専用USBが表示されるか確認。今回の新PCはASRock B850 TW、F11の起動選択で外付けSSDを認識し、後から専用USB（Victor）も認識した。
2. [Omarchy公式導入手順](https://omarchy.org/manual/getting-started/)によれば、導入メディア起動時はSecure Bootを無効にし、TPM 2.0は有効のままにする。既存OSへの影響・回復キーを事前確認し、元設定を記録。WindowsのBitLocker等がある場合は再起動時に回復キーが必要になり得る。TPMの初期化は行わない。
3. Omarchyの歓迎画面に到達した場合、現行マニュアルではSpaceで試用環境を起動可能。v0.2で歓迎画面・Spaceによる試用デスクトップ到達を確認（nomodeset条件）。
4. 画面・入力・無線・ディスクを確認。インストール開始は別工程。対象の全消去を承認するまでは実行しない。
5. Secure Boot再有効化は導入後に公式のセットアップ手順を確認して実施する。

### Linux端末：ディスクを識別（今回Ubuntuライブ）

~~~bash
lsblk -o NAME,SIZE,MODEL,TRAN
~~~

当時の観測：
- sda 1.8T ADATA SC750 usb（外付け2TB）
- nvme0n1 931.5G WD Blue SN5100 1TB nvme（新PC内蔵）

/dev/sdaなどの名前は変わり得るので決め打ち禁止。表示だけで空き・消去可能と断定しない。

### Linux端末：GPUとドライバ情報

~~~bash
lspci -nnk | grep -A 3 -E 'VGA|3D|Display'
~~~

RTX 5060（10de:2d05）とAMD内蔵GPU（1002:164e）を観測。Kernel modulesは候補、Kernel driver in useが使用中のドライバ。候補表示でGPU動作成功とは判断できない。

### Ubuntuのみ：推奨ドライバの照会

~~~bash
ubuntu-drivers devices
~~~

今回の推奨表示は nvidia-driver-595-open。これは観測時のUbuntuの候補であり、Omarchyにも同じパッケージ名が使えると断定しない。ドライバ導入は公式手順・復旧手段を確認した後の別工程。

## 10　黒画面を比較実験で切り分ける

| 観測 | 次の確認 |
|---|---|
| WindowsでUSB自体が見えない | Get-Disk、物理接続、端子 |
| UEFIで起動候補が見えない | 書込み、起動順序、UEFI設定 |
| ロゴは出るがGRUBが見えない | ISOのGRUB設定、起動メニュー、画面出力 |
| GRUBは表示されるが通常起動が停止 | Safe graphics等、条件を1つずつ比較 |
| ライブ環境に到達 | 起動パラメータ、GPU、ネットワーク、ディスクを記録 |

2026-12-16のUbuntu対照試験では、通常起動がスプラッシュ画面で停止したが、Safe graphicsでデスクトップが表示された。

**Ubuntuライブ端末**

~~~bash
cat /proc/cmdline
~~~

実際の出力：

~~~text
BOOT_IMAGE=/casper/vmlinuz nomodeset --- quiet splash
~~~

nomodesetはカーネルの通常のモード設定を抑えるオプション（[カーネル文書](https://docs.kernel.org/admin-guide/kernel-parameters.html)）。画面が出た事実と、グラフィックス初期化に問題があるという仮説を分ける。GPU故障や特定のドライバ不具合は未確定。nomodesetは診断用で、通常のGPU性能やHyprlandの動作を保証しない。

## 11　VentoyでGRUBを可視化する（今回の実機成功手順）

### 専用USBと検証済みISO
USBメモリは32GB・USB 3.2 Gen 1・Type-A。Ventoy 1.1.19をUEFIで起動し、Omarchy 4.6.1 x86とUbuntu 26.04.1 amd64を同じUSBから選択できた。USBへの初回書込みは対象全消去。SSD等は外し、型番・容量・BusTypeを確認後のみ行う。
WindowsでVentoyのデータ領域（今回D:）へ2つのISOをそのままコピーし、次で照合した。

~~~powershell
Get-FileHash D:\*.iso -Algorithm SHA256
~~~

Omarchyは期待値一致。Ubuntuはコピー中と思われるファイル使用中エラー（ハッシュ不一致ではない）→コピー終了後の個別再試行で期待値一致。NTFSからexFATへのプロパティ警告は付加属性の引継ぎ不可を示す。ISO本体の同一性はハッシュで確認する。D:は観測例で固定しない。

### まず起動条件を比較
| 条件 | 実機結果 |
|---|---|
| Rufus DD、Etcher | 黒画面（先行観測） |
| Ventoy normal / grub2 | 黒画面。Ctrl+Alt+F2反応なしとの報告 |
| GRUB文字表示・待機の設定置換、カーネル引数は元のまま | メニュー表示。Returnで黒画面 |
| 同じメニューからEでlinux行末にnomodesetを追加 | 歓迎画面まで起動、Spaceで試用デスクトップ表示 |
| 試用環境でnvidia-smi | RTX 5060が表示され、Hyprland等のGPU利用プロセスを確認 |

この比較でGRUB表示成功とカーネル起動成功を分離した。nomodesetなしでは黒画面、追加で成功したが、故障箇所・原因ドライバは未確定。GPU利用表示は全グラフィックス機能、KMS、CUDA計算や高負荷の正常動作を保証しない。設定置換は元ISOを書き換えない方式であり、このライブ試験時点では内蔵SSDへ導入していない。設定変更後のISO再ハッシュは未記録。

### 1. Windows PowerShell：GRUB設定を読んで一時変更
元の検証済みISOを読み取り専用でマウントし、ドライブ文字を確認する。

~~~powershell
$iso = "$HOME\Downloads\omarchy-4.6.1-x86.iso"
$v = Mount-DiskImage -ImagePath $iso -Access ReadOnly -PassThru | Get-Volume
$v | Format-Table DriveLetter,FileSystemLabel,Size
Get-Content "$($v.DriveLetter):\boot\grub\grub.cfg"
~~~

実物ISOでは `terminal_output gfxterm`、`timeout=0`、`timeout_style=hidden`。GRUBの文字表示に切り替え、自動起動を止めるための変更はPowerShellのメモリ上で行う。下は**今回の版で実行済み**の3置換を中心に、再実行のための保護条件を追加したもの。別バージョンでは元のブロック構造を確認し、一致しない場合は中止する。

~~~powershell
$ErrorActionPreference = 'Stop'
$cfg = $null
$original = Get-Content "$($v.DriveLetter):\boot\grub\grub.cfg" -Raw
$patterns = @(
  '(?ms)^# Use graphics-mode output\r?\n.*?(?=^# Enable serial console)',
  '(?m)^timeout=0\r?$',
  '(?m)^timeout_style=hidden\r?$'
)
foreach ($p in $patterns) {
    if ([regex]::Matches($original, $p).Count -ne 1) {
        throw '元設定が今回の版と異なります。中止してください'
    }
}
$cfg = $original
$cfg = $cfg -replace '(?ms)^# Use graphics-mode output\r?\n.*?(?=^# Enable serial console)', "terminal_input console`nterminal_output console`n`n"
$cfg = $cfg -replace '(?m)^timeout=0\r?$', 'timeout=-1'
$cfg = $cfg -replace '(?m)^timeout_style=hidden\r?$', 'timeout_style=menu'
# 起動コマンドの内容が変更されていないかも確認
$bootLines = '(?m)^\s*(?:linux|initrd|live_initrd)(?:[ \t]+[^\r\n]+)?[ \t]*\r?$'
if (([regex]::Matches($original, $bootLines).Value -join "`n") -cne
    ([regex]::Matches($cfg, $bootLines).Value -join "`n")) {
    throw '起動コマンドの内容が変化しました'
}
$cfg
~~~

`terminal_input console`・`terminal_output console`・`timeout=-1`・`timeout_style=menu`があり、元のlinux行・UUID・live_initrdが維持されていることを目視確認する。今回は `serial` ブロックは保持した。Linux引数にはまだnomodesetを追加しない。timeout=-1は選択まで待機、timeout_style=menuはメニュー表示、terminal_output consoleは文字端末出力を選ぶ。

上の保護条件は今回の改訂で追加したもので、元の実機では3置換部分を実行した。エラーが出た場合は以降を実行せず、マウントしたISOを解除する。成功した場合は同じPowerShellセッションの $cfg を使用する。

### 2. Windows PowerShell：Ventoyデータ領域へ登録
[Boot Conf Replace Plugin](https://www.ventoy.net/en/plugin_bootconf_replace.html)に従う。設定置換はnormal modeのみ有効。GRUB2 modeやmemdisk modeでは使えない。
実機のD:を決め打ちしない。今回はD:が専用32GB Ventoyであると事前確認済み。別端末では次の出力でUSB・容量・ラベルを照合してからD:を訂正する。

~~~powershell
Get-Disk | Format-Table Number,FriendlyName,BusType,Size
Get-Volume | Format-Table DriveLetter,FileSystemLabel,FileSystem,Size
~~~

次は今回の実機成功ブロックに、USBと設定内容の保護条件を追加した例。D:を照合した実際のドライブ文字に**全箇所**置き換える。対象の型番・約32GB・USB接続を確認する。既存設定がある場合は上書きせず停止して、構造とバックアップを確認すること。

~~~powershell
& {
    $ErrorActionPreference = 'Stop'
    $disk = Get-Partition -DriveLetter D | Get-Disk
    if ($disk.BusType -ne 'USB' -or
        $disk.Size -lt 27GB -or $disk.Size -gt 35GB) {
        throw '32GBクラスのUSBを識別できません'
    }
    if (-not (Test-Path 'D:\omarchy-4.6.1-x86.iso')) {
        throw '対象ISOがありません'
    }
    foreach ($line in @('terminal_input console','terminal_output console',
                        'timeout=-1','timeout_style=menu')) {
        if (-not $cfg -or -not $cfg.Contains($line)) {
            throw '診断設定が確認できません'
        }
    }
    if ((Get-Volume -DriveLetter D).FileSystemLabel -ne 'Ventoy') {
        throw 'Ventoyドライブではありません'
    }
    if (Test-Path 'D:\ventoy\ventoy.json') {
        throw '既存の設定ファイルがあります'
    }
    if (Test-Path 'D:\ventoy\omarchy-debug.cfg') {
        throw '既存の診断ファイルがあります'
    }
    New-Item -ItemType Directory -Path 'D:\ventoy' -Force | Out-Null
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    [IO.File]::WriteAllText(
        'D:\ventoy\omarchy-debug.cfg',
        ($cfg -replace "`r`n", "`n"),
        $utf8
    )
    $json = @{
        conf_replace = @(
            @{
                iso = '/omarchy-4.6.1-x86.iso'
                org = '/boot/grub/grub.cfg'
                new = '/ventoy/omarchy-debug.cfg'
            }
        )
    } | ConvertTo-Json -Depth 5
    [IO.File]::WriteAllText('D:\ventoy\ventoy.json', $json, $utf8)
    Get-ChildItem 'D:\ventoy'
    Get-Content 'D:\ventoy\ventoy.json'
}
~~~

登録される構成（実機のD:の例）：

~~~text
D:\
  omarchy-4.6.1-x86.iso
  ubuntu-26.04.1-desktop-amd64.iso
  ventoy\
    omarchy-debug.cfg
    ventoy.json
~~~

ventoy.jsonの意味：

~~~json
{
  "conf_replace": [
    {
      "iso": "/omarchy-4.6.1-x86.iso",
      "org": "/boot/grub/grub.cfg",
      "new": "/ventoy/omarchy-debug.cfg"
    }
  ]
}
~~~

isoはVentoy内のISOパス、orgはISO内の元設定、newはUSB内の診断設定。大文字小文字とパスを実物と照合する。既存のventoy.jsonを消去・置換しない。今回だけ作った設定を無効化したい場合、USB上に他用途の設定がないと確認し、設定ファイルを別媒体に保全した上で、ventoy.jsonを別名（例：ventoy.json.disabled）に変更する。元ISOや他設定は削除しない。再現用USBの成功設定は保持を推奨する。

実機では20:59 JSTに `omarchy-debug.cfg` 2936 bytes、`ventoy.json` 299 bytesの作成・表示を確認（ファイルの実バイト採取・SHA-256は未実施）。ファイルを確認してからISOを解除、USBを安全に取り外す。

~~~powershell
Dismount-DiskImage -ImagePath $iso
~~~

### 3. GRUB画面で診断起動
1. 新PCでF11→UEFI USB→Ventoy→Omarchy→normal mode。
2. 文字GRUBメニューが表示されたら選択項目上で E。Returnは直ちに標準起動するため注意。今回、編集前のReturnでは再び黒画面。文字メニューは青枠と選択行を目印にし、選択行が見えにくい場合でも画面下部にEの説明がある。メニューが出ない場合はnormal mode・JSON・パスを先に確認する。
3. linux行の論理的末尾（今回 `intel_idle.states_off=0x3fc`）に半角スペースと `nomodeset` を追加。他の行は変更しない。
   編集前後の末尾（途中省略した**説明用模型**。行全体を貼り替えず、既存の文字をそのまま維持する）：

   ~~~text
   変更前: … intel_idle.states_off=0x3fc
   変更後: … intel_idle.states_off=0x3fc nomodeset
   ~~~

   画面幅で折り返されたlinux行は1つの長い行。カーソルを論理的末尾に移動し、live_initrdの行には追記しない。文字が違ったらEscで編集を破棄して戻る。
4. Ctrl+XまたはF10でその起動だけを実行する。歓迎画面でSpaceを押す。Returnはインストールの入口であり、対象の消去確認までは進めない。
5. ライブ起動後、実際の起動引数を確認する。再起動でE編集が失われることに注意。nomodesetはLinux側のモード設定（KMS）を抑制するための診断引数で、NVIDIAドライバをアンインストールする指定ではない。管理ツールがGPUを認識しても、画面の全機能や演算の正常性は別に検証する。

~~~bash
cat /proc/cmdline
lspci -nnk
nvidia-smi
~~~

参考：[Linux kernel parameters](https://docs.kernel.org/admin-guide/kernel-parameters.html) / [Omarchy Issue #7045](https://github.com/omacom/omarchy/issues/7045)（RTX 5060 Tiで同種の報告、同一原因の証明ではない）。GRUB文字表示とnomodesetの切分けは今回の実機で成功。永続インストール後の起動では別のブートローダー設定が使われる場合があるため、診断設定の継承を前提にしない。

### 補足：公開ソースを読む

オープンソースを利用する利点は、単なる無償利用ではなく、仕様、公開コード、変更履歴、Issue、ライセンスをたどれること。公開されていても安全や無欠陥を保証するわけではない。

#### PowerShell：ISOを読み取り専用で調べる

2026-12-16にWindowsで実施した操作を、安全な後処理込みの形に整理した例。

~~~powershell
$iso = "$HOME\Downloads\omarchy-4.6.1-x86.iso"
$v = Mount-DiskImage -ImagePath $iso -Access ReadOnly -PassThru | Get-Volume
try {
  if (-not $v.DriveLetter) { throw 'ISOのドライブ文字を確認できません' }
  Get-Content "$($v.DriveLetter):\boot\grub\grub.cfg"
} finally {
  Dismount-DiskImage -ImagePath $iso
}
~~~

実物ISOから読んだ重要部分：

~~~text
default=archlinux
timeout=0
timeout_style=hidden
~~~

メニューを隠して即時起動する指定。起動項目のlinux行にnomodesetがないことも確認。これだけで黒画面の発生段階は確定できない。元ISOは変更しない。

- [Omarchy公開リポジトリ](https://github.com/omacom/omarchy)でRelease・Issue・Codeを調べる。
- [Omarchy ISO公開リポジトリ](https://github.com/omacom/omarchy-iso)と、[今回参照した固定コミットのGRUB設定](https://github.com/omacom/omarchy-iso/blob/c8bc21bac3dad0c93c2056b39fdf60d9bd067827/configs/grub/grub.cfg)を実物ISOの内容と見比べた。公開リポジトリの最新mainが実物と同じとは限らない。
- [Rufusのソース](https://github.com/pbatard/rufus)、[Etcherのソース](https://github.com/balena-io/etcher)、[Ventoyのソース](https://github.com/ventoy/Ventoy)でもREADME、Release、License、Issueを確認できる。
- [Ventoyの起動設定一時置換機能](https://www.ventoy.net/en/plugin_bootconf_replace.html)で元ISOを維持したままGRUBメニュー可視化・診断起動を比較した。v0.2の実機で文字メニュー表示、nomodesetによるライブ起動に成功（第11章）。

公開Issueの対策は、OS版、GPU型番、起動方式、ログを比較し、戻せる変更を1つずつ試す。個体番号や個人情報を公開する前に除去する。

## 12　インストール後に黒画面が再発した場合：復旧の手引き

この章は公式文書に基づく**未実機検証の復旧計画**。2026-12-16の実機ではSSD環境でnomodesetなしに起動できており、再発したわけではない。新たな変更を行う前に読取り専用の診断から始める。特にブートローダーや暗号化領域は、構成に依存するため汎用コマンドで書き換えない。

### A. 画面表示だけの障害なのか
- 本体の電源、モニター入力、GPU端子、ケーブル、USB接続を確認する（配線変更は電源を切ってから）。起動後のモニターが信号なしなのか、信号ありの黒画面なのかを記録。
- インストール中・更新中は中断しない。暗号化の解除画面が見えないときはパスワードを盲目的に入力しない。
- Linuxが起動済みと考えられる場合に Ctrl+Alt+F2（またはF3）でテキストログイン画面への切替を1回試す。反応がないことはOS停止の証明ではない。画面が見える場合のみ通常の本人ログインを行う。
- TTYに入れたら以下の読取りコマンドを実行。入れなければBへ。動作中のGUIを再起動する操作はログ採取後に検討する。TTYから戻る番号は構成差があるので画面の状態を確認する。

~~~bash
uname -r
cat /proc/cmdline
lspci -nnk
nvidia-smi
systemctl --failed
journalctl -b -k --no-pager
journalctl -b -p warning --no-pager
~~~

出力の判断例（今回未観測のエラーを想定した教材）：

| 出力・状況 | 判断 | 次の安全な確認 |
|---|---|---|
| nvidia-smiでGPU表示 | NVIDIAの管理インターフェースは応答 | lspciのKernel driver in use、ログ、実画面 |
| nvidia-smiが見つからない | コマンドの有無・環境の差 | ディストリビューションとインストール済みパッケージ |
| ドライバ通信失敗 | ドライバ・モジュール・初期化の可能性 | uname -r、lspci、カーネルログ。即座に別ドライバ導入しない |
| Failed unitsに表示関連サービス | サービス単位の障害候補 | 当該サービス名・ログを確認。内容不明のサービスを停止しない |
| journalctlにGPU関連エラー | 発生時刻と直前の更新・設定を比較 | 正常起動時ログと比較。単独の文字列で根因確定しない |

再起動後に直前のログを調べる場合（ログが永続化されている場合のみ）：

~~~bash
journalctl --list-boots
journalctl -b -1 -k --no-pager
~~~

権限不足や前回ログなしの場合はその事実を記録する。ログにはUUID、SSID、MAC、ユーザー名、パス等が含まれ得るため、本人限定で保存し公開用コピーだけマスクする。

### B. SSDのブートメニューに到達できるか

正常起動中に**あらかじめ**実際の方式を確認し、結果を復旧票に書く（今回の正常起動時には未実行）。

~~~bash
omarchy-boot-backend
bootctl status
~~~

[Omarchy公式のSystem snapshots](https://omarchy.org/manual/system-snapshots/)によると、新しいUEFI導入はsystemd-bootを利用し、古い導入・一部機種ではLimineを利用する。今回のSSDで実際にどちらかは未測定。今回のOmarchy ISO側はGRUBでありSSD側とは別である。VentoyのメニューとISO内のGRUBも別段階。

| 起動方式 | メニューの出し方（版差あり） | 試すこと |
|---|---|---|
| systemd-boot | 起動時にSpaceを押し続ける | 以前の正常なスナップショットがあれば一度だけ起動。選択項目の編集Eが有効な構成なら、診断の引数を一時追加する |
| Limine | Limine開始時にキーを押す | 日付・版が合う以前のスナップショットがあれば起動。GRUBと同じ編集キーを決め打ちしない |
| GRUB（今回USB側のみ確認） | メニューが表示されることを確認 | E→linux行末に一時引数、Ctrl+X/F10で起動 |
| 判別不能 | UEFIの起動候補を確認 | 復旧用USBから試用環境へ（C）。ブートローダーを書き換えない |

systemd-bootの編集機能は構成により無効の場合がある。[systemd-bootマニュアル](https://www.freedesktop.org/software/systemd/man/latest/systemd-boot.html)の指示を確認し、暗号化・ルート・UUIDの既存引数を維持。ポップアップや未確認のキーで永続設定を変えない。nomodesetのSSD側再試験は未実施であり、Waylandデスクトップが描画できない場合もある。診断の一時条件であって常用設定にしない。

### C. スナップショットと復旧用USB

正常起動中、次のコマンドで存在する復旧候補を確認する（未実機検証）。

~~~bash
omarchy-snapshot list
~~~

既にある正常時スナップショットを優先する。systemd-bootではスナップショットの試用起動が一時的であるため、動作確認が済むまで永続復元しない。Limineの復元経路も公式の説明を確認する。復元はシステム領域が対象で、homeの個人ファイル・ユーザー設定の独立バックアップを置き換えるものではない。**復元実行には対象世代、別媒体のバックアップ、所有者承認が必要。**

SSDのメニューが出ない、またはスナップショットも起動できない場合：
1. 保全済みVentoyをUEFIで起動し、第11章で成功したOmarchy試用経路、またはUbuntu Safe graphicsを選ぶ。
2. Spaceで試用し、SSDの存在とパーティションを読み取って確認する。

~~~bash
lsblk -o NAME,SIZE,MODEL,TRAN,FSTYPE,MOUNTPOINTS
~~~

3. 既存システムを保護する。暗号化領域の解除・マウント、Btrfsの復元、ファイルの救出が必要なら、対象世代・暗号化構成・安全な保存先を特定してから個別の復旧計画を作る。試用環境でも「Install」「フォーマット」「修復」などディスク書込みを伴う操作を選ばない。
4. 必要なら専門家又はコミュニティに、識別子を除去した段階別ログと版情報を提示する。再インストールはデータ救出と消去承認を経た最終手段。

### D. 正常時に準備する復旧票

| 記録欄 | 確認内容 |
|---|---|
| 起動方式 | omarchy-boot-backendの実結果 |
| 正常起動の基準 | uname -r、cat /proc/cmdline、nvidia-smi |
| スナップショット | omarchy-snapshot listの結果、更新前の候補 |
| USB復旧媒体 | ISOと検証済み設定を保持、試用経路を記録 |
| 個人データ | 独立バックアップの所在と読戻し、復元試験 |
| 認証・暗号化 | 本人管理。パスワード・回復情報は公開しない |

三方式診断メニュー（Normal／Safe Graphics／Verbose Diagnostic Boot）自体の実装と独立比較は次期研究。現時点は、normal modeで標準引数・nomodeset一時追加を1変数ずつ実験した成功手順の文書化。ログ表示を増やす目的でquietやloglevelを変える試験は未実施。

## 13　ライブ環境で受入試験を行う（v0.3追試）

### キーボードと日本語入力は別物
Omarchyメニュー（Super+Space）からSetup > Keyboard > Keyboard InputsからJapanese (JIS) を選ぶ。記号 | の入力を実際に確認する。Setup > Keyboard > Input Methodsから日本語入力メソッド（Fcitx5/Mozc）も別に設定する。画面やメニュー名は版に依存する。

~~~bash
omarchy setup input
~~~

Super+I、半角/全角等で切替し、ブラウザの入力欄でローマ字→ひらがな→漢字→確定、英数への復帰を検査する。Super+Iは設定された入力方式・配列を巡回する操作で、表示言語の変更とは別。今回はひらがなのChatGPT送信を確認したが、漢字変換と再起動後のIMEは未確認。ターミナルで貼り付けは Ctrl+Shift+V、コピーは Ctrl+Shift+C が一般的。Ctrl+C は処理中断（アプリや選択状態による差あり）。ライブ設定は永続化されない場合がある。

### 無線LAN：認識→無線有効→接続→通信の順
まず診断だけ行う。

~~~bash
nmcli radio
nmcli device status
rfkill list
~~~

今回、無線LANは認識されていたがWIFI disabled、Soft blocked yes、Hard blocked noであった。必要な場合のみ無線を有効にする。

~~~bash
nmcli radio wifi on
nmcli device wifi list
~~~

今回は有効化後にスキャン成功、次の一覧が空になる場面もあった。接続はTUI（文字ベースの操作メニュー）でも選べる。

~~~bash
nmtui
~~~

Activate a connection → 自宅の接続先 → パスワード入力。SSID左側のアスタリスクと端末の接続状態を確認する。SSID、MAC、BSSID、パスワードを公開しない。CLIで接続する場合は、手入力の識別子を自分のSSIDに置き換え、パスワードはプロンプトで入力する（今回未実行）。

~~~bash
nmcli --ask device wifi connect "YOUR_SSID"
~~~

### CPU、メモリ、SSDと音声
音量を抑えて音声再生を試す（所有者から出力確認）。再度ディスクを読み取り専用で識別する。

~~~bash
lsblk -o NAME,SIZE,MODEL,TRAN
lscpu
free -h
hyprctl monitors
~~~

| 確認項目 | 実機観測（ライブ） |
|---|---|
| CPU | AMD Ryzen 7 7700、8物理コア/16論理スレッド、AMD-V、AVX2/AVX-512フラグ |
| RAM | Linux認識総量30 GiB、4.4 GiB使用、26 GiB available。搭載32GB仕様と整合、完全メモリ試験は未実施 |
| スワップ | zram0 8 GiB、使用0 |
| 内蔵SSD | nvme0n1 / WD Blue SN5100 1TB / 931.5 GiB / nvme |
| USB | sda / Victor USB 3.0 / 28.9 GiB / usb |
| 画面 | ViewSonic 1920×1080、DRM backend、hardware cursor true。現行リフレッシュレートは未確定 |

容量の単位に注意。1 TBの10進表記は約931 GiB。free の available は解放可能なキャッシュも含む見積もりであり、free だけで余裕を判断しない。外付け2TBは一覧に存在しなかった。名前は次回変わり得るので型番・容量・接続で選ぶ。

## 14　内蔵SSDへの導入と初回起動

**消去境界：** 全領域インストールは選択したディスクを消去する。対象と既存データの扱いを所有者が明示承認するまで進まない。外付けストレージを外し、USBと内蔵SSDを識別する。暗号化のパスワードは所有者自身が管理し、ログに残さない。

今回、WD Blue SN5100 1TBの全領域使用・既存データ消去を所有者が承認した。再現するなら、Ventoyの成功条件（normal mode＋設定置換＋一時nomodeset）で起動し、歓迎画面ではSpace（試用）ではなくReturn（導入開始）。インストール設定及び対象を再確認して進める。指定したディスク全域の利用と空き領域への導入は別方式。今回は全域利用の承認があるが、他端末でデータを残す場合は公式手順に沿って別途計画する。今回、所有者が操作を完了してから画像を報告したため、個々の選択画面・ディスク選択の直接証拠は未採取。インストーラー完了表示は **14.12秒**（全工程の計測値ではない）。完了画面でインストールメディア取外しの案内を確認。初回デスクトップ表示を確認した。物理的なUSB取外しの写真はなく、後続のルート引数が導入環境を支持する。

参考：[Omarchy Getting Started](https://omarchy.org/manual/getting-started/) / [Omarchy ISO](https://github.com/omacom/omarchy-iso)。

## 15　インストール後の診断（読み取り）
~~~bash
cat /proc/cmdline
nvidia-smi
~~~

23:25 JSTの所有者貼付：ルートデバイスは /dev/mapper/root、rootfstype=btrfs、rootflags=subvol=@、cryptdevice/rd.luksの指定あり。識別子は非公開。nomodesetなし。通常起動時にRTX 5060、NVIDIA-SMI/KMD 620.85.02、CUDA UMD 13.5、VRAM 458/8151 MiB、GPU 30℃、9/145W、GPU-Util 0%、Disp.A Onを確認。Hyprland、quickshell、XwaylandのGPU使用が表示された。名称が途中省略されたC+Gプロセスの同定はしていない。CUDA UMD値はCUDA実演算の合格を意味しない。

事実は「ライブ起動はnomodesetで回避、導入後はnomodesetなしで起動」。根本原因、特定KMS構成、インストール後の永続ブート設定の詳細は未確定。黒画面再発時は直ちに再インストールせず、復旧媒体と実際のブートローダーを調べる。

## 16　永続設定・再起動後のネットワーク受入

~~~bash
nmcli -f NAME,TYPE,AUTOCONNECT connection show
~~~

インストール後のWi-Fi接続プロファイルでAUTOCONNECT「はい」を確認。再起動はメニューの電源操作、またはターミナルから正常終了処理を経て実行する。編集中の文書を保存してから操作する。

~~~bash
reboot
~~~

再起動直後に所有者が未接続と報告したが、その後23:33の写真でWIFI有効、接続済み、Soft/Hard blocked noを確認した。起動時の接続遅延は仮説であり、秒数、手動操作の有無、連続反復の記録は不足している。自動接続設定はPASS、再起動後の接続到達はPASS、無介入・所要時間は未確定。すぐ設定変更せず、次回は介入なしの起動と接続までの時間を記録する。

~~~bash
ping -c 4 1.1.1.1
ping -c 4 google.com
~~~

| 試験 | 通信方式 | 送受信 | 損失 | 平均応答 |
|---|---|---|---|---|
| 1.1.1.1 | IPv4 | 4/4 | 0% | 4.873 ms |
| google.com | IPv6（名前解決後） | 4/4 | 0% | 7.122 ms |

別の宛先なのでIPv4/IPv6の性能優劣は比較できない。短時間の疎通試験であり、帯域や長時間安定性を測っていない。pingが拒否されてもウェブ通信可能な場合がある。SSID・MAC等の識別子は公開用資料から除外した。

## 17　Omarchy導入直後の基本操作と更新方針

SuperはPCのWindowsキー。Hyprlandはウィンドウを自動配置するタイル型のデスクトップ環境。ターミナルとブラウザを並べて、コマンド実行と結果確認を行う。以下は公式案内と実機観測に基づく基本例。すべてのショートカットの実機反復は行っていない。

| 操作 | キー・方法 |
|---|---|
| Omarchyメニュー | Super+Space |
| ターミナル | Super+Return |
| ブラウザ | Super+Shift+Return |
| キー一覧 | Super+K（画面の通知に従う） |
| タイル配置の切替 | Super+J |
| 入力方式・配列切替 | Super+I（設定が有効な場合） |
| ターミナルへ貼り付け | Ctrl+Shift+V |
| ターミナルからコピー | Ctrl+Shift+C（端末の設定差あり） |
| コマンド中断 | Ctrl+C |
| Wi-Fi管理 | nmtui、またはOmarchyメニューのネットワーク |
| 電源操作 | Omarchyメニューの電源項目、rebootで正常再起動 |

Omarchy 4.6では新規導入時の標準ブラウザはGoogle Chrome。今回の実機でもChromeでChatGPTを利用した。Googleのダウンロード画面から再導入する必要はない。アドレスバーで chrome://settings/help を開けばバージョン情報を確認できる。バージョン値自体は未記録。

AIエージェントパネルとCodex CLI起動の画面を確認した。ただし新規または変更されたhooks（イベントに応じて実行される処理）の信頼確認画面で止まっており、CLIの正式受入は未完了。Review hooksを選び、実行する処理・保存場所・権限を本人が理解するまで一括信頼しない。GitHubの認証、実際のCLI開発試験は第18章以降の別工程。

### 更新と復旧の順序
OS導入が成功した状態を先に記録し、本人限定の保全・独立バックアップ・復旧手順を準備。その後、OmarchyメニューのUpdate → Omarchyで公式の更新経路を利用する。パッケージの部分更新や一般Arch向けの強制更新をそのまま流用しない。スナップショットと個人データのバックアップは別物である。更新後は画面・GPU・音声・IME・Wi-Fiを再確認。

~~~bash
omarchy-boot-backend
omarchy-snapshot list
~~~

これは準備状況を確認する読取りコマンドで、今回の実機では未実行。更新自体、復元、Secure Bootの再設定は未実施。Secure Bootのセットアップは[公式Security](https://omarchy.org/manual/security/)の導入済み環境用手順に従う。ブートローダー切替で既存スナップショットに影響する場合があるため、所有者承認と別媒体での保全を先行する。

参考：[Navigation](https://omarchy.org/manual/navigation/)、[Browsers](https://omarchy.org/manual/browsers/)、[Updates](https://omarchy.org/manual/updates/)。

## 18　GitHubへの移行と次の受入ゲート

ブラウザでは通常のGitHubサイトを利用できる。まずネットワークの疎通とツールの有無を分離する。以下は新PCでの確認用（今回まだ実行していない）。認証情報をチャットに貼らない。

~~~bash
curl -I --max-time 15 https://github.com
git --version
git ls-remote https://github.com/tetsujisugimori-coder/linux-power-lab.git HEAD
gh --version
~~~

URLへHTTP応答があれば到達、git ls-remoteがHEADを返せばGitの読取経路を確認。非公開リポジトリでは認証が別途必要。GitHub CLIが存在する場合、gh auth status で認証状態を確認する。必要な認証は本人操作で行う。既存方針どおり mainへの直接変更は禁止し、作業ブランチ・PR経由とする。今回の登録作業はChatGPT側（Work Cloud・GitHub連携）で行う。新PC自身のGitHub認証・Git/gh実動作は未実証。

| 受入区分 | v1.0候補時点 |
|---|---|
| 基本導入・SSD環境表示 | 限定PASS（完了画面、再起動後表示、暗号化ルート引数） |
| 通常起動・GPU認識とデスクトップ利用 | 限定PASS（実出力） |
| 日本語・音声 | ライブ限定PASS、導入後再確認・漢字変換未確認 |
| ネットワーク | IPv4/IPv6短時間疎通PASS、自動接続設定PASS、無介入反復未確認 |
| 原証拠 | 写真と会話記録を分離、固定ZIPと再取得照合を別保全票で管理 |
| 正式受入 | HOLD（反復起動、長時間試験、GPU/CUDA演算、更新、独立技術審査、CI、物理保全基盤認定） |

次期：Git/gh/Codex CLI・Node/Python・Ollama/CUDA、開発環境、独立バックアップ、起動復旧経路、3方式診断メニューを段階的に研究する。6部門および横断共同研究候補を継続。更新は復旧経路とバックアップ確認後、1工程ずつ進める。この版は技術中間成果であり、採用・マージを意味しない。

## 19　実機受入記録と次回チェック票

| 項目 | 2026-12-16の判定 | 残条件 |
|---|---|---|
| ISO真正性・コピー | Omarchy / Ubuntu 署名・ハッシュ照合PASS | 設定作成後ISOの再ハッシュは未採取 |
| GRUB可視化 | 限定PASS | 別機種・別版の再現は未実施 |
| nomodeset起動 | ライブ限定PASS | 黒画面の根本原因はUNKNOWN |
| CPU・RAM・内蔵SSD認識 | 限定PASS | 負荷、全メモリ試験、SSD性能は未試験 |
| SSD導入・通常起動 | 限定PASS | 個別選択画面、USB物理取外しの直接証拠なし |
| GPU・画面 | RTX 5060認識・Hyprland利用PASS | CUDA実演算、全描画機能・負荷は未試験 |
| 日本語・音声 | ライブ限定PASS | 導入後の反復、漢字・切替・音声未確認 |
| ネットワーク | 接続・短時間IPv4/IPv6疎通PASS | 無介入の自動接続反復・遅延・長時間未測定 |
| 基本操作・ブラウザ | ChromeとChatGPTを実機確認 | Chrome版未採取、全キーバインド未試験 |
| 開発・AI | エージェントパネルとCodex確認画面まで | Git/gh認証・hook審査・実開発はHOLD |
| 復旧・更新 | 手順書作成 | SSD側復旧、boot backend、snapshot、更新・Secure Boot未試験 |
| 原証拠 | 起動・導入原本ZIPのLibrary／本人限定Drive再取得照合済み | Vault・物理独立世代、中央EAM認定・独立技術審査はHOLD |

### 新規導入時に使う未記入チェック票

- [ ] ISO版・CPU・公式URL、署名、鍵指紋、SHA-256を記録
- [ ] USBの型番・容量・接続方式、消去承認、書込みツール版・モードを確認
- [ ] UEFI元設定、Secure Boot・TPMの状態、既存OSの回復手段を記録
- [ ] Ventoy選択、GRUB、Linuxのどこまで到達したか記録
- [ ] ライブ画面・JIS/IME・音声・GPU・CPU・RAM・ディスク・無線を確認
- [ ] インストール対象・消去・暗号化・データ保護の承認を別に取得
- [ ] メディアを外した状態で起動、カーネル引数・GPU・日本語・音声を確認
- [ ] 再起動を反復し無介入Wi-Fi接続までの時間、IPv4・IPv6・DNSを確認
- [ ] 復旧用USB、実際のboot backend、利用可能snapshot、独立バックアップを確認
- [ ] 更新・復元・開発環境は個別試験として記録
- [ ] 原本・ログ・写真・ハッシュを本人限定保全し、独立読戻しと公開用マスクを確認

記録項目：JST日時、PC・ツール版、変更前後の設定、観測原票、期待値、結果、停止理由、未確認項目、次の一手。原本の写真やログに個人名・SSID・MAC・シリアル・UUIDが含まれる場合、原本は非公開で保存し、公開版のみ識別子を除去する。

### 原証拠と版管理
- 起動シリーズ LPL-BOOT-20261216-02-Original-Evidence.zip：4,317,636 bytes、CRC 14/14、独立保存先2件からの再読込み一致（既存記録）。SHA-256: bd47173b409ebf59279d3b6d5ffeca598cf4698cf32660df99f4e0d511628120。
- 導入シリーズ LPL-INSTALL-20261216-03-Original-Evidence.zip：4,950,724 bytes、CRC 15/15、独立保存先2件からの再読込み一致（既存記録）。SHA-256: c829ac25a1ee1a4f05d44c76e7166d89bc9877a8409402dea565629229a638b7。
- GitHubには非公開原本そのものではなく、マスク済み公開記録、教本、SHA-256一覧を置く。原本の保存先・個体情報・認証情報は公開しない。
- [既存のDraft PR #5](https://github.com/tetsujisugimori-coder/linux-power-lab/pull/5) と [起動診断Issue #6](https://github.com/tetsujisugimori-coder/linux-power-lab/issues/6) で履歴を管理する。
- 実機操作：所有者のWindowsおよび新LinuxタワーPC。執筆・静的検査・GitHub登録：ChatGPTのクラウド実行環境。新規追試は行っていない。

**最終判定：初期導入編の統合完成候補。実機導入と基本利用は限定PASS。正式採用・マージ・新機種への一般化・保全基盤認定は別ゲートでHOLD。**

## 20　コマンドの異常時早見表

| 症状 | 考え方と対応 |
|---|---|
| PowerShellでgpgが見つからない | Git Bashでgpg --versionを確認 |
| Git BashでGet-Diskがcommand not found | PowerShellを開くか、powershell.exe経由で実行 |
| 貼付時に ^[[200~ が混入 | Ctrl+Cで中止し、コマンドを手入力。一行ずつ確認 |
| sha256sumでNo such file | pwd、ls -lh、ファイル名を確認 |
| GPGでNo public key | 公式指紋を確認して公開鍵を取得 |
| USBが見えない | Get-Disk、差し込みを確認。今回は差し込み不足の実例あり |
| 書込み後にフォーマット要求 | 起動メディア使用中はキャンセル、実機起動を試す |


### 公式資料・根拠

公式ページは2026年12月16〜17日に確認。実機結果は当日の対話・画面・コマンド出力から記録した。

- Omarchy：[公式](https://omarchy.org/) / [リリース](https://github.com/omacom/omarchy/releases) / [署名鍵](https://omarchy.org/manual/security/) / [導入手順](https://omarchy.org/manual/getting-started/)
- Ubuntu：[検証チュートリアル](https://ubuntu.com/tutorials/how-to-verify-ubuntu) / [セキュリティ文書](https://documentation.ubuntu.com/security/software-integrity/image-verification/) / [今回のSHA256SUMS](https://releases.ubuntu.com/26.04.1/SHA256SUMS)
- Windows：[Get-FileHash](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.utility/get-filehash?view=powershell-5.1) / [Git for Windows](https://gitforwindows.org/)
- 書込み：[Rufus公式FAQ](https://github.com/pbatard/rufus/wiki/FAQ) / [Etcher](https://etcher.io/) / [Ventoy](https://www.ventoy.net/en/doc_start.html)
- Linux：[カーネル起動パラメータ](https://docs.kernel.org/admin-guide/kernel-parameters.html)
- Linux Power Lab：[初回UEFIの記録（Draft PR #4）](https://github.com/tetsujisugimori-coder/linux-power-lab/pull/4)
- Ventoy：[Boot Conf Replace](https://ventoy.net/en/plugin_bootconf_replace.html) / [GRUB2 mode](https://ventoy.net/en/doc_grub2boot.html)
- Omarchy：[Navigation](https://omarchy.org/manual/navigation/) / [Hotkeys](https://omarchy.org/manual/hotkeys/) / [Browsers](https://omarchy.org/manual/browsers/) / [System snapshots](https://omarchy.org/manual/system-snapshots/) / [Updates](https://omarchy.org/manual/updates/)
- systemd：[systemd-boot](https://www.freedesktop.org/software/systemd/man/latest/systemd-boot.html)

**理解チェック：** Ventoyは表示されるが、ISO選択後に黒画面となった場合、なぜまずGRUBメニューの可視化を行い、次にnomodesetを1つだけ追加して比較するのか？

改訂日：2026年12月17日（JST）
