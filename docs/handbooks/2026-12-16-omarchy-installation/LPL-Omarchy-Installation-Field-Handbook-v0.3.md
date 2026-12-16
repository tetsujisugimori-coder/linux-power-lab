# Omarchy導入 実践手引き
Linux Power Lab / v0.3（第3版・暫定） / 2026年12月16日

**ダウンロード、真正性確認、起動メディア作成、障害切り分けを、次回も自分で再現するための教本。** 実機の記録と一般化した手順を分けた。Omarchyライブ起動は診断条件付きで成功し、内蔵SSDへの導入・通常起動も限定成功。v0.1・v0.2時点の観測とv0.3の追試を区別する。別のバージョンに適用するときは、ファイル名・署名鍵・期待値・公式手順を更新する。

## 01　全体像とシェルの選択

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

## 02　公式サイトからダウンロード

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

mkdir、cd、curlのどれかが失敗したら、次を実行しない。以後はISOと署名を置いたフォルダーに移動して確認する。この日の実例はDownloads直下で作業した。

## 03　SHA-256でファイルを照合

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

## 04　GPG署名で配布元を確かめる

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

## 05　別方式：Ubuntuの署名付きハッシュリスト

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

## 06　USB書込み前にディスクを識別する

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

## 07　オープンソースの書込みツールを使い分ける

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

