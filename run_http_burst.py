"""
CLOUD-03 — Instant HTTP Burst Generator
Generates a sudden 80 RPS traffic surge against http://127.0.0.1:8000/work
to trigger Shannon Normalized Entropy drop and predictive autoscaling.
"""

import sys
import time
import urllib.request
import threading
from concurrent.futures import ThreadPoolExecutor

TARGET_URL = "http://127.0.0.1:8000/work?iterations=100000"
DURATION_SEC = 45
TARGET_RPS = 80

print("=" * 65)
print("  CLOUD-03: INSTANT HTTP BURST GENERATOR")
print(f"  Target: {TARGET_URL}")
print(f"  Rate:   {TARGET_RPS} requests / second")
print(f"  Length: {DURATION_SEC} seconds")
print("=" * 65)
print("\nWatch your Dashboard at http://127.0.0.1:8000:")
print("  1. Entropy (Hn) will collapse below 0.985")
print("  2. 'BURST CANDIDATE' will flag true")
print("  3. Desired replicas will scale 1 -> 5 pods!\n")

sent = 0
success = 0
errors = 0
t_end = time.time() + DURATION_SEC


def send_one():
    global success, errors
    try:
        with urllib.request.urlopen(TARGET_URL, timeout=3) as resp:
            if resp.status == 200:
                success += 1
            else:
                errors += 1
    except Exception:
        errors += 1


with ThreadPoolExecutor(max_workers=30) as pool:
    while time.time() < t_end:
        t0 = time.time()
        for _ in range(TARGET_RPS):
            pool.submit(send_one)
            sent += 1
        elapsed = time.time() - t0
        time.sleep(max(0.01, 1.0 - elapsed))
        print(f"\r[BURST ACTIVE] Sent: {sent} req | Successful: {success} | Errors: {errors}", end="")

print("\n\n[COMPLETE] Burst test finished! Cooldown counter is now holding replicas.")
