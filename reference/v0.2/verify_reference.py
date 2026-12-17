"""Independent of the interactive UI: validate the static distribution contract."""
from html.parser import HTMLParser
from pathlib import Path
from collections import Counter
import json
import re

root = Path(__file__).resolve().parent
guide = json.loads((root / 'guide.json').read_text())
sheet = json.loads((root / 'SETUP-DEVICE-TEST.json').read_text())
doc = (root / 'Omarchy-Linux-Reference-v0.2.html').read_text()

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.refs = []
        self.external_assets = []
        self.scripts = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs: self.ids.append(attrs['id'])
        if tag == 'a' and attrs.get('href', '').startswith('#'): self.refs.append(attrs['href'][1:])
        if tag == 'script': self.scripts += 1
        for key in ('src','srcset','poster'):
            if key in attrs: self.external_assets.append((tag, attrs[key]))
        if tag == 'link' and 'href' in attrs: self.external_assets.append((tag,attrs['href']))
p = Page()
p.feed(doc)
chap = guide['chapters']
cards = [b for c in chap for b in c['blocks'] if b['kind'] == 'command']
assert len(chap) == 15
assert len({b['id'] for c in chap for b in c['blocks']}) == sum(map(lambda c:len(c['blocks']),chap))
assert all(all(b.get(n) for n in ('command','expected','stop','platform')) and '\n' not in b['command'] and b['command'].isascii() for b in cards)
assert all(not re.search(r'(?i)(\bsudo\b|\bmkfs\b|\bwipefs\b|\bdd\b|\bshutdown\b)', b['command']) for b in cards)
assert not p.external_assets
assert not (set(p.refs) - set(p.ids)), set(p.refs) - set(p.ids)
dups = [i for i,n in Counter(p.ids).items() if n != 1]
assert not dups, dups
assert not re.search(r'(?i)\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon',doc)
assert all(x['status'] == 'NOT_TESTED' for x in sheet['checks'])
assert set(['guide-data','studio','manual-select']).issubset(p.ids)
assert '9421056d1963885737e2748ccd8e4c64776a04c335588c8dd70c97b621d4a594' in doc
assert '2TB' in doc and '1TB' in doc
print(f'PASS 12 静的条件 / {len(chap)}章 / {len(cards)}コマンド / {len(p.ids)}異なるDOM ID / {len(sheet["checks"])}未試験票')
