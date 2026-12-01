"""S3 evidence: real cold start of a fresh serving process and latency per batch size.

Run on the S1 GPU machine, from the repo root, after the chosen tag was benchmarked:
    python submission/s3/measure-serving.py channels_last
Writes submission/s3/serving-measurements.json (never edit it by hand).
"""
import json
import statistics
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "submission" / "s3" / "serving-measurements.json"
BATCHES = [1, 8, 16, 64, 256]
COLD_REPEATS = 3


def child(tag: str, mode: str) -> None:
    """One fresh process: import, load weights, first prediction, optional batch sweep."""
    t0 = time.perf_counter()
    sys.path.insert(0, str(ROOT))
    import torch
    import lab.s1.pipeline as p

    t_import = time.perf_counter()
    device = torch.device("cuda")
    model = p.build_model()
    ckpt = ROOT / "results" / "s1" / f"ckpt_{tag}.pt"
    model.load_state_dict(torch.load(ckpt, map_location="cpu", weights_only=True))
    model = p.prepare_for_inference(model, device)
    torch.cuda.synchronize()
    t_load = time.perf_counter()
    images = next(iter(p.infer_loader()))[0]
    p.infer_step(model, images.to(device))
    torch.cuda.synchronize()
    t_first = time.perf_counter()
    result = {"import_s": t_import - t0, "load_s": t_load - t_import,
              "first_batch_s": t_first - t_load}
    if mode == "sweep":
        result["batches"] = []
        for size in BATCHES:
            x = images[:size]
            torch.cuda.reset_peak_memory_stats()
            for _ in range(10):                      # warm up this shape
                p.infer_step(model, x.to(device))
            torch.cuda.synchronize()
            lat = []
            for _ in range(100):
                start = time.perf_counter()
                p.infer_step(model, x.to(device))    # transfer + preprocess + model
                torch.cuda.synchronize()
                lat.append((time.perf_counter() - start) * 1000)
            result["batches"].append({
                "batch": size,
                "p50_ms": statistics.median(lat),
                "p95_ms": statistics.quantiles(lat, n=20)[18],
                "img_s": size * len(lat) / (sum(lat) / 1000),
                "peak_vram_mib": torch.cuda.max_memory_allocated() / 2**20,
            })
        result["gpu"] = torch.cuda.get_device_name(0)
    print(json.dumps(result))


def run_child(tag: str, mode: str) -> dict:
    start = time.perf_counter()
    done = subprocess.run([sys.executable, __file__, tag, mode], cwd=ROOT,
                          capture_output=True, text=True, check=True)
    result = json.loads(done.stdout.strip().splitlines()[-1])
    if mode == "cold":                               # includes interpreter start and exit
        result["process_wall_s"] = time.perf_counter() - start
    return result


def main(tag: str) -> None:
    cold = [run_child(tag, "cold") for _ in range(COLD_REPEATS)]
    out = {"tag": tag, "time": time.time(), "cold_runs": cold, "sweep": run_child(tag, "sweep")}
    OUT.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    if len(sys.argv) > 2:
        child(sys.argv[1], sys.argv[2])
    else:
        main(sys.argv[1] if len(sys.argv) > 1 else "channels_last")
