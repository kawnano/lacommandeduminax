"""La page de la Tour de contrôle iPhone (tour.lacommandeduminax.com), derrière Caddy, sur 127.0.0.1:3002.

Tourne avec l'utilisateur « minax-tour », qui n'a aucun droit : ni Docker, ni base, ni secrets, ni accès à Internet.
Elle sert les fichiers de la page et transmet les demandes au garde (garde.py), qui vérifie tout. Elle ne décide de rien.
"""
import json
import os
import re
import socket
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ICI = os.environ.get("MINAX_TOUR_PAGE", os.path.join(os.path.dirname(os.path.abspath(__file__)), "page"))
PRISE = os.environ.get("MINAX_TOUR_PRISE", "/run/minax-tour/garde.sock")
RP_ID = os.environ.get("MINAX_TOUR_RP", "tour.lacommandeduminax.com")
ORIGINE = os.environ.get("MINAX_TOUR_ORIGINE", "https://" + RP_ID)
PORT = int(os.environ.get("MINAX_TOUR_PORT", "3002"))
CORPS_MAX = 16384
COOKIE = "__Host-tour"
DEMANDES = {"defi-entrer", "entrer", "defi-relier", "relier", "tableau", "suivi", "defi-lancer", "lancer", "retirer", "sortir"}
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
         ".webp": "image/webp", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json"}
ENTETES = {
    "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; "
                               "connect-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    "Strict-Transport-Security": "max-age=31536000",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=(), publickey-credentials-get=(self), publickey-credentials-create=(self)",
    "X-Robots-Tag": "noindex, nofollow",
}


def lister():
    """Les fichiers servis, lus une fois au démarrage : aucun chemin demandé n'est jamais ouvert."""
    fichiers = {}
    for dossier, _, noms in os.walk(ICI):
        for nom in noms:
            chemin = os.path.join(dossier, nom)
            genre = TYPES.get(os.path.splitext(nom)[1])
            if genre:
                with open(chemin, "rb") as f:
                    fichiers["/" + os.path.relpath(chemin, ICI)] = (genre, f.read())
    fichiers["/"] = fichiers["/index.html"]
    return fichiers


FICHIERS = lister()
PLACES = threading.BoundedSemaphore(32)


def demander(d):
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
        s.settimeout(75)
        s.connect(PRISE)
        s.sendall(json.dumps(d).encode() + b"\n")
        with s.makefile("rb") as f:
            return json.loads(f.readline())


class Page(BaseHTTPRequestHandler):
    server_version = "tour"
    sys_version = ""
    timeout = 15

    def repondre(self, code, genre, corps, cache="no-store", cookie=None):
        self.send_response(code)
        self.send_header("Content-Type", genre)
        self.send_header("Content-Length", str(len(corps)))
        self.send_header("Cache-Control", cache)
        for k, v in ENTETES.items():
            self.send_header(k, v)
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(corps)

    def json(self, code, d, cookie=None):
        self.repondre(code, "application/json", json.dumps(d).encode(), cookie=cookie)

    def do_GET(self):
        trouve = FICHIERS.get(self.path.split("?")[0])
        if not trouve:
            return self.repondre(404, "text/plain; charset=utf-8", b"Rien ici.")
        genre, corps = trouve
        cache = "public, max-age=86400" if genre.startswith(("image/", "font/")) else "no-cache"
        return self.repondre(200, genre, corps, cache)

    do_HEAD = do_GET

    def jeton(self):
        m = re.search(r"(?:^|;\s*)" + COOKIE + r"=([A-Za-z0-9_-]{20,100})(?:;|$)", self.headers.get("Cookie", ""))
        return m[1] if m else None

    def do_POST(self):
        c = self.path.removeprefix("/api/")
        # Seule notre page peut demander : même origine exigée, en plus du cookie « Strict ».
        if self.headers.get("Origin") != ORIGINE or self.headers.get_content_type() != "application/json":
            self.close_connection = True
            return self.json(403, {"erreur": "Demande refusée."})
        longueur = self.headers.get("Content-Length", "")
        if c not in DEMANDES or not longueur.isascii() or not longueur.isdigit() or int(longueur) > CORPS_MAX:
            self.close_connection = True
            return self.json(400, {"erreur": "Demande refusée."})
        try:
            d = json.loads(self.rfile.read(int(longueur)) or b"{}")
            if not isinstance(d, dict):
                raise ValueError
        except ValueError:
            return self.json(400, {"erreur": "Demande illisible."})
        if not PLACES.acquire(timeout=5):
            return self.json(503, {"erreur": "Réessaie dans un instant."})
        try:
            r = demander({**d, "c": c, "jeton": self.jeton()})
        except (OSError, ValueError):
            return self.json(503, {"erreur": "Le serveur ne répond pas."})
        finally:
            PLACES.release()
        if not r.pop("ok", False):
            code = r.pop("code", 500)
            return self.json(code, r, self.cookie("", 0) if code == 401 else None)
        jeton = r.pop("jeton", None)
        if jeton:
            return self.json(200, r, self.cookie(jeton, 30 * 86400))
        return self.json(200, r, self.cookie("", 0) if c in ("retirer", "sortir") else None)

    @staticmethod
    def cookie(valeur, duree):
        return f"{COOKIE}={valeur}; Path=/; Max-Age={duree}; HttpOnly; Secure; SameSite=Strict"

    def log_message(self, *_):
        pass  # Caddy tient déjà le journal d'accès


class Serveur(ThreadingHTTPServer):
    daemon_threads = True


if __name__ == "__main__":
    Serveur(("127.0.0.1", PORT), Page).serve_forever()
