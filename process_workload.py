
import csv
from collections import Counter
from datetime import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATASET = BASE_DIR / "dataset" / "clarknet_access_log_Sep4.txt"
OUTPUT = BASE_DIR / "dataset" / "clarknet_workload_10s.csv"

interval_counts = Counter()
valid_lines = 0
invalid_lines = 0

with DATASET.open("r", encoding="latin-1") as file:
    for line in file:
        try:
            # Extract the timestamp inside square brackets.
            timestamp_text = line.split("[", 1)[1].split("]", 1)[0]
            timestamp = datetime.strptime(
                timestamp_text, "%d/%b/%Y:%H:%M:%S %z"
            )

            # Group requests into 10-second intervals.
            timestamp = timestamp.replace(
                second=(timestamp.second // 10) * 10,
                microsecond=0
            )

            interval_counts[timestamp] += 1
            valid_lines += 1

        except (IndexError, ValueError):
            invalid_lines += 1

if not interval_counts:
    raise RuntimeError("No valid timestamps were found.")

start = min(interval_counts)
end = max(interval_counts)

# Include intervals with zero requests.
with OUTPUT.open("w", newline="", encoding="utf-8") as file:
    writer = csv.writer(file)
    writer.writerow(["timestamp", "requests"])

    current = start
    while current <= end:
        writer.writerow([
            current.isoformat(),
            interval_counts.get(current, 0)
        ])
        from datetime import timedelta
        current += timedelta(seconds=10)

print("Workload conversion completed!")
print("Valid requests:", valid_lines)
print("Invalid lines:", invalid_lines)
print("Time intervals:", len(interval_counts))
print("CSV saved to:", OUTPUT)
