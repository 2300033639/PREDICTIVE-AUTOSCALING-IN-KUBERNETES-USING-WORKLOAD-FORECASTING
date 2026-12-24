
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
csv_path = BASE_DIR / "dataset" / "clarknet_workload_10s.csv"
output_path = BASE_DIR / "dataset" / "clarknet_workload_graph.png"

df = pd.read_csv(csv_path)
df["timestamp"] = pd.to_datetime(df["timestamp"])

plt.figure(figsize=(14, 6))
plt.plot(df["timestamp"], df["requests"], linewidth=0.7)

plt.title("ClarkNet HTTP Workload Over Time")
plt.xlabel("Timestamp")
plt.ylabel("HTTP Requests per 10 Seconds")
plt.grid(True, alpha=0.3)
plt.tight_layout()

plt.savefig(output_path, dpi=150)
plt.show()

print("Total intervals:", len(df))
print("Peak requests per 10 seconds:", df["requests"].max())
print("Graph saved to:", output_path)
