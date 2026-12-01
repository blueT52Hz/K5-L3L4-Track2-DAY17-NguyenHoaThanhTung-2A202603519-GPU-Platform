"""Section 2 · autoscaling policies.  YOU EDIT THIS FILE (policy_queue).

A policy is called every DECIDE_EVERY seconds with an observation and a dict it may use
as memory. It returns the number of workers it wants (the controller clamps to [MIN, MAX]).

    Obs fields:
      t            seconds since start
      waiting      tasks in the queue, not started
      running      tasks being served right now
      ready        workers that finished cold start and take work
      starting     workers still in cold start (they cost money, serve nothing)
      cpu          mean CPU utilisation of ready workers, 0..1
      cold_s       cold start of one worker, seconds (from your Section 1 result)
      capacity     tasks/s one ready worker can serve
"""
from __future__ import annotations

import math
from dataclasses import dataclass

MIN_WORKERS, MAX_WORKERS = 1, 16
DECIDE_EVERY = 5


@dataclass
class Obs:
    t: float
    waiting: int
    running: int
    ready: int
    starting: int
    cpu: float
    cold_s: float
    capacity: float


def policy_cpu(obs: Obs, mem: dict) -> int:
    """Baseline, shaped like the Kubernetes HPA: desired = ceil(current * metric / target),
    tolerance 10 %, scale-down only after the recommendation has stayed lower for 30 s."""
    target, tol, window = 0.60, 0.10, 30
    current = obs.ready + obs.starting
    ratio = obs.cpu / target
    desired = current if abs(ratio - 1) <= tol else math.ceil(current * ratio)
    hist = mem.setdefault("recs", [])
    hist.append((obs.t, desired))
    mem["recs"] = hist = [(t, d) for t, d in hist if obs.t - t <= window]
    if desired < current:
        desired = max(d for _, d in hist)
    return desired


# Chosen from submission/s2/tune-queue-policy.py (seeds 100-199, holdout 500-699).
TARGET_UTIL = 0.45       # share of capacity that steady arrivals may use
DRAIN_S = 5.0            # clear the waiting backlog within this many seconds
TREND_LOOKAHEAD_S = 30.0 # follow a rising arrival rate this far ahead (never beyond cold_s)
MIN_HOLD_S = 10.0        # scale down only after demand stayed low this long ...
HOLD_PER_COLD = 0.0      # ... or this many cold starts; the one-burst lab trace rewards 0


def policy_queue(obs: Obs, mem: dict) -> int:
    """Scale on arriving and waiting work, not on CPU.

    The answer is a TOTAL (ready + starting), so workers still in cold start are
    already counted: the controller only adds the difference.
    """
    # Arrival rate: what is being served now plus how fast the queue grew.
    arrivals = max(0.0, obs.running + (obs.waiting - mem.get("waiting", 0)) / DECIDE_EVERY)
    slope = (arrivals - mem.get("arrivals", arrivals)) / DECIDE_EVERY
    mem["waiting"], mem["arrivals"] = obs.waiting, arrivals

    # A new worker helps only after cold_s, so aim at the rate expected by then.
    forecast = arrivals + max(0.0, slope) * min(obs.cold_s, TREND_LOOKAHEAD_S)
    demand = forecast / (obs.capacity * TARGET_UTIL) + obs.waiting / (obs.capacity * DRAIN_S)
    desired = max(MIN_WORKERS, min(MAX_WORKERS, math.ceil(demand)))

    # Scale up at once; scale down to the highest recent need, so a short dip
    # does not force us to pay the cold start again.
    hold = max(MIN_HOLD_S, HOLD_PER_COLD * obs.cold_s)
    recent = [(t, d) for t, d in mem.get("recs", []) if obs.t - t <= hold]
    mem["recs"] = recent = recent + [(obs.t, desired)]
    current = obs.ready + obs.starting
    if desired < current:
        desired = min(current, max(d for _, d in recent))
    return desired


POLICIES = {"cpu": policy_cpu, "queue": policy_queue}
