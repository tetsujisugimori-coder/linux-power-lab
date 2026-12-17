#!/usr/bin/env python3
"""Build a portable HTML from versioned guide.json and optional prototype app.js."""
from argparse import ArgumentParser
from html import escape
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit

DIR = Path(__file__).resolve().parent
TITLE = "Omarchy & Linux Reference v0.2"
BASE = "Omarchy-Linux-Reference-v0.2"

def esc(s):
    return escape(str(s), quote=True)

def valid_id(s):
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_\-.]{0,91}", s):
        raise ValueError(f"Unsafe or ambiguous ID: {s!r}")
    return s

def paragraphs(s):
    return ''.join('<p>'+esc(t).replace('\n', '<br>')+'</p>' for t in str(s).split('\n\n') if t.strip())

def block_html(b):
    bits = [f'<section class="block" id="{valid_id(b["id"])}"><h3>{esc(b["title"])}</h3>', paragraphs(b.get("text", ""))]
    if b.get("kind") == "command" and b.get("command"):
        bits.append(f'<dl class="cmd-details"><dt>入力場所</dt><dd>{esc(b.get("platform") or "指定の環境")}</dd></dl><pre><code>{esc(b["command"])}</code></pre>')
        if b.get("expected"): bits.append(f'<p><strong>期待される結果：</strong>{esc(b["expected"])}</p>')
        if b.get("stop"): bits.append(f'<p class="stop"><strong>停止条件：</strong>{esc(b["stop"])}</p>')
        bits.append(f'<button type="button" class="command-open no-print" data-target="{valid_id(b["id"])}" hidden>このコマンドを手入力モードで見る</button>')
    bits.append('</section>')
    return ''.join(bits)

def source(s):
    href = str(s["url"])
    if urlsplit(href).scheme != "https": raise ValueError(f"Expected an HTTPS source: {href}")
    return f'<li><a href="{esc(href)}">{esc(s["title"])}</a><span class="url-print">{esc(href)}</span> {esc(s.get("note", ""))}</li>'

def build(data, print_output=False):
    chapters = data["chapters"]
    if len(chapters) != 15: raise ValueError("Expected all 15 chapters.")
    used = {"top", "main", "manual", "manual-select", "manual-key", "manual-copy", "manual-status", "manual-command", "manual-display", "manual-expected", "manual-stop", "manual-purpose", "manual-platform", "network-lab", "sources", "studio", "guide-data"}
    for c in chapters:
        for it in (c, *c["blocks"]):
            uid = valid_id(it["id"])
            if uid in used: raise ValueError(f"Duplicated HTML id: {uid}")
            used.add(uid)
    styles = (DIR/"reference.css").read_text(encoding="utf-8")
    manual_script = (DIR/"manual.js").read_text(encoding="utf-8")
    app_file = DIR/"app.js"
    app = app_file.read_text(encoding="utf-8") if app_file.is_file() and not print_output else ""
    # A literal closing script token would terminate the inline script HTML parser.
    for script in (app, manual_script):
        if re.search(r"</script", script, re.I): raise ValueError("Unexpected closing script token in JavaScript")
    data_text = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<","\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    nav = "".join(f'<li><a href="#{valid_id(c["id"])}">{esc(c["title"])}</a></li>' for c in chapters)
    body = "".join(f'<section class="chapter" id="{valid_id(c["id"])}"><header><span class="overline">CH {i:02}</span><h2>{esc(c["title"])}</h2></header>' + "".join(block_html(b) for b in c["blocks"]) + f'<p class="toplink no-print"><a href="#top">↑ 目次へ</a></p></section>' for i,c in enumerate(chapters,1))
    net = ''.join(f'<section class="smallcard"><h3>{esc(z["title"])}</h3>{paragraphs(z["text"])}</section>' for z in data.get("network", []))
    refs = "".join(source(s) for s in data.get("sources", []))
    noscript = ('注釈・ノート生成の操作にはJavaScriptが必要です。本文とコマンドはそのまま読めます。' if app else 'こちらは手引きです。注釈・ノート機能は印刷版には収録しません。' if print_output else 'この版は手引きが先行しています。学習ノート試作はまだ組み込まれていません。')
    fallback = f'<noscript><p>{noscript}</p></noscript>' if app else f'<p>{noscript}</p>'
    return f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(TITLE)}</title>
