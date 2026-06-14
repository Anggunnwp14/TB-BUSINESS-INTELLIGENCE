import os
import glob
from datetime import datetime

paths = [
    r"c:\Users\USER\Downloads\TB BI 2026",
    r"c:\Users\USER\Downloads"
]

print("--- Searching for Image Files ---")
image_extensions = ["*.png", "*.jpg", "*.jpeg", "*.webp"]

for p in paths:
    print(f"\nIn directory: {p}")
    if not os.path.exists(p):
        print("Path does not exist.")
        continue
    for ext in image_extensions:
        pattern = os.path.join(p, ext)
        files = glob.glob(pattern)
        for f in files:
            mtime = os.path.getmtime(f)
            dt = datetime.fromtimestamp(mtime)
            print(f"File: {os.path.basename(f)}, size: {os.path.getsize(f)} bytes, modified: {dt}")
