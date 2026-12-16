#!/usr/bin/env python3
"""Prepara rascunho de arquivo técnico e SHA-256; não realiza protocolo."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import subprocess
import zipfile

def git(*args: str) -> bytes:
    return subprocess.check_output(["git", *args])

def permitted(name: str) -> bool:
    p = PurePosixPath(name)
    parts = p.parts
    if not parts or any(part.startswith(".") for part in parts):
        return False
    if len(parts) == 1:
        return p.suffix == ".html" or name in {
            "manifest.webmanifest", "sw.js", "versao-app.json", "README.md", "CHANGELOG.md", "ROADMAP.md"
        }
    if parts[0] == "js":
        return p.suffix == ".js" and p.name not in {"config.js", "secrets.js", "env.js"}
    if parts[0] == "css":
        return p.suffix == ".css"
    if parts[0] == "docs":
        return p.suffix == ".md" or (len(parts) >= 2 and parts[1] == "sql" and p.suffix == ".sql")
    if parts[0] == "supabase" and len(parts)>=3 and parts[1]=="functions":
        return p.suffix in {".ts", ".js"}
    if parts[0] == "tests":
        return p.suffix == ".cjs"
    return False

def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--commit", default="HEAD", help="Commit estável a documentar")
    ap.add_argument("--saida", required=True, type=Path, help="Caminho ZIP fora do repositório")
    args = ap.parse_args()
    root = Path(git("rev-parse", "--show-toplevel").decode().strip()).resolve()
    out = args.saida.resolve()
    if out.suffix.lower() != ".zip" or out == root or root in out.parents:
        ap.error("Use um arquivo .zip fora do repositório.")
    sidecar = out.with_suffix(".sha256.txt")
    index_path = out.with_suffix(".arquivos.json")
    if any(p.exists() for p in (out, sidecar, index_path)):
        ap.error("Escolha um nome novo; arquivos existentes não serão sobrescritos.")
    commit = git("rev-parse", "--verify", "--end-of-options", args.commit + "^{commit}").decode().strip()
    names = git("ls-tree", "-r", "--name-only", "-z", commit).decode().split("\0")
    selected = sorted(n for n in names if permitted(n))
    if not selected:
        ap.error("Nenhum arquivo técnico selecionado.")
    manifest = []
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in selected:
            content = git("show", f"{commit}:{name}")
            entry = zipfile.ZipInfo("PASSO-SEGURO/" + name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(entry, content)
            manifest.append({"arquivo": name, "sha256": hashlib.sha256(content).hexdigest()})
    archive = buffer.getvalue()
    digest = hashlib.sha256(archive).hexdigest()
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(archive)
    sidecar.write_text(f"{digest}  {out.name}\n", encoding="utf-8")
    index_path.write_text(json.dumps({"commit": commit, "algoritmo": "SHA-256", "arquivo": out.name,
                                     "sha256": digest, "incluidos": manifest}, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
    print("Rascunho criado: revise o conteúdo, direitos e titularidade antes de usar o hash.")
    print(out)
    print("SHA-256:", digest)

if __name__ == "__main__":
    main()
