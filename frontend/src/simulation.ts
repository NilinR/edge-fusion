export type TaskRecord = {
  id: string
  workload: string
  workloadColor: 'cyan' | 'violet' | 'amber' | 'green'
  target: 'Edge' | 'Cloud'
  latency: number
  createdAt: string
  status: 'Completed' | 'SLA breach'
}

export type LatencyPoint = { time: string; edge: number; cloud: number }
export type ThroughputPoint = { time: string; tasks: number }

export type SimulationSnapshot = {
  tasksProcessed: number
  edgeTasks: number
  cloudTasks: number
  slaBreaches: number
  averageLatency: number
  edgeQueue: number
  cloudQueue: number
  edgeUtilization: number
  cloudUtilization: number
  latencyData: LatencyPoint[]
  throughputData: ThroughputPoint[]
  tasks: TaskRecord[]
}

const workloads: { name: string; color: TaskRecord['workloadColor'] }[] = [
  { name: 'Image inference', color: 'cyan' },
  { name: 'Sensor aggregation', color: 'violet' },
  { name: 'Video analytics', color: 'amber' },
  { name: 'Anomaly detection', color: 'green' },
  { name: 'Stream processing', color: 'cyan' },
  { name: 'Object detection', color: 'amber' },
]

const timeLabel = (date = new Date()) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min)
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function createInitialSimulation(seeded = true): SimulationSnapshot {
  const tasksProcessed = seeded ? 1284 : 0
  const edgeTasks = seeded ? 842 : 0
  const cloudTasks = seeded ? 442 : 0
  const slaBreaches = seeded ? 18 : 0
  const now = Date.now()
  const latencyData = Array.from({ length: 24 }, (_, index) => {
    const minutesAgo = 23 - index
    const time = timeLabel(new Date(now - minutesAgo * 60_000))
    const edge = seeded ? clamp(16 + randomBetween(-5, 6) + Math.sin(index / 3) * 2, 8, 29) : 0
    const cloud = seeded ? clamp(35 + randomBetween(-9, 12) + Math.cos(index / 4) * 3, 18, 58) : 0
    return { time, edge: Number(edge.toFixed(1)), cloud: Number(cloud.toFixed(1)) }
  })
  const throughputData = Array.from({ length: 24 }, (_, index) => ({
    time: latencyData[index].time,
    tasks: seeded ? Math.round(clamp(18 + Math.sin(index / 2.7) * 5 + randomBetween(-3, 4), 6, 32)) : 0,
  }))
  const exampleTasks: TaskRecord[] = seeded
    ? [
        { id: 'EF-001284', workload: 'Image inference', workloadColor: 'cyan', target: 'Edge', latency: 18.4, createdAt: 'Just now', status: 'Completed' },
        { id: 'EF-001283', workload: 'Sensor aggregation', workloadColor: 'violet', target: 'Edge', latency: 12.7, createdAt: '4 sec ago', status: 'Completed' },
        { id: 'EF-001282', workload: 'Video analytics', workloadColor: 'amber', target: 'Cloud', latency: 56.2, createdAt: '8 sec ago', status: 'SLA breach' },
        { id: 'EF-001281', workload: 'Anomaly detection', workloadColor: 'green', target: 'Edge', latency: 24.1, createdAt: '12 sec ago', status: 'Completed' },
        { id: 'EF-001280', workload: 'Stream processing', workloadColor: 'cyan', target: 'Cloud', latency: 39.8, createdAt: '17 sec ago', status: 'Completed' },
        { id: 'EF-001279', workload: 'Object detection', workloadColor: 'amber', target: 'Edge', latency: 16.9, createdAt: '21 sec ago', status: 'Completed' },
        { id: 'EF-001278', workload: 'Image inference', workloadColor: 'cyan', target: 'Edge', latency: 20.6, createdAt: '27 sec ago', status: 'Completed' },
      ]
    : []

  return {
    tasksProcessed,
    edgeTasks,
    cloudTasks,
    slaBreaches,
    averageLatency: seeded ? 27.8 : 0,
    edgeQueue: seeded ? 3 : 0,
    cloudQueue: seeded ? 2 : 0,
    edgeUtilization: seeded ? 42 : 18,
    cloudUtilization: seeded ? 28 : 15,
    latencyData,
    throughputData,
    tasks: exampleTasks,
  }
}

