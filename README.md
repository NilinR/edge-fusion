# Edge Fusion

Edge Fusion demonstrates workload routing between local edge compute and a cloud worker. The repository includes a React dashboard, an Arduino sensor and actuator sketch, a serial bridge, a FastAPI control plane and scheduler, and a Streamlit monitor for hardware telemetry.

## Components

- `frontend/` — React + TypeScript dashboard. Its **Local** mode runs a browser-generated workload; **Arduino** mode opens the live monitor. Local accounts are saved in the current browser only.
- `edge-hardware/arduino_node/arduino_node.ino` — reads an HC-SR04 ultrasonic sensor and controls a servo.
- `edge-hardware/serial_bridge.py` — forwards sensor readings to the control plane and sends actuator commands back to the board.
- `control-plane/proxy.py` — accepts telemetry at `POST /api/telemetry`, invokes the scheduler and selected worker, and appends results to `metrics.csv`.
- `scheduler/main.py` — chooses edge or cloud execution based on estimated latency and the SLA.
- `infra/cloud_worker.py` — cloud-worker API; can run locally or in Docker.
- `dashboard/app.py` — Streamlit monitor that reads `metrics.csv`.

## Requirements

- Python 3.10+
- Node.js 20.19+ and npm
- Arduino IDE and a compatible board, if using hardware mode
- Docker, if running the cloud worker as a container

## Run the dashboard

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. Choose **Local** to generate browser-side workload data. The **Arduino** option opens the separate hardware monitor at `http://localhost:8501`; start the hardware services below first.

You can create a local account from the profile control in the sidebar. Account records and the signed-in session stay in this browser’s local storage; this is a demo convenience, not production authentication.

To build the static dashboard:

```powershell
npm run build
npm run preview
```

## Run the backend and hardware monitor (Windows)

From the repository root, create a virtual environment and install the Python dependencies:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scheduler\requirements.txt -r control-plane\requirements.txt -r infra\requirements.txt streamlit pandas pyserial
```

For a full hardware demo:

1. In Arduino IDE, install the Servo library and upload `edge-hardware/arduino_node/arduino_node.ino`. The sketch uses an HC-SR04 with trigger pin 9 and echo pin 10, and a servo on pin 6; serial speed is 115200 baud.
2. Connect the board by USB. The bridge detects common Arduino serial ports or falls back to `COM3`. Set `$env:ARDUINO_PORT = "COM4"` (replace with your port) before launching the bridge if detection is needed.
3. Start the cloud worker in a PowerShell terminal:

   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn cloud_worker:app --app-dir infra --host 127.0.0.1 --port 8000
   ```

   Or use the included Dockerfile:

   ```powershell
   docker build -t edge-fusion-worker -f infra\Dockerfile infra
   docker run --rm -p 8000:8000 edge-fusion-worker
   ```

4. From another terminal, launch the scheduler, control plane, bridge, and monitor:

   ```powershell
   .\start_demo.ps1
   ```

   Use `.\start_demo.ps1 -SkipArduino` to run the services without a connected board. The script opens the Streamlit monitor at `http://localhost:8501`; open the Vite dashboard separately to use the mode switch.

The control plane listens on port 8002, the scheduler on 8001, and the cloud worker on 8000. The monitor refreshes the root-level `metrics.csv` file. The startup script archives an existing metrics file before beginning a new run.

## Generate test traffic

With the control plane running, send synthetic telemetry requests:

```powershell
.\.venv\Scripts\python.exe workloads\load_gen.py --url http://127.0.0.1:8002/api/telemetry --rate 10 --duration 30
```

See `contracts/schemas.json` for example API request and response payloads. The scheduler supports `fusion`, `all-edge`, and `all-cloud` modes through the `SCHEDULER_MODE` environment variable used by the control plane.
