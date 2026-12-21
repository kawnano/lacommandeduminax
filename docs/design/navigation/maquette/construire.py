"""Assemble la maquette : python3 construire.py <dossier de sortie>. Puis ouvrir index.html (ou application.html seule).
Les pages du site sont des captures (pages/), les styles sont figés (site.css) ; les images de la bande viennent de public/."""
import re, shutil, sys
from pathlib import Path
ici = Path(__file__).resolve().parent
public = ici.parents[3] / "public"
sortie = Path(sys.argv[1]).resolve()
sortie.mkdir(parents=True, exist_ok=True)
pages = "".join(f'<template id="p-{p.stem}">{p.read_text()}</template>\n' for p in sorted((ici / "pages").glob("*.html")))
(sortie / "application.html").write_text((ici / "application.html").read_text().replace("<!--PAGES-->", pages))
textes = [pages]
for n in ["index.html", "site.css", "app.css", "app.js"]:
    shutil.copy(ici / n, sortie / n); textes.append((ici / n).read_text())
for d in ["objets", "figurine", "icones"]:
    shutil.copytree(ici / d, sortie / d, dirs_exist_ok=True)
voulus = set(re.findall(r"(?:partage|bande|polices|decor|jeux|awards)/[\w./-]+\.(?:webp|woff2|png|jpg|svg)", "\n".join(textes)))
voulus |= {"bande/portraits/nain-128.webp"} | {f"bande/entiere/{p}.webp" for p in ("chat", "gobelin", "nain", "ours", "fee")} | {f"bande/tetes/{p}.webp" for p in ("nain", "parrain", "chat", "gobelin")}
for v in sorted(voulus):
    if (public / v).exists():
        (sortie / v).parent.mkdir(parents=True, exist_ok=True); shutil.copy(public / v, sortie / v)
    else: print("absent :", v)