export function advanceSimulation(state: SimulationSnapshot, arrivalRate: number): SimulationSnapshot {
  let edgeQueue = Math.max(0, state.edgeQueue - Math.floor(Math.random() * 2))
  let cloudQueue = Math.max(0, state.cloudQueue - Math.floor(Math.random() * 2))
  let edgeTasks = state.edgeTasks
  let cloudTasks = state.cloudTasks
  let tasksProcessed = state.tasksProcessed
  let slaBreaches = state.slaBreaches
  let averageLatency = state.averageLatency
  let edgeUtilization = state.edgeUtilization
  let cloudUtilization = state.cloudUtilization
  let generated = 0
  let tasks = state.tasks

  if (Math.random() < arrivalRate / 60) {
    generated = 1
    const newTasks: TaskRecord[] = []

    for (let index = 0; index < generated; index += 1) {
      const edgeEstimate = 10 + edgeQueue * 4.2 + edgeUtilization * 0.13 + randomBetween(0, 8)
      const cloudEstimate = 30 + cloudQueue * 3.2 + cloudUtilization * 0.12 + randomBetween(0, 11)
      const edgeFeasible = edgeEstimate < 50
      const cloudFeasible = cloudEstimate < 50
      const target: TaskRecord['target'] = edgeFeasible && (!cloudFeasible || edgeEstimate <= cloudEstimate + 5)
        ? 'Edge'
        : cloudFeasible
          ? 'Cloud'
          : edgeEstimate <= cloudEstimate
            ? 'Edge'
            : 'Cloud'
      const estimate = target === 'Edge' ? edgeEstimate : cloudEstimate
      const congestionSpike = Math.random() < (target === 'Cloud' ? 0.11 : 0.045)
      const latency = clamp(estimate + randomBetween(-4, 7) + (congestionSpike ? randomBetween(22, 38) : 0), 5, 94)
      const workload = workloads[Math.floor(Math.random() * workloads.length)]
      const nextId = tasksProcessed + 1
      const isBreach = latency > 50

      newTasks.push({
        id: `EF-${String(nextId).padStart(6, '0')}`,
        workload: workload.name,
        workloadColor: workload.color,
        target,
        latency: Number(latency.toFixed(1)),
        createdAt: newTasks.length ? 'Just now' : timeLabel(),
        status: isBreach ? 'SLA breach' : 'Completed',
      })
      if (target === 'Edge') {
        edgeQueue += 1
        edgeTasks += 1
      } else {
        cloudQueue += 1
        cloudTasks += 1
      }
      tasksProcessed += 1
      if (isBreach) slaBreaches += 1
      averageLatency = averageLatency === 0 ? latency : averageLatency * 0.93 + latency * 0.07
    }

    tasks = [...newTasks, ...tasks].slice(0, 40)
  }

  edgeUtilization = Math.round(clamp(19 + edgeQueue * 6.5 + randomBetween(-4, 5), 10, 96))
  cloudUtilization = Math.round(clamp(16 + cloudQueue * 5.5 + randomBetween(-3, 5), 8, 94))

  const lastLatency = state.latencyData.at(-1) ?? { edge: 15, cloud: 34 }
  const latencyData: LatencyPoint[] = [
    ...state.latencyData,
    {
      time: timeLabel(),
      edge: Number(clamp(lastLatency.edge * 0.82 + edgeUtilization * 0.12 + randomBetween(1, 7), 7, 74).toFixed(1)),
      cloud: Number(clamp(lastLatency.cloud * 0.8 + cloudUtilization * 0.16 + randomBetween(2, 10), 16, 79).toFixed(1)),
    },
  ].slice(-24)
  const previousThroughput = state.throughputData.at(-1)?.tasks ?? 0
  const throughputData: ThroughputPoint[] = [
    ...state.throughputData,
    { time: timeLabel(), tasks: Math.round(previousThroughput * 0.76 + generated * 60 * 0.24) },
  ].slice(-24)

  return {
    tasksProcessed,
    edgeTasks,
    cloudTasks,
    slaBreaches,
    averageLatency: Number(averageLatency.toFixed(1)),
    edgeQueue,
    cloudQueue,
    edgeUtilization,
    cloudUtilization,
    latencyData,
    throughputData,
    tasks,
  }
}
