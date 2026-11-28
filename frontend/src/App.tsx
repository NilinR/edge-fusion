import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Cloud,
  Cpu,
  Gauge,
  GitBranch,
  Layers3,
  ListFilter,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Server,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  advanceSimulation,
  createInitialSimulation,
  type SimulationSnapshot,
  type TaskRecord,
} from './simulation'
import './App.css'

type SimulationStatus = 'idle' | 'running' | 'paused'

const navigation = [
  { label: 'Overview', icon: Gauge, target: 'overview' },
  { label: 'Task scheduler', icon: GitBranch, target: 'task-flow' },
  { label: 'Edge nodes', icon: Cpu, target: 'workers' },
  { label: 'Cloud region', icon: Cloud, target: 'workers' },
  { label: 'SLA policies', icon: ShieldCheck, target: 'sla' },
  { label: 'Activity logs', icon: Activity, target: 'activity' },
]

function App() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(() => createInitialSimulation())
  const [status, setStatus] = useState<SimulationStatus>('idle')
  const [arrivalRate, setArrivalRate] = useState(18)
  const [activeNav, setActiveNav] = useState('Overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showAllTasks, setShowAllTasks] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (status !== 'running') return
    const timer = window.setInterval(() => {
      setSnapshot((current) => advanceSimulation(current, arrivalRate))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [status, arrivalRate])

  const compliance = snapshot.tasksProcessed
    ? ((snapshot.tasksProcessed - snapshot.slaBreaches) / snapshot.tasksProcessed) * 100
    : 100
  const edgeShare = snapshot.tasksProcessed
    ? (snapshot.edgeTasks / snapshot.tasksProcessed) * 100
    : 0
  const cloudShare = snapshot.tasksProcessed ? 100 - edgeShare : 0
  const tasksPerMinute = snapshot.throughputData.at(-1)?.tasks ?? 0
  const distributionData = snapshot.tasksProcessed
    ? [{ name: 'Edge', value: snapshot.edgeTasks }, { name: 'Cloud', value: snapshot.cloudTasks }]
    : [{ name: 'No tasks', value: 1 }]
  const statusLabel = status === 'running' ? 'Live simulation' : status === 'paused' ? 'Paused' : 'Ready to run'

  const reset = () => {
    setSnapshot(createInitialSimulation(false))
    setStatus('idle')
  }

  const navigate = (label: string, target: string) => {
    setActiveNav(label)
    setMobileNavOpen(false)
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Layers3 size={20} strokeWidth={2.2} /></div>
          <div>
            <div className="brand-name">edge<span>fusion</span></div>
            <div className="brand-caption">CONTROL PLANE</div>
          </div>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={17} /></button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-icon"><Boxes size={16} /></div>
          <div className="workspace-copy"><strong>Production env</strong><span>Personal workspace</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </div>

        <div className="nav-section-label">PLATFORM</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ label, icon: Icon, target }) => (
            <button
              className={`nav-item ${activeNav === label ? 'nav-item-active' : ''}`}
              key={label}
              onClick={() => navigate(label, target)}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {label === 'Activity logs' && <span className="nav-count">8</span>}
            </button>
          ))}
        </nav>

        <div className="nav-section-label nav-section-spaced">MANAGE</div>
        <nav className="side-nav" aria-label="Management navigation">
          <button className="nav-item" onClick={() => navigate('Task scheduler', 'task-flow')}><Settings2 size={17} strokeWidth={1.8} /><span>Configuration</span></button>
          <button className="nav-item" onClick={() => navigate('Edge nodes', 'workers')}><Server size={17} strokeWidth={1.8} /><span>Infrastructure</span></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="region-card">
            <div className="region-card-top"><span className="status-dot" /> All systems operational</div>
            <div className="region-card-name"><span className="region-flag">◉</span> us-east-1 <span className="region-latency">12 ms</span></div>
            <div className="region-meter"><span /></div>
            <div className="region-card-foot"><span>Region health</span><strong>99.98%</strong></div>
          </div>
          <button className="profile-button">
            <div className="avatar">AM</div>
            <div className="profile-copy"><strong>Anamika M.</strong><span>Workspace owner</span></div>
            <ChevronDown size={15} className="muted-icon" />
          </button>
        </div>
      </aside>

      <main className="main-area" id="overview">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Edge Fusion</span><span className="crumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-actions">
            <div className="simulation-chip"><span className={`status-dot ${status === 'running' ? 'pulse-dot' : 'dot-muted'}`} /> SIMULATION MODE</div>
            <button className="icon-button topbar-icon" aria-label="Help"><CircleHelp size={17} /></button>
            <button className="icon-button topbar-icon notification-button" aria-label="Notifications"><Bell size={17} /><span /></button>
            <div className="topbar-divider" />
            <div className="topbar-clock"><Clock3 size={14} /><span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span><span className="timezone">UTC</span></div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> EDGE-CLOUD ORCHESTRATION</div>
              <h1>Overview<span className="title-period">.</span></h1>
              <p className="page-subtitle">Monitor your distributed workloads and real-time system performance.</p>
            </div>
            <div className="heading-actions">
              <div className={`run-state ${status === 'running' ? 'run-state-live' : ''}`}>
                <span className={`status-dot ${status === 'running' ? 'pulse-dot' : status === 'paused' ? 'dot-paused' : 'dot-idle'}`} />
                {statusLabel}
              </div>
              {status === 'running' ? (
                <button className="control-button control-pause" onClick={() => setStatus('paused')}><Pause size={15} fill="currentColor" /> Pause</button>
              ) : (
                <button className="control-button control-start" onClick={() => setStatus('running')}><Play size={15} fill="currentColor" /> {status === 'paused' ? 'Resume' : 'Start simulation'}</button>
              )}
              <button className="control-button control-reset" onClick={reset} title="Reset simulation"><RotateCcw size={15} /><span className="reset-label">Reset</span></button>
            </div>
          </section>

          <section className="control-strip">
            <div className="strip-copy">
              <div className="strip-icon"><Sparkles size={16} /></div>
              <div><strong>Simulation controls</strong><span>Adjust task generation and observe the scheduler respond.</span></div>
            </div>
            <div className="arrival-control">
              <label htmlFor="arrival-rate">Task arrival rate</label>
              <div className="arrival-slider-wrap">
                <input id="arrival-rate" type="range" min="6" max="36" step="6" value={arrivalRate} onChange={(event) => setArrivalRate(Number(event.target.value))} style={{ '--range-progress': `${((arrivalRate - 6) / 30) * 100}%` } as React.CSSProperties} />
                <span className="arrival-value">{arrivalRate}<small> / min</small></span>
              </div>
            </div>
            <div className="control-strip-note"><Activity size={14} /><span>Mock telemetry only</span></div>
          </section>

          <section className="metrics-grid" aria-label="Live metrics">
            <MetricCard
              icon={<Layers3 size={17} />}
              label="Tasks processed"
              value={snapshot.tasksProcessed.toLocaleString()}
              detail={<><span className="positive-change"><Activity size={12} /> LIVE</span><span> simulated completions</span></>}
              tone="violet"
              sparkline={snapshot.throughputData.map((point) => ({ value: point.tasks }))}
            />
            <MetricCard
              icon={<Zap size={17} />}
              label="Avg. end-to-end latency"
              value={snapshot.averageLatency.toFixed(1)}
              unit="ms"
              detail={snapshot.tasksProcessed ? <><span className={snapshot.averageLatency <= 50 ? 'positive-change' : 'warning-change'}>{snapshot.averageLatency <= 50 ? 'Within budget' : 'Above threshold'}</span><span> · 50 ms target</span></> : <><span className="positive-change">No tasks</span><span> · simulation idle</span></>}
              tone="blue"
              sparkline={snapshot.latencyData.map((point) => ({ value: point.edge }))}
            />
            <MetricCard
              icon={<ShieldCheck size={17} />}
              label="SLA compliance"
              value={compliance.toFixed(1)}
              unit="%"
              detail={<><span className={snapshot.slaBreaches ? 'warning-change' : 'positive-change'}>{snapshot.slaBreaches} breaches</span><span> · simulation total</span></>}
              tone="green"
              sparkline={snapshot.latencyData.map((point) => ({ value: point.cloud }))}
            />
            <MetricCard
              icon={<GitBranch size={17} />}
              label="Edge execution share"
              value={edgeShare.toFixed(0)}
              unit="%"
              detail={<><span className="metric-inline-dot edge-dot" /> Edge <strong>{snapshot.edgeTasks.toLocaleString()}</strong><span className="metric-inline-dot cloud-dot" /> Cloud <strong>{snapshot.cloudTasks.toLocaleString()}</strong></>}
              tone="amber"
              sparkline={snapshot.throughputData.map((point) => ({ value: point.tasks }))}
            />
          </section>

          <section className="analytics-grid">
            <Panel
              id="latency"
              title="Latency over time"
              subtitle="Edge and cloud response time"
              icon={<ChartNoAxesCombined size={17} />}
              className="latency-panel"
              action={<div className="chart-period"><span className="period-live"><i /> Live</span><button>Last 30 min <ChevronDown size={13} /></button></div>}
            >
              <div className="chart-legend"><span><i className="legend-edge" /> Edge execution</span><span><i className="legend-cloud" /> Cloud execution</span><span className="sla-legend"><i /> 50 ms SLA</span></div>
              <div className="latency-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={snapshot.latencyData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="#202832" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: '#697582', fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={32} />
                    <YAxis domain={[0, 80]} ticks={[0, 20, 40, 60, 80]} tick={{ fill: '#697582', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<LatencyTooltip />} cursor={{ stroke: '#35404a', strokeDasharray: '4 4' }} />
                    <ReferenceLine y={50} stroke="#bd795c" strokeDasharray="4 5" />
                    <Line type="monotone" dataKey="cloud" stroke="#7e8ba0" strokeWidth={1.8} dot={false} activeDot={{ r: 4, fill: '#a5b1c2', stroke: '#111820', strokeWidth: 2 }} />
                    <Line type="monotone" dataKey="edge" stroke="#3ed4ae" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#62e4c2', stroke: '#111820', strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-footer"><span><span className="status-dot pulse-dot" /> Refreshes every second</span><span>Values shown in milliseconds</span></div>
            </Panel>

            <Panel
              id="task-flow"
              title="Task flow"
              subtitle="Live scheduler routing"
              icon={<GitBranch size={17} />}
              className="flow-panel"
              action={<span className="flow-live-tag"><i className={status === 'running' ? 'pulse-dot' : ''} />{status === 'running' ? 'FLOWING' : 'STANDBY'}</span>}
            >
              <div className={`flow-diagram ${status === 'running' ? 'flow-active' : ''}`}>
                <div className="flow-node source-node">
                  <div className="flow-node-icon source-icon"><Layers3 size={18} /></div>
                  <div><strong>Task ingress</strong><span>{arrivalRate} tasks / min</span></div>
                  <span className="source-pulse" />
                </div>
                <div className="flow-connectors">
                  <div className="connector-line"><span className="flow-particle particle-one" /><span className="flow-particle particle-two" /></div>
                  <span className="connector-caption">task dispatch</span>
                </div>
                <div className="scheduler-node"><GitBranch size={16} /><span>Edge Fusion Scheduler</span><i className={status === 'running' ? 'pulse-dot' : ''} /></div>
                <div className="flow-branches">
                  <div className="branch-line branch-edge"><span className="flow-particle particle-three" /></div>
                  <div className="branch-line branch-cloud"><span className="flow-particle particle-four" /></div>
                  <span className="branch-label edge-label">LOW LATENCY</span>
                  <span className="branch-label cloud-label">BURST / FAILOVER</span>
                </div>
                <div className="flow-destinations">
                  <div className="flow-node destination-node edge-destination">
                    <div className="flow-node-icon edge-node-icon"><Cpu size={17} /></div>
                    <div><strong>Edge workers</strong><span>{snapshot.edgeQueue} queued · {snapshot.edgeUtilization}% load</span></div>
                    <ArrowRight size={14} className="destination-arrow" />
                  </div>
                  <div className="flow-node destination-node cloud-destination">
                    <div className="flow-node-icon cloud-node-icon"><Cloud size={17} /></div>
                    <div><strong>Cloud cluster</strong><span>{snapshot.cloudQueue} queued · {snapshot.cloudUtilization}% load</span></div>
                    <ArrowRight size={14} className="destination-arrow" />
                  </div>
                </div>
                <div className="flow-summary">
                  <span>Last routed <strong>{snapshot.tasks[0]?.id ?? '—'}</strong></span>
                  <span>Policy <strong>latency-first v2.4</strong></span>
                </div>
              </div>
            </Panel>

            <Panel
              id="workers"
              title="Worker utilization"
              subtitle="Queue depth and compute load"
              icon={<Server size={17} />}
              className="workers-panel"
              action={<button className="subtle-select">All workers <ChevronDown size={13} /></button>}
            >
              <div className="worker-cards">
                <WorkerCard
                  type="edge"
                  name="Edge cluster"
                  location="8 nodes · us-east-1"
                  icon={<Cpu size={18} />}
                  utilization={snapshot.edgeUtilization}
                  queue={snapshot.edgeQueue}
                  tasks={snapshot.edgeTasks}
                  capacity="8 × 4 vCPU"
                  latency={snapshot.latencyData.at(-1)?.edge ?? 0}
                />
                <WorkerCard
                  type="cloud"
                  name="Cloud cluster"
                  location="3 instances · us-east-1"
                  icon={<Cloud size={18} />}
                  utilization={snapshot.cloudUtilization}
                  queue={snapshot.cloudQueue}
                  tasks={snapshot.cloudTasks}
                  capacity="3 × 16 vCPU"
                  latency={snapshot.latencyData.at(-1)?.cloud ?? 0}
                />
              </div>
              <div className="worker-footnote"><span><i className="status-dot pulse-dot" /> Metrics update in real time</span><span>Queue limit <strong>25 tasks</strong></span></div>
            </Panel>

            <Panel
              id="sla"
              title="SLA monitoring"
              subtitle="End-to-end latency target"
              icon={<ShieldCheck size={17} />}
              className="sla-panel"
              action={<span className="sla-threshold-tag">TARGET &lt; 50 ms</span>}
            >
              <div className="sla-main">
                <div className="sla-score">
                  <div className="sla-ring" style={{ '--score': `${compliance}%` } as React.CSSProperties}>
                    <div><strong>{compliance.toFixed(1)}<small>%</small></strong><span>compliant</span></div>
                  </div>
                </div>
                <div className="sla-detail">
                  <div className="sla-detail-row"><span><i className="sla-key sla-key-safe" />Within target</span><strong>{(snapshot.tasksProcessed - snapshot.slaBreaches).toLocaleString()}</strong></div>
                  <div className="sla-detail-row"><span><i className="sla-key sla-key-breach" />Breached</span><strong className={snapshot.slaBreaches ? 'breach-value' : ''}>{snapshot.slaBreaches.toLocaleString()}</strong></div>
                  <div className="sla-divider" />
                  <div className="sla-current"><span>Current avg. latency</span><strong>{snapshot.averageLatency.toFixed(1)} <small>ms</small></strong></div>
                </div>
              </div>
              <div className={`sla-alert ${snapshot.slaBreaches > 18 ? 'sla-alert-warning' : ''}`}>
                <span className="sla-alert-icon">{snapshot.slaBreaches > 18 ? <Activity size={14} /> : <Check size={14} />}</span>
                <span>{snapshot.slaBreaches > 18 ? 'Elevated latency detected. Scheduler is shifting load.' : 'All regions are operating within the latency budget.'}</span>
              </div>
            </Panel>

            <Panel
              id="throughput"
              title="Task throughput"
              subtitle="Rolling one-minute arrival rate"
              icon={<Activity size={17} />}
              className="throughput-panel"
              action={<span className="throughput-value"><span className="status-dot pulse-dot" />{tasksPerMinute}<small> tasks/min</small></span>}
            >
              <div className="throughput-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={snapshot.throughputData} margin={{ top: 8, right: 12, left: -22, bottom: 0 }}>
                    <CartesianGrid stroke="#202832" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: '#697582', fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={30} />
                    <YAxis domain={[0, 48]} ticks={[0, 12, 24, 36, 48]} tick={{ fill: '#697582', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<ThroughputTooltip />} cursor={{ stroke: '#35404a', strokeDasharray: '4 4' }} />
                    <Line type="monotone" dataKey="tasks" stroke="#b09bff" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#c4b8ff', stroke: '#111820', strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-footer"><span><span className="status-dot purple-dot" /> Generated workload</span><span>Arrival rate control: {arrivalRate}/min</span></div>
            </Panel>

            <Panel
              id="distribution"
              title="Execution distribution"
              subtitle="Where tasks are being processed"
              icon={<ChartNoAxesCombined size={17} />}
              className="distribution-panel"
              action={<button className="icon-button panel-icon-button" aria-label="Distribution options"><ListFilter size={15} /></button>}
            >
              <div className="distribution-content">
                <div className="distribution-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={distributionData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="68%" outerRadius="91%" paddingAngle={4} stroke="none">
                        {distributionData.map((item) => <Cell key={item.name} fill={item.name === 'Edge' ? '#4bd1a9' : item.name === 'Cloud' ? '#858ca1' : '#29343a'} />)}
                        {snapshot.tasksProcessed > 0 && <Tooltip content={<DistributionTooltip />} />}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="distribution-center"><strong>{snapshot.tasksProcessed.toLocaleString()}</strong><span>total tasks</span></div>
                </div>
                <div className="distribution-legend">
                  <div><span className="distribution-label"><i className="edge-dot" /> Edge</span><strong>{snapshot.edgeTasks.toLocaleString()} <small>{edgeShare.toFixed(0)}%</small></strong></div>
                  <div><span className="distribution-label"><i className="cloud-dot" /> Cloud</span><strong>{snapshot.cloudTasks.toLocaleString()} <small>{cloudShare.toFixed(0)}%</small></strong></div>
                  <div className="distribution-insight"><Sparkles size={13} /><span>{snapshot.tasksProcessed === 0 ? 'Start the simulation to see live routing decisions.' : edgeShare > 65 ? 'Edge-first routing is reducing round-trip latency.' : 'Cloud absorbs overflow when edge capacity tightens.'}</span></div>
                </div>
              </div>
            </Panel>
          </section>

          <section className="activity-section" id="activity">
            <div className="section-heading">
              <div className="panel-title-block"><div className="panel-icon activity-icon"><Activity size={17} /></div><div><h2>Recent task activity</h2><p>Latest tasks routed by the scheduler</p></div></div>
              <div className="activity-actions"><span className="activity-count">{snapshot.tasks.length} events</span><button className="subtle-select"><ListFilter size={13} /> Filter <ChevronDown size={13} /></button>{snapshot.tasks.length > 7 && <button className="view-all-button" onClick={() => setShowAllTasks((current) => !current)}>{showAllTasks ? 'Show less' : 'View all'} <ArrowRight size={14} /></button>}</div>
            </div>
            <div className="table-scroll">
              <table className="activity-table">
                <thead><tr><th>TASK ID</th><th>WORKLOAD</th><th>EXECUTION TARGET</th><th>LATENCY</th><th>CREATED</th><th>STATUS</th></tr></thead>
                <tbody>
                  {snapshot.tasks.length ? snapshot.tasks.slice(0, showAllTasks ? 40 : 7).map((task) => <TaskRow key={task.id} task={task} />) : (
                    <tr><td colSpan={6} className="empty-table-state"><div className="empty-state-icon"><Activity size={18} /></div><strong>No simulated tasks yet</strong><span>Start the simulation to see tasks being scheduled in real time.</span></td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer"><span>Simulation data is generated locally and does not represent live hardware telemetry.</span><button onClick={() => navigate('Overview', 'overview')}>Back to overview <ArrowUpRight size={13} /></button></div>
          </section>

          <footer className="dashboard-footer"><span>EDGE FUSION <i>·</i> SIMULATION ENVIRONMENT</span><span>Scheduler v2.4.0 <i>·</i> Updated {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} UTC</span></footer>
        </div>
      </main>
    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  unit,
  detail,
  tone,
  sparkline,
}: {
  icon: React.ReactNode
  label: string
  value: string
  unit?: string
  detail: React.ReactNode
  tone: string
  sparkline: { value: number }[]
}) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-card-top"><span className="metric-icon">{icon}</span><span className="metric-period">SIMULATION</span></div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}{unit && <sup>{unit}</sup>}</div>
      <div className="metric-bottom"><div className="metric-detail">{detail}</div><div className="metric-sparkline"><ResponsiveContainer width="100%" height="100%"><LineChart data={sparkline}><Line type="monotone" dataKey="value" stroke="currentColor" strokeWidth={1.7} dot={false} /></LineChart></ResponsiveContainer></div></div>
    </article>
  )
}

