"""Provisional S1 speed-up targets for the public practice self-check.

Why per class: a T4 has fp16 tensor cores, so AMP + channels_last + batching should give a
large gain; a P100 has no tensor cores, so AMP barely helps; a big local RTX may already be
data-bound at baseline. Grading the same floor everywhere punishes the student for the GPU
they were given. These floors apply to INFERENCE img/s vs the student's own baseline.

No reference GPU runs have calibrated these targets yet. Keep the status false until
the coach records real baseline/optimised runs for each supported GPU class and
reviews the targets. Updating this module also requires updating FROZEN.sha256.
"""

GPU_THRESHOLDS_CALIBRATED = False


def infer_speedup_floor(gpu_name: str | None) -> float:
    # Practice targets only; see GPU_THRESHOLDS_CALIBRATED and RUBRIC.md.
    g = (gpu_name or "").lower()
    if "p100" in g:
        return 1.5
    if "t4" in g:
        return 3.0
    return 2.0


def train_speedup_floor(gpu_name: str | None) -> float:
    return 0.6 * infer_speedup_floor(gpu_name)
