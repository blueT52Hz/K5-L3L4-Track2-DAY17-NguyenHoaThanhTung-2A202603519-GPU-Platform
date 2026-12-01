"""Grid search for policy_queue constants on seeds that are NOT the public grading seeds.

Run from the repo root:  python submission/s2/tune-queue-policy.py
The score of one setting is the mean of cost / cost of the CPU baseline over
TRAIN_SEEDS x COLDS (lower is better). HOLDOUT_SEEDS are only reported.
"""
import itertools
import statistics
import sys
from multiprocessing import Pool
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from lab.s2 import policy as P  # noqa: E402
from lab.s2.sim import replay  # noqa: E402

TRAIN_SEEDS = range(100, 200)
HOLDOUT_SEEDS = range(500, 700)
COLDS = [10.0, 20.0, 30.0, 40.0]
GRID = {                # second pass: widened where the first best sat on a grid edge
    "TARGET_UTIL": [0.35, 0.45, 0.6, 0.7, 0.8],
    "DRAIN_S": [2.0, 5.0, 10.0],
    "TREND_LOOKAHEAD_S": [10.0, 20.0, 30.0, 40.0],
    "MIN_HOLD_S": [0.0, 5.0, 10.0, 20.0],
    "HOLD_PER_COLD": [0.0, 0.5],
}
_BASE: dict = {}


def score(params: dict, seeds) -> float:
    for name, value in params.items():
        setattr(P, name, value)
    ratios = []
    for seed, cold in itertools.product(seeds, COLDS):
        if (seed, cold) not in _BASE:
            _BASE[seed, cold] = replay(P.policy_cpu, seed, cold)["cost"]
        ratios.append(replay(P.policy_queue, seed, cold)["cost"] / _BASE[seed, cold])
    return statistics.mean(ratios)


def train(params: dict):
    return score(params, TRAIN_SEEDS), params


def main() -> None:
    defaults = {name: getattr(P, name) for name in GRID}
    combos = [dict(zip(GRID, values)) for values in itertools.product(*GRID.values())]
    print(f"{len(combos)} settings on {len(TRAIN_SEEDS)} seeds x {len(COLDS)} cold starts")
    with Pool() as pool:
        ranked = sorted(pool.map(train, combos, chunksize=2), key=lambda r: r[0])
    for value, params in ranked[:5]:
        print(f"train {value:.4f}  holdout {score(params, HOLDOUT_SEEDS):.4f}  {params}")
    print(f"current code defaults: train {score(defaults, TRAIN_SEEDS):.4f}  "
          f"holdout {score(defaults, HOLDOUT_SEEDS):.4f}  {defaults}")


if __name__ == "__main__":
    main()
