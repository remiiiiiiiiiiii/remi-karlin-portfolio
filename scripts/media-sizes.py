#!/usr/bin/env python3
"""Writes data/media-sizes.json: the width and height of the pictures the project pages lay out by shape.

    python3 scripts/media-sizes.py      after adding a preview clip or replacing one of these pictures

A clip that is missing from the file still works: its frame falls back to the film's `aspect`, then to 16:9.
"""
import json
from pathlib import Path
from PIL import Image

PUB = Path(__file__).resolve().parent.parent / "public"
DIRS = ["videos/posters", "images/fan-yan", "images/modessec", "images/halatia", "images/b1nbags-process",
        "images/b1nbags", "images/ruinarktefact-process", "images/ruinarktefact", "images/the-outfiters-brand"]
sizes = {}
for d in DIRS:
    for f in sorted((PUB / d).glob("*.webp")):
        if not f.stem.endswith("-tiny"):
            sizes[f"/{d}/{f.name}"] = list(Image.open(f).size)
(PUB.parent / "data/media-sizes.json").write_text("{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in sizes.items()) + "\n}\n")
print(len(sizes), "sizes")
