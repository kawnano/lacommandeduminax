"""Les voix provisoires, dites par Piper (programme libre, sur la machine) avec la voix « siwis » (CC-BY 4.0). `son.py` les règle ensuite pour chaque personnage.

    pip install piper-tts ; voix : voice-fr-siwis-medium.tar.gz (Piper v0.0.2), décompressée dans /tmp/voix/siwis-medium
"""
import wave
import numpy as np
from piper import PiperVoice, SynthesisConfig

V = PiperVoice.load("/tmp/voix/siwis-medium/fr-siwis-medium.onnx")
DITS = [("s_off1", "Une commande.", 1.35), ("s_off2", "Un seul nom.", 1.4), ("s_off3", "La Commande du Minax.", 1.25), ("ia", "Dans quatre mille mètres, vous êtes arrivé.", 1.05),
        ("rando1", "Une commande pour le Minax.", 1.0), ("s_rando2", "Moi aussi.", 1.1), ("s_nain1", "Y a pas de Minax ici.", 1.0), ("s_nain2", "C'est moi, le Minax.", 1.1),
        ("s_gorille", "Non, c'est moi.", 1.0), ("s_parrain1", "C'est moi.", 1.15), ("s_parrain2", "Depuis toujours.", 1.2)]


def coupe(a, n=160):
    """Sans les silences du début et de la fin."""
    e = np.array([np.sqrt((a[i:i + n].astype(float) ** 2).mean()) for i in range(0, len(a) - n, n)])
    k = np.where(e > e.max() * 0.04)[0]
    return a[max(0, k[0] * n - n):(k[-1] + 2) * n]


for nom, texte, lent in DITS:
    essais = sorted((coupe(np.concatenate([c.audio_int16_array for c in V.synthesize(texte, SynthesisConfig(length_scale=lent, noise_scale=.55, noise_w_scale=.6))])) for _ in range(5)), key=len)
    with wave.open(f"/tmp/voix/{nom}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050); w.writeframes(essais[2].tobytes())
