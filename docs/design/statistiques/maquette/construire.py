"""Assemble la maquette : python3 construire.py <dossier de sortie>, puis ouvrir index.html.
Les styles du site sont figés (site.css) ; les images et les polices viennent de public/."""
import re, shutil, sys
from pathlib import Path
ici = Path(__file__).resolve().parent
public = ici.parents[3] / "public"
sortie = Path(sys.argv[1]).resolve(); sortie.mkdir(parents=True, exist_ok=True)
noms = ["index.html", "application.html", "site.css", "app.css", "app.js"]
for n in noms: shutil.copy(ici / n, sortie / n)
texte = "\n".join((ici / n).read_text() for n in noms)
voulus = set(re.findall(r"(?:bande|polices|menu)/[\w./-]+\.(?:webp|woff2)", texte))
voulus |= {f"bande/tetes/{f}.webp" for f in re.findall(r"tete\('(\w+)'\)", texte)} | {f"menu/{m}.webp" for m in ["maison", "trophee", "manette", "bazar"]}
for v in sorted(voulus):
    (sortie / v).parent.mkdir(parents=True, exist_ok=True); shutil.copy(public / v, sortie / v)
print(len(voulus), "images et polices")
