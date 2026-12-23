"""Assemble la maquette des secrets : python3 construire.py <dossier de sortie>, puis servir ce dossier.
pages/ et site.css viennent de capturer.mjs (le vrai site, données simulées) ; images, polices et modèles 3D viennent de public/."""
import base64, json, re, shutil, subprocess, sys
from pathlib import Path
ici = Path(__file__).resolve().parent
racine = ici.parents[3]
public = racine / "public"
sortie = Path(sys.argv[1]).resolve()
COMPAGNONS = Path("/mnt/project-files/explorations-2026-12-23/loges/compagnons3d")
shutil.rmtree(sortie, ignore_errors=True)
sortie.mkdir(parents=True)
relatif = lambda t: re.sub(r"\?v=[0-9a-f]+", "", t).replace('src="/', 'src="').replace('url("/', 'url("').replace("url(/", "url(").replace('srcset="/', 'srcset="').replace(", /", ", ")

pages = {p.stem: relatif(p.read_text()) for p in (ici / "pages").glob("*.html")}
cadre = pages.pop("cadre")
principales = "".join(re.sub(r"<main ", f'<main data-page="{n}" hidden ', t, count=1) for n, t in pages.items())
principales = re.sub(r'action="javascript:[^"]*"', "", principales)
cadre = re.sub(r"<link [^>]*>", "", cadre)
# Le logo du site est une toile 3D qui tourne : ici, les têtes en image, à tour de rôle (maquette.ts).
cadre = re.sub(r'<canvas width="69"[^>]*></canvas>', '<img class="logo-tete" data-pret alt="" src="bande/tetes/gobelin-2x.webp">', cadre)


def alleger(h):
    """Une seule taille par image : la page publiée reste légère. L'AVIF a toujours son double en WebP."""
    h = re.sub(r'<source[^>]*image/avif[^>]*>', "", h)

    def une(m):
        l = re.findall(r"[\w/.-]+\.webp", m[1])
        return f'srcset="{next((x for x in l if "-moyen" in x), None) or next((x for x in l if "-2x" in x and "/jungles/" not in x), l[0])}"'

    h = re.sub(r'srcset="([^"]+)"', une, h)
    h = re.sub(r'(<img[^>]*?)src="[^"]+"([^>]*?)srcset="([^"]+)"', r'\1src="\3"\2', h)
    h = re.sub(r'(<img[^>]*?)srcset="([^"]+)"([^>]*?)src="[^"]+"', r'\1src="\2"\3', h)
    return re.sub(r"portraits/([\w-]+?)-(128|512)\.webp", r"portraits/\1-256.webp", h)


principales, cadre = alleger(principales), alleger(cadre)
haut, bas = cadre.split('<div class="scene-saison"', 1)
(sortie / "application.html").write_text((ici / "application.html").read_text().replace("<!--SITE-->", haut + principales + '<div class="scene-saison"' + bas))
css = relatif((ici / "site.css").read_text())
(sortie / "site.css").write_text(css)
(sortie / "secrets.css").write_text((ici / "secrets.css").read_text())
idees = json.dumps(json.loads((ici / "idees.json").read_text()), ensure_ascii=False).replace("</", "<\\/")
(sortie / "index.html").write_text((ici / "index.html").read_text().replace("/*IDEES*/", idees))
shutil.copytree(ici / "images", sortie / "images", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.md"))

# Le code : celui du site (moteur 3D, visages, sons, bouton inutile), tel quel, et les secrets par-dessus.
r = subprocess.run([racine / "node_modules/.bin/esbuild", ici / "src/maquette.ts", "--bundle", "--minify", "--charset=utf8", "--format=iife", "--target=es2022", "--define:fetch=lireFichier3D", f"--alias:@={racine / 'src'}", f"--outfile={sortie / 'app.js'}", "--log-level=warning"], check=True)
js = (sortie / "app.js").read_text()
js = re.sub(r'(["`])/(bande|menu|jeux|decor)/', r"\1\2/", js).replace('replace(/^\\/bande', 'replace(/^\\/?bande')
js = js.replace("?v=", "#")
lire = """const lireFichier3D=async(a)=>{const n=String(a).split('#')[0].split('/').pop().replace('.corps','');const e=await fetch('modeles/'+n+'.json');if(!e.ok)return{ok:false};const b=Uint8Array.from(atob(await e.json()),c=>c.charCodeAt(0));return{ok:true,arrayBuffer:async()=>b.buffer,body:new Blob([b]).stream()}};"""
(sortie / "app.js").write_text(lire + js)

textes = "\n".join([principales, cadre, css, js, (ici / "secrets.css").read_text(), (ici / "index.html").read_text()])
voulus = set(re.findall(r"(?:menu|partage|bande|polices|decor|jeux|awards)/[\w./-]+\.(?:webp|avif|woff2|png|jpg|svg)", textes))
IDS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"]
voulus |= {"bande/portraits/chat-noel-256.webp"} | {f"bande/tetes/{i}-2x.webp" for i in IDS}
for v in sorted(voulus):
    if (public / v).exists():
        (sortie / v).parent.mkdir(parents=True, exist_ok=True); shutil.copy(public / v, sortie / v)
    else: print("absent :", v)

# Les figurines 3D, en texte (une page publiée ne sert pas de fichier .corps).
(sortie / "modeles").mkdir(exist_ok=True)
ecrire = lambda nom, f: (sortie / "modeles" / f"{nom}.json").write_text(json.dumps(base64.b64encode(f.read_bytes()).decode()))
for f in [*IDS, "rat", "controleur", "fee"]: ecrire(f"{f}-noel", public / f"bande/visages/{f}-noel.corps")
for f in ["dore", "pere-noel"]: ecrire(f, public / f"bande/visages/{f}.corps")
for f in COMPAGNONS.glob("*.corps"): ecrire(f"c-{f.stem}", f)
print("taille :", round(sum(f.stat().st_size for f in sortie.rglob("*") if f.is_file()) / 1e6, 1), "Mo,", sum(1 for f in sortie.rglob("*") if f.is_file()), "fichiers")
