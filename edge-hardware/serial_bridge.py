import json
import os
import threading
import time
import uuid
import urllib.request

import serial
import serial.tools.list_ports

CONTROL_PLANE_URL = os.getenv(
    "CONTROL_PLANE_URL", "http://127.0.0.1:8002/api/telemetry"
)
DEVICE_ID = "arduino-uno-01"
BAUD_RATE = 115200
SLA_MS = 50

serial_lock = threading.Lock()
ser: serial.Serial | None = None


def find_arduino_port() -> str:
    env_port = os.getenv("ARDUINO_PORT")
    if env_port:
        return env_port
    for port in serial.tools.list_ports.comports():
        desc = (port.description or "").lower()
        if any(k in desc for k in ("arduino", "ch340", "usb serial", "usb-serial")):
            return port.device
    return "COM3"


def main():
    global ser
    port = find_arduino_port()
    print(f"Opening Arduino serial port {port} at {BAUD_RATE} baud...")
    ser = serial.Serial(port, BAUD_RATE, timeout=1.0)
    time.sleep(2.0)  # Wait for Arduino Uno auto-reset after serial open

    print(f"Streaming ultrasonic telemetry from {DEVICE_ID} -> {CONTROL_PLANE_URL}")
    try:
        while True:
            with serial_lock:
                raw_line = ser.readline().decode("utf-8", errors="ignore").strip()
            if not raw_line:
                continue
            try:
                sensor_data = json.loads(raw_line)
                distance_cm = float(sensor_data["value"])
            except (json.JSONDecodeError, KeyError, ValueError):
                continue

            payload = {
                "task_id": f"ard-{uuid.uuid4().hex[:6]}",
                "device_id": DEVICE_ID,
                "sensor_type": "ultrasonic",
                "value": distance_cm,
                "payload_bytes": 128,
                "sla_ms": SLA_MS,
                "timestamp_ms": int(time.time() * 1000),
            }
            request = urllib.request.Request(
                CONTROL_PLANE_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=10) as response:
                result = json.loads(response.read().decode("utf-8"))
            if result["device_id"] != DEVICE_ID:
                raise ValueError(f"Unexpected device ID in control-plane response: {result['device_id']}")
            action = result["action"]
            if action not in ("TRIGGER_SERVO", "NORMAL"):
                raise ValueError(f"Unexpected actuator action: {action}")
            with serial_lock:
                if ser and ser.is_open:
                    ser.write(f"{action}\n".encode("utf-8"))
    except KeyboardInterrupt:
        print("\nStopping serial bridge...")
    finally:
        if ser and ser.is_open:
            ser.close()


if __name__ == "__main__":
    main()