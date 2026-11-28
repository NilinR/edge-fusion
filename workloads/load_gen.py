import argparse
import json
import random
import time
import urllib.request
import uuid


def run_burst(url: str, rate: int, duration: int, sla_ms: int):
    interval = 1.0 / max(1, rate)
    total_sent = 0
    end_time = time.time() + duration

    print(f"Starting HTTP telemetry burst: {rate} req/s for {duration}s (SLA={sla_ms}ms)...")
    while time.time() < end_time:
        t0 = time.perf_counter()
        # Generate mostly normal distances (25-90 cm) with occasional anomalies (<20 cm).
        value = round(random.uniform(8.0, 18.0) if random.random() < 0.15 else random.uniform(25.0, 90.0), 2)

        payload = {
            "task_id": f"sim-{uuid.uuid4().hex[:6]}",
            "device_id": "sim-sensor-01",
            "sensor_type": "ultrasonic_sim",
            "value": value,
            "payload_bytes": 512,
            "sla_ms": sla_ms,
            "timestamp_ms": int(time.time() * 1000),
        }
        request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=10) as response:
            response.read()
        total_sent += 1

        sleep_time = interval - (time.perf_counter() - t0)
        if sleep_time > 0:
            time.sleep(sleep_time)
    print(f"Finished. Total HTTP telemetry requests sent: {total_sent}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Edge Fusion Synthetic HTTP Load Generator")
    parser.add_argument(
        "--url",
        default="http://127.0.0.1:8002/api/telemetry",
        help="Control-plane telemetry endpoint",
    )
    parser.add_argument("--rate", type=int, default=40, help="Requests per second")
    parser.add_argument("--duration", type=int, default=30, help="Burst duration in seconds")
    parser.add_argument("--sla", type=int, default=50, help="Task SLA deadline in ms")
    args = parser.parse_args()

    run_burst(args.url, args.rate, args.duration, args.sla)