# Packs extension/ into web/tsuki-sync.zip for the download link and releases.
import os, zipfile

root = os.path.join(os.path.dirname(__file__), "..")
src = os.path.join(root, "extension")
with zipfile.ZipFile(os.path.join(root, "web", "tsuki-sync.zip"), "w", zipfile.ZIP_DEFLATED) as z:
    for name in sorted(os.listdir(src)):
        z.write(os.path.join(src, name), name)
