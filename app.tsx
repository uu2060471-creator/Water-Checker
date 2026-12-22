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
        <div className="stat"><span className="stat-l">Within limits</span><b className="c-ok">{recent.length ? Math.round(within / recent.length * 100) : 0}%</b><span className="muted small">{within} of {
