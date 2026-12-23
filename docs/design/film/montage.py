"""Monte la scène pilote : images, sous-titres, son."""
import subprocess, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = dict(zip(["01","02","03","04","05","06","07","08","09"], [3.0,4.0,2.5,3.0,4.5,3.5,5.0,2.1,3.8]))
S, x = {}, 0
for k, d in D.items(): S[k] = x; x += d
FIN = x + 1.2
A = os.environ.get("ANIM", "/tmp/film/anim")
DITS = [(1.2, 2.7, "Une commande."), (S["02"] + .5, S["02"] + 3.2, "Dans quatre mille mètres, vous êtes arrivé."), (S["03"] + .45, S["03"] + 1.95, "Un seul nom."),
        (S["05"] + 1.0, S["05"] + 2.6, "Une commande pour le Minax."), (S["05"] + 2.72, S["05"] + 4.35, "Y a pas de Minax ici."), (S["06"] + 2.0, S["06"] + 3.45, "… C'est moi, le Minax."),
        (S["07"] + .5, S["07"] + 1.55, "Non, c'est moi."), (S["07"] + 1.65, S["07"] + 2.33, "C'est moi."), (S["07"] + 2.33, S["07"] + 3.35, "Depuis toujours."), (S["07"] + 3.8, S["07"] + 4.95, "… Moi aussi."),
        ]
os.makedirs("/tmp/film/st", exist_ok=True)
f = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../public/polices/geologica-600.woff2"), 54)
for i, (a, b, t) in enumerate(DITS):
    im = Image.new("RGBA", (1920, 96), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((960, 46), t, font=f, fill=(0, 0, 0, 255), anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0, 255))
    im = im.filter(ImageFilter.GaussianBlur(5)); d = ImageDraw.Draw(im)
    d.text((960, 46), t, font=f, fill=(255, 250, 238, 255), anchor="mm", stroke_width=2, stroke_fill=(20, 12, 10, 235)); im.save(f"/tmp/film/st/{i}.png")
with open("/tmp/film/liste.txt", "w") as l:
    for k, d in D.items():
        n = round(d * 24)
        for i in range(n):
            q = i
            while not os.path.exists(f"{A}/{k}/{q:04d}.jpg"): q -= 1
            l.write(f"file '{A}/{k}/{q:04d}.jpg'\nduration {1/24:.6f}\n")
    dern = q
    for _ in range(round(1.2 * 24)): l.write(f"file '{A}/09/{dern:04d}.jpg'\nduration {1/24:.6f}\n")
e = ["-f", "concat", "-safe", "0", "-r", "24", "-i", "/tmp/film/liste.txt", "-i", "/tmp/film/son.wav"]
for i in range(len(DITS)): e += ["-i", f"/tmp/film/st/{i}.png"]
g = "[0:v]scale=1920:960:flags=lanczos,unsharp=5:5:0.35,pad=1920:1080:0:22:black"
for i, (a, b, _) in enumerate(DITS): g += f"[v{i}];[v{i}][{i+2}:v]overlay=0:984:enable='between(t,{a:.2f},{b:.2f})'"
g += f",fade=t=in:st=0:d=0.5,fade=t=out:st={FIN-.7:.2f}:d=0.65,format=yuv420p[v]"
subprocess.run(["ffmpeg", "-y", "-v", "error", *e, "-filter_complex", g, "-map", "[v]", "-map", "1:a", "-r", "24", "-t", f"{FIN:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", sys.argv[1]], check=True)
print(FIN, os.path.getsize(sys.argv[1]) // 1024, "Ko")
