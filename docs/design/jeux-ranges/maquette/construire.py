"""Monte la maquette dans un dossier : la page Jeux telle que le site la rend, ses styles et ses images, puis les rangements.

    SIMULATION_PHASE=vote SIMULATION_COMPTE=coureur npx next dev -p 3100      # dans un autre terminal
    python3 construire.py <page capturée.html> <dossier de sortie>
"""
import os, re, shutil, sys, urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.abspath(os.path.join(ICI, "../../../../public"))
SITE = "http://localhost:3100"
source, sortie = sys.argv[1], sys.argv[2]
os.makedirs(sortie, exist_ok=True)

page = open(source, encoding="utf-8").read()
css = "\n".join(urllib.request.urlopen(SITE + u).read().decode() for u in re.findall(r'<link rel="stylesheet" href="([^"]+)"', page))
corps = page[page.index("<body") : page.index("</body>")]
for motif in (r"<link[^>]*>", r"<script.*?</script>", r"<nextjs-portal.*?</nextjs-portal>", r"<next-route-announcer.*?</next-route-announcer>"):
    corps = re.sub(motif, "", corps, flags=re.S)
# Une seule taille par image : la plus grande utile à la maquette.
corps = re.sub(r'(/jeux/affiches/\w+)\.webp(\?v=\w+)?" srcset="[^"]*"', r'\1-moyen.webp"', corps)
corps = re.sub(r' (?:srcset|sizes)="[^"]*"', "", corps)


def ranger(texte):
    """Les adresses du site deviennent relatives, et le fichier suit."""

    def un(m):
        chemin = m[1]
        if not os.path.isfile(os.path.join(PUBLIC, chemin)):
            return m[0]
        os.makedirs(os.path.join(sortie, os.path.dirname(chemin)), exist_ok=True)
        shutil.copy(os.path.join(PUBLIC, chemin), os.path.join(sortie, chemin))
        return chemin

    return re.sub(r"(?<![\w./])/((?:bande|menu|jeux|polices|decor|awards)/[\w./-]+\.\w+)(?:\?v=\w+)?", un, texte)


open(os.path.join(sortie, "site.css"), "w").write(ranger(css))
html = re.search(r"<html[^>]*>", page)[0]
open(os.path.join(sortie, "page.html"), "w").write(
    f'<!DOCTYPE html>\n{html}<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Jeux</title>'
    f'<link rel="stylesheet" href="site.css"><link rel="stylesheet" href="rangements.css"></head>\n{ranger(corps)}\n<script src="rangements.js"></script>\n</body></html>'
)
for f in ("rangements.css", "rangements.js", "index.html"):
    shutil.copy(os.path.join(ICI, f), sortie)
shutil.copytree(os.path.join(ICI, "../icones/images"), os.path.join(sortie, "rangements"), dirs_exist_ok=True)
shutil.copy(os.path.join(PUBLIC, "bande/portraits/coureur-noel-256.webp"), os.path.join(sortie, "rangements/logo.webp"))
