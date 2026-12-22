/* =====================================================================
   Aqualens — UI layer (React). Domain logic lives in engine.ts.
   ===================================================================== */
declare const React: any;
declare const ReactDOM: any;
declare namespace JSX { interface IntrinsicElements { [k: string]: any } interface IntrinsicAttributes { key?: any } }

const { useState, useEffect, useRef, useMemo, useCallback, createContext, useContext } = React;

// ---------- Services ----------
const demoService = new DemoDeviceService();
const bleService: DeviceService = NativeBleDeviceService.available() ? new NativeBleDeviceService() : new BleDeviceService();
let UNIT_TDS: 'mg/L' | 'ppm' = 'mg/L';
const unitOf = (k: ParamKey) => (k === 'tds' ? UNIT_TDS : PARAM_META[k].unit);

async function claudeUse(name: string): Promise<any> {
  try { const c = (window as any).claude; if (!c || typeof c.use !== 'function') return null; return await c.use(name); } catch { return null; }
}

// ---------- Icons ----------
const ICONS: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  test: 'M9 3h6M10 3v6L4.5 18.5A1.8 1.8 0 0 0 6 21h12a1.8 1.8 0 0 0 1.5-2.5L14 9V3M7 15h10',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  bt: 'm7 7 10 10-5 4V3l5 4L7 17',
  drop: 'M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z',
  glass: 'M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM6.6 10h10.8',
  factory: 'M3 21V10l6 4v-4l6 4V5h4v16zM3 21h18M8 17h1M13 17h1',
  lake: 'M2 17c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 5-2M4 13l5-7 3 4 2-2 6 5',
  river: 'M3 6c3 0 3 2 6 2s3-2 6-2 3 2 6 2M3 12c3 0 3 2 6 2s3-2 6-2 3 2 6 2M3 18c3 0 3 2 6 2s3-2 6-2 3 2 6 2',
  well: 'M4 9h16M6 9l1-5h10l1 5M7 9v12h10V9M12 13v4M10 15h4',
  rain: 'M7 15a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6 1.5A3.5 3.5 0 0 1 17 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  play: 'M7 4v16l13-8z', pause: 'M7 4h3v16H7zM14 4h3v16h-3z', x: 'M6 6l12 12M18 6 6 18', check: 'm5 12 5 5L20 7',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5', spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z', right: 'm9 6 6 6-6 6', left: 'm15 6-6 6 6 6', plus: 'M12 5v14M5 12h14',
  compare: 'M8 3v18M16 3v18M3 8h5M16 16h5M3 16h5M16 8h5', refresh: 'M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M3 21v-5h5',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', battery: 'M3 8h15v8H3zM21 11v2', file: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M9 13h6M9 17h6',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6', bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  db: 'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zM4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};
function Icon({ name, size = 20, stroke = 1.8 }: { name: string; size?: number; stroke?: number }) {
  return <svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name] || ICONS.drop} /></svg>;
}

// ---------- App context ----------
interface Ctx {
  store: Store; setStore: (f: (s: Store) => Store) => void; toast: (t: string, tone?: string) => void;
  go: (r: string) => void; open: (v: SubView) => void; back: () => void;
  device: DeviceStatus; service: DeviceService; mode: Mode; setMode: (m: Mode) => void;
}
const AppCtx = createContext(null);
const useApp = (): Ctx => useContext(AppCtx);

type SubView =
  | { name: 'device'; returnTo?: SubView }
  | { name: 'setup'; category?: CategoryId }
  | { name: 'live'; cfg: TestConfig }
  | { name: 'result'; sample: Sample; saved: boolean }
  | { name: 'compare'; ids: string[] }
  | { name: 'ai'; sampleId?: string; question?: string }
  | { name: 'calibrate'; sensor: ParamKey }
  | { name: 'report'; sample: Sample };

interface TestConfig { category: CategoryId; name: string; location: string; stage: Stage; presetLabel: string; limits: Limits; scenario: Scenario; pairId?: string; }

// ---------- Small components ----------
function Pill({ status, small }: { status: Status; small?: boolean }) {
  const m = STATUS_META[status];
  return <span className={`pill t-${m.tone}${small ? ' sm' : ''}`}><i />{m.label}</span>;
}
function DemoTag({ mode = 'demo' as Mode }) { return mode === 'demo' ? <span className="demo-tag" title="Simulated data — not from a real sensor">DEMO</span> : <span className="demo-tag real">DEVICE</span>; }
function CatIcon({ id, size = 22 }: { id: CategoryId; size?: number }) {
  const c = catById(id);
  return <span className="cat-ic" style={{ '--cat': c.accent } as any}><Icon name={c.icon} size={size} /></span>;
}
function Section({ title, action, children, sub }: any) {
  return <section className="section"><div className="section-h"><div><h2>{title}</h2>{sub && <p className="muted small">{sub}</p>}</div>{action}</div>{children}</section>;
}
function BackBar({ title, right }: { title: string; right?: any }) {
  const { back } = useApp();
  return <div className="backbar"><button className="icon-btn" onClick={back} aria-label="Back"><Icon name="left" /></button><h1>{title}</h1><div className="backbar-r">{right}</div></div>;
}
function Signal({ rssi }: { rssi: number | null }) {
  const bars = rssi === null ? 0 : rssi > -60 ? 4 : rssi > -70 ? 3 : rssi > -80 ? 2 : 1;
  return <span className="signal" title={rssi === null ? 'No signal' : `${rssi} dBm`}>{[1, 2, 3, 4].map(b => <i key={b} className={b <= bars ? 'on' : ''} style={{ height: 4 + b * 3 }} />)}</span>;
}
function Battery({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="muted small">Battery n/a</span>;
  return <span className="battery" title={`Battery ${pct}%`}><span className="bat-shell"><span style={{ width: `${pct}%` }} className={pct < 20 ? 'low' : ''} /></span>{pct}%</span>;
}

// ---------- Gauge ----------
function gaugeScale(k: ParamKey, l: Limits, v: number | null) {
  if (k === 'ph') return { min: 0, max: 14, lo: l.phMin, hi: l.phMax };
  const lim = k === 'tds' ? l.tdsMax : l.turbMax;
  const max = Math.max(lim * (k === 'tds' ? 1.6 : 2.5), (v || 0) * 1.15);
  return { min: 0, max: niceMax(max), lo: 0, hi: lim };
}
function niceMax(v: number) { const p = Math.pow(10, Math.floor(Math.log10(v || 1))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }

function Gauge({ k, value, limits, status, size = 168, live }: { k: ParamKey; value: number | null; limits: Limits; status?: Status; size?: number; live?: boolean }) {
  const { min, max, lo, hi } = gaugeScale(k, limits, value);
  const r = 64, cx = 80, cy = 78;
  const ang = (v: number) => Math.PI * (1 - (Math.min(max, Math.max(min, v)) - min) / (max - min));
  const pt = (a: number, rr = r) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
  const arc = (a0: number, a1: number, rr = r) => { const [x0, y0] = pt(a0, rr), [x1, y1] = pt(a1, rr); return `M${x0} ${y0} A${rr} ${rr} 0 0 1 ${x1} ${y1}`; };
  const tone = status ? STATUS_META[status].tone : 'accent';
  const va = value === null ? Math.PI : ang(value);
  const [nx, ny] = pt(va, r);
  return (
    <svg className={`gauge${live ? ' live' : ''}`} viewBox="0 0 160 104" width={size} style={{ maxWidth: '100%' }} role="img" aria-label={`${PARAM_META[k].label} ${fmt(k, value)}`}>
      {k === 'ph' && <defs><linearGradient id="phg" x1="0" x2="1"><stop offset="0" stopColor="#E0533B" /><stop offset=".5" stopColor="#3DBE7A" /><stop offset="1" stopColor="#5B5BD6" /></linearGradient></defs>}
      <path d={arc(Math.PI, 0)} className="g-track" strokeWidth="10" fill="none" stroke={k === 'ph' ? 'url(#phg)' : undefined} style={k === 'ph' ? { opacity: .28 } : undefined} />
      <path d={arc(ang(lo), ang(hi))} className="g-band" strokeWidth="10" fill="none" />
      {value !== null && <path d={arc(Math.PI, va)} className={`g-val t-${tone}`} strokeWidth="4" fill="none" />}
      {[lo, hi].map((m, i) => { const a = ang(m); const [x0, y0] = pt(a, r - 9), [x1, y1] = pt(a, r + 9); return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className="g-mark" strokeWidth="1.6" />; })}
      <circle cx={nx} cy={ny} r="6.5" className={`g-dot t-${tone}`} />
      <text x={cx} y={cy - 8} textAnchor="middle" className="g-num">{fmt(k, value)}</text>
      <text x={cx} y={cy + 10} textAnchor="middle" className="g-unit">{unitOf(k) || 'pH units'}</text>
      <text x={cx - r} y={cy + 20} textAnchor="middle" className="g-tick">{min}</text>
      <text x={cx + r} y={cy + 20} textAnchor="middle" className="g-tick">{max}</text>
    </svg>
  );
}

// ---------- Line chart ----------
function LineChart({ data, k, band, height = 180, highlightId }: { data: Sample[]; k: ParamKey; band?: [number, number]; height?: number; highlightId?: string }) {
  const [hover, setHover] = useState(null as number | null);
  const wrapRef = useRef(null);
  const [cw, setCw] = useState(600);
  useEffect(() => { const el = wrapRef.current; if (!el || typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w > 0) setCw(w); }); ro.observe(el); return () => ro.disconnect(); }, []);
  const pts = data.filter(d => d.readings[k] !== null).sort((a, b) => a.createdAt - b.createdAt);
  if (pts.length < 1) return <div className="empty small" ref={wrapRef}>No readings yet.</div>;
  const single = pts.length === 1;
  const W = cw, H = height, pl = 42, pr = 14, pt = 14, pb = 26;
  const vals = pts.map(p => p.readings[k] as number);
  let lo = Math.min(...vals, band ? band[0] : Infinity), hi = Math.max(...vals, band ? band[1] : -Infinity);
  if (k !== 'ph') lo = 0; const pad = (hi - lo) * 0.12 || 1; hi += pad; if (k === 'ph') lo = Math.max(0, lo - pad);
  const t0 = pts[0].createdAt, t1 = pts[pts.length - 1].createdAt;
  const x = (t: number) => single ? (pl + W - pr) / 2 : pl + ((t - t0) / (t1 - t0 || 1)) * (W - pl - pr);
  const y = (v: number) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.createdAt).toFixed(1)} ${y(p.readings[k] as number).toFixed(1)}`).join(' ');
  const area = `${line} L${x(t1)} ${H - pb} L${x(t0)} ${H - pb}Z`;
  const ticks = [0, 1, 2, 3].map(i => lo + (i / 3) * (hi - lo));
  const last = pts[pts.length - 1];
  const hp = hover !== null ? pts[hover] : null;
  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" width={W} height={H} onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id={`ar-${k}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="ch-area-top" /><stop offset="1" className="ch-area-bot" /></linearGradient></defs>
        {band && <rect x={pl} width={W - pl - pr} y={y(Math.min(band[1], hi))} height={Math.max(0, y(Math.max(band[0], lo)) - y(Math.min(band[1], hi)))} className="ch-band" />}
        {ticks.map((t, i) => <g key={i}><line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} className="ch-grid" /><text x={pl - 6} y={y(t) + 4} textAnchor="end" className="ch-lbl">{k === 'ph' ? t.toFixed(1) : Math.round(t)}</text></g>)}
        <path d={area} fill={`url(#ar-${k})`} />
        <path d={line} className="ch-line" fill="none" vectorEffect="non-scaling-stroke" />
        {pts.map((p, i) => <circle key={p.id} cx={x(p.createdAt)} cy={y(p.readings[k] as number)} r={p === last || p.id === highlightId ? 5 : 3} className={p === last || p.id === highlightId ? 'ch-dot end' : 'ch-dot'} />)}
        {pts.map((p, i) => <rect key={'h' + i} x={x(p.createdAt) - 14} y={0} width={28} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />)}
        {single ? <text x={(pl + W - pr) / 2} y={H - 6} textAnchor="middle" className="ch-lbl">{fmtDate(t0, false)}</text> : <><text x={pl} y={H - 6} className="ch-lbl">{fmtDate(t0, false)}</text>
        <text x={W - pr} y={H - 6} textAnchor="end" className="ch-lbl">{fmtDate(t1, false)}</text></>}
      </svg>
      {single && <p className="muted small">One sample so far. A trend line appears after two or more tests.</p>}
      {hp && <div className="ch-tip" style={{ left: `${(x(hp.createdAt) / W) * 100}%` }}><b>{fmt(k, hp.readings[k])} {unitOf(k)}</b><span>{hp.name}</span><span>{fmtDate(hp.createdAt)}</span></div>}
    </div>
  );
}