<style>{styles}</style></head>
<body id="top" class="{'print-edition' if print_output else 'reference'}">
<a class="skip no-print" href="#main">本文に移動</a>
<header class="hero"><div class="wrapper">
<p class="overline">LINUX POWER LAB <span aria-hidden="true">/</span> 実機セットアップ・学習リファレンス</p>
<h1>{esc(TITLE)}</h1>
<p class="lede">PCがまだ起動していなくても、この手引きから確認できます。先に起動媒体と接続を確かめ、インストールは内蔵SSDを特定してから進めます。</p>
<p class="version">2026年12月16日到着予定の構成向け · 実機未試験 · 公式資料の対象版とPC固有の未確認事項を区別</p>
<div class="callout" role="note"><strong>SSD消去は2回、対象は別です。</strong> Windowsで起動媒体を書き込むと外付け2 TBを、Omarchyの全ディスクインストールを確定すると選んだ内蔵1 TBを消去します。容量・型番・可能ならシリアルで対象を識別できないときは進まないでください。</div>
<nav class="pills no-print" aria-label="主要機能"><a href="#{valid_id(chapters[1]['id'])}">到着前の準備</a><a href="#network-lab">ネットワーク診断</a><a href="#manual">手入力モード</a><a href="#studio">学習ノート</a></nav>
</div></header>
<main class="wrapper" id="main">
<nav class="contents" aria-label="章の目次"><h2>目次</h2><ol>{nav}</ol></nav>
<section class="chapter no-print" id="manual"><header><span class="overline">PHONE MODE</span><h2>手入力モード</h2></header>
<p>Linux機がまだ使えないときは、このスマートフォン画面を横に置いて入力します。この端末にコピーした文字列が別のPCのクリップボードに入るわけではありません。オフラインでも本文・コマンドを読めますが、外部の出典リンクにはネット接続が必要です。</p>
<noscript><p>操作機能は使えません。各章の固定表示から、必要なコマンドを1つずつ確認できます。</p></noscript>
<div id="manual-ui" hidden>
<label for="manual-select">コマンドを選ぶ</label><select id="manual-select"></select>
<p id="manual-platform"></p><p id="manual-purpose"></p>
<pre class="manual-display" aria-label="入力用コマンド"><code id="manual-command"></code></pre>
<div class="pills"><button type="button" id="manual-copy">コピー</button><button type="button" id="manual-spaces" aria-pressed="false">空白位置を見る</button><button type="button" id="manual-prev">前のコマンド</button><button type="button" id="manual-next">次のコマンド</button></div>
<p id="manual-status" class="status-message" role="status" aria-live="polite"></p>
<p id="manual-space-legend" hidden><code>·</code> は半角スペースの位置です。実際の入力・コピーにこの記号は含まれません。</p>
<p id="manual-key">半角英数字の入力モードに切り替え、<kbd>Space</kbd> は空白、<kbd>Enter</kbd> は確定。貼り付け先が同じ端末でない場合は表示を見ながら手入力してください。</p>
<dl class="manual-detail"><dt>期待される結果</dt><dd id="manual-expected"></dd><dt>進む条件・止まる条件</dt><dd id="manual-stop"></dd></dl>
</div></section>
{body}
<section class="chapter" id="network-lab"><header><span class="overline">CONNECTION LAB</span><h2>ネットワーク診断</h2></header>{net}<p class="toplink no-print"><a href="#top">↑ 目次へ</a></p></section>
<section class="chapter no-print" id="studio"><header><span class="overline">LEARNING STUDIO · 限定試作</span><h2>学習ノートと教材注釈</h2></header>{fallback}</section>
<section class="chapter" id="sources"><header><span class="overline">REFERENCES</span><h2>主な出典</h2></header><ol class="references">{refs}</ol></section>
</main><footer class="wrapper"><p>Linux Power Lab · {esc(TITLE)} · 実機の型番、無線、起動、物理iPhoneは未確認。</p></footer>
<script id="guide-data" type="application/json">{data_text}</script>
<script>{manual_script if not print_output else ""}</script>
{f"<script>{app}</script>" if app else ""}
</body></html>'''

def fallback_pdf(data, destination, temp):
    """Print the same source content via MuPDF when Chromium is not runnable."""
    import fitz
    from fontTools import subset
    from fontTools.ttLib import TTFont
    # Content is encoded from the same structured Japanese source used by HTML.
    title = f'<h1>{esc(TITLE)}</h1>'
    intro = '<p class="meta">LINUX POWER LAB / セットアップ手引き / 2026年12月16日到着予定 / 実機未試験</p><p class="warning"><b>SSD消去は2回、対象は別です。</b> 起動媒体の作成では外付け2 TB、全ディスクインストールでは選択した内蔵1 TBが消去対象です。型番・容量・可能ならシリアルで区別できない場合は確定しないでください。</p>'
    units = [title, intro, '<h2>目次</h2>', '<p>' + '　／　'.join(esc(c['title']) for i,c in enumerate(data["chapters"],1)) + '</p>']
    for i,c in enumerate(data["chapters"],1):
        units.append(f'<h2>{esc(c["title"])}</h2>')
        for b in c["blocks"]:
            cmd = ''
            if b.get("kind") == "command" and b.get("command"):
                cmd = f'<p class="caption">入力場所：{esc(b.get("platform") or "指定の環境")}</p><p class="code">{esc(b["command"])}</p>'
                if b.get("expected"): cmd += f'<p><b>期待される結果：</b>{esc(b["expected"])}</p>'
                if b.get("stop"): cmd += f'<p class="stop"><b>停止条件：</b>{esc(b["stop"])}</p>'
            units.append(f'<div class="unit"><h3>{esc(b["title"])}</h3>{paragraphs(b.get("text",""))}{cmd}</div>')
    units.append('<h2>ネットワーク診断</h2>')
    for b in data.get("network",[]):
        units.append(f'<div class="unit"><h3>{esc(b["title"])}</h3>{paragraphs(b["text"])}</div>')
    units.append('<h2>主な出典</h2>')
    for item in data.get("sources",[]):
        units.append(f'<div class="unit source"><p><a href="{esc(item["url"])}">{esc(item["title"])}</a>　{esc(item.get("note",""))}</p><p class="address">{esc(item["url"])}</p></div>')
    body = '<body lang="ja">' + ''.join(units) + '</body>'
    from html import unescape
    all_text = unescape(re.sub(r"<[^>]+>", "", body))
    for weight in ("Regular", "Bold"):
        f = Path(f"/usr/share/fonts/opentype/noto/NotoSansCJK-{weight}.ttc")
        font = TTFont(f, fontNumber=0)
        if " JP" not in font["name"].getDebugName(1):
            raise RuntimeError("JP CJK font unavailable")
        featured = subset.Subsetter(options=subset.Options(retain_gids=True,layout_features=[]))
        featured.populate(text=all_text+"0123456789")
        featured.subset(font)
        font.save(temp/(weight+".otf"))
    css = """
    @font-face {font-family:JP; src:url(Regular.otf)}
    @font-face {font-family:JP; font-weight:bold; src:url(Bold.otf)}
    body {font-family:JP; color:#192927; font-size:9.4pt; line-height:1.53}
    h1 { font-size:25pt; margin:0 0 8pt; color:#173f35; }
    h2 { font-size:14pt; margin:9pt 0 4pt; background:#edf2ef; border-left:3pt solid #247059; padding:2pt 5pt; page-break-after:avoid; }
    h3 { font-size:10.4pt; margin:5pt 0 1pt; page-break-after:avoid; }
    p { margin:1pt 0 4pt; }
    a { color:#13503d; }
    .warning {border:1.2pt solid #7a2a0d; background:#fff5e5; color:#671b07; padding:7pt; margin:5pt 0;}
    .stop {color:#671b07;}
    .code { font-family:monospace; font-size:8.9pt; border:0.5pt solid #bac8c3; padding:3pt 5pt; background:#f0f5f2; }
    .caption,.meta {font-size:8pt; color:#375a50;}
    .unit { page-break-inside:avoid; }
    .source p { padding:0; margin:1pt 0; }
    .address {font-size:7.3pt; color:#2b4c43;}
    """
    st = fitz.Story(body, css, archive=fitz.Archive(str(temp)))
    raw = temp/"print-raw.pdf"
    writer = fitz.DocumentWriter(str(raw))
    page = fitz.paper_rect("a4")
    st.write(writer, lambda *_: (page, page + (42,40,-42,-45), None))
    writer.close()
    with fitz.open(str(raw)) as doc:
        doc.set_metadata({"title":TITLE,"author":"Linux Power Lab","subject":"Omarchy setup reference: all 15 chapters and network troubleshooting"})
        for i,p in enumerate(doc,1):
            p.draw_line((42,806),(553,806),color=(.55,.65,.60),width=.45)
            p.insert_text((42,820),"Linux Power Lab / Omarchy & Linux Reference v0.2",fontsize=7.5,color=(.21,.34,.29))
            p.insert_text((530,820),f"{i} / {len(doc)}",fontsize=7.5,color=(.21,.34,.29))
        doc.save(str(destination), garbage=4, deflate=True)

def main():
    parser = ArgumentParser()
    parser.add_argument("--pdf", action="store_true")
    parser.add_argument("--require-studio", action="store_true")
    args = parser.parse_args()
    if args.require_studio and not (DIR/"app.js").is_file():
        parser.error("app.js is not present; do not distribute as the integrated release.")
    data = json.loads((DIR/"guide.json").read_text(encoding="utf-8"))
    (DIR/(BASE+".html")).write_text(build(data), encoding="utf-8")
    if args.pdf:
        chromium = os.environ.get("CHROMIUM") or shutil.which("chromium") or shutil.which("chromium-browser") or shutil.which("google-chrome")
        with tempfile.TemporaryDirectory(prefix="omarchy-print-") as td:
            temp = Path(td)
            html = temp/"guide.html"
            html.write_text(build(data, print_output=True), encoding="utf-8")
            # No JavaScript or remote resources in the print edition.
            destination=DIR/(BASE+".pdf")
            try:
                if not chromium: raise FileNotFoundError("Chromium executable not available")
                subprocess.run([chromium, "--headless", "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu",
                   "--disable-background-networking", "--disable-sync", "--no-pdf-header-footer",
                   f"--user-data-dir={temp/'profile'}", f"--print-to-pdf={destination}", html.as_uri()],
                   env={**os.environ,"XDG_CACHE_HOME": str(temp/"cache")},check=True,capture_output=True,timeout=12)
                print("PDF: Chromium")
            except (OSError, subprocess.SubprocessError):
                fallback_pdf(data, destination, temp)
                print("PDF: PyMuPDF/Noto Sans CJK JP fallback")
if __name__ == "__main__":
    main()
