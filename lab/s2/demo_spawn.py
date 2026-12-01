"""Run me:  python run.py s2 spawn      (or: python -m lab.s2.demo_spawn)

Uses the spawn start method everywhere. A spawned child imports this module
again, so anything that starts processes must sit behind the __main__ guard.
"""
import multiprocessing as mp
import os
from concurrent.futures import ProcessPoolExecutor


def square(x):
    return x * x


def main():
    mp.set_start_method("spawn", force=True)
    print(f"pid {os.getpid()} starting a pool")
    with ProcessPoolExecutor(2) as pool:
        print(list(pool.map(square, range(8))))


if __name__ == "__main__":
    main()
