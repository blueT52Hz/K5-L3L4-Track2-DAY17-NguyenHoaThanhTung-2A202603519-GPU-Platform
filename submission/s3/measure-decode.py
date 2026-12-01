"""S3 evidence: CPU cost of the ingest tier (JPEG decode + resize to the model input).

Run on the laptop from the repo root:  python submission/s3/measure-decode.py
Frames are CIFAR parcel stand-ins upscaled to 640x480 JPEG, so this measures the
decode/resize cost of that frame size, not of real station photos.
Writes submission/s3/decode-measurements.json (never edit it by hand).
"""
import io
import json
import os
import platform
import statistics
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "submission" / "s3" / "decode-measurements.json"
FRAME = (640, 480)
N_FRAMES = 64
N_TASKS = 2000
THREADS = [1, 2, 4, 8]


def make_frames() -> list[bytes]:
    images = np.load(ROOT / "data" / "cifar10k.npz")["x_test"][:N_FRAMES]
    frames = []
    for image in images:
        buffer = io.BytesIO()
        Image.fromarray(image).resize(FRAME, Image.BICUBIC).save(buffer, "JPEG", quality=85)
        frames.append(buffer.getvalue())
    return frames


def prepare(jpeg: bytes) -> float:
    """What the ingest tier does for one request; returns its latency in ms."""
    start = time.perf_counter()
    image = Image.open(io.BytesIO(jpeg)).convert("RGB")
    np.asarray(image.resize((32, 32), Image.BILINEAR))
    return (time.perf_counter() - start) * 1000


def main() -> None:
    frames = make_frames()
    jobs = [frames[i % len(frames)] for i in range(N_TASKS)]
    runs = []
    for threads in THREADS:
        with ThreadPoolExecutor(threads) as pool:
            start = time.perf_counter()
            latencies = list(pool.map(prepare, jobs))
            wall = time.perf_counter() - start
        runs.append({"threads": threads, "img_s": N_TASKS / wall,
                     "p50_ms": statistics.median(latencies),
                     "p95_ms": statistics.quantiles(latencies, n=20)[18]})
        print(runs[-1])
    out = {"time": time.time(), "cpu_count": os.cpu_count(),
           "os": f"{platform.system()} {platform.release()}", "frame": FRAME,
           "mean_jpeg_bytes": statistics.mean(map(len, frames)), "tasks": N_TASKS, "runs": runs}
    OUT.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
