#!/usr/bin/env python3
"""Buduje pliki wynikowe Menedżerskiego Panelu Zarządzania z katalogów css/ i js/.

  dist/panel.html       - jeden samodzielny plik (można otworzyć dwuklikiem, bez serwera)
  dist/artifact.html    - ten sam kod w postaci fragmentu strony do publikacji jako artefakt

  Użycie:
    python3 tools/build.py            - zbuduj dist/panel.html i dist/artifact.html
    python3 tools/build.py --check    - tylko porównaj wygenerowany dist/panel.html
                                        z istniejącym plikiem; kod 1, gdy się różnią
                                        (nic nie nadpisuje).
"""
import re
import sys
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = (root / "index.html").read_text(encoding="utf-8")
css = (root / "css/app.css").read_text(encoding="utf-8")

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

fonts_m = re.search(r'<link rel="stylesheet" href="(https://fonts\.googleapis\.com[^"]+)">', src)
fonts = fonts_m.group(1) if fonts_m else ""
body = re.search(r"<body>(.*?)<script", src, re.S).group(1).strip()

full = f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Menedżerski Panel Zarządzania</title>
<link rel="stylesheet" href="{fonts}">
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
    sys.exit(0)

(root / "dist").mkdir(exist_ok=True)
(root / "dist/panel.html").write_text(full, encoding="utf-8")

fragment = f"""<title>Menedżerski Panel Zarządzania</title>
<link rel="stylesheet" href="{fonts}">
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
