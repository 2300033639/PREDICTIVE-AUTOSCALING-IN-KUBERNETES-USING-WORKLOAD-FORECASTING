import requests
import numpy as np
from sklearn.linear_model import ElasticNet

API_URL = "http://127.0.0.1:8000/workload"
WINDOW_SIZE = 10


def forecast_workload():
    try:
        response = requests.get(API_URL, timeout=5)
        response.raise_for_status()
        data = response.json()

        history = data.get("history", [])
        values = [float(item["requests"]) for item in history]

        # Include the current interval if it has requests.
        current = float(data.get("current_interval_requests", 0))
        values.append(current)

        if len(values) < WINDOW_SIZE:
            print(
                f"Not enough observations: {len(values)}/{WINDOW_SIZE}. "
                "Generate more workload and try again."
            )
            return

        recent = np.array(values[-WINDOW_SIZE:], dtype=float)

        # Learn the relationship between consecutive observations.
        X = recent[:-1].reshape(-1, 1)
        y = recent[1:]

        model = ElasticNet(
            alpha=0.1,
            l1_ratio=0.5,
            max_iter=10000
        )
        model.fit(X, y)

        prediction = max(
            0.0,
            float(model.predict(np.array([[recent[-1]]]))[0])
        )

        print("\n--- Live Workload Forecast ---")
        print("Observed intervals:", len(values))
        print("Latest workload:", recent[-1], "requests / 10 seconds")
        print("Predicted next interval:", round(prediction, 2),
              "requests / 10 seconds")

    except requests.RequestException as error:
        print("Could not connect to FastAPI:", error)


if __name__ == "__main__":
    forecast_workload()