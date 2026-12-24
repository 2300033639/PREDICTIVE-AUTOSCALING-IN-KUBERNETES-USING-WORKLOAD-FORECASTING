
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
input_file = BASE_DIR / "dataset" / "clarknet_forecast_results.csv"
output_file = BASE_DIR / "dataset" / "clarknet_forecast_graph.png"

data = pd.read_csv(input_file)

# Plot the first 500 test intervals for readability
sample = data.iloc[:500]

plt.figure(figsize=(14, 6))
plt.plot(
    range(len(sample)),
    sample["actual_requests"],
    label="Actual workload"
)
plt.plot(
    range(len(sample)),
    sample["predicted_requests"],
    label="Elastic Net forecast"
)

plt.title("ClarkNet Workload: Actual vs Elastic Net Forecast")
plt.xlabel("Test interval (10 seconds each)")
plt.ylabel("Requests per 10 seconds")
plt.legend()
plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig(output_file, dpi=150)
plt.show()

print("Forecast graph saved to:", output_file)
