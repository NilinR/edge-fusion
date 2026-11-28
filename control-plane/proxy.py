import csv
import os
import threading
import time
from typing import Any

import httpx
import psutil
from fastapi import FastAPI
from pydantic import BaseModel
from wasmtime import Engine, Instance, Module, Store, wat2wasm

SCHEDULER_URL = os.getenv("SCHEDULER_URL", "http://127.0.0.1:8001")
SCHEDULER_MODE = os.getenv("SCHEDULER_MODE", "fusion")
CLOUD_WORKER_URL = os.getenv("CLOUD_WORKER_URL", "http://127.0.0.1:8000")
DISTANCE_THRESHOLD_CM = 20.0
METRICS_CSV = os.getenv("METRICS_CSV", "/tmp/metrics.csv")

WAT_SOURCE = """
(module
  (func (export "evaluate") (param $val f64) (param $thresh f64) (result i32)
    local.get $val
    local.get $thresh
    f64.lt
  )
)
"""
WASM_ENGINE = Engine()
WASM_MODULE = Module(WASM_ENGINE, wat2wasm(WAT_SOURCE))

csv_lock = threading.Lock()
http_client = httpx.Client(timeout=2.5)
app = FastAPI(title="Edge Fusion Control Plane")


class TelemetryRequest(BaseModel):
    task_id: str
    device_id: str
    sensor_type: str = "ultrasonic"
    value: float
    payload_bytes: int = 128
    sla_ms: int = 50
    timestamp_ms: int = 0


def service_url(base_url: str, path: str) -> str:
    return f"{base_url.rstrip('/')}/{path.lstrip('/')}"


def measure_cloud_rtt() -> float:
    start = time.perf_counter()
    try:
        response = http_client.get(service_url(CLOUD_WORKER_URL, "/health"), timeout=1.0)
        response.raise_for_status()
    except httpx.HTTPError:
        return 999.0
    return (time.perf_counter() - start) * 1000.0


def run_edge_wasm(value: float) -> tuple[bool, str, float]:
    start = time.perf_counter()
    store = Store(WASM_ENGINE)
    instance = Instance(store, WASM_MODULE, [])
    evaluate = instance.exports(store)["evaluate"]
    is_anomaly = bool(evaluate(store, float(value), DISTANCE_THRESHOLD_CM))
    exec_ms = (time.perf_counter() - start) * 1000.0
    action = "TRIGGER_SERVO" if is_anomaly else "NORMAL"
    return is_anomaly, action, exec_ms


def run_cloud_worker(payload: TelemetryRequest) -> tuple[bool, str, float]:
    start = time.perf_counter()
    request_body = {
        "task_id": payload.task_id,
        "device_id": payload.device_id,
        "sensor_type": payload.sensor_type,
        "value": payload.value,
        "payload_bytes": payload.payload_bytes,
        "sla_ms": payload.sla_ms,
        "sent_timestamp_ms": payload.timestamp_ms or int(time.time() * 1000),
    }
    response = http_client.post(
        service_url(CLOUD_WORKER_URL, "/execute"), json=request_body
    )
    response.raise_for_status()
    result = response.json()
    roundtrip_ms = (time.perf_counter() - start) * 1000.0
    return bool(result["is_anomaly"]), result["action"], roundtrip_ms


def append_metrics(row: list[Any]) -> None:
    with csv_lock:
        try:
            file_exists = os.path.exists(METRICS_CSV)
            with open(METRICS_CSV, mode="a", newline="", encoding="utf-8") as file:
                writer = csv.writer(file)
                if not file_exists:
                    writer.writerow([
                        "timestamp_ms", "task_id", "device_id", "target", "reason",
                        "predicted_latency_ms", "actual_latency_ms", "ewma_rtt_ms",
                        "edge_queue_len", "sla_ms", "sla_violated", "action",
                    ])
                writer.writerow(row)
        except OSError as exc:
            print(f"Metrics CSV write failed: {exc}")


def process_telemetry(payload: TelemetryRequest) -> dict[str, Any]:
    start = time.perf_counter()
    cloud_rtt_ms = measure_cloud_rtt()
    decision_request = {
        "task_id": payload.task_id,
        "rtt_cloud_ms": round(cloud_rtt_ms, 2),
        "edge_cpu_pct": round(psutil.cpu_percent(interval=None), 2),
        "edge_queue_len": 0,
        "payload_bytes": payload.payload_bytes,
        "sla_ms": payload.sla_ms,
    }

    try:
        response = http_client.post(
            service_url(SCHEDULER_URL, "/decide"),
            params={"mode": SCHEDULER_MODE},
            json=decision_request,
        )
        response.raise_for_status()
        decision = response.json()
        target = decision["target"]
        predicted_latency_ms = decision["predicted_latency_ms"]
        ewma_rtt_ms = decision["ewma_rtt_ms"]
        reason = decision["reason"]
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        target = "EDGE_WASM"
        predicted_latency_ms = 5.0
        ewma_rtt_ms = cloud_rtt_ms
        reason = f"SCHEDULER_FALLBACK ({type(exc).__name__})"

    try:
        if target == "CLOUD_DOCKER":
            is_anomaly, action, _ = run_cloud_worker(payload)
        else:
            target = "EDGE_WASM"
            is_anomaly, action, _ = run_edge_wasm(payload.value)
    except (httpx.HTTPError, KeyError, ValueError):
        target = "EDGE_WASM"
        reason = "CLOUD_ERROR_FAILOVER_EDGE"
        is_anomaly, action, _ = run_edge_wasm(payload.value)

    total_latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
    sla_violated = total_latency_ms > payload.sla_ms
    result = {
        "task_id": payload.task_id,
        "device_id": payload.device_id,
        "is_anomaly": is_anomaly,
        "action": action,
        "servo_angle": 90 if action == "TRIGGER_SERVO" else 0,
        "executed_on": target,
        "reason": reason,
        "predicted_latency_ms": predicted_latency_ms,
        "actual_latency_ms": total_latency_ms,
        "ewma_rtt_ms": ewma_rtt_ms,
        "edge_queue_len": 0,
        "sla_ms": payload.sla_ms,
        "sla_violated": sla_violated,
    }
    append_metrics([
        int(time.time() * 1000),
        payload.task_id,
        payload.device_id,
        target,
        reason,
        predicted_latency_ms,
        total_latency_ms,
        ewma_rtt_ms,
        0,
        payload.sla_ms,
        int(sla_violated),
        action,
    ])
    print(
        f"[{payload.task_id}] {target:12s} | {total_latency_ms:6.2f} ms "
        f"(SLA {payload.sla_ms} ms) | {action:13s} | {reason}"
    )
    return result


@app.post("/api/telemetry")
def receive_telemetry(payload: TelemetryRequest) -> dict[str, Any]:
    return process_telemetry(payload)
