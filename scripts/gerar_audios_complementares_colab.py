# PASSO SEGURO — 10 áudios complementares em Helena/Piper
import sys, subprocess, json, wave, zipfile
from pathlib import Path
from google.colab import files
import requests

URL = ("https://raw.githubusercontent.com/"
       "ledrajsevla710-max/PASSO-SEGURO/main/"
       "assets/audio/sandrinha/complementares-textos.json")
r = requests.get(URL, timeout=60)
r.raise_for_status()
falas = r.json()
assert len(falas) == 10 and len(set(falas.values())) == 10
assert all(p.startswith("assets/audio/sandrinha/") and
           ".." not in p.split("/") and p.endswith(".mp3")
           for p in falas.values())

subprocess.check_call([sys.executable, "-m", "pip", "install", "-q",
                       "piper-tts", "huggingface_hub"])
try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:
    from piper import PiperVoice, SynthesisConfig
from huggingface_hub import hf_hub_download

repo = "brunodbarros/piper-tts-pt_BR-helena-medium"
modelo = hf_hub_download(repo, "pt_BR-helena-medium.onnx")
config = hf_hub_download(repo, "pt_BR-helena-medium.onnx.json")
voz = PiperVoice.load(modelo, config_path=config)
ajustes = SynthesisConfig(length_scale=1.12)

base = Path("/content/passo_seguro_10_helena")
base.mkdir(parents=True, exist_ok=True)
zip_path = Path("/content/SANDRINHA_10_COMPLEMENTARES.zip")
gerados = {}

def valido(p):
    if not p.is_file() or p.stat().st_size < 200:
        return False
    teste = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
        capture_output=True, text=True
    )
    try:
        return teste.returncode == 0 and float(teste.stdout.strip()) > 0
    except ValueError:
        return False

for i, (texto, relativo) in enumerate(falas.items(), 1):
    destino = base / relativo
    destino.parent.mkdir(parents=True, exist_ok=True)
    wav = destino.with_suffix(".wav")
    temp = destino.with_suffix(".tmp.mp3")
    try:
        if not valido(destino):
            with wave.open(str(wav), "wb") as arq:
                voz.synthesize_wav(texto, arq, syn_config=ajustes)
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", str(wav),
                 "-codec:a", "libmp3lame", "-b:a", "48k",
                 "-ar", "24000", "-ac", "1", str(temp)], check=True)
            if not valido(temp):
                raise RuntimeError("MP3 inválido")
            temp.replace(destino)
        gerados[texto] = relativo
        print(f"[{i}/10] Salvo: {destino.name}", flush=True)
    except Exception as erro:
        print(f"[{i}/10] Falha: {erro}", flush=True)
    finally:
        wav.unlink(missing_ok=True)
        temp.unlink(missing_ok=True)

if gerados:
    manifesto = "assets/audio/sandrinha/manifesto-complementar.json"
    (base / manifesto).write_text(
        json.dumps(gerados, ensure_ascii=False, indent=2), encoding="utf-8")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for relativo in list(gerados.values()) + [manifesto]:
            z.write(base / relativo, relativo)
    with zipfile.ZipFile(zip_path) as z:
        assert z.testzip() is None
    print(f"{len(gerados)}/10 áudios incluídos no ZIP.")
    files.download(str(zip_path))
else:
    print("Nenhum áudio novo foi gerado. Verifique os erros acima.")
