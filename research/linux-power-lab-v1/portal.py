from pathlib import Path
import html,json,sys
sim=Path('sim.js').read_text()
style="""<style>body{margin:auto;max-width:66rem;padding:1rem;font:17px/1.55 system-ui;background:#0f1d22;color:#dce9e3}a{color:#a2ecce}nav{display:flex;flex-wrap:wrap;gap:.5rem}nav a,button{padding:.8rem;border-radius:.4rem;background:#263b42;color:#ecf8f1;border:1px solid #52726d}button{font:inherit;cursor:pointer}section{border-block-start:1px solid #537b75;padding-block:.9rem}input{font:inherit;width:min(96%,35rem);padding:.5rem;color:#132d2a}pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:.6rem;background:#142b30;border-radius:.3rem}summary{cursor:pointer}small{color:#c3d5cc}code{color:#d2ec7a}</style>"""
rooms=[
('Linux教科書','<a href="#curriculum">13章を読む</a>。OSの仕組みから開発、GPUへ。'),
('Omarchy操作図鑑','4.6.1の公式説明：Super＋Spaceでメニュー、Super＋EnterでFoot、Super＋Ctrl＋Nでネットワーク。既存の手引きと構成資料はZIPに同梱。現物未試験。'),
('コマンド実験工房','操作版では<a href="#lab">合成ファイルで操作を試す</a>。'),
('ファイル構造図鑑','<pre>/ → home → student → notes → readme.txt</pre>絶対パスは / が起点。操作版の工房で実体・権限と差分を追う。'),
('PC診断工房','準備中。17項目の受入票はZIP。同じエラーでも画面、ドライバー、装置認識の順で切り分ける。'),
('OS比較工房','準備中。CPUが異なる2台をOSだけの差と考えない。固定条件表はZIP。'),
('ローカルAI工房','準備中。小規模モデルを候補に、起動・GPU利用・速度を別々に判断。'),
('保存・復旧工房','準備中。同期と独立した世代の保全を区別。コピー後は再取得・照合・隔離復元。'),
('ネットワーク工房','準備中。子機認識 → AP検出 → IP → DNS → 疎通、の順に調べる。'),
('学習ノート','準備中。教材ID＋版＋段落IDを添えて手元のノートへ転記。入力内容や進捗を保存する機能はない。'),
]
header='<!doctype html><html lang=ja><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Linux Power Lab｜第1次学習ポータル</title>'+style+'<h1>Linux Power Lab</h1><p>新PCの準備から、Linuxの操作・開発・保全へ。未試験の機種・導入を確認済みとは扱いません。</p>'
nav='<nav>'+''.join(f'<a href="#r{i}">{name}</a>' for i,(name,_) in enumerate(rooms,1))+'</nav>'
body=''.join(f'<section id="r{i}"><h2>{i:02}｜{name}</h2><p>{desc}</p></section>' for i,(name,desc) in enumerate(rooms,1))

def curriculum(chapter_path):
 if not chapter_path.is_file(): return ''
 rows=json.loads(chapter_path.read_text())
 E=lambda v:html.escape(str(v),quote=True)
 result='<section id="curriculum"><h2>Linux・Omarchy入門 13章</h2><p>導入・破壊的な媒体化・実PC操作は練習工房とは別です。</p>'
 assert len(rows)==13 and len({row['id'] for row in rows})==13
 for row in rows:
  result+=f'<details><summary>{E(row["id"])}｜{E(row["title"])}</summary><p>{E(row["objective"])}</p><pre>{E(row["diagram"])}</pre><p>覚え方：{E(row["mnemonic"])}</p><p>Windowsとの対応：{E(row["windows"])}</p>'
  for c in row["commands"]:
   result+=f'<p><code>{E(c["command"])}</code><br>期待結果：{E(c["expect"])}<br>停止条件：{E(c["stop"])}</p>'
  result+='<ul>'+''.join(f'<li>{E(x)}</li>' for x in row['hints'])+'</ul>'
  result+=f'<details><summary>確認：{E(row["quiz"]["prompt"])}</summary><p>{E(row["quiz"]["answer"])}</p></details><p>つまずいたら：{E(row["recovery"])}</p>'
  href=row["reference"]["url"]
  if href.startswith("https://"): result+=f'<p>参照：<a href="{E(href)}">{E(row["reference"]["title"])}</a></p>'
  result+='</details>'
 return result+'</section>'
