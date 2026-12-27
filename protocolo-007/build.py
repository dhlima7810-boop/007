#!/usr/bin/env python3
"""Monta protocolo-007/index.html (arquivo único, fontes embutidas, funciona offline)."""
import base64, pathlib
root = pathlib.Path(__file__).parent
src = root / "src"
fonts = [
    ("Cormorant Garamond", "normal", 500, "cormorant-garamond-latin-500-normal.woff2"),
    ("Cormorant Garamond", "italic", 500, "cormorant-garamond-latin-500-italic.woff2"),
    ("Cormorant Garamond", "italic", 600, "cormorant-garamond-latin-600-italic.woff2"),
    ("Barlow Condensed", "normal", 500, "barlow-condensed-latin-500-normal.woff2"),
    ("Barlow Condensed", "normal", 600, "barlow-condensed-latin-600-normal.woff2"),
    ("Inter", "normal", 400, "inter-latin-400-normal.woff2"),
    ("Inter", "normal", 500, "inter-latin-500-normal.woff2"),
]
face = ""
for fam, style, wt, f in fonts:
    b = base64.b64encode((src / "fonts" / f).read_bytes()).decode()
    face += (f"@font-face{{font-family:'{fam}';font-style:{style};font-weight:{wt};font-display:swap;"
             f"src:url(data:font/woff2;base64,{b}) format('woff2');}}\n")
css = (src / "styles.css").read_text()
js = "\n".join((src / n).read_text() for n in ["data.js", "bank.js", "planner.js", "figure.js", "content.js", "combinado.js", "fases.js", "vilao.js", "terra.js", "globe.js", "body.js", "fx.js", "opening.js", "app.js"])
html = (src / "template.html").read_text()
html = html.replace("/*__FONTS__*/", face).replace("/*__CSS__*/", css).replace("/*__JS__*/", js.replace("</script", "<\\/script"))
(root / "index.html").write_text(html)
print("index.html:", round(len(html) / 1024), "KB")
