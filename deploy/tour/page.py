"""La page de la Tour de contrôle iPhone (tour.lacommandeduminax.com), derrière Caddy, sur 127.0.0.1:3002.

Tourne avec l'utilisateur « minax-tour », qui n'a aucun droit : ni Docker, ni base, ni secrets, ni réseau. Son port est
ouvert pour elle par systemd (minax-tour-page.socket) ; elle ne peut joindre que le garde.
Elle sert les fichiers de la page et transmet les demandes au garde (garde.py), qui vérifie tout. Elle voit pourtant
passer le code qui relie un iPhone : c'est pour ça qu'elle est isolée.
"""
import io
import ipaddress
import json
import os
import re
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ICI = os.environ.get("MINAX_TOUR_PAGE", os.path.join(os.path.dirname(os.path.abspath(__file__)), "page"))
PRISE = os.environ.get("MINAX_TOUR_PRISE", "/run/minax-tour/garde.sock")
RP_ID = os.environ.get("MINAX_TOUR_RP", "tour.lacommandeduminax.com")
ORIGINE = os.environ.get("MINAX_TOUR_ORIGINE", "https://" + RP_ID)
PORT = int(os.environ.get("MINAX_TOUR_PORT", "3002"))
CORPS_MAX = 16384
DUREE_LECTURE = 5  # secondes, pour toute la demande : une connexion au compte-gouttes ne garde pas sa place
DEMANDES_MAX = (90, 30)  # par adresse : 90 demandes en 30 secondes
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
        s.settimeout(45)
        s.connect(PRISE)
        s.sendall(json.dumps(d).encode() + b"\n")
        with s.makefile("rb") as f:
            return json.loads(f.readline())


class Lecture(io.RawIOBase):
    """Lit la demande avec une durée totale maximale, et non une durée par octet."""

    def __init__(self, prise, duree):
        super().__init__()
        self.prise, self.fin = prise, time.monotonic() + duree

    def readable(self):
        return True

    def readinto(self, tampon):
        reste = self.fin - time.monotonic()
        if reste <= 0:
            raise TimeoutError
        self.prise.settimeout(reste)
        return self.prise.recv_into(tampon)


class Compteur:
    """Combien de demandes par adresse, sur une courte période."""

    def __init__(self, maximum, periode):
        self.maximum, self.periode, self.debut, self.vues = maximum, periode, 0.0, {}
        self.verrou = threading.Lock()

    def trop(self, adresse):
        with self.verrou:
            t = time.monotonic()
            if t - self.debut > self.periode or len(self.vues) > 20000:
                self.debut, self.vues = t, {}
            self.vues[adresse] = self.vues.get(adresse, 0) + 1
            return self.vues[adresse] > self.maximum


COMPTEUR = Compteur(*DEMANDES_MAX)


class Page(BaseHTTPRequestHandler):
    server_version = "tour"
    sys_version = ""

    def setup(self):
        super().setup()
        self.rfile.close()
        self.rfile = io.BufferedReader(Lecture(self.connection, DUREE_LECTURE))

    def adresse(self):
        """Celle que Caddy a vue (il remplace l'en-tête reçu) ; en IPv6, tout le réseau du visiteur compte pour un."""
        try:
            a = ipaddress.ip_address(self.headers.get("X-Forwarded-For", "").split(",")[-1].strip())
        except ValueError:
            return ""
        return str(ipaddress.ip_network((a, 64), strict=False)) if a.version == 6 else str(a)

    def repondre(self, code, genre, corps, cache="no-store", cookie=None):
        self.connection.settimeout(15)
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
        if COMPTEUR.trop(self.adresse()):
            return self.json(429, {"erreur": "Réessaie dans un instant."})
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
        except (ValueError, RecursionError):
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
            return self.json(200, r, self.cookie(jeton, 7 * 86400))
        return self.json(200, r, self.cookie("", 0) if c in ("retirer", "sortir") else None)

    @staticmethod
    def cookie(valeur, duree):
        return f"{COOKIE}={valeur}; Path=/; Max-Age={duree}; HttpOnly; Secure; SameSite=Strict"

    def log_message(self, *_):
        pass  # Caddy tient déjà le journal d'accès


class Serveur(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128
    places = threading.BoundedSemaphore(48)

    def process_request(self, request, client_address):
        if not self.places.acquire(blocking=False):
            return self.shutdown_request(request)
        return super().process_request(request, client_address)

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.places.release()


def ouvrir():
    if os.environ.get("LISTEN_FDS") == "1" and os.environ.get("LISTEN_PID") == str(os.getpid()):
        s = Serveur(("127.0.0.1", 0), Page, bind_and_activate=False)
        s.socket.close()
        s.socket = socket.socket(fileno=3)  # le port déjà ouvert par systemd
        return s
    return Serveur(("127.0.0.1", PORT), Page)


if __name__ == "__main__":
    ouvrir().serve_forever()
