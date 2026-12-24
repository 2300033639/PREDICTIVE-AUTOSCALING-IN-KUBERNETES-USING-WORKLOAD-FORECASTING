
import numpy as np
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "dataset" / "clarknet_workload_10s.csv"
OUTPUT_FILE = BASE_DIR / "dataset" / "clarknet_burst_results.csv"

K = 10

data = pd.read_csv(INPUT_FILE)
workload = data["requests"].to_numpy(dtype=float)

entropy_values = []
burst_flags = []

# Maintain the historical sum and count incrementally.
# This avoids recalculating the entire historical mean each time.
historical_entropy_sum = 0.0
historical_entropy_count = 0

for i in range(len(workload)):

    # Wait until K observations are available.
    if i < K - 1:
        entropy_values.append(np.nan)
        burst_flags.append(False)
        continue

    # Select the latest K workload observations.
    window = workload[i - K + 1:i + 1]
    total = window.sum()

    # Handle windows containing no requests.
    if total == 0:
        entropy_values.append(np.nan)
        burst_flags.append(False)
        continue

    # Calculate normalized entropy.
    probabilities = window[window > 0] / total
    entropy = -np.sum(probabilities * np.log(probabilities))
    current_entropy = float(entropy / np.log(K))

    entropy_values.append(current_entropy)

    # Compare against the mean of PREVIOUS valid entropy values.
    if historical_entropy_count == 0:
        burst_flags.append(False)
    else:
        historical_mean = (
            historical_entropy_sum / historical_entropy_count
        )

        burst_flags.append(current_entropy < historical_mean)

    # Add the current entropy for future comparisons.
    historical_entropy_sum += current_entropy
    historical_entropy_count += 1

data["normalized_entropy"] = entropy_values
data["burst_detected"] = burst_flags

data.to_csv(OUTPUT_FILE, index=False)

print("Normalized Entropy burst detection completed!")
print("Window size K:", K)
print("Total workload intervals:", len(data))
print(
    "Intervals evaluated:",
    int(data["normalized_entropy"].notna().sum())
)
print("Burst candidates detected:", int(data["burst_detected"].sum()))
print("Results saved to:", OUTPUT_FILE)
