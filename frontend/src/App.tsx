import { useEffect, useState, type FormEvent } from 'react'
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
import {
  createLocalAccount,
  getSignedInLocalUser,
  signInLocalAccount,
  signOutLocalUser,
  type LocalUser,
} from './localAuth'
import './App.css'

type SimulationStatus = 'idle' | 'running' | 'paused'
type RunMode = 'local' | 'arduino'

const hardwareMonitorUrl = 'http://localhost:8501'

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
  const [runMode, setRunMode] = useState<RunMode>('local')
  const [arrivalRate, setArrivalRate] = useState(18)
  const [activeNav, setActiveNav] = useState('Overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showAllTasks, setShowAllTasks] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [accountDialogOpen, setAccountDialogOpen] = useState(false)
  const [accountState, setAccountState] = useState(() => {
    try {
      return { user: getSignedInLocalUser(), error: null as string | null }
    } catch (error) {
      return {
        user: null,
        error: error instanceof Error ? error.message : 'Could not load the saved local account.',
      }
    }
  })
  const currentUser = accountState.user
  const accountLoadError = accountState.error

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
  const statusLabel = runMode === 'arduino'
    ? 'Arduino mode'
    : status === 'running'
      ? 'Running'
      : status === 'paused'
        ? 'Paused'
        : 'Ready to run'

  const reset = () => {
    setSnapshot(createInitialSimulation(false))
    setStatus('idle')
  }

  const selectRunMode = (mode: RunMode) => {
    if (mode === runMode) return
    setRunMode(mode)
    setStatus('idle')
    setSnapshot(createInitialSimulation(false))
  }

  const signOut = () => {
    signOutLocalUser()
    setAccountState({ user: null, error: null })
    setAccountDialogOpen(false)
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
          <button className="profile-button" onClick={() => setAccountDialogOpen(true)} aria-label="Open local account">
            <div className="avatar">{currentUser ? getInitials(currentUser.name) : 'EF'}</div>
            <div className="profile-copy"><strong>{currentUser?.name ?? 'Local account'}</strong><span>{currentUser?.email ?? 'Sign up or sign in'}</span></div>
            <ChevronDown size={15} className="muted-icon" />
          </button>
        </div>
      </aside>

      <main className="main-area" id="overview">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Edge Fusion</span><span className="crumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-actions">
            <button className="account-topbar-button" onClick={() => setAccountDialogOpen(true)} aria-label="Open local account">
              <span className="avatar">{currentUser ? getInitials(currentUser.name) : 'EF'}</span>
              <span>{currentUser?.name ?? 'Account'}</span>
            </button>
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
              <p className="page-subtitle">Monitor distributed workloads and system performance.</p>
            </div>
            <div className="heading-actions">
              <div className="mode-switch" role="group" aria-label="Run mode">
                <span className="mode-switch-label">MODE</span>
                <button className={runMode === 'local' ? 'mode-option mode-option-active' : 'mode-option'} aria-pressed={runMode === 'local'} onClick={() => selectRunMode('local')}>Local</button>
                <button className={runMode === 'arduino' ? 'mode-option mode-option-active mode-option-hardware' : 'mode-option'} aria-pressed={runMode === 'arduino'} onClick={() => selectRunMode('arduino')}><Cpu size={12} /> Arduino</button>
              </div>
              <div className={`run-state ${status === 'running' ? 'run-state-live' : ''}`}>
                <span className={`status-dot ${runMode === 'arduino' ? 'dot-paused' : status === 'running' ? 'pulse-dot' : status === 'paused' ? 'dot-paused' : 'dot-idle'}`} />
                {statusLabel}
              </div>
              {runMode === 'arduino' ? (
                <a className="control-button control-hardware" href={hardwareMonitorUrl} target="_blank" rel="noreferrer">Open live monitor <ArrowUpRight size={13} /></a>
              ) : status === 'running' ? (
                <button className="control-button control-pause" onClick={() => setStatus('paused')}><Pause size={15} fill="currentColor" /> Pause</button>
              ) : (
                <button className="control-button control-start" onClick={() => setStatus('running')}><Play size={15} fill="currentColor" /> {status === 'paused' ? 'Resume' : 'Run simulation'}</button>
              )}
              {runMode === 'local' && <button className="control-button control-reset" onClick={reset} title="Reset workload"><RotateCcw size={15} /><span className="reset-label">Reset</span></button>}
            </div>
          </section>

          <section className="control-strip">
            <div className="strip-copy">
              <div className="strip-icon">{runMode === 'local' ? <Sparkles size={16} /> : <Cpu size={16} />}</div>
              <div><strong>{runMode === 'local' ? 'Workload controls' : 'Arduino hardware'}</strong><span>{runMode === 'local' ? 'Adjust task generation and observe the scheduler respond.' : 'Sensor readings flow through the serial bridge and control plane.'}</span></div>
            </div>
            {runMode === 'local' ? (
              <div className="arrival-control">
                <label htmlFor="arrival-rate">Task arrival rate</label>
                <div className="arrival-slider-wrap">
                  <input id="arrival-rate" type="range" min="6" max="36" step="6" value={arrivalRate} onChange={(event) => setArrivalRate(Number(event.target.value))} style={{ '--range-progress': `${((arrivalRate - 6) / 30) * 100}%` } as React.CSSProperties} />
                  <span className="arrival-value">{arrivalRate}<small> / min</small></span>
                </div>
              </div>
            ) : (
              <a className="control-strip-note hardware-monitor-link" href={hardwareMonitorUrl} target="_blank" rel="noreferrer"><Activity size={14} /><span>Open live hardware monitor</span><ArrowUpRight size={12} /></a>
            )}
            {runMode === 'local' && <div className="control-strip-note"><Activity size={14} /><span>Generated workload</span></div>}
          </section>

          {runMode === 'local' ? (
            <>
          <section className="metrics-grid" aria-label="Live metrics">
            <MetricCard
              icon={<Layers3 size={17} />}
              label="Tasks processed"
              value={snapshot.tasksProcessed.toLocaleString()}
              detail={<><span className="positive-change"><Activity size={12} /> LIVE</span><span> tasks completed</span></>}
              tone="violet"
              sparkline={snapshot.throughputData.map((point) => ({ value: point.tasks }))}
            />
            <MetricCard
              icon={<Zap size={17} />}
              label="Avg. end-to-end latency"
              value={snapshot.averageLatency.toFixed(1)}
              unit="ms"
              detail={snapshot.tasksProcessed ? <><span className={snapshot.averageLatency <= 50 ? 'positive-change' : 'warning-change'}>{snapshot.averageLatency <= 50 ? 'Within budget' : 'Above threshold'}</span><span> · 50 ms target</span></> : <><span className="positive-change">No tasks</span><span> · idle</span></>}
              tone="blue"
              sparkline={snapshot.latencyData.map((point) => ({ value: point.edge }))}
            />
            <MetricCard
              icon={<ShieldCheck size={17} />}
              label="SLA compliance"
              value={compliance.toFixed(1)}
              unit="%"
              detail={<><span className={snapshot.slaBreaches ? 'warning-change' : 'positive-change'}>{snapshot.slaBreaches} breaches</span><span> · total</span></>}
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
                  <div className="distribution-insight"><Sparkles size={13} /><span>{snapshot.tasksProcessed === 0 ? 'Run workloads to see live routing decisions.' : edgeShare > 65 ? 'Edge-first routing is reducing round-trip latency.' : 'Cloud absorbs overflow when edge capacity tightens.'}</span></div>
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
                    <tr><td colSpan={6} className="empty-table-state"><div className="empty-state-icon"><Activity size={18} /></div><strong>No tasks yet</strong><span>Run workloads to see tasks being scheduled in real time.</span></td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer"><span>{runMode === 'local' ? 'Local preview data is generated in your browser and does not represent live telemetry.' : 'Live Arduino telemetry is shown in the separate hardware monitor.'}</span><button onClick={() => navigate('Overview', 'overview')}>Back to overview <ArrowUpRight size={13} /></button></div>
          </section>
            </>
          ) : (
            <section className="hardware-mode-card">
              <div className="hardware-mode-icon"><Cpu size={21} /></div>
              <div className="hardware-mode-copy">
                <p className="account-dialog-eyebrow">ARDUINO HARDWARE</p>
                <h2>Live sensor telemetry</h2>
                <p>Connect the board and start the serial bridge, control plane, and monitor with <code>start_demo.ps1</code>. The monitor reads real telemetry from the Arduino and reports scheduler decisions.</p>
                <a className="control-button control-hardware" href={hardwareMonitorUrl} target="_blank" rel="noreferrer">Open live monitor <ArrowUpRight size={13} /></a>
              </div>
            </section>
          )}

          <footer className="dashboard-footer"><span>EDGE FUSION <i>·</i> CONTROL PLANE</span><span>Scheduler v2.4.0 <i>·</i> Updated {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} UTC</span></footer>
        </div>
      </main>
      {accountDialogOpen && (
        <LocalAccountDialog
          user={currentUser}
          initialError={accountLoadError}
          onClose={() => setAccountDialogOpen(false)}
          onSignedIn={(user) => {
            setAccountState({ user, error: null })
            setAccountDialogOpen(false)
          }}
          onSignOut={signOut}
        />
      )}
    </div>
  )
}

