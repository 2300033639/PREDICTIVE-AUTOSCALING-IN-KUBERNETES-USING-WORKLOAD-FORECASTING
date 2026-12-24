
import pandas as pd
from pathlib import Path
import math

BASE_DIR = Path(__file__).resolve().parent / "dataset"

FORECAST_FILE = BASE_DIR / "clarknet_forecast_results.csv"
BURST_FILE = BASE_DIR / "clarknet_burst_results.csv"
OUTPUT_FILE = BASE_DIR / "scaling_decision_results.csv"

# Prototype settings; we'll calibrate these using real load tests.
BASE_REPLICAS = 1
MAX_REPLICAS = 10
REQUESTS_PER_REPLICA = 20

# Load forecasting and burst-detection results.
forecast = pd.read_csv(FORECAST_FILE)
bursts = pd.read_csv(BURST_FILE)

# Match the results by timestamp.
merged = pd.merge(
    forecast,
    bursts[["timestamp", "burst_detected", "normalized_entropy"]],
    on="timestamp",
    how="left"
)

# Stop if any forecast row has no corresponding burst result.
if merged["burst_detected"].isna().any():
    missing = int(merged["burst_detected"].isna().sum())
    raise ValueError(
        f"{missing} forecast timestamps have no matching burst result. "
        "Check that both CSV files use the same timestamps."
    )

# Calculate a preliminary replica estimate.
# This is a heuristic, not a trained replica prediction model.
def calculate_replicas(predicted_requests, burst_detected):
    demand = max(0.0, float(predicted_requests))

    estimated = max(
        BASE_REPLICAS,
        math.ceil(demand / REQUESTS_PER_REPLICA)
    )

    # Add a safety replica when a burst candidate is detected.
    if bool(burst_detected):
        estimated += 1

    return min(estimated, MAX_REPLICAS)

merged["desired_replicas"] = merged.apply(
    lambda row: calculate_replicas(
        row["predicted_requests"],
        row["burst_detected"]
    ),
    axis=1
)

# Save the combined decision results.
merged.to_csv(OUTPUT_FILE, index=False)

print("Scaling decision calculation completed!")
print("Forecast rows:", len(forecast))
print("Matched rows:", len(merged))
print("Burst candidates in forecast period:",
      int(merged["burst_detected"].sum()))
print("Minimum desired replicas:",
      int(merged["desired_replicas"].min()))
print("Maximum desired replicas:",
      int(merged["desired_replicas"].max()))
print("\nFirst 10 decisions:")
print(
    merged[
        [
            "timestamp",
            "predicted_requests",
            "burst_detected",
            "desired_replicas"
        ]
    ].head(10).to_string(index=False)
)
print("\nOutput saved to:", OUTPUT_FILE)
