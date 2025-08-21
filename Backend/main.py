from flask import Flask, jsonify, send_from_directory, request, url_for
from flask_cors import CORS
from pathlib import Path
from werkzeug.utils import secure_filename
import mimetypes

app = Flask(__name__)
CORS(app)

# ---------------------------------------------------------
# Resolve ARIAS_DIR for your layout:
#   main.py = C:\Users\hp\Desktop\main\AriasExplorer\WebSite\Backend\main.py
#   arias   = C:\Users\hp\Desktop\main\AriasExplorer\arias
# ---------------------------------------------------------
REL_ARIAS = Path(__file__).resolve().parents[2] / "arias"
ABS_FALLBACK = Path(r"C:\Users\hp\Desktop\main\AriasExplorer\arias")

if REL_ARIAS.is_dir():
    ARIAS_DIR = REL_ARIAS
elif ABS_FALLBACK.is_dir():
    ARIAS_DIR = ABS_FALLBACK
else:
    REL_ARIAS.mkdir(parents=True, exist_ok=True)
    ARIAS_DIR = REL_ARIAS

print(f"[server] Using ARIAS_DIR = {ARIAS_DIR}")

# Accept ANY file type; use mimetypes to classify for UI
def classify_mime(path: Path) -> dict:
    mime, _ = mimetypes.guess_type(path.name)
    mime = mime or "application/octet-stream"
    major = mime.split("/", 1)[0]
    kind = "other"
    if major == "image":
        kind = "image"
    elif major == "video":
        kind = "video"
    elif major == "audio":
        kind = "audio"
    elif mime == "application/pdf":
        kind = "pdf"
    elif mime in (
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "text/plain",
        "text/csv",
        "text/markdown",
    ):
        kind = "doc"
    return {"mime": mime, "kind": kind}

def list_folder_items(folder: Path):
    items = []
    for p in sorted(folder.iterdir()):
        if p.is_file():
            rel = p.relative_to(ARIAS_DIR).as_posix()
            meta = classify_mime(p)
            items.append({
                "name": p.name,
                "url": url_for("serve_media", subpath=rel, _external=True),
                "mime": meta["mime"],
                "kind": meta["kind"],
                "size": p.stat().st_size,
            })
    return items

def resolve_aria_folder(aria_id: int) -> Path | None:
    for candidate in (ARIAS_DIR / f"Aria{aria_id}", ARIAS_DIR / f"Aria#{aria_id}"):
        if candidate.is_dir():
            return candidate
    return None

def safe_header(s: str) -> str:
    return (s or "").strip().replace(" ", "_")

# ---------------------- ARIA ROUTES ----------------------

@app.get("/api/aria/<int:aria_id>")
def get_aria(aria_id: int):
    aria_folder = resolve_aria_folder(aria_id)
    if not aria_folder:
        return jsonify({"error": "Aria not found"}), 404

    folders = []
    for sub in sorted(aria_folder.iterdir()):
        if sub.is_dir():
            folders.append({"name": sub.name, "items": list_folder_items(sub)})

    return jsonify({
        "id": aria_id,
        "folders": folders,
        "countFolders": len(folders),
        "host": request.host_url.rstrip("/"),
        "disk": str(aria_folder),
    })

@app.post("/api/aria/<int:aria_id>/upload")
def upload_aria(aria_id: int):
    base = ARIAS_DIR / f"Aria{aria_id}"
    base.mkdir(parents=True, exist_ok=True)
    return handle_upload(base)

# ---------------------- PLACE ROUTES ----------------------

@app.get("/api/place/<string:place_name>")
def get_place(place_name: str):
    place_folder = ARIAS_DIR / place_name
    if not place_folder.exists() or not place_folder.is_dir():
        return jsonify({"error": "Place not found"}), 404

    folders = []
    for sub in sorted(place_folder.iterdir()):
        if sub.is_dir():
            folders.append({"name": sub.name, "items": list_folder_items(sub)})

    return jsonify({
        "name": place_name,
        "folders": folders,
        "countFolders": len(folders),
        "host": request.host_url.rstrip("/"),
        "disk": str(place_folder),
    })

@app.post("/api/place/<string:place_name>/upload")
def upload_place(place_name: str):
    base = ARIAS_DIR / place_name
    base.mkdir(parents=True, exist_ok=True)
    return handle_upload(base)

# ---------------------- UPLOAD COMMON ----------------------

def handle_upload(base_folder: Path):
    header = safe_header(request.form.get("header") or "")
    if not header:
        return jsonify({"error": "Missing header"}), 400

    files = request.files.getlist("files")
    if not files:
        return jsonify({"error": "No files provided"}), 400

    target = base_folder / header
    target.mkdir(parents=True, exist_ok=True)

    saved = 0
    urls = []
    for f in files:
        if not f or not f.filename:
            continue

        safe_name = secure_filename(f.filename)
        dest = target / safe_name

        if dest.exists():
            stem, ext = dest.stem, dest.suffix
            i = 1
            while True:
                alt = target / f"{stem}_{i}{ext}"
                if not alt.exists():
                    dest = alt
                    break
                i += 1

        f.save(dest)
        rel = dest.relative_to(ARIAS_DIR).as_posix()
        urls.append(url_for("serve_media", subpath=rel, _external=True))
        saved += 1

    if saved == 0:
        return jsonify({"error": "No files saved"}), 400

    return jsonify({"saved": saved, "folder": base_folder.name, "header": header, "urls": urls}), 201

# ---------------------- MEDIA ----------------------

@app.get("/media/arias/<path:subpath>")
def serve_media(subpath: str):
    return send_from_directory(ARIAS_DIR, subpath, as_attachment=False, max_age=3600)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)