body+=curriculum(Path(sys.argv[1]) if len(sys.argv)>1 else Path('chapters.json'))

entry='<p><a href="Linux-Power-Lab-Static.html">JavaScript不要の静的版</a>　<a href="#lab">コマンド工房へ</a>　<a href="#curriculum">入門教材へ</a></p>'
lab="""<section id=lab><h2>コマンド実験工房</h2><p>ブラウザー内の合成ファイルのみ対象。実機、外部通信、OSシェル、永続保存は使いません。再読込みで初期化されます。</p><p>対応：pwd、ls、cd、cat、head、tail、grep、wc、find、echo、mkdir、touch、cp、mv、rm、chmod、whoami、ps。chmodはファイルの数値権限のみ、読み取りは所有者ビットを限定模擬。psは合成固定表。主に基本形のみ。grepは正規表現でなく文字列一致。rmは仮想ファイルのみ、ディレクトリ削除や上書きなし。</p><details><summary>最初に試す</summary><ol><li><code>ls notes</code></li><li><code>cat notes/readme.txt</code></li><li><code>grep error notes/errors.log</code></li><li><code>cp notes/readme.txt copy.txt</code></li><li><code>chmod 600 copy.txt</code></li><li><code>rm copy.txt</code></li></ol></details><form id=console><label for=cmd>コマンド</label><br><input id=cmd autocomplete=off maxlength=300 placeholder="ls notes"><button>実行</button></form><button type=button id=reset>初期化</button><div aria-live=polite><p id=status></p><pre id=stdout aria-label=標準出力></pre><pre id=stderr aria-label=標準エラー></pre></div><h3>実行前後の差分</h3><pre id=diff></pre><h3>仮想ファイルツリー</h3><pre id=tree></pre><details><summary>実行履歴（直近20件）</summary><pre id=hist></pre></details><noscript>操作にはJavaScriptが必要です。上の静的版をご利用ください。</noscript></section>"""
ui="""
const lab=createLab(), q=id=>document.getElementById(id), history=[];
const display=(r)=>{q('status').textContent='終了コード '+r.status+' ／ '+r.cwd;q('stdout').textContent=r.stdout||'（出力なし）';q('stderr').textContent=r.stderr||'（エラーなし）';q('diff').textContent=r.changed.join('\\n')||'変更なし';q('tree').textContent=Object.keys(r.after).map(p=>r.permissions[p]+'  '+p).join('\\n');q('hist').textContent=history.join('\\n');};
q('console').addEventListener('submit',e=>{e.preventDefault();const v=q('cmd').value,r=lab.run(v);history.unshift(r.status+'  '+v);history.splice(20);display(r);});
q('reset').addEventListener('click',()=>{lab.reset();history.length=0;q('cmd').value='';display(lab.run('pwd'));q('cmd').focus();});display(lab.run('pwd'));
"""
Path('Linux-Power-Lab.html').write_text(header+entry+nav+lab+body+'<p><label for=lookup>章の検索</label> <input id=lookup placeholder=権限></p><script>'+sim+ui+"q('lookup').addEventListener('input',e=>{const v=e.target.value.toLowerCase();document.querySelectorAll('#curriculum > details').forEach(el=>el.hidden=!!v&&!el.textContent.toLowerCase().includes(v));});"+'</script>')
Path('Linux-Power-Lab-Static.html').write_text(header+nav+body.replace('<a href="#lab">合成ファイルで操作を試す</a>','合成ファイルで操作を試せます')+'<section><h2>操作するには</h2><p>同梱のLinux-Power-Lab.htmlを通常ブラウザーで開いてください。工房は仮想ファイルを使い、PCに書き込みません。</p></section>')
Path('START-LINUX-LAB.cmd').write_bytes(b'@echo off\r\nstart "" "%~dp0Linux-Power-Lab.html"\r\n')