function Panel({
  id,
  title,
  subtitle,
  icon,
  action,
  className,
  children,
}: {
  id: string
  title: string
  subtitle: string
  icon: React.ReactNode
  action: React.ReactNode
  className: string
  children: React.ReactNode
}) {
  return (
    <article className={`panel ${className}`} id={id}>
      <div className="panel-header">
        <div className="panel-title-block"><div className="panel-icon">{icon}</div><div><h2>{title}</h2><p>{subtitle}</p></div></div>
        <div className="panel-action">{action}</div>
      </div>
      {children}
    </article>
  )
}

function WorkerCard({
  type,
  name,
  location,
  icon,
  utilization,
  queue,
  tasks,
  capacity,
  latency,
}: {
  type: 'edge' | 'cloud'
  name: string
  location: string
  icon: React.ReactNode
  utilization: number
  queue: number
  tasks: number
  capacity: string
  latency: number
}) {
  const loadLabel = utilization > 82 ? 'High load' : utilization > 65 ? 'Moderate' : 'Healthy'
  return (
    <div className={`worker-card worker-${type}`}>
      <div className="worker-card-head">
        <div className={`worker-icon worker-icon-${type}`}>{icon}</div>
        <div className="worker-heading"><strong>{name}</strong><span>{location}</span></div>
        <span className={`worker-state ${utilization > 82 ? 'worker-state-high' : ''}`}><i />{loadLabel}</span>
      </div>
      <div className="worker-metrics">
        <div><span>Utilization</span><strong>{utilization}<small>%</small></strong></div>
        <div><span>Queue depth</span><strong>{queue}<small> tasks</small></strong></div>
        <div><span>Avg. latency</span><strong>{latency.toFixed(1)}<small> ms</small></strong></div>
      </div>
      <div className={`utilization-track utilization-${type}`}><span style={{ width: `${utilization}%` }} /></div>
      <div className="worker-card-foot"><span><span className="worker-capacity-icon">{type === 'edge' ? <Cpu size={12} /> : <Cloud size={12} />}</span>{capacity}</span><span><strong>{tasks.toLocaleString()}</strong> tasks served</span></div>
    </div>
  )
}