function LocalAccountDialog({
  user,
  initialError,
  onClose,
  onSignedIn,
  onSignOut,
}: {
  user: LocalUser | null
  initialError: string | null
  onClose: () => void
  onSignedIn: (user: LocalUser) => void
  onSignOut: () => void
}) {
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(initialError)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    if (authMode === 'signup' && password.length < 8) {
      setFormError('Use a password with at least 8 characters.')
      return
    }
    if (authMode === 'signup' && password !== confirmPassword) {
      setFormError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const signedInUser = authMode === 'signup'
        ? await createLocalAccount(name, email, password)
        : await signInLocalAccount(email, password)
      onSignedIn(signedInUser)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this local account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="account-dialog-backdrop">
      <section className="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-dialog-title">
        <button className="icon-button account-dialog-close" onClick={onClose} aria-label="Close account dialog"><X size={17} /></button>
        {user ? (
          <>
            <div className="account-dialog-mark"><Check size={18} /></div>
            <p className="account-dialog-eyebrow">LOCAL ACCOUNT</p>
            <h2 id="account-dialog-title">{user.name}</h2>
            <p className="account-dialog-copy">{user.email}</p>
            <p className="account-local-note">This account is saved only in this browser.</p>
            <button className="account-submit" onClick={onSignOut}>Sign out</button>
          </>
        ) : (
          <>
            <div className="account-dialog-mark"><Layers3 size={18} /></div>
            <p className="account-dialog-eyebrow">EDGE FUSION</p>
            <h2 id="account-dialog-title">{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h2>
            <p className="account-dialog-copy">Set up a local account for this browser.</p>
            <div className="account-mode-tabs" role="group" aria-label="Account action">
              <button type="button" aria-pressed={authMode === 'signup'} className={authMode === 'signup' ? 'account-tab account-tab-active' : 'account-tab'} onClick={() => { setAuthMode('signup'); setFormError(null) }}>Sign up</button>
              <button type="button" aria-pressed={authMode === 'signin'} className={authMode === 'signin' ? 'account-tab account-tab-active' : 'account-tab'} onClick={() => { setAuthMode('signin'); setFormError(null) }}>Sign in</button>
            </div>
            <form className="account-form" onSubmit={submit}>
              {authMode === 'signup' && (
                <label>
                  Name
                  <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={60} />
                </label>
              )}
              <label>
                Email
                <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </label>
              <label>
                Password
                <input type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={authMode === 'signup' ? 8 : undefined} maxLength={128} />
              </label>
              {authMode === 'signup' && (
                <label>
                  Confirm password
                  <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} maxLength={128} />
                </label>
              )}
              {formError && <p className="account-form-error" role="alert">{formError}</p>}
              <button className="account-submit" type="submit" disabled={busy}>{busy ? 'Please wait...' : authMode === 'signup' ? 'Create local account' : 'Sign in'}</button>
            </form>
            <p className="account-local-note">Credentials stay in this browser. This is for local demos, not production authentication.</p>
          </>
        )}
      </section>
    </div>
  )
}

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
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
      <div className="metric-card-top"><span className="metric-icon">{icon}</span></div>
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