// ---------- Hero illustration ----------
function HeroArt({ connected }: { connected: boolean }) {
  return (
    <svg className="hero-art" viewBox="0 0 320 220" role="img" aria-label="Aqualens sensor probe in a water beaker, linked to a phone over Bluetooth">
      <defs>
        <linearGradient id="wat" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5FE3E0" stopOpacity=".95" /><stop offset="1" stopColor="#0A6FA8" stopOpacity=".95" /></linearGradient>
        <linearGradient id="glassg" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity=".08" /></linearGradient>
        <clipPath id="beak"><path d="M38 88h96v100a12 12 0 0 1-12 12H50a12 12 0 0 1-12-12z" /></clipPath>
      </defs>
      {/* beaker */}
      <g clipPath="url(#beak)">
        <rect x="30" y="120" width="120" height="90" fill="url(#wat)" />
        <path className="wave w1" d="M0 122c15 0 15-6 30-6s15 6 30 6 15-6 30-6 15 6 30 6 15-6 30-6 15 6 30 6 15-6 30-6v20H0z" fill="#7FF0EA" opacity=".55" />
        <path className="wave w2" d="M0 126c15 0 15-5 30-5s15 5 30 5 15-5 30-5 15 5 30 5 15-5 30-5 15 5 30 5 15-5 30-5v20H0z" fill="#0E8BC0" opacity=".45" />
        <circle className="bub b1" cx="70" cy="190" r="3" fill="#fff" opacity=".6" /><circle className="bub b2" cx="100" cy="196" r="2" fill="#fff" opacity=".6" /><circle className="bub b3" cx="118" cy="192" r="2.5" fill="#fff" opacity=".5" />
      </g>
      <path d="M38 88h96v100a12 12 0 0 1-12 12H50a12 12 0 0 1-12-12z" fill="url(#glassg)" stroke="#BFE9F5" strokeWidth="2" />
      <path d="M34 88h104" stroke="#BFE9F5" strokeWidth="3" strokeLinecap="round" />
      {/* probes */}
      <rect x="72" y="52" width="7" height="118" rx="3.5" fill="#E8F3F7" stroke="#9CC3D3" />
      <rect x="92" y="52" width="7" height="110" rx="3.5" fill="#E8F3F7" stroke="#9CC3D3" />
      <rect x="62" y="26" width="48" height="32" rx="8" fill="#0B3550" />
      <circle cx="74" cy="42" r="3.2" className={connected ? 'led on' : 'led'} />
      <text x="82" y="46" fontSize="9" fill="#9ED8EA" fontFamily="var(--mono)">ESP32</text>
      {/* BLE waves */}
      <g className={connected ? 'ble on' : 'ble'} fill="none" stroke="#3FD3D0" strokeWidth="2.4" strokeLinecap="round">
        <path d="M128 40q10 10 0 20" /><path d="M140 32q18 18 0 36" /><path d="M152 24q26 26 0 52" />
      </g>
      {/* phone */}
      <g transform="translate(196 18)">
        <rect width="98" height="188" rx="18" fill="#0B2333" />
        <rect x="6" y="6" width="86" height="176" rx="13" fill="#F4FAFC" />
        <rect x="36" y="11" width="26" height="5" rx="2.5" fill="#0B2333" />
        <text x="14" y="36" fontSize="8" fill="#557083" fontFamily="var(--body)">Aqualens</text>
        <path d="M22 78a27 27 0 0 1 54 0" fill="none" stroke="#D6E5EC" strokeWidth="7" strokeLinecap="round" />
        <path className="ph-arc" d="M22 78a27 27 0 0 1 44-21" fill="none" stroke="#13B5B1" strokeWidth="7" strokeLinecap="round" />
        <text x="49" y="76" fontSize="13" textAnchor="middle" fontWeight="700" fill="#0B2333" fontFamily="var(--display)">7.4</text>
        <text x="49" y="90" fontSize="7" textAnchor="middle" fill="#557083">pH</text>
        {[0, 1, 2].map(i => <g key={i} transform={`translate(14 ${104 + i * 24})`}><rect width="70" height="18" rx="5" fill="#E6F3F7" /><rect x="6" y="7" width={[34, 48, 22][i]} height="4" rx="2" fill={['#13B5B1', '#1E88E5', '#3DBE7A'][i]} /></g>)}
      </g>
    </svg>
  );
}

// ---------- Home ----------
function Home() {
  const { store, open, device, go } = useApp();
  const s = store.settings;
  const recent = [...store.samples].sort((a, b) => b.createdAt - a.createdAt);
  const last = recent[0];
  const assessed = recent.map(x => ({ x, a: analyze(x) }));
  const within = assessed.filter(z => z.a.overall === 'within').length;
  const flagged = assessed.filter(z => z.a.overall === 'outside').length;
  const avgPh = recent.length ? recent.reduce((t, x) => t + (x.readings.ph || 0), 0) / recent.length : 0;
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const connected = device.state === 'connected';
  const lastA = last ? analyze(last) : null;
  return (
    <div className="page">
      <header className="home-top">
        <div><p className="eyebrow">{greet}</p><h1 className="display">{s.name || 'there'}</h1></div>
        <button className={`conn-chip ${connected ? 'on' : ''}`} onClick={() => open({ name: 'device' })}>
          <span className="dot" />{connected ? device.device?.name.replace('Aqualens-ESP32 · ', '') : device.state === 'reconnecting' ? 'Reconnecting…' : 'No device'}
          {connected && <Signal rssi={device.rssi} />}
        </button>
      </header>

      <div className="hero">
        <div className="hero-copy">
          <span className="eyebrow light">Smart water quality analyzer</span>
          <h2>Test pH, TDS and turbidity in minutes.</h2>
          <p>Choose a sample type, dip the probe and get an assessment against reference limits you control.</p>
          <div className="hero-actions">
            <button className="btn primary lg" onClick={() => open({ name: 'setup' })}><Icon name="play" size={18} />Start new test</button>
            <button className="btn glass lg" onClick={() => open({ name: 'device' })}><Icon name="bt" size={18} />{connected ? 'Device settings' : 'Connect device'}</button>
          </div>
          <p className="hero-note"><Icon name="info" size={14} />Demo mode: device and readings are simulated and labelled DEMO.</p>
        </div>
        <HeroArt connected={connected} />
      </div>

      <div className="stats">
        <div className="stat"><span className="stat-l">Tests recorded</span><b>{recent.length}</b><span className="muted small">{recent.filter(x => x.mode === 'demo').length} demo</span></div>
        <div className="stat"><span className="stat-l">Within limits</span><b className="c-ok">{recent.length ? Math.round(within / recent.length * 100) : 0}%</b><span className="muted small">{within} of {recent.length}</span></div>
        <div className="stat"><span className="stat-l">Flagged</span><b className="c-bad">{flagged}</b><span className="muted small">outside limits</span></div>
        <div className="stat"><span className="stat-l">Average pH</span><b>{avgPh.toFixed(2)}</b><span className="muted small">all categories</span></div>
      </div>

      {last && lastA && (
        <Section title="Latest result">
          <button className="overview card" onClick={() => open({ name: 'result', sample: last, saved: true })}>
            <div className="ov-head"><CatIcon id={last.category} /><div><b>{last.name}</b><span className="muted small">{catById(last.category).name} · {relTime(last.createdAt)}</span></div><DemoTag mode={last.mode} /></div>
            <div className="ov-gauges">{lastA.params.map(p => <div key={p.key} className="ov-g"><Gauge k={p.key} value={p.value} limits={last.limits} status={p.status} size={120} /><span>{p.label}</span></div>)}</div>
            <div className="ov-foot"><Pill status={lastA.overall} /><span className="muted small">{lastA.title}</span></div>
          </button>
        </Section>
      )}
    </div>
  );
}

function SampleRow({ s, a, selectable, selected, onSelect }: { s: Sample; a: Assessment; selectable?: boolean; selected?: boolean; onSelect?: () => void }) {
  const { open } = useApp();
  return (
    <div className={`row${selected ? ' sel' : ''}`}>
      {selectable && <input type="checkbox" id={`sel-${s.id}`} checked={!!selected} onChange={onSelect} aria-label={`Select ${s.name} for comparison`} />}
      <button className="row-main" onClick={() => open({ name: 'result', sample: s, saved: true })}>
        <CatIcon id={s.category} size={18} />
        <div className="row-txt"><b>{s.name}</b><span className="muted small">{s.id} · {fmtDate(s.createdAt)}</span></div>
        <div className="row-vals">
          <span><small>pH</small>{fmt('ph', s.readings.ph)}</span>
          <span><small>TDS</small>{fmt('tds', s.readings.tds)}</span>
          <span><small>NTU</small>{fmt('turbidity', s.readings.turbidity)}</span>
        </div>
        <div className="row-end">{s.mode === 'demo' && <DemoTag />}<Pill status={a.overall} small /></div>
      </button>
    </div>
  );
}

