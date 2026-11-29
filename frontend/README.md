# Edge Fusion Dashboard

A React + TypeScript dashboard for Edge Fusion. Local mode generates workload data in the browser; Arduino mode opens the separate live monitor at `http://localhost:8501`, which reads telemetry collected by the repository’s serial bridge and control plane.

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

## Modes and local accounts

Use **Local** to run a browser-generated workload. The task-arrival slider sets the expected arrival rate from 6 to 36 tasks per minute. Use **Arduino** to open the live monitor after starting the hardware services; the React dashboard does not directly consume hardware telemetry.

Create an account from the sidebar profile control. Account details and the signed-in session are stored in this browser only. This local sign-up is intended for demos and is not production authentication.