function TaskRow({ task }: { task: TaskRecord }) {
  return (
    <tr>
      <td><span className="task-id">{task.id}</span></td>
      <td><span className="workload-name"><span className={`workload-marker workload-${task.workloadColor}`} />{task.workload}</span></td>
      <td><span className={`target-badge target-${task.target.toLowerCase()}`}>{task.target === 'Edge' ? <Cpu size={13} /> : <Cloud size={13} />}{task.target} {task.target === 'Edge' ? 'worker' : 'cluster'}</span></td>
      <td><span className={`latency-cell ${task.latency > 50 ? 'latency-breach' : ''}`}>{task.latency.toFixed(1)}<small> ms</small></span></td>
      <td><span className="task-time">{task.createdAt}</span></td>
      <td><span className={`task-status ${task.status === 'SLA breach' ? 'task-status-breach' : 'task-status-complete'}`}><i />{task.status}</span></td>
    </tr>
  )
}

function LatencyTooltip({ active, payload, label }: { active?: boolean; payload?: { dataKey: string; value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null
  const edge = payload.find((item) => item.dataKey === 'edge')?.value ?? 0
  const cloud = payload.find((item) => item.dataKey === 'cloud')?.value ?? 0
  return <div className="chart-tooltip"><strong>{label}</strong><span><i className="legend-edge" /> Edge <b>{Number(edge).toFixed(1)} ms</b></span><span><i className="legend-cloud" /> Cloud <b>{Number(cloud).toFixed(1)} ms</b></span></div>
}

function ThroughputTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{label}</strong><span><i className="legend-throughput" /> Tasks <b>{payload[0].value} / min</b></span></div>
}

function DistributionTooltip({ active, payload }: { active?: boolean; payload?: { name: string; value: number }[] }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{payload[0].name} execution</strong><span><b>{Math.round(payload[0].value).toLocaleString()} tasks</b></span></div>
}

export default App
