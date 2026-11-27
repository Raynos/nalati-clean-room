#!/usr/bin/env python3
"""Grab the canvas backbuffer itself (true pixels), optionally crop.
usage: tools/rawshot.py out.png [x0 y0 x1 y1]   (browser session must be open)"""
import base64, os, subprocess, sys
env = dict(os.environ, AGENT_BROWSER_SESSION="nalati-main")
out = subprocess.run(["agent-browser", "eval", "document.getElementById('game').toDataURL('image/png')"], capture_output=True, text=True, env=env).stdout.strip().strip('"')
data = base64.b64decode(out.split(",", 1)[1])
path = sys.argv[1]
open(path, "wb").write(data)
if len(sys.argv) >= 6:
    from PIL import Image
    im = Image.open(path)
    im.crop(tuple(int(v) for v in sys.argv[2:6])).save(path)
print("saved", path)
