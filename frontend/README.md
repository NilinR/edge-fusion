# Edge Fusion Simulation Console

A standalone React + TypeScript dashboard for exploring simulated edge-cloud task scheduling. All workload, worker, latency, throughput, and SLA data is generated in the browser; it is not connected to real hardware or a backend service.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. Node.js 20.19+ is required.

## Production build

```bash
npm run build
npm run preview
```

The static production output is written to `dist/` and can be deployed to Vercel without Python or backend services.

## Simulation

Use **Start simulation**, **Pause/Resume**, and **Reset** to control the workload. The task-arrival slider sets the expected arrival rate from 6 to 36 tasks per minute. The local scheduler chooses edge or cloud workers using queue depth, estimated latency, and the 50 ms SLA budget; occasional congestion can produce an SLA breach.