// ---------- Test tab: mode picker ----------
function TestHub() {
  const { open, store } = useApp();
  return (
    <div className="page">
      <header className="page-h"><h1>New test</h1><p className="muted">Pick what you're testing. Each mode applies its own reference limits, which you can change in Profile → Reference limits.</p></header>
      <div className="mode-grid">
        {CATEGORIES.map(c => {
          const lim = store.settings.limits[c.id].limits;
          return (
            <button key={c.id} className="mode-card" style={{ '--cat': c.accent } as any} onClick={() => open({ name: 'setup', category: c.id })}>
              <div className="mode-top"><CatIcon id={c.id} size={24} /><Icon name="right" /></div>
              <h3>{c.name}</h3><p>{c.description}</p>
              <div className="chips">{c.focus.map(f => <span key={f} className="chip">{f}</span>)}</div>
              <div className="mode-lim"><span>pH {lim.phMin}–{lim.phMax}</span><span>TDS ≤ {lim.tdsMax}</span><span>≤ {lim.turbMax} NTU</span></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Test setup ----------
function TestSetup({ initial }: { initial?: CategoryId }) {
  const { store, open, device, service, toast } = useApp();
  const [cat, setCat] = useState(initial || 'drinking' as CategoryId);
  const c = catById(cat);
  const saved = store.settings.limits[cat];
  const [presetId, setPresetId] = useState(saved.presetId);
  useEffect(() => { setPresetId(store.settings.limits[cat].presetId); setScenarioId(SCENARIOS[cat][0].id); setStage(cat === 'wastewater' ? 'influent' : 'none'); }, [cat]);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [stage, setStage] = useState((initial === 'wastewater' ? 'influent' : 'none') as Stage);
  const [scenarioId, setScenarioId] = useState(SCENARIOS[initial || 'drinking'][0].id);
  const [pairId, setPairId] = useState('');
  const [connecting, setConnecting] = useState(false);
  const preset = c.presets.find(p => p.id === presetId);
  const limits: Limits = presetId === saved.presetId ? saved.limits : (preset ? preset.limits : saved.limits);
  const custom = presetId === saved.presetId && preset && JSON.stringify(preset.limits) !== JSON.stringify(saved.limits);
  const connected = device.state === 'connected';
  const influents = store.samples.filter(s => s.category === 'wastewater' && s.stage === 'influent');
  const sampleCount = store.samples.length + 1;

  const quickConnect = async () => {
    setConnecting(true);
    try { const list = await service.scan(); await service.connect(list[0]); toast('Connected to demo device'); } catch { open({ name: 'device' }); }
    setConnecting(false);
  };
  const start = () => {
    const scenario = SCENARIOS[cat].find(s => s.id === scenarioId) || SCENARIOS[cat][0];
    open({ name: 'live', cfg: { category: cat, name: name.trim() || `${c.short} sample ${sampleCount}`, location: location.trim(), stage, presetLabel: (preset?.label || 'Custom') + (custom ? ' (edited)' : ''), limits, scenario, pairId: pairId || undefined } });
  };
  const needsLoc = cat === 'lake' || cat === 'river' || cat === 'borewell' || cat === 'wastewater';
  return (
    <div className="page narrow">
      <BackBar title="Set up test" />
      <div className="card form" style={{ '--cat': c.accent } as any}>
        <label className="lbl" htmlFor="f-cat">Sample category</label>
        <div className="seg-wrap" id="f-cat" role="radiogroup">
          {CATEGORIES.map(x => <button key={x.id} role="radio" aria-checked={x.id === cat} className={`seg-cat${x.id === cat ? ' on' : ''}`} style={{ '--cat': x.accent } as any} onClick={() => setCat(x.id)}><Icon name={x.icon} size={16} />{x.short}</button>)}
        </div>
        <p className="muted small">{c.description}</p>

        <div className="f-row">
          <div className="f"><label className="lbl" htmlFor="f-name">Sample name</label><input id="f-name" value={name} onChange={(e: any) => setName(e.target.value)} placeholder={`${c.short} sample ${sampleCount}`} /></div>
          {needsLoc && <div className="f"><label className="lbl" htmlFor="f-loc">{cat === 'wastewater' ? 'Plant / site' : 'Sample location'}</label><input id="f-loc" value={location} onChange={(e: any) => setLocation(e.target.value)} placeholder={cat === 'lake' ? 'e.g. Lake Site A — north inlet' : 'e.g. River point R1'} list="locs" /><datalist id="locs">{Array.from(new Set(store.samples.map(s => s.location).filter(Boolean))).map((l: any) => <option key={l} value={l} />)}</datalist></div>}
        </div>

        {cat === 'wastewater' && (
          <div className="f-row">
            <div className="f"><span className="lbl">Treatment stage</span><div className="seg">{(['influent', 'effluent'] as Stage[]).map(s => <button key={s} className={stage === s ? 'on' : ''} onClick={() => setStage(s)}>{s === 'influent' ? 'Before treatment' : 'After treatment'}</button>)}</div></div>
            {stage === 'effluent' && <div className="f"><label className="lbl" htmlFor="f-pair">Compare with influent</label><select id="f-pair" value={pairId} onChange={(e: any) => setPairId(e.target.value)}><option value="">None</option>{influents.map(s => <option key={s.id} value={s.id}>{s.name} ({fmtDate(s.createdAt, false)})</option>)}</select></div>}
          </div>
        )}

        <div className="f"><label className="lbl" htmlFor="f-preset">Reference limits / intended use</label>
          <select id="f-preset" value={presetId} onChange={(e: any) => setPresetId(e.target.value)}>{c.presets.map(p => <option key={p.id} value={p.id}>{p.label}{p.id === saved.presetId ? ' — your default' : ''}</option>)}</select>
          <div className="lim-row"><span>pH {limits.phMin} – {limits.phMax}</span><span>TDS ≤ {limits.tdsMax} {UNIT_TDS}</span><span>Turbidity ≤ {limits.turbMax} NTU</span>{custom && <span className="chip">edited</span>}</div>
          <p className="muted small">{preset?.note}</p>
        </div>

        {service.kind === 'demo' && (
          <div className="f"><label className="lbl" htmlFor="f-scn">Demo scenario <DemoTag /></label>
            <select id="f-scn" value={scenarioId} onChange={(e: any) => setScenarioId(e.target.value)}>{SCENARIOS[cat].map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
            <p className="muted small">Picks what the simulated probe will read. Real devices report what they measure.</p>
          </div>
        )}
      </div>

      <div className={`card dev-strip ${connected ? 'on' : ''}`}>
        <Icon name="bt" />
        <div><b>{connected ? device.device?.name : 'No device connected'}</b><span className="muted small">{connected ? 'Sensors ready' : 'Connect the Aqualens probe to start'}</span></div>
        {connected ? <span className="row-end"><Signal rssi={device.rssi} /><Battery pct={device.battery} /></span> : <button className="btn sm" onClick={quickConnect} disabled={connecting}>{connecting ? 'Connecting…' : 'Quick connect demo'}</button>}
      </div>

      <button className="btn primary lg block" onClick={start} disabled={!connected}><Icon name="play" size={18} />Start test</button>
    </div>
  );
}

// ---------- Live testing ----------
function LiveTest({ cfg }: { cfg: TestConfig }) {
  const { service, device, store, back, open, toast } = useApp();
  const [phase, setPhase] = useState('running' as 'running' | 'paused' | 'stable');
  const [elapsed, setElapsed] = useState(0);
  const [cur, setCur] = useState({ ph: null, tds: null, turbidity: null } as Readings);
  const [stab, setStab] = useState({ ph: false, tds: false, turbidity: false } as Record<ParamKey, boolean>);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const buf = useRef([] as Readings[]);
  const stableCount = useRef(0);
  const notified = useRef(false);
  const sampleId = useRef(uid());
  const trace = useRef([] as TracePoint[]);
  const t0 = useRef(Date.now()), pausedMs = useRef(0), pauseAt = useRef(0);
  const win = store.settings.stabilityWindow, minSec = store.settings.minTestSec;
  const c = catById(cfg.category);

  useEffect(() => {
    service.startStream(cfg.scenario.target);
    const off = service.onReading((r: Readings) => {
      buf.current = [...buf.current, r].slice(-win);
      setCur(r);
      if (r.ph !== null && r.tds !== null && r.turbidity !== null) trace.current = [...trace.current.slice(-1499), { t: Math.round((Date.now() - t0.current - pausedMs.current) / 100) / 10, ph: r.ph, tds: r.tds, turbidity: r.turbidity }];
      const b = buf.current, tg = cfg.scenario.target;
      const st = {
        ph: stdev(b.map(x => x.ph as number)) < 0.035,
        tds: stdev(b.map(x => x.tds as number)) < Math.max(2.5, (tg.tds as number) * 0.008),
        turbidity: stdev(b.map(x => x.turbidity as number)) < Math.max(0.12, (tg.turbidity as number) * 0.025),
      };
      setStab(st);
      stableCount.current = st.ph && st.tds && st.turbidity ? stableCount.current + 1 : 0;
    });
    return () => { off(); service.stopStream(); };
  }, []);

  useEffect(() => {
    if (phase === 'paused') return;
    const t = setInterval(() => setElapsed((e: number) => e + 0.5), 500);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === 'running' && elapsed >= minSec && stableCount.current >= 3) {
      setPhase('stable');
      if (!notified.current && store.settings.notifyStable) { toast('Readings are stable — ready to analyse'); notified.current = true; }
    }
    if (phase !== 'paused' && elapsed >= 90) finish(false);
  }, [elapsed]);

  const reconnecting = device.state !== 'connected';
  const togglePause = () => {
    if (phase === 'paused') { pausedMs.current += Date.now() - pauseAt.current; service.startStream(cfg.scenario.target); buf.current = []; stableCount.current = 0; setPhase('running'); }
    else { pauseAt.current = Date.now(); service.stopStream(); setPhase('paused'); }
  };
  const finish = (stable: boolean) => {
    service.stopStream();
    const b = buf.current.slice(-Math.min(5, buf.current.length));
    const avg = (k: ParamKey) => b.length ? b.reduce((t, x) => t + (x[k] as number), 0) / b.length : null;
    const r: Readings = { ph: avg('ph'), tds: avg('tds'), turbidity: avg('turbidity') };
    if (r.ph !== null) r.ph = Math.round(r.ph * 100) / 100; if (r.tds !== null) r.tds = Math.round(r.tds); if (r.turbidity !== null) r.turbidity = Math.round(r.turbidity * 10) / 10;
    const step = Math.max(1, Math.ceil(trace.current.length / 150));
    const tr: TracePoint[] = trace.current.filter((_, i) => i % step === 0 || i === trace.current.length - 1).map(p => ({ t: p.t, ph: Math.round(p.ph * 100) / 100, tds: Math.round(p.tds), turbidity: Math.round(p.turbidity * 100) / 100 }));
    const sample: Sample = { trace: tr, id: sampleId.current, name: cfg.name, category: cfg.category, createdAt: Date.now(), readings: r, limits: cfg.limits, presetLabel: cfg.presetLabel, mode: service.kind, location: cfg.location || undefined, stage: cfg.stage, pairId: cfg.pairId, stable, durationSec: Math.round(elapsed), deviceName: device.device?.name };
    open({ name: 'result', sample, saved: false });
  };
  const nStable = Object.values(stab).filter(Boolean).length;
  const progress = Math.min(1, phase === 'stable' ? 1 : 0.55 * Math.min(1, elapsed / minSec) + 0.45 * (nStable / 3) * (stableCount.current >= 3 ? 1 : 0.85));
  const mm = Math.floor(elapsed / 60), ss = Math.floor(elapsed % 60);
  return (
    <div className="page narrow">
      <BackBar title="Live test" right={<DemoTag mode={service.kind} />} />
      <div className="live-head card" style={{ '--cat': c.accent } as any}>
        <div className={`pulse ${phase}`}><Icon name="drop" size={26} /></div>
        <div className="lh-txt"><b>{cfg.name}</b><span className="muted small">{c.name}{cfg.location ? ` · ${cfg.location}` : ''}</span><span className="mono small">{sampleId.current}</span></div>
        <div className="lh-time"><span className="mono">{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span><span className="muted small">elapsed</span></div>
      </div>
      {reconnecting && <div className="banner warn"><Icon name="alert" size={18} />{device.state === 'reconnecting' ? 'Connection lost. Reconnecting to the device…' : 'Device disconnected. Reconnect to continue.'}</div>}

      <div className="progress"><div className="progress-bar"><span style={{ width: `${progress * 100}%` }} /><i className="shimmer" /></div>
        <div className="progress-meta"><span>{phase === 'paused' ? 'Paused' : phase === 'stable' ? 'Readings stable' : elapsed < minSec ? 'Probe settling…' : 'Waiting for stable readings…'}</span><span className="mono">{Math.round(progress * 100)}%</span></div></div>

      <div className="live-gauges">
        {(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => (
          <div key={k} className="card lg-card">
            <div className="lg-h"><b>{PARAM_META[k].label}</b><span className={`stab ${stab[k] ? 'on' : ''}`}>{stab[k] ? <><Icon name="check" size={13} />Stable</> : 'Settling'}</span></div>
            <Gauge k={k} value={cur[k]} limits={cfg.limits} live size={190} />
          </div>
        ))}
      </div>

      <div className="card stab-card">
        <span className="lbl">Sensor stability</span>
        <div className="stab-bars">{(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => <div key={k}><span>{PARAM_META[k].label}</span><div className="sb"><span className={stab[k] ? 'on' : ''} style={{ width: stab[k] ? '100%' : `${30 + Math.min(60, elapsed * 4)}%` }} /></div></div>)}</div>
        <p className="muted small">{service.kind === 'demo' ? 'DEMO: stability is computed from simulated readings over a rolling window of ' + win + ' samples.' : 'Stability is computed from the last ' + win + ' readings.'}</p>
      </div>

      {confirmCancel ? (
        <div className="card confirm"><p>Cancel this test? Readings so far will be discarded.</p><div className="btn-row"><button className="btn" onClick={() => setConfirmCancel(false)}>Keep testing</button><button className="btn danger" onClick={() => { service.stopStream(); back(); }}>Discard test</button></div></div>
      ) : (
        <div className="btn-row controls">
          <button className="btn" onClick={() => setConfirmCancel(true)}><Icon name="x" size={18} />Cancel</button>
          <button className="btn" onClick={togglePause} disabled={reconnecting}><Icon name={phase === 'paused' ? 'play' : 'pause'} size={18} />{phase === 'paused' ? 'Resume' : 'Pause'}</button>
          <button className={`btn ${phase === 'stable' ? 'primary' : ''}`} onClick={() => finish(phase === 'stable')} disabled={buf.current.length < 3}><Icon name="check" size={18} />{phase === 'stable' ? 'Analyse results' : 'Finish now'}</button>
        </div>
      )}
      {phase !== 'stable' && elapsed > 4 && <p className="muted small center">Finishing before readings stabilise marks the result as indicative.</p>}
    </div>
  );
}


function GuideList({ sections }: { sections: GuideSection[] }) {
  return <div className="guide">{sections.map((g, i) => (
    <details key={i} className={`card guide-s g-${g.tone}`} open={i === 0}>
      <summary><span className="g-ic"><Icon name={g.tone === 'ok' ? 'check' : g.tone === 'info' ? 'info' : 'alert'} size={18} /></span><b>{g.title}</b><Icon name="right" size={16} /></summary>
      {g.intro && <p className="muted small g-intro">{g.intro}</p>}
      <ol>{g.items.map((it, j) => <li key={j}>{it.replace(/^\d+\.\s/, '')}</li>)}</ol>
    </details>))}
    <p className="muted small">General guidance only. Treatment choices, and any dosing, should come from a qualified water-treatment professional using a full laboratory analysis of your water.</p></div>;
}

// ---------- Readings graphs & verdicts ----------
function bandFor(k: ParamKey, l: Limits): [number, number] { return k === 'ph' ? [l.phMin, l.phMax] : [0, k === 'tds' ? l.tdsMax : l.turbMax]; }

/** Line chart of one parameter over the seconds of a single test. */
function TraceChart({ trace, k, band, height = 150 }: { trace: TracePoint[]; k: ParamKey; band?: [number, number]; height?: number }) {
  const wrapRef = useRef(null);
  const [cw, setCw] = useState(600);
  useEffect(() => { const el = wrapRef.current; if (!el || typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w > 0) setCw(w); }); ro.observe(el); return () => ro.disconnect(); }, []);
  if (trace.length < 2) return <div className="empty small" ref={wrapRef}>Not enough readings were recorded.</div>;
  const W = cw, H = height, pl = 42, pr = 14, pt = 12, pb = 24;
  const vals = trace.map(p => p[k]);
  let lo = Math.min(...vals, band ? band[0] : Infinity), hi = Math.max(...vals, band ? band[1] : -Infinity);
  const pad = (hi - lo) * 0.12 || 1; hi += pad; lo = k === 'ph' ? Math.max(0, lo - pad) : 0;
  const t0 = trace[0].t, t1 = trace[trace.length - 1].t;
  const x = (t: number) => pl + ((t - t0) / (t1 - t0 || 1)) * (W - pl - pr);
  const y = (v: number) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const line = trace.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(' ');
  const area = `${line} L${x(t1)} ${H - pb} L${x(t0)} ${H - pb}Z`;
  const ticks = [0, 1, 2, 3].map(i => lo + (i / 3) * (hi - lo));
  const lastP = trace[trace.length - 1];
  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" width={W} height={H} role="img" aria-label={`${PARAM_META[k].label} during the test`}>
        <defs><linearGradient id={`tr-${k}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="ch-area-top" /><stop offset="1" className="ch-area-bot" /></linearGradient></defs>
        {band && <rect x={pl} width={W - pl - pr} y={y(Math.min(band[1], hi))} height={Math.max(0, y(Math.max(band[0], lo)) - y(Math.min(band[1], hi)))} className="ch-band" />}
        {ticks.map((t, i) => <g key={i}><line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} className="ch-grid" /><text x={pl - 6} y={y(t) + 4} textAnchor="end" className="ch-lbl">{k === 'ph' ? t.toFixed(1) : Math.round(t)}</text></g>)}
        <path d={area} fill={`url(#tr-${k})`} />
        <path d={line} className="ch-line" fill="none" vectorEffect="non-scaling-stroke" />
        <circle cx={x(lastP.t)} cy={y(lastP[k])} r="5" className="ch-dot end" />
        <text x={pl} y={H - 6} className="ch-lbl">0 s</text>
        <text x={W - pr} y={H - 6} textAnchor="end" className="ch-lbl">{Math.round(t1 - t0)} s</text>
      </svg>
    </div>
  );
}

/** Each reading as a bar against its configured limit, so a single test still gives a graph. */
function LimitBars({ sample }: { sample: Sample }) {
  const a = analyze(sample);
  return (
    <div className="card limit-bars">
      {a.params.map(p => {
        const sc = gaugeScale(p.key, sample.limits, p.value);
        const pct = (v: number) => Math.max(0, Math.min(100, ((v - sc.min) / (sc.max - sc.min)) * 100));
        const tone = STATUS_META[p.status].tone;
        return (
          <div key={p.key} className="lb-row">
            <div className="lb-h"><b>{p.label}</b><Pill status={p.status} small /><span className="mono">{fmt(p.key, p.value)} {unitOf(p.key)}</span></div>
            <div className="lb-track">
              <i className="lb-band" style={{ left: `${pct(sc.lo)}%`, width: `${pct(sc.hi) - pct(sc.lo)}%` }} />
              {p.value !== null && <span className={`lb-fill t-${tone}`} style={{ width: `${pct(p.value)}%` }} />}
              {p.value !== null && <span className="lb-val" style={{ left: `${pct(p.value)}%` }} />}
            </div>
            <div className="lb-scale"><span>{sc.min}</span><span>green band = limit {p.key === 'tds' ? p.rangeText.replace('mg/L', UNIT_TDS) : p.rangeText}</span><span>{sc.max}</span></div>
          </div>
        );
      })}
    </div>
  );
}

function ResultVerdicts({ sample, drinkLimits }: { sample: Sample; drinkLimits: Limits }) {
  const med = phMedium(sample.readings.ph);
  const dr = drinkability(sample.readings, sample.category, drinkLimits);
  return (
    <div className="res-verdicts">
      <div className="card">
        <span className="eyebrow">pH medium</span>
        {med ? <div className={`medium m-${med.kind}`}><b>{med.label}</b><span>{med.detail}</span>
          <div className="phbar"><i style={{ left: `${(sample.readings.ph as number) / 14 * 100}%` }} /></div><div className="phbar-l"><span>Acidic</span><span>Neutral 7</span><span>Basic</span></div></div>
          : <p className="muted small">No valid pH reading, so the medium can’t be shown.</p>}
      </div>
      <div className={`card drink k-${dr.kind}`}>
        <span className="eyebrow">Drinkable?</span>
        <h2>{dr.title}</h2><p>{dr.subtitle}</p>
        {dr.reasons.length > 0 && <ul>{dr.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>}
        <p className="muted small">Checked against drinking-water limits (pH {drinkLimits.phMin}–{drinkLimits.phMax}, TDS ≤ {drinkLimits.tdsMax}, turbidity ≤ {drinkLimits.turbMax} NTU). These three readings can show water is not drinkable but cannot prove it is safe.{sample.mode === 'demo' ? ' Simulated DEMO readings.' : ''}</p>
      </div>
    </div>
  );
}

// ---------- Result ----------
function ColorKey() {
  return <div className="colorkey"><span><i className="t-ok" />Within configured limits</span><span><i className="t-warn" />Caution</span><span><i className="t-bad" />Outside configured limits</span><span><i className="t-na" />Unavailable / unvalidated</span><p className="muted small">Colours describe the reference limits selected for this sample. They are not a verdict on whether water is safe.</p></div>;
}

function ResultView({ sample, saved: savedInit }: { sample: Sample; saved: boolean }) {
  const { store, setStore, open, toast, back } = useApp();
  const [saved, setSaved] = useState(savedInit);
  const [confirmDel, setConfirmDel] = useState(false);
  const [openP, setOpenP] = useState(null as ParamKey | null);
  const a = useMemo(() => analyze(sample), [sample]);
  const c = catById(sample.category);
  const tone = STATUS_META[a.overall].tone;
  const notified = useRef(false);
  useEffect(() => { if (!savedInit && !notified.current && a.overall === 'outside' && store.settings.notifyOutside) { toast('Some parameters are outside the configured limits', 'bad'); notified.current = true; } }, []);

  const pair = sample.pairId ? store.samples.find(s => s.id === sample.pairId) : sample.category === 'wastewater' ? [...store.samples].filter(s => s.category === 'wastewater' && s.stage !== sample.stage && s.location && s.location === sample.location && s.id !== sample.id).sort((x, y) => Math.abs(x.createdAt - sample.createdAt) - Math.abs(y.createdAt - sample.createdAt))[0] : undefined;
  const site = (sample.category === 'lake' || sample.category === 'river') && sample.location ? store.samples.filter(s => s.location === sample.location) : [];
  const siteData = saved ? site : [...site, sample];

  const save = () => {
    setStore(s => ({ ...s, samples: [sample, ...s.samples.filter(x => x.id !== sample.id)], activity: [{ at: Date.now(), kind: 'test' as const, text: `Saved ${sample.mode === 'demo' ? 'DEMO ' : ''}result for ${sample.name}` }, ...s.activity].slice(0, 40) }));
    setSaved(true); toast('Result saved to history');
  };
  const del = () => { setStore(s => ({ ...s, samples: s.samples.filter(x => x.id !== sample.id) })); toast('Sample deleted'); back(); };
  useEffect(() => { if (!savedInit) save(); }, []);
  const drinkLimits = sample.category === 'drinking' || sample.category === 'borewell' ? sample.limits : store.settings.limits.drinking.limits;

  return (
    <div className="page">
      <BackBar title={savedInit ? 'Sample detail' : 'Test result'} right={<DemoTag mode={sample.mode} />} />
      <div className={`res-hero t-${tone}`} style={{ '--cat': c.accent } as any}>
        <div className="rh-top"><CatIcon id={sample.category} size={22} /><div><span className="eyebrow">{c.name}{sample.stage && sample.stage !== 'none' ? ` · ${sample.stage === 'influent' ? 'before treatment' : 'after treatment'}` : ''}</span><h2>{sample.name}</h2></div></div>
        <div className="rh-meta"><span><small>Sample ID</small><b className="mono">{sample.id}</b></span><span><small>Date & time</small><b>{fmtDate(sample.createdAt)}</b></span>{sample.location && <span><small>Location</small><b>{sample.location}</b></span>}<span><small>Reference</small><b>{sample.presetLabel}</b></span><span><small>Mode</small><b>{sample.mode === 'demo' ? 'Demo (simulated)' : 'Real device'}</b></span></div>
        <div className="rh-verdict"><Pill status={a.overall} /><h3>{a.title}</h3><p>{a.summary}</p>{a.potabilityNote && <p className="potability"><Icon name="info" size={16} />{a.potabilityNote}</p>}{!sample.stable && <p className="potability"><Icon name="alert" size={16} />Readings had not stabilised when the test ended ({sample.durationSec}s).</p>}</div>
      </div>

      <ResultVerdicts sample={sample} drinkLimits={drinkLimits} />

      <div className="res-actions">
        <button className="btn" onClick={() => open({ name: 'report', sample })}><Icon name="file" size={18} />Export PDF</button>
        <button className="btn" onClick={() => open({ name: 'compare', ids: [sample.id] })} disabled={!saved}><Icon name="compare" size={18} />Compare samples</button>
        <button className="btn" onClick={() => open({ name: 'ai', sampleId: sample.id })}><Icon name="spark" size={18} />Ask Aqua AI</button>
      </div>

      <div className="param-grid">
        {a.params.map(p => (
          <div key={p.key} className={`card param t-${STATUS_META[p.status].tone}`}>
            <div className="param-h"><b>{p.label}</b><Pill status={p.status} small /></div>
            <Gauge k={p.key} value={p.value} limits={sample.limits} status={p.status} />
            <div className="param-ref"><span>Reference</span><b>{p.key === 'tds' ? p.rangeText.replace('mg/L', UNIT_TDS) : p.rangeText}</b></div>
            <h4>{p.headline}</h4>
            <p className={`muted small${openP === p.key ? '' : ' clamp'}`}>{p.detail}</p>
            <button className="link sm" onClick={() => setOpenP(openP === p.key ? null : p.key)}>{openP === p.key ? 'Show less' : 'What this means'}</button>
            {openP === p.key && <p className="small explain">{ruleAnswer(p.key === 'ph' ? 'ph' : p.key === 'tds' ? 'tds' : 'cloudy').bullets?.[0]}</p>}
          </div>
        ))}
      </div>
      <ColorKey />

      <Section title="Readings and graphs" sub={sample.trace && sample.trace.length > 1 ? 'How each reading moved during this test. The green band is the configured limit.' : 'Each reading compared with its configured limit.'}>
        <LimitBars sample={sample} />
        {sample.trace && sample.trace.length > 1
          ? <div className="charts">{(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => (
            <div key={k} className="card chart-card"><div className="cc-h"><b>{PARAM_META[k].label} during test</b><span className="muted small">{unitOf(k) || 'pH units'} · seconds</span></div>
              <TraceChart trace={sample.trace as TracePoint[]} k={k} band={bandFor(k, sample.limits)} /></div>))}</div>
          : <p className="muted small">No live graph was recorded for this sample.</p>}
      </Section>

      {pair && (
        <Section title="Before & after treatment" sub={`Compared with ${pair.name}`}>
          <TreatmentCompare a={pair.stage === 'influent' ? pair : sample} b={pair.stage === 'influent' ? sample : pair} />
        </Section>
      )}
      {siteData.length >= 2 && (
        <Section title={`Site history — ${sample.location}`} sub="Turbidity at this site over time; green band is the configured limit.">
          <div className="card"><LineChart data={siteData} k="turbidity" band={[0, sample.limits.turbMax]} highlightId={sample.id} /></div>
        </Section>
      )}

      <Section title="How to fix it and make it drinkable" sub="Step-by-step guidance for the readings in this sample."><GuideList sections={treatmentGuide(sample.readings, sample.category, sample.category === 'drinking' || sample.category === 'borewell' ? sample.limits : store.settings.limits.drinking.limits)} /></Section>

      <div className="grid-2">
        <Section title="Recommendations"><ul className="recs card">{a.recommendations.map((r, i) => <li key={i}><Icon name="right" size={16} />{r}</li>)}</ul></Section>
        <Section title="About this assessment"><div className="card notes">{a.categoryNotes.map((n, i) => <p key={i}>{n}</p>)}<p className="muted small">Readings are averaged over the final stable window. {sample.mode === 'demo' ? 'These are DEMO readings from a simulated ESP32 and must not be used for decisions.' : `Device: ${sample.deviceName || 'unknown'}.`}</p></div></Section>
      </div>

      {saved && (confirmDel
        ? <div className="card confirm"><p>Delete {sample.name} ({sample.id}) from history? This can't be undone.</p><div className="btn-row"><button className="btn" onClick={() => setConfirmDel(false)}>Keep</button><button className="btn danger" onClick={del}>Delete sample</button></div></div>
        : <button className="btn ghost danger-t" onClick={() => setConfirmDel(true)}><Icon name="trash" size={18} />Delete sample</button>)}
    </div>
  );
}

function TreatmentCompare({ a, b }: { a: Sample; b: Sample }) {
  return (
    <div className="card tc">
      <div className="tc-h"><span /><b>Before</b><b>After</b><b>Change</b></div>
      {(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => {
        const va = a.readings[k] as number, vb = b.readings[k] as number;
        const ch = k === 'ph' ? `${vb - va >= 0 ? '+' : ''}${(vb - va).toFixed(2)}` : `${va ? Math.round((1 - vb / va) * 100) : 0}% ${vb <= va ? 'removed' : 'increase'}`;
        return <div key={k} className="tc-r"><span>{PARAM_META[k].label}</span><b className="mono">{fmt(k, va)}</b><b className="mono">{fmt(k, vb)}</b><span className={k !== 'ph' && vb < va ? 'c-ok' : k !== 'ph' ? 'c-bad' : ''}>{ch}</span></div>;
      })}
      <p className="muted small">Removal percentages compare two single readings. Confirm treatment performance with composite samples and laboratory BOD/COD/TSS results.</p>
    </div>
  );
}

// ---------- Compare ----------
function Compare({ ids }: { ids: string[] }) {
  const { store } = useApp();
  const [sel, setSel] = useState(ids.slice(0, 2));
  const all = [...store.samples].sort((a, b) => b.createdAt - a.createdAt);
  const picked = sel.map(id => all.find(s => s.id === id)).filter(Boolean) as Sample[];
  const setAt = (i: number, id: string) => { const n = [...sel]; n[i] = id; setSel(n); };
  return (
    <div className="page">
      <BackBar title="Compare samples" />
      <div className="cmp-pick">{[0, 1].map(i => <div key={i} className="f"><label className="lbl" htmlFor={`cmp-${i}`}>Sample {i === 0 ? 'A' : 'B'}</label><select id={`cmp-${i}`} value={sel[i] || ''} onChange={(e: any) => setAt(i, e.target.value)}><option value="">Choose a sample…</option>{all.map(s => <option key={s.id} value={s.id}>{s.name} — {fmtDate(s.createdAt, false)} ({catById(s.category).short})</option>)}</select></div>)}</div>
      {picked.length === 2 ? <>
        {picked[0].category !== picked[1].category && <div className="banner"><Icon name="info" size={18} />These samples are from different categories and were assessed against different limits. Compare raw values with care.</div>}
        <div className="cmp-grid">{picked.map((s, i) => { const a = analyze(s); return (
          <div key={s.id} className="card cmp-col" style={{ '--cat': catById(s.category).accent } as any}>
            <div className="ov-head"><CatIcon id={s.category} /><div><b>{s.name}</b><span className="muted small">{s.id}</span></div><DemoTag mode={s.mode} /></div>
            <Pill status={a.overall} />
            {a.params.map(p => <div key={p.key} className="cmp-p"><span>{p.label}</span><b className="mono">{fmt(p.key, p.value)} <small>{unitOf(p.key)}</small></b><Pill status={p.status} small /></div>)}
            <span className="muted small">{fmtDate(s.createdAt)} · {s.presetLabel}</span>
          </div>); })}</div>
        <Section title="Difference (B − A)"><div className="card diffs">{(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => { const d = (picked[1].readings[k] as number) - (picked[0].readings[k] as number); const scale = k === 'ph' ? 2 : Math.max(picked[0].readings[k] as number, picked[1].readings[k] as number) || 1; return <div key={k} className="diff"><span>{PARAM_META[k].label}</span><div className="diff-bar"><i /><span className={d >= 0 ? 'pos' : 'neg'} style={{ width: `${Math.min(50, Math.abs(d) / scale * 50)}%` }} /></div><b className="mono">{d >= 0 ? '+' : ''}{k === 'ph' ? d.toFixed(2) : k === 'tds' ? Math.round(d) : d.toFixed(1)}</b></div>; })}</div></Section>
        {picked.some(p => p.category === 'wastewater') && picked[0].stage !== picked[1].stage && <Section title="Treatment view"><TreatmentCompare a={picked.find(p => p.stage === 'influent') || picked[0]} b={picked.find(p => p.stage === 'effluent') || picked[1]} /></Section>}
      </> : <div className="empty">Choose two samples to compare.</div>}
    </div>
  );
}

// ---------- History ----------
function HistoryScreen() {
  const { store, open, toast } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [st, setSt] = useState('all');
  const [sel, setSel] = useState([] as string[]);
  const list = useMemo(() => [...store.samples].sort((a, b) => b.createdAt - a.createdAt).map(s => ({ s, a: analyze(s) }))
    .filter(({ s, a }) => (cat === 'all' || s.category === cat) && (st === 'all' || STATUS_META[a.overall].tone === st) && (!q || `${s.name} ${s.id} ${s.location || ''}`.toLowerCase().includes(q.toLowerCase()))), [store.samples, q, cat, st]);
  const toggle = (id: string) => setSel((x: string[]) => x.includes(id) ? x.filter(y => y !== id) : [...x.slice(-1), id]);
  const exportCsv = async () => {
    const rows = [['sample_id', 'name', 'category', 'date_time', 'mode', 'location', 'stage', 'ph', 'tds_mg_l', 'turbidity_ntu', 'ph_min', 'ph_max', 'tds_max', 'turb_max', 'reference', 'overall', 'stable']];
    list.forEach(({ s, a }) => rows.push([s.id, s.name, s.category, new Date(s.createdAt).toISOString(), s.mode.toUpperCase(), s.location || '', s.stage || '', String(s.readings.ph ?? ''), String(s.readings.tds ?? ''), String(s.readings.turbidity ?? ''), String(s.limits.phMin), String(s.limits.phMax), String(s.limits.tdsMax), String(s.limits.turbMax), s.presetLabel, STATUS_META[a.overall].label, String(s.stable)]));
    const csv = rows.map(r => r.map(v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\n');
    await offerFile(`aqualens-history-${new Date().toISOString().slice(0, 10)}.csv`, csv, toast);
  };
  return (
    <div className="page">
      <header className="page-h row-h"><div><h1>History</h1><p className="muted">{store.samples.length} samples stored on this device.</p></div><button className="btn sm" onClick={exportCsv}><Icon name="download" size={16} />Export CSV</button></header>
      <div className="filters">
        <div className="search"><Icon name="search" size={18} /><input id="h-search" value={q} onChange={(e: any) => setQ(e.target.value)} placeholder="Search name, ID or location" aria-label="Search samples" /></div>
        <select id="h-status" value={st} onChange={(e: any) => setSt(e.target.value)} aria-label="Filter by status"><option value="all">All statuses</option><option value="ok">Within limits</option><option value="warn">Caution</option><option value="bad">Outside limits</option><option value="na">Unavailable / calibration</option></select>
      </div>
      <div className="chip-row"><button className={`chip btn-chip${cat === 'all' ? ' on' : ''}`} onClick={() => setCat('all')}>All</button>{CATEGORIES.map(c => <button key={c.id} className={`chip btn-chip${cat === c.id ? ' on' : ''}`} style={{ '--cat': c.accent } as any} onClick={() => setCat(c.id)}><Icon name={c.icon} size={14} />{c.short}</button>)}</div>
      {sel.length > 0 && <div className="sel-bar"><span>{sel.length} selected{sel.length < 2 ? ' — pick one more to compare' : ''}</span><div className="btn-row"><button className="btn sm ghost" onClick={() => setSel([])}>Clear</button><button className="btn sm primary" disabled={sel.length < 2} onClick={() => open({ name: 'compare', ids: sel })}><Icon name="compare" size={16} />Compare</button></div></div>}
      <div className="list card">{list.length ? list.map(({ s, a }) => <SampleRow key={s.id} s={s} a={a} selectable selected={sel.includes(s.id)} onSelect={() => toggle(s.id)} />) : <div className="empty">No samples match these filters.</div>}</div>
    </div>
  );
}

function toBase64(data: any): string {
  if (typeof data === 'string') return btoa(unescape(encodeURIComponent(data)));
  const u8 = data instanceof Uint8Array ? data : new Uint8Array(data); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, Array.from(u8.subarray(i, i + 0x8000)) as any); return btoa(bin);
}
async function saveNative(filename: string, data: any): Promise<boolean> {
  const w = window as any; if (!isNativeApp() || !w.CapFilesystem || !w.CapShare) return false;
  try {
    await w.CapFilesystem.writeFile({ path: filename, data: toBase64(data), directory: w.CapDirectory.Cache });
    const { uri } = await w.CapFilesystem.getUri({ path: filename, directory: w.CapDirectory.Cache });
    await w.CapShare.share({ title: filename, files: [uri], dialogTitle: 'Save or share' }); return true;
  } catch { return false; }
}
function browserSave(filename: string, data: any) {
  const blob = new Blob([data], { type: 'application/octet-stream' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function offerFile(filename: string, data: any, toast: (t: string, tone?: string) => void) {
  const d = await claudeUse('downloads');
  if (!d) {
    if (await saveNative(filename, data)) { toast('Choose where to save or share the file'); return true; }
    try { browserSave(filename, data); toast(`Saved ${filename}`); return true; } catch { toast('Could not save the file here.', 'warn'); return false; }
  }
  try { await d.save({ filename, data }); toast(`Saved ${filename}`); return true; }
  catch (e: any) { if (e?.code === 'declined') toast('Download cancelled', 'warn'); else if (e?.code === 'rate_limited') toast('A download prompt is already open', 'warn'); else toast('Couldn’t save the file here: ' + (e?.message || 'unavailable'), 'warn'); return false; }
}

// ---------- Analytics ----------
function Analytics() {
  const { store, open } = useApp();
  const all = useMemo(() => [...store.samples].sort((a: Sample, b: Sample) => b.createdAt - a.createdAt), [store.samples]);
  const [selId, setSelId] = useState('');
  const [trendCat, setTrendCat] = useState('');
  const [site, setSite] = useState('');
  const sel: Sample | undefined = all.find(s => s.id === selId) || all[0];
  if (!sel) return (
    <div className="page">
      <header className="page-h"><h1>Analytics</h1></header>
      <div className="card auto-wait"><Icon name="chart" size={28} /><b>No tests yet</b><p className="muted small">Run a test and its readings and graphs will appear here.</p><button className="btn primary" onClick={() => open({ name: 'setup' })}><Icon name="play" size={18} />Start new test</button></div>
    </div>);
  const a = analyze(sel);
  const cat = (trendCat || sel.category) as CategoryId | 'all';
  const sites = Array.from(new Set(all.filter(s => cat === 'all' || s.category === cat).map(s => s.location).filter(Boolean))) as string[];
  const siteSel = sites.includes(site) ? site : '';
  const data = all.filter(s => (cat === 'all' || s.category === cat) && (!siteSel || s.location === siteSel));
  const lim = cat === 'all' ? null : store.settings.limits[cat].limits;
  const tones = { ok: 0, warn: 0, bad: 0, na: 0 } as Record<string, number>;
  data.forEach(s => tones[STATUS_META[analyze(s).overall].tone]++);
  const avg = (k: ParamKey) => data.length ? data.reduce((t, s) => t + (s.readings[k] || 0), 0) / data.length : null;
  const byCat = CATEGORIES.map(c => ({ c, n: store.samples.filter(s => s.category === c.id).length }));
  const maxN = Math.max(...byCat.map(x => x.n), 1);
  const sorted = [...data].sort((x, y) => x.createdAt - y.createdAt);
  const first = sorted[0], last = sorted[sorted.length - 1];
  const hasTrace = !!sel.trace && sel.trace.length > 1;
  return (
    <div className="page">
      <header className="page-h"><h1>Analytics</h1><p className="muted">Readings and graphs for one test, then trends across your saved samples.</p></header>

      <div className="f"><label className="lbl" htmlFor="an-sample">Sample</label>
        <select id="an-sample" value={sel.id} onChange={(e: any) => { setSelId(e.target.value); setTrendCat(''); setSite(''); }}>
          {all.map((s, i) => <option key={s.id} value={s.id}>{i === 0 ? 'Latest: ' : ''}{s.name} · {fmtDate(s.createdAt)}</option>)}
        </select></div>

      <div className="card an-sel" style={{ '--cat': catById(sel.category).accent } as any}>
        <div className="ov-head"><CatIcon id={sel.category} /><div><b>{sel.name}</b><span className="muted small">{catById(sel.category).name} · {sel.id} · {fmtDate(sel.createdAt)}</span></div><DemoTag mode={sel.mode} /></div>
        <div className="an-readings">{a.params.map(p => (
          <div key={p.key} className={`an-read t-${STATUS_META[p.status].tone}`}>
            <span className="stat-l">{p.label}</span><b className="mono">{fmt(p.key, p.value)}</b><small>{unitOf(p.key) || 'pH units'}</small>
            <Pill status={p.status} small /><span className="muted small">limit {p.key === 'tds' ? p.rangeText.replace('mg/L', UNIT_TDS) : p.rangeText}</span>
          </div>))}</div>
        <div className="ov-foot"><Pill status={a.overall} /><span className="muted small">{a.title}</span><button className="link" onClick={() => open({ name: 'result', sample: sel, saved: true })}>Full result <Icon name="right" size={16} /></button></div>
      </div>

      <Section title="Graphs for this sample" sub={hasTrace ? 'How each reading moved during the test. The green band is the configured limit.' : 'Each reading compared with its configured limit.'}>
        <LimitBars sample={sel} />
        {hasTrace
          ? <div className="charts">{(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => (
            <div key={k} className="card chart-card"><div className="cc-h"><b>{PARAM_META[k].label} during test</b><span className="muted small">{unitOf(k) || 'pH units'} · seconds</span></div>
              <TraceChart trace={sel.trace as TracePoint[]} k={k} band={bandFor(k, sel.limits)} /></div>))}</div>
          : <p className="muted small">No live graph was recorded for this sample. New tests record one automatically.</p>}
      </Section>

      <Section title="Trends across samples" sub="Pick a category to see how its readings change from test to test.">
        <div className="filters">
          <select id="an-cat" value={cat} onChange={(e: any) => { setTrendCat(e.target.value); setSite(''); }} aria-label="Category"><option value="all">All categories</option>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select id="an-site" value={siteSel} onChange={(e: any) => setSite(e.target.value)} aria-label="Location"><option value="">All locations</option>{sites.map(s => <option key={s} value={s}>{s}</option>)}</select>
        </div>
        <div className="stats">
          <div className="stat"><span className="stat-l">Samples</span><b>{data.length}</b><span className="muted small">{data.filter(s => s.mode === 'demo').length} demo</span></div>
          <div className="stat"><span className="stat-l">Avg pH</span><b>{fmt('ph', avg('ph'))}</b>{first && last && first !== last && <span className="muted small">{((last.readings.ph || 0) - (first.readings.ph || 0)) >= 0 ? '▲' : '▼'} {Math.abs((last.readings.ph || 0) - (first.readings.ph || 0)).toFixed(2)} since first</span>}</div>
          <div className="stat"><span className="stat-l">Avg TDS</span><b>{fmt('tds', avg('tds'))}</b><span className="muted small">{UNIT_TDS}</span></div>
          <div className="stat"><span className="stat-l">Avg turbidity</span><b>{fmt('turbidity', avg('turbidity'))}</b><span className="muted small">NTU</span></div>
        </div>
        {cat === 'lake' && last && analyze(last).overall === 'outside' && <div className="banner bad"><Icon name="alert" size={18} /><div><b>Pollution warning indicator</b><p className="small">The latest {siteSel ? 'reading at ' + siteSel : 'lake reading'} is outside the configured limits{sorted.length > 2 && (last.readings.turbidity || 0) > (first.readings.turbidity || 0) ? ' and turbidity has risen across the monitoring period' : ''}. Investigate inflows and add dissolved oxygen and nutrient tests.</p></div></div>}
        <div className="charts">
          {(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => (
            <div key={k} className="card chart-card"><div className="cc-h"><b>{PARAM_META[k].label} history</b><span className="muted small">{unitOf(k) || 'pH units'}</span></div>
              <LineChart data={data} k={k} band={lim ? bandFor(k, lim) : undefined} highlightId={sel.id} /></div>))}
        </div>
      </Section>

      <div className="grid-2">
        <Section title="Assessment mix"><div className="card mix">
          <div className="mix-bar">{(['ok', 'warn', 'bad', 'na'] as const).map(t => tones[t] ? <span key={t} className={`t-${t}`} style={{ flex: tones[t] }} title={`${tones[t]}`} /> : null)}</div>
          <div className="mix-key">{[['ok', 'Within limits'], ['warn', 'Caution'], ['bad', 'Outside limits'], ['na', 'Unavailable']].map(([t, l]) => <span key={t}><i className={`t-${t}`} />{l}<b>{tones[t]}</b></span>)}</div>
        </div></Section>
        <Section title="Tests by category"><div className="card bars">{byCat.map(({ c, n }) => <button key={c.id} className="bar-r" onClick={() => { setTrendCat(c.id); setSite(''); }}><span>{c.short}</span><div><i style={{ width: `${n / maxN * 100}%`, background: c.accent }} /></div><b>{n}</b></button>)}</div></Section>
      </div>
      <Section title="Samples in view"><div className="list card">{sorted.slice().reverse().slice(0, 6).map(s => <SampleRow key={s.id} s={s} a={analyze(s)} />)}{!sorted.length && <div className="empty">No samples for this filter.</div>}</div></Section>
    </div>
  );
}

// ---------- Device connection ----------
function DeviceScreen() {
  const { device, service, mode, setMode, toast, setStore, store, open } = useApp();
  const [list, setList] = useState([] as DeviceInfo[]);
  const [busy, setBusy] = useState('');
  const bleOk = bleAvailable();
  const log = (text: string) => setStore(s => ({ ...s, activity: [{ at: Date.now(), kind: 'device' as const, text }, ...s.activity].slice(0, 40) }));
  const scan = async () => { setList([]); try { const found = await service.scan(); setList(found); if (found.length && mode === 'device' && !busy) { setBusy(found[0].id); try { await service.connect(found[0]); toast(`Connected to ${found[0].name}`); log(`Connected to ${found[0].name}`); } catch { } setBusy(''); } } catch { /* status shows error */ } };
  useEffect(() => { if (mode === 'device' && device.state === 'idle') scan(); }, [mode]);
  const connect = async (d: DeviceInfo) => { setBusy(d.id); try { await service.connect(d); toast(`Connected to ${d.name}`); log(`Connected to ${d.name}`); } catch { } setBusy(''); };
  const disconnect = async () => { const n = device.device?.name; await service.disconnect(); toast('Device disconnected'); if (n) log(`Disconnected from ${n}`); };
  useEffect(() => { demoService.autoReconnect = store.settings.autoReconnect; }, [store.settings.autoReconnect]);
  const connected = device.state === 'connected';
  return (
    <div className="page narrow">
      <BackBar title="Device connection" />
      <div className="seg big">
        <button className={mode === 'demo' ? 'on' : ''} onClick={() => setMode('demo')}>Demo mode</button>
        <button className={mode === 'device' ? 'on' : ''} onClick={() => setMode('device')}>Real device (Bluetooth)</button>
      </div>
      {mode === 'demo' ? <div className="banner"><Icon name="info" size={18} /><p className="small">Demo mode simulates an Aqualens ESP32. Every reading it produces is generated in this page and labelled DEMO. Nothing comes from a real sensor.</p></div>
        : <div className={`banner ${bleOk ? '' : 'warn'}`}><Icon name={bleOk ? 'bt' : 'alert'} size={18} /><p className="small">{bleOk ? 'Web Bluetooth is available. Power on the Aqualens probe and tap Scan. Your phone will ask for Bluetooth permission and show a device picker.' : 'Web Bluetooth isn’t available in this view (browsers block it inside embedded pages and on iOS). Use Demo mode here; the Bluetooth adapter is built in for when the app runs as a standalone web app in Chrome or Edge.'}</p></div>}

      <div className={`card dev-hero ${device.state}`}>
        <div className="radar"><span /><span /><span /><Icon name="bt" size={28} /></div>
        <div className="dh-txt">
          <b>{connected ? device.device?.name : device.state === 'scanning' ? 'Searching for nearby devices…' : device.state === 'connecting' ? `Connecting to ${device.device?.name}…` : device.state === 'reconnecting' ? 'Reconnecting…' : 'Not connected'}</b>
          {connected && <div className="dh-meta"><span><Signal rssi={device.rssi} />{device.rssi} dBm</span><Battery pct={device.battery} /><span className="muted small">{device.device?.firmware}</span></div>}
          {device.error && <p className="err small"><Icon name="alert" size={14} />{device.error}</p>}
        </div>
        {connected ? <button className="btn sm" onClick={disconnect}>Disconnect</button> : <button className="btn sm primary" onClick={scan} disabled={device.state === 'scanning' || device.state === 'connecting' || (mode === 'device' && !bleOk)}><Icon name="search" size={16} />Scan</button>}
      </div>

      {connected && <Section title="Sensor status"><div className="sensors">{(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => <div key={k} className="card sensor"><b>{PARAM_META[k].label} probe</b><span className={`sstate s-${device.sensors[k]}`}>{{ ok: 'Ready', warming: 'Warming up', fault: 'Fault', off: 'Off' }[device.sensors[k]]}</span><span className="muted small">{store.calibrations.find(c => c.sensor === k) ? `Calibrated ${relTime(store.calibrations.filter(c => c.sensor === k).sort((a, b) => b.at - a.at)[0].at)}${store.calibrations.find(c => c.sensor === k)?.mode === 'demo' ? ' (demo)' : ''}` : 'No calibration recorded'}</span></div>)}</div></Section>}

      {connected && <LiveStream />}

      {!connected && list.length > 0 && <Section title="Nearby devices"><div className="list card">{list.map(d => (
        <div key={d.id} className="row dev-row"><Icon name="bt" /><div className="row-txt"><b>{d.name}</b><span className="muted small">{d.simulated ? 'Simulated device' : 'Bluetooth LE'} · {d.rssi} dBm</span></div><Signal rssi={d.rssi} /><button className="btn sm" onClick={() => connect(d)} disabled={!!busy}>{busy === d.id ? 'Connecting…' : 'Connect'}</button></div>
      ))}</div></Section>}

      {connected && mode === 'demo' && <div className="card"><b>Reconnection handling</b><p className="muted small">Test what happens when the link drops. With auto-reconnect on, the app retries and resumes any running stream.</p><div className="btn-row"><label className="toggle"><input type="checkbox" id="dv-auto" checked={store.settings.autoReconnect} onChange={(e: any) => setStore(s => ({ ...s, settings: { ...s.settings, autoReconnect: e.target.checked } }))} /><span />Auto-reconnect</label><button className="btn sm" onClick={() => demoService.simulateDrop()}><Icon name="refresh" size={16} />Simulate connection drop</button></div></div>}
    </div>
  );
}

function LiveStream() {
  const { service } = useApp();
  const [r, setR] = useState(null as Readings | null);
  const [on, setOn] = useState(false);
  useEffect(() => { if (!on) return; service.startStream({ ph: 7.2, tds: 210, turbidity: 0.8 }); const off = service.onReading(setR); return () => { off(); service.stopStream(); }; }, [on]);
  return <Section title="Live data stream" action={<button className="btn sm" onClick={() => setOn(!on)}>{on ? <><Icon name="pause" size={16} />Stop</> : <><Icon name="play" size={16} />Start stream</>}</button>}>
    <div className="card stream">{(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => <div key={k}><span className="muted small">{PARAM_META[k].label}</span><b className="mono">{r && on ? fmt(k, r[k]) : '—'}</b><small>{unitOf(k)}</small></div>)}{service.kind === 'demo' && <DemoTag />}</div>
  </Section>;
}

// ---------- Aqua AI ----------
interface Msg { role: 'user' | 'ai'; text: string; bullets?: string[]; source?: 'rules' | 'live'; }
function AquaAI({ sampleId, question }: { sampleId?: string; question?: string }) {
  const { store } = useApp();
  const latest = sampleId ? store.samples.find(s => s.id === sampleId) : [...store.samples].sort((a, b) => b.createdAt - a.createdAt)[0];
  const [useCtx, setUseCtx] = useState(true);
  const [msgs, setMsgs] = useState([{ role: 'ai', source: 'rules', text: 'Hi, I’m Aqua AI. I explain what your pH, TDS and turbidity readings mean, what could cause unusual values and what to test next. I won’t guess at contaminants these sensors can’t detect.' }] as Msg[]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(null as any);
  const [liveOn, setLiveOn] = useState(false);
  const endRef = useRef(null);
  useEffect(() => { let alive = true; claudeUse('sample').then(s => { if (alive) setLive(s); }); return () => { alive = false; }; }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs, busy]);
  useEffect(() => { if (question) ask(question); }, []);
  const ctx = useCtx && latest ? { sample: latest, a: analyze(latest) } : undefined;

  const ask = async (q: string) => {
    if (!q.trim() || busy) return;
    setInput(''); setMsgs((m: Msg[]) => [...m, { role: 'user', text: q }]); setBusy(true);
    if (liveOn && live) {
      try {
        const c = ctx ? `Sample context (${ctx.sample.mode === 'demo' ? 'DEMO simulated readings' : 'real device'}): ${catById(ctx.sample.category).name}; pH ${fmt('ph', ctx.sample.readings.ph)}, TDS ${fmt('tds', ctx.sample.readings.tds)} mg/L, turbidity ${fmt('turbidity', ctx.sample.readings.turbidity)} NTU; reference ${ctx.sample.presetLabel} (pH ${ctx.sample.limits.phMin}-${ctx.sample.limits.phMax}, TDS<=${ctx.sample.limits.tdsMax}, turbidity<=${ctx.sample.limits.turbMax}); overall: ${ctx.a.title}.` : 'No sample context.';
        const res = await live(`${LIVE_AI_RULES}\n\n${c}\n\nQuestion: ${q}`, { modelTier: 'quick' });
        setMsgs((m: Msg[]) => [...m, { role: 'ai', source: 'live', text: res.text }]);
      } catch (e: any) {
        if (e?.code === 'not_granted') { setLive(null); setLiveOn(false); }
        const a = ruleAnswer(q, ctx); setMsgs((m: Msg[]) => [...m, { role: 'ai', ...a, text: '(Live AI unavailable, showing local guidance.) ' + a.text }]);
      }
    } else {
      await wait(450 + Math.random() * 400);
      const a = ruleAnswer(q, ctx); setMsgs((m: Msg[]) => [...m, { role: 'ai', ...a }]);
    }
    setBusy(false);
  };
  return (
    <div className="page narrow ai-page">
      <BackBar title="Aqua AI" right={live ? <label className="toggle sm"><input type="checkbox" id="ai-live" checked={liveOn} onChange={(e: any) => setLiveOn(e.target.checked)} /><span />Live AI</label> : null} />
      <div className="ai-ctx card">
        <Icon name="spark" />
        <div className="row-txt">{latest ? <><b>{useCtx ? `Using ${latest.name}` : 'General questions'}</b><span className="muted small">{useCtx ? `${catById(latest.category).short} · pH ${fmt('ph', latest.readings.ph)} · TDS ${fmt('tds', latest.readings.tds)} · ${fmt('turbidity', latest.readings.turbidity)} NTU${latest.mode === 'demo' ? ' · DEMO' : ''}` : 'Answers won’t reference a sample'}</span></> : <b>No samples yet</b>}</div>
        {latest && <label className="toggle sm"><input type="checkbox" id="ai-ctx" checked={useCtx} onChange={(e: any) => setUseCtx(e.target.checked)} /><span />Context</label>}
      </div>
      <div className="chat" aria-live="polite">
        {msgs.map((m: Msg, i: number) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.role === 'ai' && <span className="msg-src">{m.source === 'live' ? 'Live AI · Claude' : 'Generated guidance · local rules'}</span>}
            <p>{m.text}</p>{m.bullets && <ul>{m.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
          </div>
        ))}
        {busy && <div className="msg ai typing"><span /><span /><span /></div>}
        <div ref={endRef} />
      </div>
      <div className="sugg">{SUGGESTED_QUESTIONS.map(q => <button key={q} className="chip btn-chip" onClick={() => ask(q)} disabled={busy}>{q}</button>)}</div>
      <form className="composer" onSubmit={(e: any) => { e.preventDefault(); ask(input); }}>
        <input id="ai-input" value={input} onChange={(e: any) => setInput(e.target.value)} placeholder="Ask about your readings…" aria-label="Ask Aqua AI" />
        <button className="btn primary icon-only" type="submit" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" size={18} /></button>
      </form>
      <p className="muted small center">{liveOn ? 'Live AI answers come from Claude with the app’s safety rules. ' : 'Answers are rule-based explanations generated on this device, not a live AI model. '}They are educational and do not replace laboratory testing.</p>
    </div>
  );
}

// ---------- Report ----------
function ReportView({ sample }: { sample: Sample }) {
  const { store, toast } = useApp();
  const a = analyze(sample);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      if (typeof PDFLib === 'undefined') throw new Error('PDF library failed to load');
      const bytes = await buildPdf(sample, a, store.samples.some(s => s.id === sample.id) ? store.samples : [...store.samples, sample], store.settings);
      await offerFile(`Aqualens ${sample.id}.pdf`, bytes, toast);
    } catch (e: any) { toast('Couldn’t build the PDF: ' + (e?.message || 'error'), 'warn'); }
    setBusy(false);
  };
  return (
    <div className="page narrow">
      <BackBar title="Report" right={<button className="btn sm primary" onClick={download} disabled={busy}><Icon name="download" size={16} />{busy ? 'Building…' : 'Download PDF'}</button>} />
      <article className="report card">
        <header className="rp-head"><div className="brand"><span className="logo"><Icon name="drop" size={18} /></span><div><b>Aqualens</b><span>Water Quality Test Report</span></div></div><DemoTag mode={sample.mode} /></header>
        <div className="rp-fields">{[['Sample', sample.name], ['Sample ID', sample.id], ['Date & time', fmtDate(sample.createdAt)], ['Category', catById(sample.category).name], ['Testing mode', sample.mode === 'demo' ? 'Demo (simulated ESP32)' : 'Real device'], ['Reference', sample.presetLabel], ...(sample.location ? [['Location', sample.location]] : [])].map(([l, v]) => <div key={l}><small>{l}</small><b>{v}</b></div>)}</div>
        <div className={`rp-verdict t-${STATUS_META[a.overall].tone}`}><b>{a.title}</b><p>{a.potabilityNote || a.summary}</p></div>
        <div className="table-wrap"><table><thead><tr><th>Parameter</th><th>Reading</th><th>Reference limit</th><th>Status</th></tr></thead><tbody>{a.params.map(p => <tr key={p.key}><td>{p.label}</td><td className="mono">{fmt(p.key, p.value)} {unitOf(p.key)}</td><td>{p.rangeText}</td><td><Pill status={p.status} small /></td></tr>)}</tbody></table></div>
        <h4>Recommendations</h4><ul className="rp-recs">{a.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <p className="disclaimer">Status colours describe the reference limits selected for this sample, not universal water safety. pH, TDS and turbidity cannot establish that water is safe to drink; potability requires microbiological testing and further chemical analysis by an accredited laboratory. TDS does not identify individual minerals.{sample.mode === 'demo' ? ' This report contains DEMO data from a simulated device.' : ''}</p>
      </article>
      <p className="muted small center">The PDF includes the same content plus range bars and trend graphs for this category.</p>
    </div>
  );
}

// ---------- Calibration ----------
function Calibrate({ sensor }: { sensor: ParamKey }) {
  const { service, device, setStore, toast, back, open } = useApp();
  const defaults: Record<ParamKey, { ref: number; label: string; hint: string }[]> = {
    ph: [{ ref: 7.0, label: 'pH 7.00 buffer', hint: 'Rinse the probe with distilled water, blot dry and immerse it in fresh pH 7.00 buffer.' }, { ref: 4.0, label: 'pH 4.00 buffer', hint: 'Rinse again and immerse in pH 4.00 buffer.' }, { ref: 10.0, label: 'pH 10.00 buffer (optional)', hint: 'For alkaline samples, add a third point in pH 10.00 buffer.' }],
    tds: [{ ref: 0, label: 'Distilled water (zero)', hint: 'Immerse the probe in fresh distilled or deionised water.' }, { ref: 707, label: 'TDS standard solution', hint: 'Immerse in a certified conductivity/TDS standard. Enter the value printed on the bottle.' }],
    turbidity: [{ ref: 0, label: 'Blank (0 NTU)', hint: 'Fill a clean cuvette with filtered, particle-free water.' }, { ref: 20, label: 'Turbidity standard', hint: 'Use a certified formazin or polymer standard. Enter its certified NTU value.' }],
  };
  const steps = defaults[sensor];
  const [refs, setRefs] = useState(steps.map(s => s.ref));
  const [step, setStep] = useState(0);
  const [captured, setCaptured] = useState([] as { reference: number; raw: number }[]);
  const [reading, setReading] = useState(false);
  const [raw, setRaw] = useState(null as number | null);
  const [stable, setStable] = useState(false);
  const buf = useRef([] as number[]);
  const connected = device.state === 'connected';
  const done = step >= steps.length || (sensor === 'ph' && step === 2 && captured.length >= 2 && !reading && false);

  useEffect(() => {
    if (!reading) return;
    // Demo probe has a built-in offset/slope error so calibration has something to correct.
    const target: Readings = { ph: 7, tds: 300, turbidity: 2 };
    const ref = refs[step];
    if (sensor === 'ph') target.ph = ref * 0.965 + 0.18; if (sensor === 'tds') target.tds = ref * 1.06 + 4; if (sensor === 'turbidity') target.turbidity = ref * 0.93 + 0.4;
    buf.current = []; setStable(false);
    service.startStream(target);
    const off = service.onReading((r: Readings) => { const v = r[sensor] as number; buf.current = [...buf.current, v].slice(-8); setRaw(v); setStable(buf.current.length >= 8 && stdev(buf.current) < (sensor === 'ph' ? 0.03 : sensor === 'tds' ? 3 : 0.15)); });
    return () => { off(); service.stopStream(); };
  }, [reading, step]);

  const capture = () => { const v = buf.current.reduce((a, b) => a + b, 0) / buf.current.length; setCaptured([...captured, { reference: refs[step], raw: v }]); setReading(false); setRaw(null); setStep(step + 1); };
  const fit = (() => {
    if (captured.length < 2) return null;
    const n = captured.length, mx = captured.reduce((t, p) => t + p.raw, 0) / n, my = captured.reduce((t, p) => t + p.reference, 0) / n;
    const sxy = captured.reduce((t, p) => t + (p.raw - mx) * (p.reference - my), 0), sxx = captured.reduce((t, p) => t + (p.raw - mx) ** 2, 0);
    const slope = sxx ? sxy / sxx : 1; return { slope, offset: my - slope * mx };
  })();
  const apply = () => {
    if (!fit) return;
    setStore(s => ({ ...s, calibrations: [{ sensor, at: Date.now(), mode: service.kind, points: captured, ...fit }, ...s.calibrations], activity: [{ at: Date.now(), kind: 'calibration' as const, text: `${service.kind === 'demo' ? 'Demo ' : ''}${PARAM_META[sensor].label} calibration recorded (${captured.length} points)` }, ...s.activity] }));
    toast(`${PARAM_META[sensor].label} calibration saved${service.kind === 'demo' ? ' (demo)' : ''}`); back();
  };
  const finished = step >= steps.length || (captured.length >= 2 && step === steps.length - 1 && sensor === 'ph' && !reading);
  return (
    <div className="page narrow">
      <BackBar title={`${PARAM_META[sensor].label} calibration`} right={<DemoTag mode={service.kind} />} />
      {service.kind === 'demo' && <div className="banner warn"><Icon name="info" size={18} /><p className="small">Demo calibration. Raw values come from the simulated probe, so the resulting record is for practice and is labelled demo. It is not applied to any real sensor.</p></div>}
      {!connected && <div className="banner"><Icon name="bt" size={18} /><p className="small">Connect a device to read the probe.</p><button className="btn sm" onClick={() => open({ name: 'device' })}>Connect</button></div>}
      <ol className="cal-steps">
        {steps.map((s, i) => (
          <li key={i} className={`card cal ${i === step ? 'cur' : i < step ? 'done' : ''}`}>
            <div className="cal-h"><span className="cal-n">{i < step ? <Icon name="check" size={14} /> : i + 1}</span><b>{s.label}</b>{i < step && <span className="mono small">raw {captured[i]?.raw.toFixed(sensor === 'ph' ? 3 : 1)}</span>}</div>
            {i === step && <>
              <p className="muted small">{s.hint}</p>
              <div className="f-row"><div className="f"><label className="lbl" htmlFor={`cal-ref-${i}`}>Reference value {sensor === 'tds' ? '(mg/L)' : sensor === 'turbidity' ? '(NTU)' : '(pH)'}</label><input id={`cal-ref-${i}`} type="number" step="any" value={refs[i]} onChange={(e: any) => { const n = [...refs]; n[i] = parseFloat(e.target.value); setRefs(n); }} disabled={reading} /></div>
                <div className="f"><span className="lbl">Probe reading</span><div className={`raw ${stable ? 'ok' : ''}`}><b className="mono">{raw === null ? '—' : raw.toFixed(sensor === 'ph' ? 3 : 1)}</b><span>{reading ? (stable ? 'Stable' : 'Settling…') : 'Not reading'}</span></div></div></div>
              <div className="btn-row">
                {!reading ? <button className="btn primary sm" disabled={!connected || !isFinite(refs[i])} onClick={() => setReading(true)}>Read sensor</button> : <button className="btn primary sm" disabled={!stable} onClick={capture}>Capture point</button>}
                {sensor === 'ph' && i === 2 && !reading && <button className="btn sm ghost" onClick={() => setStep(3)}>Skip this point</button>}
              </div>
            </>}
          </li>
        ))}
      </ol>
      {(step >= steps.length) && fit && (
        <div className="card cal-res"><b>Calibration result</b>
          <div className="rp-fields"><div><small>Slope</small><b className="mono">{fit.slope.toFixed(4)}</b></div><div><small>Offset</small><b className="mono">{fit.offset.toFixed(3)}</b></div><div><small>Points</small><b>{captured.length}</b></div></div>
          {sensor === 'ph' && <p className="muted small">Probe efficiency ≈ {(100 / fit.slope).toFixed(1)}%. Probes below about 90% usually need cleaning or replacement.</p>}
          <div className="btn-row"><button className="btn" onClick={() => { setStep(0); setCaptured([]); }}>Start over</button><button className="btn primary" onClick={apply}>Save calibration</button></div>
        </div>
      )}
    </div>
  );
}

// ---------- Profile & settings ----------
function Profile() {
  const { store, setStore, open, toast, mode, setMode } = useApp();
  const s = store.settings;
  const set = (p: Partial<Settings>) => setStore(st => ({ ...st, settings: { ...st.settings, ...p } }));
  const [limCat, setLimCat] = useState('drinking' as CategoryId);
  const [confirmClear, setConfirmClear] = useState('');
  const lc = catById(limCat), cur = s.limits[limCat];
  const setLim = (p: Partial<Limits>) => set({ limits: { ...s.limits, [limCat]: { ...cur, limits: { ...cur.limits, ...p } } } });
  const fileRef = useRef(null);
  const exportAll = () => offerFile(`aqualens-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(store, null, 2), toast);
  const importAll = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { try { const d = JSON.parse(String(rd.result)); if (!Array.isArray(d.samples)) throw 0; setStore(st => ({ ...st, samples: d.samples, calibrations: d.calibrations || st.calibrations })); toast(`Imported ${d.samples.length} samples`); } catch { toast('That file isn’t an Aqualens backup', 'warn'); } };
    rd.readAsText(f); e.target.value = '';
  };
  const lastCal = (k: ParamKey) => store.calibrations.filter(c => c.sensor === k).sort((a, b) => b.at - a.at)[0];
  return (
    <div className="page">
      <header className="page-h"><h1>Profile & settings</h1></header>
      <nav className="chip-row anchors">{[['p-user', 'Profile'], ['p-dev', 'Device'], ['p-cal', 'Calibration'], ['p-lim', 'Reference limits'], ['p-disp', 'Display'], ['p-not', 'Notifications'], ['p-data', 'Data']].map(([id, l]) => <a key={id} className="chip btn-chip" href={`#${id}`} onClick={(e: any) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{l}</a>)}</nav>

      <div className="settings">
        <div className="card set" id="p-user"><h3><Icon name="user" size={18} />User profile</h3>
          <div className="f-row"><div className="f"><label className="lbl" htmlFor="s-name">Name</label><input id="s-name" value={s.name} onChange={(e: any) => set({ name: e.target.value })} /></div><div className="f"><label className="lbl" htmlFor="s-org">Organisation / lab</label><input id="s-org" value={s.org} onChange={(e: any) => set({ org: e.target.value })} /></div></div>
          <p className="muted small">Shown on PDF reports.</p></div>

        <div className="card set" id="p-dev"><h3><Icon name="bt" size={18} />Device & Bluetooth</h3>
          <div className="set-r"><span>Connection mode<small>Demo simulates an ESP32 and labels every reading DEMO.</small></span><div className="seg"><button className={mode === 'demo' ? 'on' : ''} onClick={() => setMode('demo')}>Demo</button><button className={mode === 'device' ? 'on' : ''} onClick={() => setMode('device')}>Bluetooth</button></div></div>
          <div className="set-r"><span>Auto-reconnect<small>Retry automatically when the link drops.</small></span><label className="toggle"><input type="checkbox" id="s-auto" checked={s.autoReconnect} onChange={(e: any) => set({ autoReconnect: e.target.checked })} /><span /></label></div>
          <div className="set-r"><span>Device name filter<small>Only show devices whose name starts with this.</small></span><input id="s-filter" className="sm-in" value={s.scanFilter} onChange={(e: any) => set({ scanFilter: e.target.value })} /></div>
          <div className="set-r"><span>Minimum test time<small>Seconds before a result can be marked stable.</small></span><input id="s-min" className="sm-in" type="number" min={5} max={60} value={s.minTestSec} onChange={(e: any) => set({ minTestSec: Math.max(5, Math.min(60, +e.target.value || 12)) })} /></div>
          <div className="set-r"><span>Stability window<small>Readings used to judge stability.</small></span><input id="s-win" className="sm-in" type="number" min={4} max={20} value={s.stabilityWindow} onChange={(e: any) => set({ stabilityWindow: Math.max(4, Math.min(20, +e.target.value || 8)) })} /></div>
          <button className="btn sm" onClick={() => open({ name: 'device' })}>Open device connection <Icon name="right" size={16} /></button></div>

        <div className="card set" id="p-cal"><h3><Icon name="target" size={18} />Sensor calibration</h3>
          <p className="muted small">Guided calibration with certified buffers and standards. Aqualens never invents calibration values; it records what the probe reads.</p>
          {(['ph', 'tds', 'turbidity'] as ParamKey[]).map(k => { const c = lastCal(k); return <div key={k} className="set-r"><span>{PARAM_META[k].label}<small>{c ? `Last: ${fmtDate(c.at)} · ${c.points.length} points${c.mode === 'demo' ? ' · demo' : ''}` : 'Not calibrated'}</small></span><button className="btn sm" onClick={() => open({ name: 'calibrate', sensor: k })}>Calibrate</button></div>; })}</div>

        <div className="card set" id="p-lim"><h3><Icon name="sliders" size={18} />Reference limits</h3>
          <p className="muted small">No single standard applies to every sample. Set the limits for each category and intended use; new tests use these as the default.</p>
          <div className="f"><label className="lbl" htmlFor="s-limcat">Category</label><select id="s-limcat" value={limCat} onChange={(e: any) => setLimCat(e.target.value)}>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="f"><label className="lbl" htmlFor="s-preset">Start from preset</label><select id="s-preset" value={cur.presetId} onChange={(e: any) => { const p = lc.presets.find(x => x.id === e.target.value)!; set({ limits: { ...s.limits, [limCat]: { presetId: p.id, limits: { ...p.limits } } } }); }}>{lc.presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select><p className="muted small">{lc.presets.find(p => p.id === cur.presetId)?.note}</p></div>
          <div className="lim-grid">
            {[['phMin', 'pH minimum', 0.1], ['phMax', 'pH maximum', 0.1], ['tdsMax', `TDS max (${UNIT_TDS})`, 10], ['turbMax', 'Turbidity max (NTU)', 0.5]].map(([key, l, stp]: any) => <div key={key} className="f"><label className="lbl" htmlFor={`lim-${key}`}>{l}</label><input id={`lim-${key}`} type="number" step={stp} value={(cur.limits as any)[key]} onChange={(e: any) => { const v = parseFloat(e.target.value); if (isFinite(v)) setLim({ [key]: v } as any); }} /></div>)}
          </div>
          {cur.limits.phMin >= cur.limits.phMax && <p className="err small"><Icon name="alert" size={14} />pH minimum must be below the maximum.</p>}
          <button className="btn sm ghost" onClick={() => { const p = lc.presets.find(x => x.id === cur.presetId)!; setLim({ ...p.limits }); toast('Limits reset to preset'); }}>Reset to preset values</button></div>

        <div className="card set" id="p-disp"><h3><Icon name="sun" size={18} />Display & units</h3>
          <div className="set-r"><span>Theme</span><div className="seg">{(['system', 'light', 'dark'] as const).map(t => <button key={t} className={s.theme === t ? 'on' : ''} onClick={() => set({ theme: t })}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div></div>
          <div className="set-r"><span>TDS unit<small>mg/L and ppm are numerically equal for water.</small></span><div className="seg">{(['mg/L', 'ppm'] as const).map(t => <button key={t} className={s.tdsUnit === t ? 'on' : ''} onClick={() => set({ tdsUnit: t })}>{t}</button>)}</div></div>
          <div className="set-r"><span>Turbidity unit<small>NTU, from a calibrated nephelometric sensor.</small></span><b>NTU</b></div></div>

        <div className="card set" id="p-not"><h3><Icon name="bell" size={18} />Notifications</h3>
          <p className="muted small">In-app alerts while Aqualens is open.</p>
          {[['notifyStable', 'Readings stable', 'When a live test is ready to analyse'], ['notifyOutside', 'Outside limits', 'When a result exceeds configured limits'], ['notifyCalibration', 'Calibration reminders', 'When a probe has no calibration on record']].map(([k, l, d]: any) => <div key={k} className="set-r"><span>{l}<small>{d}</small></span><label className="toggle"><input type="checkbox" id={`n-${k}`} checked={(s as any)[k]} onChange={(e: any) => set({ [k]: e.target.checked } as any)} /><span /></label></div>)}</div>

        <div className="card set" id="p-data"><h3><Icon name="db" size={18} />Data management</h3>
          <p className="muted small">History is stored in this browser only. {store.samples.length} samples, {store.calibrations.length} calibration records.</p>
          <div className="btn-row wrap">
            <button className="btn sm" onClick={exportAll}><Icon name="download" size={16} />Export backup (JSON)</button>
            <button className="btn sm" onClick={() => fileRef.current?.click()}><Icon name="plus" size={16} />Import backup</button>
            <input ref={fileRef} id="s-import" type="file" accept=".json,application/json" hidden onChange={importAll} />
          </div>
          {confirmClear ? <div className="confirm inline"><p>{confirmClear === 'clear' ? 'Delete all samples and calibration records?' : 'Replace everything with the demo dataset?'}</p><div className="btn-row"><button className="btn sm" onClick={() => setConfirmClear('')}>Cancel</button><button className="btn sm danger" onClick={() => { setStore(st => confirmClear === 'clear' ? { ...st, samples: [], calibrations: [], activity: [] } : { ...st, samples: demoSamples(), activity: demoActivity(), calibrations: [] }); toast(confirmClear === 'clear' ? 'History cleared' : 'Demo data restored'); setConfirmClear(''); }}>{confirmClear === 'clear' ? 'Delete all' : 'Restore demo data'}</button></div></div>
            : <div className="btn-row wrap"><button className="btn sm ghost" onClick={() => setConfirmClear('demo')}><Icon name="refresh" size={16} />Restore demo data</button><button className="btn sm ghost danger-t" onClick={() => setConfirmClear('clear')}><Icon name="trash" size={16} />Clear all data</button></div>}
        </div>
      </div>
      <p className="muted small center">Aqualens prototype · Analysis engine v1.0 · Results are screening indicators, not laboratory certificates.</p>
    </div>
  );
}

// ---------- Shell ----------
const ROUTES = [
  { id: 'home', label: 'Home', icon: 'home' }, { id: 'test', label: 'Test', icon: 'test' }, { id: 'analytics', label: 'Analytics', icon: 'chart' },
  { id: 'history', label: 'History', icon: 'history' }, { id: 'profile', label: 'Profile', icon: 'user' },
];

function App() {
  const [store, setStoreRaw] = useState(loadStore);
  const [route, setRoute] = useState(() => { const h = location.hash.slice(1); return ROUTES.some(r => r.id === h) ? h : 'home'; });
  const [stack, setStack] = useState([] as SubView[]);
  const [toasts, setToasts] = useState([] as { id: number; text: string; tone: string }[]);
  const [mode, setModeRaw] = useState('demo' as Mode);
  const service: DeviceService = mode === 'demo' ? demoService : bleService;
  const [device, setDevice] = useState(service.getStatus());
  const [storageOk, setStorageOk] = useState(true);
  const mainRef = useRef(null);

  const setStore = useCallback((f: (s: Store) => Store) => setStoreRaw((s: Store) => f(s)), []);
  useEffect(() => { setStorageOk(saveStore(store)); }, [store]);
  useEffect(() => { setDevice(service.getStatus()); return service.onStatus(setDevice); }, [service]);
  useEffect(() => {
    const t = store.settings.theme, root = document.documentElement;
    if (t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  }, [store.settings.theme]);
  UNIT_TDS = store.settings.tdsUnit;
  useEffect(() => { const h = () => { const r = location.hash.slice(1); if (ROUTES.some(x => x.id === r)) { setRoute(r); setStack([]); } }; window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);

  const toast = useCallback((text: string, tone = 'ok') => { const id = Date.now() + Math.random(); setToasts((t: any[]) => [...t, { id, text, tone }]); setTimeout(() => setToasts((t: any[]) => t.filter(x => x.id !== id)), 3600); }, []);
  const scrollTop = () => { try { window.scrollTo({ top: 0 }); } catch { } };
  const depth = useRef(0), stackRef = useRef([] as SubView[]), routeRef = useRef('home');
  stackRef.current = stack; routeRef.current = route;
  const pushH = () => { try { history.pushState({ aq: 1 }, ''); depth.current++; } catch { } };
  const go = (r: string) => { if (routeRef.current === 'home' && r !== 'home' && !stackRef.current.length) pushH(); setRoute(r); setStack([]); scrollTop(); };
  // Phone/browser back button: step back inside the app; only leave from Home.
  useEffect(() => {
    const onPop = () => {
      if (depth.current > 0) depth.current--;
      if (stackRef.current.length) { setStack((s: SubView[]) => s.slice(0, -1)); scrollTop(); }
      else if (routeRef.current !== 'home') { setRoute('home'); scrollTop(); }
      else if (depth.current > 0) history.back();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const open = (v: SubView) => {
    setStack((s: SubView[]) => {
      // Finishing a live test replaces it with the result; results replace their own stack entries
      const top = s[s.length - 1];
      if (v.name === 'result' && top && top.name === 'live') return [...s.slice(0, -2), v];
      if (v.name === 'live' && top && top.name === 'setup') return [...s, v];
      return [...s, v];
    }); pushH(); scrollTop();
  };
  const back = () => { if (depth.current > 0) history.back(); else { setStack((s: SubView[]) => s.slice(0, -1)); scrollTop(); } };
  const setMode = async (m: Mode) => { if (m === mode) return; await service.disconnect(); setModeRaw(m); toast(m === 'demo' ? 'Switched to Demo mode' : 'Switched to Bluetooth mode'); };

  const ctx: Ctx = { store, setStore, toast, go, open, back, device, service, mode, setMode };
  const top = stack[stack.length - 1];
  let view: any;
  if (top) {
    switch (top.name) {
      case 'device': view = <DeviceScreen />; break;
      case 'setup': view = <TestSetup initial={top.category} />; break;
      case 'live': view = <LiveTest cfg={top.cfg} />; break;
      case 'result': view = <ResultView key={top.sample.id} sample={top.sample} saved={top.saved} />; break;
      case 'compare': view = <Compare ids={top.ids} />; break;
      case 'ai': view = <AquaAI sampleId={top.sampleId} question={top.question} />; break;
      case 'calibrate': view = <Calibrate sensor={top.sensor} />; break;
      case 'report': view = <ReportView sample={top.sample} />; break;
    }
  } else {
    view = route === 'home' ? <Home /> : route === 'test' ? <TestHub /> : route === 'analytics' ? <Analytics /> : route === 'history' ? <HistoryScreen /> : <Profile />;
  }
  const viewKey = top ? `${stack.length}-${top.name}` : route;
  const connected = device.state === 'connected';
  return (
    <AppCtx.Provider value={ctx}>
      <div className="shell">
        <aside className="sidebar">
          <div className="brand"><span className="logo"><Icon name="drop" size={20} /></span><div><b>Aqua<em>lens</em></b><span>Water quality analyzer</span></div></div>
          <nav>{ROUTES.map(r => <button key={r.id} className={`nav-i${route === r.id && !top ? ' on' : ''}`} onClick={() => go(r.id)}><Icon name={r.icon} />{r.label}</button>)}</nav>
          <button className="nav-i ai-btn" onClick={() => open({ name: 'ai' })}><Icon name="spark" />Aqua AI</button>
          <div className="side-dev" onClick={() => open({ name: 'device' })} role="button" tabIndex={0} onKeyDown={(e: any) => e.key === 'Enter' && open({ name: 'device' })}>
            <span className={`dot ${connected ? 'on' : ''}`} /><div><b>{connected ? 'Connected' : 'No device'}</b><span>{mode === 'demo' ? 'Demo mode' : 'Bluetooth mode'}</span></div>{connected && <Battery pct={device.battery} />}
          </div>
        </aside>
        <main className="main" ref={mainRef}>
          <div className="topbar">
            <div className="brand sm"><span className="logo"><Icon name="drop" size={16} /></span><b>Aqua<em>lens</em></b></div>
            <div className="tb-r">
              {mode === 'demo' && <span className="demo-tag">DEMO MODE</span>}
              <button className="icon-btn" aria-label="Open Aqua AI" onClick={() => open({ name: 'ai' })}><Icon name="spark" /></button>
              <button className="icon-btn" aria-label="Toggle theme" onClick={() => { const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches); setStore(s => ({ ...s, settings: { ...s.settings, theme: dark ? 'light' : 'dark' } })); }}><Icon name="moon" /></button>
            </div>
          </div>
          {!storageOk && <div className="banner warn slim"><Icon name="alert" size={16} />This browser isn't keeping data, so history will reset when the page reloads.</div>}
          <div className="view" key={viewKey}>{view}</div>
        </main>
        <nav className="bottom-nav">{ROUTES.map(r => <button key={r.id} className={route === r.id && !top ? 'on' : ''} onClick={() => go(r.id)} aria-label={r.label}><Icon name={r.icon} size={22} /><span>{r.label}</span></button>)}</nav>
        <div className="toasts" role="status">{toasts.map((t: any) => <div key={t.id} className={`toast t-${t.tone}`}><Icon name={t.tone === 'ok' ? 'check' : 'alert'} size={16} />{t.text}</div>)}</div>
      </div>
    </AppCtx.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
