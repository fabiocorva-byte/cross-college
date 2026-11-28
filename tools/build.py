#!/usr/bin/env python3
"""Construit public/ à partir de src/ : python3 tools/build.py"""
import json, os, re, shutil, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda f: os.path.join(ROOT, "src", f)
OUT = os.path.join(ROOT, "public")
os.makedirs(OUT, exist_ok=True)
read = lambda f: open(S(f), encoding="utf-8").read()

empty = json.load(open(S("defaults.json"), encoding="utf-8"))
svg = re.sub(r"\s*\n\s*", " ", read("icon.svg"))
inline = svg
for i in ("sky", "lag", "earth", "c"):
    inline = inline.replace(f'id="{i}"', f'id="lg{i}"').replace(f"url(#{i})", f"url(#lg{i})")
inline = inline.replace("<svg ", '<svg class="logo" aria-hidden="true" ', 1)

t = read("template.html")
t = t.replace("<!--__LOGO__-->", inline).replace("__FAVICON__", "data:image/svg+xml," + urllib.parse.quote(svg))
t = t.replace("/*__PDF__*/", read("pdfbibs.js"))
t = t.replace("/*__QRGEN__*/", read("qrgen.js")).replace("/*__CORE__*/", read("core.js"))
t = t.replace("/*__EMPTY__*/", json.dumps(empty, ensure_ascii=False))
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(t)

shutil.copy(S("sw.js"), os.path.join(OUT, "sw.js"))
shutil.copy(S("icon.svg"), os.path.join(OUT, "icon.svg"))
for s in (180, 192, 512):
    shutil.copy(S(f"icon-{s}.png"), os.path.join(OUT, f"icon-{s}.png"))
json.dump({"name": "Cross du collège", "short_name": "Cross", "start_url": "./", "display": "standalone",
           "background_color": "#f4f6fa", "theme_color": "#1d3f8f",
           "icons": [{"src": "icon-180.png", "sizes": "180x180", "type": "image/png"},
                     {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                     {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                     {"src": "icon.svg", "sizes": "any", "type": "image/svg+xml"}]},
          open(os.path.join(OUT, "manifest.webmanifest"), "w", encoding="utf-8"), ensure_ascii=False)
open(os.path.join(OUT, "_headers"), "w").write("/*\n  X-Robots-Tag: noindex, nofollow\n/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/data.json\n  Cache-Control: no-cache\n")
print("public/ construit")