[公式ダウンロード](https://www.ventoy.net/en/download.html)からZIPを取得し、掲載ハッシュを確認して展開。空の専用USBを準備してVentoy2Diskで対象を確認し、消去承認後に初期導入する。その後データ領域にISOをコピーし、起動時に選択。コピー前後のSHA-256照合も行う。元ISOを保持する。実機での検証結果と診断設定については第13章を参照。

## 08　UEFIからライブ起動・受入確認

1. UEFIで起動専用USBが表示されるか確認。今回の新PCはASRock B850 TW、F11の起動選択で外付けSSDを認識した。
2. [Omarchy公式導入手順](https://omarchy.org/manual/getting-started/)によれば、導入メディア起動時はSecure Bootを無効にし、TPM 2.0は有効のままにする。既存OSへの影響・回復キーを事前確認し、元設定を記録。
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

## 09　黒画面を比較実験で切り分ける

| 観測 | 次の確認 |
|---|---|
| WindowsでUSB自体が見えない | Get-Disk、物理接続、端子 |
| UEFIで起動候補が見えない | 書込み、起動順序、UEFI設定 |
| ロゴは出るがGRUBが見えない | ISOのGRUB設定、起動メニュー、画面出力 |
| GRUBは表示されるが通常起動が停止 | Safe graphics等、条件を1つずつ比較 |
| ライブ環境に到達 | 起動パラメータ、GPU、ネットワーク、ディスクを記録 |

今日のUbuntu対照試験では、通常起動がスプラッシュ画面で停止したが、Safe graphicsでデスクトップが表示された。

**Ubuntuライブ端末**

~~~bash
cat /proc/cmdline
~~~

実際の出力：

~~~text
BOOT_IMAGE=/casper/vmlinuz nomodeset --- quiet splash
~~~

nomodesetはカーネルの通常のモード設定を抑えるオプション（[カーネル文書](https://docs.kernel.org/admin-guide/kernel-parameters.html)）。画面が出た事実と、グラフィックス初期化に問題があるという仮説を分ける。GPU故障や特定のドライバ不具合は未確定。nomodesetは診断用で、通常のGPU性能やHyprlandの動作を保証しない。

## 10　オープンソフトウェアの活用：ソースを読む

オープンソースを利用する利点は、単なる無償利用ではなく、仕様、公開コード、変更履歴、Issue、ライセンスをたどれること。公開されていても安全や無欠陥を保証するわけではない。

### PowerShell：ISOを読み取り専用で調べる

今日Windowsで実施した操作を、安全な後処理込みの形に整理した例。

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
- [Ventoyの起動設定一時置換機能](https://www.ventoy.net/en/plugin_bootconf_replace.html)で元ISOを維持したままGRUBメニュー可視化・診断起動を比較した。v0.2の実機で文字メニュー表示、nomodesetによるライブ起動に成功（第13章）。

公開Issueの対策は、OS版、GPU型番、起動方式、ログを比較し、戻せる変更を1つずつ試す。個体番号や個人情報を公開する前に除去する。

## 11　コマンドの異常時早見表

| 症状 | 考え方と対応 |
|---|---|
| PowerShellでgpgが見つからない | Git Bashでgpg --versionを確認 |
| Git BashでGet-Diskがcommand not found | PowerShellを開くか、powershell.exe経由で実行 |
| 貼付時に ^[[200~ が混入 | Ctrl+Cで中止し、コマンドを手入力。一行ずつ確認 |
| sha256sumでNo such file | pwd、ls -lh、ファイル名を確認 |
| GPGでNo public key | 公式指紋を確認して公開鍵を取得 |
| USBが見えない | Get-Disk、差し込みを確認。今回は差し込み不足の実例あり |
| 書込み後にフォーマット要求 | 起動メディア使用中はキャンセル、実機起動を試す |

## 12　次回のためのチェック票（未記入）

- [ ] CPUアーキテクチャ、ISO版と公式URLを確認
- [ ] ISO・SHA-256期待値・署名ファイルを取得し保持
- [ ] SHA-256一致
- [ ] 署名検証成功・公式公開鍵指紋を照合
- [ ] 消去対象を型番・容量・接続方式で確認
- [ ] 書込みツール版・モード・検証設定・完了を記録
- [ ] UEFI元設定・変更項目を記録
- [ ] ライブ環境で画面・入力・無線・GPU・ディスク確認
- [ ] OS導入の対象・方式・消去承認・バックアップを別確認
- [ ] 原本・ログ・写真・SHA-256を独立保全し照合

記録項目：日時（JST）、作業者、PC、リリース、公式URL、ISO名・容量、SHA-256値、鍵の指紋、署名結果・警告・終了コード、ツール版、媒体、書込みモード、UEFI設定、起動結果、次の変更点。個体番号等は本人限定の原本にのみ残し、公開用は別に作る。

### 先行判定（2026-12-16・18時台、v0.1時点。結果は当時の記録）

| 試験 | 実績 |
|---|---|
| Omarchy 4.6.1 | SHA-256一致（所有者報告）、Good signature、公式指紋一致 |
| Ubuntu 26.04.1 | 署名付きリストのGood signature、公式指紋、目的ISOのOK |
| Rufus / Etcher | 書込み完了表示。Omarchyは黒画面が共通 |
| Ubuntuライブ | Safe graphicsで起動、GPU識別・無線接続・ディスク識別・nomodeset |
| Omarchy | 起動未成功、内部ディスクへの導入未実施 |
| 原本 | 初回UEFI写真ZIPはLibraryと本人限定Google Driveに保全・読み戻し済み。Windows Vaultは後日 |
| 次工程 | 起動専用USBの準備・Ventoy等での起動診断。未実施 |

### 公式資料・根拠

公式ページは2026年12月16日に確認。実機結果は当日の対話・画面・コマンド出力から記録した。

- Omarchy：[公式](https://omarchy.org/) / [リリース](https://github.com/omacom/omarchy/releases) / [署名鍵](https://omarchy.org/manual/security/) / [導入手順](https://omarchy.org/manual/getting-started/)
- Ubuntu：[検証チュートリアル](https://ubuntu.com/tutorials/how-to-verify-ubuntu) / [セキュリティ文書](https://documentation.ubuntu.com/security/software-integrity/image-verification/) / [今回のSHA256SUMS](https://releases.ubuntu.com/26.04.1/SHA256SUMS)
- Windows：[Get-FileHash](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.utility/get-filehash?view=powershell-5.1) / [Git for Windows](https://gitforwindows.org/)
- 書込み：[Rufus公式FAQ](https://github.com/pbatard/rufus/wiki/FAQ) / [Etcher](https://etcher.io/) / [Ventoy](https://www.ventoy.net/en/doc_start.html)
- Linux：[カーネル起動パラメータ](https://docs.kernel.org/admin-guide/kernel-parameters.html)
- Linux Power Lab：[初回UEFIの記録（Draft PR #4）](https://github.com/tetsujisugimori-coder/linux-power-lab/pull/4)

**理解チェック：** SHA-256が一致していても、公開鍵の指紋が公式資料と異なったら、USBに書き込んでよいだろうか？ 期待値の取得元と署名の役割を意識して考える。

編集環境：Work Cloud。実機観測は所有者のWindows・新Linux実機。新たに整理したコマンド例の全てを実機で再実行したわけではない。v0.1はDraft PR #5に登録済み。本版の正式採用・実機インストール・EAM正式認定は未実施。

## 13　VentoyでGRUBを可視化する（今回の実機成功手順）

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

この比較でGRUB表示成功とカーネル起動成功を分離した。nomodesetなしでは黒画面、追加で成功したが、故障箇所・原因ドライバは未確定。GPU利用表示は全グラフィックス機能、KMS、CUDA計算や高負荷の正常動作を保証しない。USB内ISOの真正性は保持され、内蔵SSDはインストールしていない。

### Windows PowerShell：GRUB設定を読んで一時変更
元の検証済みISOを読み取り専用でマウントし、ドライブ文字を確認する。

~~~powershell
$iso = "$HOME\Downloads\omarchy-4.6.1-x86.iso"
$v = Mount-DiskImage -ImagePath $iso -Access ReadOnly -PassThru | Get-Volume
$v | Format-Table DriveLetter,FileSystemLabel,Size
Get-Content "$($v.DriveLetter):\boot\grub\grub.cfg"
~~~

実物ISOでは `terminal_output gfxterm`、`timeout=0`、`timeout_style=hidden`。GRUBの文字表示に切り替え、自動起動を止めるための変更はPowerShellのメモリ上で行う。下は**今回の版で実行済み**の3置換。別バージョンでは元のブロック構造を確認し、一致しない場合は中止する。

~~~powershell
$cfg = Get-Content "$($v.DriveLetter):\boot\grub\grub.cfg" -Raw
$cfg = $cfg -replace '(?ms)^# Use graphics-mode output\r?\n.*?(?=^# Enable serial console)', "terminal_input console`nterminal_output console`n`n"
$cfg = $cfg -replace '(?m)^timeout=0\r?$', 'timeout=-1'
$cfg = $cfg -replace '(?m)^timeout_style=hidden\r?$', 'timeout_style=menu'
$cfg
~~~

`terminal_input console`・`terminal_output console`・`timeout=-1`・`timeout_style=menu`があり、元のlinux行・UUID・live_initrdが維持されていることを目視確認する。今回は `serial` ブロックは保持した。Linux引数にはまだnomodesetを追加しない。

### Windows PowerShell：Ventoyデータ領域へ登録
[Boot Conf Replace Plugin](https://www.ventoy.net/en/plugin_bootconf_replace.html)に従う。設定置換はnormal modeのみ有効。GRUB2 modeやmemdisk modeでは使えない。
実機のD:を決め打ちしない。今回はD:が専用32GB Ventoyであると事前確認済み。別端末では次の出力でUSB・容量・ラベルを照合してからD:を訂正する。

~~~powershell
Get-Disk | Format-Table Number,FriendlyName,BusType,Size
Get-Volume | Format-Table DriveLetter,FileSystemLabel,FileSystem,Size
~~~

次は今回の実機成功ブロック。既存設定がある場合は上書きせず停止して、構造とバックアップを確認すること。

~~~powershell
& {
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

実機では20:59 JSTに `omarchy-debug.cfg` 2936 bytes、`ventoy.json` 299 bytesの作成・表示を確認（ファイルの実バイト採取・SHA-256は未実施）。ファイルを確認してからISOを解除、USBを安全に取り外す。

~~~powershell
Dismount-DiskImage -ImagePath $iso
~~~

### GRUB画面で診断起動
1. 新PCでF11→UEFI USB→Ventoy→Omarchy→normal mode。
2. 文字GRUBメニューが表示されたら E。Returnは直ちに標準起動するため注意。
3. linux行の論理的末尾（今回 `intel_idle.states_off=0x3fc`）に半角スペースと `nomodeset` を追加。他の行は変更しない。
4. Ctrl+XまたはF10でその起動だけを実行する。歓迎画面でSpaceを押す。Returnはインストールの入口であり、対象の消去確認までは進めない。
5. ライブ起動後、実際の起動引数を確認する。再起動でE編集が失われることに注意。

~~~bash
cat /proc/cmdline
lspci -nnk
nvidia-smi
~~~

参考：[Linux kernel parameters](https://docs.kernel.org/admin-guide/kernel-parameters.html) / [Omarchy Issue #7045](https://github.com/omacom/omarchy/issues/7045)（RTX 5060 Tiで同種の報告、同一原因の証明ではない）。GRUB文字表示とnomodesetの切分けは今回の実機で成功。永続インストール後の起動では別のブートローダー設定が使われる場合があるため、診断設定の継承を前提にしない。

## 14　ライブ環境受入試験と次の研究（v0.2時点の記録）
以下はv0.2当時の記録。最新の結果は第15〜18章を参照。まずライブ環境を活用して観測記録を採る。再起動で一時設定・ログが消える可能性があるため、公開用と本人限定の原本を区別して保存する。

| 項目 | 確認方法 | 状態 |
|---|---|---|
| 起動引数・GPU | cat /proc/cmdline、lspci -nnk、nvidia-smi | 限定PASS（写真） |
| 画面・解像度 | hyprctl monitors | 表示PASS、解像度詳細未確認 |
| キーボード | Super+Space→Setup→Keyboard→Keyboard Inputs（メニューは版差あり） | US配列を観測、Japanese設定未完了 |
| 無線・ネット | nmcli device status、必要に応じ接続確認 | Omarchy未試験 |
| 音声 | 出力デバイス選択と短い再生 | 未試験 |
| ディスク識別 | lsblk -o NAME,SIZE,MODEL,TRAN | Ubuntuで先行確認、Omarchy未試験 |
| カーネル・ドライバログ | uname -r、journalctl -b -k --no-pager | 完全な生ログ未取得 |
| GPU加速・CUDA | 別途短い安全な試験と負荷評価 | 未試験 |

権限エラー時は無理に操作しない。診断ログにはユーザー名・シリアル・ネットワーク識別情報が含まれ得るため、公開前に別コピーをマスクする。日本語配列と日本語変換は別設定。

**次期提案（所有者承認済み・実装未済）**：
- 同一USB内で Normal / Safe Graphics (nomodeset) / Verbose Diagnostic Boot を選ぶ3方式診断メニューを研究する。既存の成功設定を別名で保存し、変更は一変数ずつ比較する。verboseはquietやloglevel等を切り分けて記録。元ISOは保持。
- インストール後の黒画面復旧方法（再起動・回復媒体・実際のブートローダーとパラメータ設定）を事前に確認する。
- 外付け2TB SSDは外したまま、内蔵1TBの型番・容量・接続を確認。対象消去の個別明示承認が得られるまでは内蔵SSDへ書き込まない。
- 6部門：ハードウェアとドライバ、Linux基礎、起動復旧、Omarchy/UI、開発ローカルAI、独立保全運用。共同研究候補は Intelligent UI Museum／Visual Presentation Lab／Loading Museum／Execution Trust Lab／Git Preservation Gate／Storage Reliability Lab。登録と各共同実装は区別する。

理解チェック：GRUB表示成功、Linux起動成功、GPU認識・利用、GPUの全機能正常、インストール後の再起動成功はなぜそれぞれ別の判定か。

## 15　ライブ環境で受入試験を行う（v0.3追試）

### キーボードと日本語入力は別物
Omarchyメニュー（Super+Space）からキーボード配列 Japanese (JIS) を選ぶ。記号 | の入力を実際に確認する。Japanese入力メソッド（Fcitx5/Mozc）も別に設定する。画面やメニュー名は版に依存する。

~~~bash
omarchy setup input
~~~

Super+I、半角/全角等で切替し、ブラウザの入力欄でローマ字→ひらがな→漢字→確定、英数への復帰を検査する。今回はひらがなのChatGPT送信を確認したが、漢字変換と再起動後のIMEは未確認。ターミナルで貼り付けは Ctrl+Shift+V、コピーは Ctrl+Shift+C が一般的。Ctrl+C は処理中断（アプリや選択状態による差あり）。ライブ設定は永続化されない場合がある。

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
| RAM | 30 GiB利用可能総量、4.4 GiB使用、26 GiB available。搭載32GB仕様と整合、完全メモリ試験は未実施 |
| スワップ | zram0 8 GiB、使用0 |
| 内蔵SSD | nvme0n1 / WD Blue SN5100 1TB / 931.5 GiB / nvme |
| USB | sda / Victor USB 3.0 / 28.9 GiB / usb |
| 画面 | ViewSonic 1920×1080、DRM backend、hardware cursor true。現行リフレッシュレートは未確定 |

容量の単位に注意。1 TBの10進表記は約931 GiB。free の available は解放可能なキャッシュも含む見積もりであり、free だけで余裕を判断しない。外付け2TBは一覧に存在しなかった。名前は次回変わり得るので型番・容量・接続で選ぶ。

## 16　内蔵SSDへの導入と初回起動

**消去境界：** 全領域インストールは選択したディスクを消去する。対象と既存データの扱いを所有者が明示承認するまで進まない。外付けストレージを外し、USBと内蔵SSDを識別する。暗号化のパスワードは所有者自身が管理し、ログに残さない。

今回、WD Blue SN5100 1TBの全領域使用・既存データ消去を所有者が承認した。Ventoyの成功条件（normal mode＋設定置換＋一時nomodeset）で起動し、歓迎画面ではSpace（試用）ではなくReturn（導入開始）。インストール設定及び対象を再確認して進める。今回、所有者が操作を完了してから画像を報告したため、個々の選択画面・ディスク選択の直接証拠は未採取。インストーラー完了表示は **14.12秒**（全工程の計測値ではない）。完了画面の指示に従いUSBを取り外して再起動。初回デスクトップ表示を確認した。物理的なUSB取外しの写真はなく、後続のルート引数が導入環境を支持する。

参考：[Omarchy Getting Started](https://omarchy.org/manual/getting-started/) / [Omarchy ISO](https://github.com/omacom/omarchy-iso)。

### インストール後の診断（読み取り）
~~~bash
cat /proc/cmdline
nvidia-smi
~~~

23:25 JSTの所有者貼付：ルートデバイスは /dev/mapper/root、rootfstype=btrfs、rootflags=subvol=@、cryptdevice/rd.luksの指定あり。識別子は非公開。nomodesetなし。通常起動時にRTX 5060、NVIDIA-SMI/KMD 620.85.02、CUDA UMD 13.5、VRAM 458/8151 MiB、GPU 30℃、9/145W、GPU-Util 0%、Disp.A Onを確認。Hyprland、quickshell、XwaylandのGPU使用が表示された。名称が途中省略されたC+Gプロセスの同定はしていない。CUDA UMD値はCUDA実演算の合格を意味しない。

事実は「ライブ起動はnomodesetで回避、導入後はnomodesetなしで起動」。根本原因、特定KMS構成、インストール後の永続ブート設定の詳細は未確定。黒画面再発時は直ちに再インストールせず、復旧媒体と実際のブートローダーを調べる。

## 17　永続設定・再起動後のネットワーク受入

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

## 18　GitHubへの移行と次の受入ゲート

ブラウザでは通常のGitHubサイトを利用できる。まずネットワークの疎通とツールの有無を分離する。以下は新PCでの確認用（今回まだ実行していない）。認証情報をチャットに貼らない。

~~~bash
curl -I --max-time 15 https://github.com
git --version
git ls-remote https://github.com/tetsujisugimori-coder/linux-power-lab.git HEAD
gh --version
~~~

URLへHTTP応答があれば到達、git ls-remoteがHEADを返せばGitの読取経路を確認。非公開リポジトリでは認証が別途必要。GitHub CLIが存在する場合、gh auth status で認証状態を確認する。必要な認証は本人操作で行う。既存方針どおり mainへの直接変更は禁止し、作業ブランチ・PR経由とする。今回の登録作業はChatGPT側（Work Cloud・GitHub連携）で行う。新PC自身のGitHub認証・Git/gh実動作は未実証。

| 受入区分 | v0.3時点 |
|---|---|
| 基本導入・SSD環境表示 | 限定PASS（完了画面、再起動後表示、暗号化ルート引数） |
| 通常起動・GPU認識とデスクトップ利用 | 限定PASS（実出力） |
| 日本語・音声 | ライブ限定PASS、導入後再確認・漢字変換未確認 |
| ネットワーク | IPv4/IPv6短時間疎通PASS、自動接続設定PASS、無介入反復未確認 |
| 原証拠 | 写真と会話記録を分離、固定ZIPと再取得照合を別保全票で管理 |
| 正式受入 | HOLD（反復起動、長時間試験、GPU/CUDA演算、更新、独立技術審査、CI、物理保全基盤認定） |

次期：Git/gh/Codex CLI・Node/Python・Ollama/CUDA、開発環境、独立バックアップ、起動復旧経路、3方式診断メニューを段階的に研究する。6部門および横断共同研究候補を継続。更新は復旧経路とバックアップ確認後、1工程ずつ進める。この版は技術中間成果であり、採用・マージを意味しない。

理解チェック：AUTOCONNECTが「はい」と、一度接続済みになったこと、無介入で何度も自動接続できることは、なぜ別の試験か。
