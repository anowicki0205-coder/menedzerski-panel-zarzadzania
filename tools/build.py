#!/usr/bin/env python3
"""Buduje pliki wynikowe Menedżerskiego Panelu Zarządzania z katalogów css/ i js/.

  dist/panel.html       - jeden samodzielny plik (można otworzyć dwuklikiem, bez serwera)
  dist/artifact.html    - ten sam kod w postaci fragmentu strony do publikacji jako artefakt

  Użycie:
    python3 tools/build.py            - zbuduj dist/panel.html i dist/artifact.html
    python3 tools/build.py --check    - tylko porównaj wygenerowany dist/panel.html
                                        z istniejącym plikiem; kod 1, gdy się różnią
                                        (nic nie nadpisuje). Po sprawdzeniu dist
                                        uruchamia też testy: node tools/test.js.
"""
import re
import shutil
import subprocess
import sys
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = (root / "index.html").read_text(encoding="utf-8")
css = (root / "css/app.css").read_text(encoding="utf-8")
# Fonty są zbundlowane lokalnie (css/fonts.css, data: URI) — panel nie
# zależy od Google Fonts i działa offline. Brak pliku = błąd budowania.
fonts_path = root / "css/fonts.css"
if not fonts_path.is_file():
    print("Błąd: brak css/fonts.css (fonty zbundlowane lokalnie)", file=sys.stderr)
    sys.exit(1)
fonts_css = fonts_path.read_text(encoding="utf-8")
assert "</style" not in fonts_css.lower(), "css/fonts.css zawiera sekwencję </style"
css = fonts_css + "\n" + css

scripts = re.findall(r'<script src="([^"]+)"></script>', src)
if not scripts:
    print("Błąd: nie znaleziono żadnych <script src=...> w index.html", file=sys.stderr)
    sys.exit(1)
for s in scripts:
    if not (root / s).is_file():
        print(f"Błąd: brak pliku skryptu: {s} (wskazanego w index.html)", file=sys.stderr)
        sys.exit(1)
js = "\n".join((root / s).read_text(encoding="utf-8") for s in scripts)
assert "</script" not in js.lower(), "kod JS zawiera sekwencję </script"
assert "</style" not in css.lower(), "kod CSS zawiera sekwencję </style"

if re.search(r'fonts\.googleapis\.com|fonts\.gstatic\.com', src):
    print("Błąd: index.html wciąż odwołuje się do Google Fonts — fonty mają być zbundlowane lokalnie (css/fonts.css)", file=sys.stderr)
    sys.exit(1)
body = re.search(r"<body>(.*?)<script", src, re.S).group(1).strip()

full = f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Menedżerski Panel Zarządzania</title>
<style>
{css}
</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>
"""

if "--check" in sys.argv[1:]:
    panel = root / "dist" / "panel.html"
    if not panel.is_file():
        print("Błąd: dist/panel.html nie istnieje — uruchom build bez --check", file=sys.stderr)
        sys.exit(1)
    if panel.read_text(encoding="utf-8") != full:
        print("Błąd: dist/panel.html jest nieaktualny względem źródeł — uruchom python3 tools/build.py", file=sys.stderr)
        sys.exit(1)
    print("OK: dist/panel.html jest aktualny")
    # Testy jednostkowe (tools/test.js) są częścią sprawdzenia: --check
    # ma wyłapywać regresje logiki, nie tylko nieświeży dist.
    node = shutil.which("node")
    if not node:
        print("Ostrzeżenie: brak node — testy tools/test.js pominięte", file=sys.stderr)
        sys.exit(0)
    r = subprocess.run([node, "tools/test.js"], cwd=root)
    if r.returncode != 0:
        print("Błąd: testy tools/test.js nie przeszły", file=sys.stderr)
        sys.exit(1)
    sys.exit(0)

(root / "dist").mkdir(exist_ok=True)
(root / "dist/panel.html").write_text(full, encoding="utf-8")

fragment = f"""<title>Menedżerski Panel Zarządzania</title>
<style>
{css}
</style>
{body}
<script>
{js}
</script>
"""
(root / "dist/artifact.html").write_text(fragment, encoding="utf-8")
print("OK:", len(full) // 1024, "KB")
