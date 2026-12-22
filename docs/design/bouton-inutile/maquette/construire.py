"""Assemble la maquette du bouton inutile : python3 construire.py <dossier de sortie>, puis ouvrir index.html par un petit serveur.
accueil.html et site.css sont une capture de l'accueil du site (22/12, données simulées) ; images, polices et figurines 3D viennent de public/."""
import base64, json, re, shutil, subprocess, sys
from pathlib import Path
ici = Path(__file__).resolve().parent
racine = ici.parents[3]
public = racine / "public"
sortie = Path(sys.argv[1]).resolve()
sortie.mkdir(parents=True, exist_ok=True)
sans = lambda t: re.sub(r"\?v=[0-9a-f]+", "", t)

accueil = sans((ici / "accueil.html").read_text()).replace('src="/', 'src="')
css = sans((ici / "site.css").read_text()).replace('url("/', 'url("').replace("url(/", "url(")
(sortie / "application.html").write_text((ici / "application.html").read_text().replace("<!--ACCUEIL-->", accueil))
(sortie / "site.css").write_text(css)
textes = [accueil, css]
for n in ["index.html", "surprises.css", "surprises.js"]:
    shutil.copy(ici / n, sortie / n); textes.append((ici / n).read_text())
shutil.copytree(ici / "objets", sortie / "objets", dirs_exist_ok=True)

voulus = set(re.findall(r"(?:menu|partage|bande|polices|decor|jeux|awards)/[\w./-]+\.(?:webp|woff2|png|jpg|svg)", "\n".join(textes)))
for v in sorted(voulus):
    if (public / v).exists():
        (sortie / v).parent.mkdir(parents=True, exist_ok=True); shutil.copy(public / v, sortie / v)
    else: print("absent :", v)

# Les figurines 3D, en texte (une page publiée ne sert pas de fichier .corps).
(sortie / "modeles").mkdir(exist_ok=True)
FIGURINES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "rat", "controleur", "fee", "dore"]
for f in FIGURINES:
    (sortie / "modeles" / f"{f}.json").write_text(json.dumps(base64.b64encode((public / f"bande/corps/{f}{'' if f == 'dore' else '-noel'}.corps").read_bytes()).decode()))

# Le moteur 3D commun et le son du site, tels quels (TypeScript traduit en JavaScript).
subprocess.run([racine / "node_modules/.bin/esbuild", ici / "moteurs.ts", "--bundle", "--format=iife", "--global-name=Moteurs", "--define:fetch=lireModele", f"--alias:@={racine / 'src'}", f"--outfile={sortie / 'moteurs.js'}", "--log-level=warning"], check=True)
