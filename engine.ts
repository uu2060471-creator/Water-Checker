/* =====================================================================
   Water Checker — domain layer (no UI)
   Types · sample categories · analysis engine · device service ·
   storage · demo data · rule-based assistant · PDF report
   ===================================================================== */

// ---------- Types ----------
type CategoryId = 'drinking' | 'wastewater' | 'lake' | 'river' | 'borewell' | 'rain' | 'industrial';
type ParamKey = 'ph' | 'tds' | 'turbidity';
type Status = 'within' | 'caution' | 'outside' | 'assess' | 'calibration' | 'unavailable';
type Mode = 'demo' | 'device';
type Stage = 'influent' | 'effluent' | 'none';

interface Limits { phMin: number; phMax: number; tdsMax: number; turbMax: number; }
interface LimitPreset { id: string; label: string; note: string; limits: Limits; }

interface Category {
  id: CategoryId; name: string; short: string; description: string;
  accent: string; icon: string; presets: LimitPreset[];
  focus: string[]; // what this mode emphasises
}

interface Readings { ph: number | null; tds: number | null; turbidity: number | null; }

interface Sample {
  id: string; name: string; category: CategoryId; createdAt: number;
  readings: Readings; limits: Limits; presetLabel: string;
  mode: Mode; location?: string; stage?: Stage; pairId?: string; notes?: string;
  stable: boolean; durationSec: number; deviceName?: string; detected?: string;
}

interface ParamResult {
  key: ParamKey; label: string; unit: string; value: number | null;
  status: Status; headline: string; detail: string; rangeText: string;
}

interface Assessment {
  overall: Status; title: string; summary: string; potabilityNote?: string;
  params: ParamResult[]; recommendations: string[]; categoryNotes: string[];
}

// ---------- Sample categories & configurable references ----------
const CATEGORIES: Category[] = [
  {
    id: 'drinking', name: 'Pure / Drinking Water', short: 'Drinking', accent: '#1E88E5', icon: 'glass',
    description: 'Tap, filtered or packaged water checked against drinking-water reference values.',
    focus: ['Reference comparison', 'Parameter assessment', 'Further testing plan'],
    presets: [
      { id: 'bis-acc', label: 'BIS IS 10500 — acceptable limit', note: 'Indian drinking-water standard, acceptable limits for these three parameters. Verify against the current edition.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 500, turbMax: 1 } },
      { id: 'bis-perm', label: 'BIS IS 10500 — permissible (no alternate source)', note: 'Relaxed values that apply only when no alternate source is available.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 2000, turbMax: 5 } },
      { id: 'who', label: 'WHO guidance (operational / aesthetic)', note: 'WHO gives no health-based guideline for pH or TDS; these are operational and taste-related values.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 600, turbMax: 1 } },
    ],
  },
  {
    id: 'wastewater', name: 'Wastewater', short: 'Wastewater', accent: '#8D6E63', icon: 'factory',
    description: 'Influent and treated effluent screening, treatment evaluation and reuse suitability.',
    focus: ['Pollution indicators', 'Treatment evaluation', 'Reuse screening', 'Before / after'],
    presets: [
      { id: 'ww-reuse', label: 'Non-potable reuse screening (example)', note: 'Example screening values for treated water reuse such as flushing or landscaping. Not a regulatory standard; use your permit or local reuse rules.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 2100, turbMax: 2 } },
      { id: 'ww-disch', label: 'Discharge screening (example)', note: 'Example screening values for effluent discharge. Actual consent limits depend on your permit and receiving body.', limits: { phMin: 5.5, phMax: 9.0, tdsMax: 2100, turbMax: 50 } },
    ],
  },
  {
    id: 'lake', name: 'Lake Water', short: 'Lake', accent: '#00897B', icon: 'lake',
    description: 'Site-based lake monitoring with location tagging, warnings and long-term trends.',
    focus: ['Lake quality', 'Pollution warnings', 'Site history', 'Trends'],
    presets: [
      { id: 'lake-bath', label: 'Recreational / bathing screening (example)', note: 'Example screening values for lakes used for outdoor bathing. Adapt to the designated use of your water body.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 500, turbMax: 25 } },
      { id: 'lake-eco', label: 'General ecological screening (example)', note: 'Broad example values for freshwater lakes. Natural baselines vary widely by geology and season.', limits: { phMin: 6.0, phMax: 9.0, tdsMax: 1000, turbMax: 50 } },
    ],
  },
  {
    id: 'river', name: 'River Water', short: 'River', accent: '#039BE5', icon: 'river',
    description: 'Flowing surface water: upstream / downstream comparisons and monsoon swings.',
    focus: ['Site comparison', 'Seasonal change'],
    presets: [
      { id: 'river-gen', label: 'Surface water screening (example)', note: 'Example values. Turbidity in rivers rises sharply after rain, so record the weather.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 500, turbMax: 50 } },
    ],
  },
  {
    id: 'borewell', name: 'Borewell Water', short: 'Borewell', accent: '#5E35B1', icon: 'well',
    description: 'Groundwater sources. Mineral content is often high, so drinking-water references are used by default.',
    focus: ['Drinking references', 'Groundwater-specific tests'],
    presets: [
      { id: 'bw-bis', label: 'BIS IS 10500 — acceptable limit', note: 'Drinking-water acceptable limits. Groundwater may need fluoride, arsenic, nitrate and iron tests.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 500, turbMax: 1 } },
      { id: 'bw-perm', label: 'BIS IS 10500 — permissible (no alternate source)', note: 'Relaxed values that apply only when no alternate source is available.', limits: { phMin: 6.5, phMax: 8.5, tdsMax: 2000, turbMax: 5 } },
    ],
  },
  {
    id: 'rain', name: 'Rainwater', short: 'Rainwater', accent: '#26A69A', icon: 'rain',
    description: 'Harvested rainwater in tanks or sumps. Rain is naturally slightly acidic and low in dissolved solids.',
    focus: ['Harvesting system check', 'Storage quality'],
    presets: [
      { id: 'rain-store', label: 'Harvested storage screening (example)', note: 'Unpolluted rain is around pH 5.6, so a lower pH bound is used. Example values only.', limits: { phMin: 5.0, phMax: 8.5, tdsMax: 150, turbMax: 5 } },
    ],
  },
  {
    id: 'industrial', name: 'Industrial Water', short: 'Industrial', accent: '#F4511E', icon: 'gear',
    description: 'Process, boiler-feed or cooling water. Limits depend entirely on the process, so set them for your use.',
    focus: ['Process limits', 'Configurable per use'],
    presets: [
      { id: 'ind-proc', label: 'General process water (example)', note: 'Placeholder values. Replace with your process or equipment manufacturer specification.', limits: { phMin: 6.5, phMax: 9.0, tdsMax: 1000, turbMax: 10 } },
    ],
  },
];

const catById = (id: CategoryId): Category => CATEGORIES.find(c => c.id === id) || CATEGORIES[0];

const PARAM_META: Record<ParamKey, { label: string; unit: string; scaleMax: number; decimals: number }> = {
  ph: { label: 'pH', unit: '', scaleMax: 14, decimals: 2 },
  tds: { label: 'TDS', unit: 'mg/L', scaleMax: 3000, decimals: 0 },
  turbidity: { label: 'Turbidity', unit: 'NTU', scaleMax: 100, decimals: 1 },
};

function fmt(key: ParamKey, v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return v.toFixed(PARAM_META[key].decimals);
}

// ---------- Analysis engine ----------
function validReading(key: ParamKey, v: number | null): 'ok' | 'missing' | 'invalid' {
  if (v === null || v === undefined || Number.isNaN(v)) return 'missing';
  if (key === 'ph' && (v < 0 || v > 14)) return 'invalid';
  if (key === 'tds' && (v < 0 || v > 20000)) return 'invalid';
  if (key === 'turbidity' && (v < 0 || v > 4000)) return 'invalid';
  return 'ok';
}

function assessPh(v: number | null, l: Limits): ParamResult {
  const base = { key: 'ph' as ParamKey, label: 'pH', unit: '', value: v, rangeText: `${l.phMin.toFixed(1)} – ${l.phMax.toFixed(1)}` };
  const vr = validReading('ph', v);
  if (vr === 'missing') return { ...base, status: 'unavailable', headline: 'No reading', detail: 'The pH sensor did not report a value.' };
  if (vr === 'invalid') return { ...base, status: 'calibration', headline: 'Sensor calibration required', detail: 'The value is outside the physical 0–14 pH scale, which points to a sensor or calibration fault.' };
  const x = v as number;
  if (x < l.phMin) return { ...base, status: 'outside', headline: 'Acidic relative to range', detail: `pH ${x.toFixed(2)} is below the configured minimum of ${l.phMin}. The sample is more acidic than the selected reference allows.` };
  if (x > l.phMax) return { ...base, status: 'outside', headline: 'Alkaline relative to range', detail: `pH ${x.toFixed(2)} is above the configured maximum of ${l.phMax}. The sample is more alkaline than the selected reference allows.` };
  if (x - l.phMin < 0.2 || l.phMax - x < 0.2) return { ...base, status: 'caution', headline: 'Near the range edge', detail: `pH ${x.toFixed(2)} is within range but within 0.2 units of a limit. Re-test to confirm, as probe drift alone can move readings this much.` };
  return { ...base, status: 'within', headline: 'Within reference range', detail: `pH ${x.toFixed(2)} is inside the configured ${l.phMin}–${l.phMax} range.` };
}

function assessTds(v: number | null, l: Limits, cat: CategoryId): ParamResult {
  const base = { key: 'tds' as ParamKey, label: 'TDS', unit: 'mg/L', value: v, rangeText: `≤ ${l.tdsMax} mg/L` };
  const vr = validReading('tds', v);
  if (vr === 'missing') return { ...base, status: 'unavailable', headline: 'No reading', detail: 'The TDS sensor did not report a value.' };
  if (vr === 'invalid') return { ...base, status: 'calibration', headline: 'Sensor calibration required', detail: 'The value is outside the sensor’s plausible range. Check the probe and calibrate.' };
  const x = v as number;
  if (x > l.tdsMax) return { ...base, status: 'outside', headline: 'Elevated', detail: `TDS of ${Math.round(x)} mg/L exceeds the configured limit of ${l.tdsMax} mg/L. TDS is a total of all dissolved substances; it does not say which ones are present.` };
  if (x > l.tdsMax * 0.9) return { ...base, status: 'caution', headline: 'Approaching limit', detail: `TDS of ${Math.round(x)} mg/L is within 10% of the ${l.tdsMax} mg/L limit.` };
  if ((cat === 'drinking' || cat === 'borewell') && x < 50) return { ...base, status: 'assess', headline: 'Requires additional assessment', detail: `TDS of ${Math.round(x)} mg/L is very low, typical of RO-treated or distilled water. Confirm the probe is reading correctly and consider whether the water is remineralised for its intended use.` };
  return { ...base, status: 'within', headline: 'Within configured limits', detail: `TDS of ${Math.round(x)} mg/L is below the configured ${l.tdsMax} mg/L limit.` };
}

function assessTurb(v: number | null, l: Limits): ParamResult {
  const base = { key: 'turbidity' as ParamKey, label: 'Turbidity', unit: 'NTU', value: v, rangeText: `≤ ${l.turbMax} NTU` };
  const vr = validReading('turbidity', v);
  if (vr === 'missing') return { ...base, status: 'unavailable', headline: 'No reading', detail: 'The turbidity sensor did not report a value.' };
  if (vr === 'invalid') return { ...base, status: 'calibration', headline: 'Sensor calibration required', detail: 'Negative or implausible turbidity indicates a calibration or optical-window problem.' };
  const x = v as number;
  if (x > l.turbMax) return { ...base, status: 'outside', headline: 'Elevated', detail: `Turbidity of ${x.toFixed(1)} NTU exceeds the configured ${l.turbMax} NTU limit. The water is cloudier than the reference allows.` };
  if (x > l.turbMax * 0.8) return { ...base, status: 'caution', headline: 'Approaching limit', detail: `Turbidity of ${x.toFixed(1)} NTU is within 20% of the ${l.turbMax} NTU limit.` };
  return { ...base, status: 'within', headline: 'Within configured limits', detail: `Turbidity of ${x.toFixed(1)} NTU is below the configured ${l.turbMax} NTU limit.` };
}

function analyze(s: Pick<Sample, 'readings' | 'limits' | 'category' | 'stable' | 'stage'>): Assessment {
  const l = s.limits;
  const params = [assessPh(s.readings.ph, l), assessTds(s.readings.tds, l, s.category), assessTurb(s.readings.turbidity, l)];
  const has = (st: Status) => params.some(p => p.status === st);
  let overall: Status = 'within';
  if (has('outside')) overall = 'outside';
  else if (has('calibration')) overall = 'calibration';
  else if (has('unavailable')) overall = 'unavailable';
  else if (has('caution') || has('assess') || !s.stable) overall = 'caution';

  const drinkingLike = s.category === 'drinking' || s.category === 'borewell';
  const outN = params.filter(p => p.status === 'outside').length;
  const titles: Record<Status, string> = {
    within: 'Within selected reference limits',
    caution: 'Review recommended',
    outside: outN > 1 ? `${outN} parameters outside configured limits` : '1 parameter outside configured limits',
    assess: 'Requires additional assessment',
    calibration: 'Sensor calibration required',
    unavailable: 'Incomplete measurement',
  };
  let summary = '';
  if (overall === 'within') summary = 'All three measured parameters are within the reference limits selected for this sample.';
  else if (overall === 'caution') summary = s.stable ? 'Measured parameters are within limits, but at least one is close to a limit or needs a closer look.' : 'Readings did not fully stabilise before the test ended, so treat these values as indicative and re-test.';
  else if (overall === 'outside') summary = 'One or more measured parameters fall outside the reference limits selected for this sample.';
  else if (overall === 'calibration') summary = 'At least one sensor reported an implausible value. Calibrate before relying on these results.';
  else summary = 'At least one parameter has no reading, so the assessment is incomplete.';

  let potabilityNote: string | undefined;
  if (drinkingLike) {
    potabilityNote = overall === 'within'
      ? 'Measured parameters are within the selected reference limits. Potability has not been established.'
      : 'Potability has not been established. pH, TDS and turbidity cannot confirm that water is safe to drink.';
  }

  return { overall, title: titles[overall], summary, potabilityNote, params, recommendations: recommend(s, params), categoryNotes: categoryNotes(s.category, s.stage) };
}

function recommend(s: Pick<Sample, 'category' | 'stable' | 'stage'>, params: ParamResult[]): string[] {
  const r: string[] = [];
  const st = (k: ParamKey) => params.find(p => p.key === k)!;
  const ph = st('ph'), tds = st('tds'), tb = st('turbidity');
  if (!s.stable) r.push('Re-run the test and let readings settle; unstable readings are indicative only.');
  if (params.some(p => p.status === 'calibration')) r.push('Calibrate the flagged sensor with certified standards, then re-test the same sample.');
  if (ph.status === 'outside' && (ph.value as number) < 7) r.push('Confirm the low pH with a freshly calibrated probe or a laboratory measurement. Possible sources include dissolved CO₂, acidic soils, corrosion or industrial inputs; only further testing can tell which.');
  if (ph.status === 'outside' && (ph.value as number) >= 7) r.push('Confirm the high pH with a laboratory measurement and consider alkalinity and hardness tests to understand the cause.');
  if (tds.status === 'outside' || tds.status === 'caution') r.push('Run ion-specific tests (e.g. hardness, chloride, sulfate, nitrate, fluoride) to find out what makes up the TDS. TDS alone cannot identify minerals or contaminants.');
  if (tb.status === 'outside' || tb.status === 'caution') r.push('Investigate the cause of turbidity (sediment, runoff, biological growth or pipe disturbance). Turbid water can shield microorganisms, so pair this with microbiological testing.');

  switch (s.category) {
    case 'drinking':
    case 'borewell':
      r.push('Arrange microbiological testing (total coliforms and E. coli) at an accredited (e.g. NABL) laboratory before treating this water as potable.');
      r.push(s.category === 'borewell'
        ? 'Test for groundwater-specific contaminants such as fluoride, arsenic, nitrate and iron.'
        : 'Consider a chemical panel for heavy metals (lead, arsenic) and, where relevant, pesticides and nitrate.');
      if (params.some(p => p.status === 'outside')) r.push('If treatment is needed, choose a validated, certified system sized from a full laboratory analysis rather than from these three readings.');
      break;
    case 'wastewater':
      r.push('For pollution and reuse assessment, add BOD, COD, total suspended solids, oil & grease, nutrients (N, P) and faecal indicator bacteria.');
      r.push(s.stage === 'influent' ? 'Test the treated effluent from the same batch to measure treatment performance.' : 'Compare against the matching influent sample to check removal efficiency.');
      r.push('Reuse decisions should follow your local reuse regulations and permit conditions, not these screening values alone.');
      break;
    case 'lake':
    case 'river':
      r.push('Add dissolved oxygen, nutrients (nitrate, phosphate), chlorophyll-a and faecal coliforms for an ecological picture.');
      r.push('Re-sample at the same site, depth and time of day to build a comparable trend; note recent rainfall.');
      break;
    case 'rain':
      r.push('Inspect the catchment, first-flush diverter and tank for debris or algae if turbidity is high.');
      r.push('If the water is intended for drinking, it still needs microbiological testing and appropriate treatment.');
      break;
    case 'industrial':
      r.push('Compare against the equipment manufacturer’s or process specification; generic limits rarely fit industrial use.');
      r.push('Consider conductivity, hardness, silica or chloride tests depending on the process (e.g. boiler or cooling duty).');
      break;
  }
  return Array.from(new Set(r));
}

function categoryNotes(cat: CategoryId, stage?: Stage): string[] {
  switch (cat) {
    case 'drinking': return ['Drinking-water safety depends on microbiological quality and many chemicals that these sensors do not measure.'];
    case 'borewell': return ['Groundwater can look clear and still carry dissolved contaminants such as fluoride or arsenic that pH, TDS and turbidity do not reveal.'];
    case 'wastewater': return [`Stage: ${stage === 'influent' ? 'before treatment (influent)' : stage === 'effluent' ? 'after treatment (effluent)' : 'not specified'}. pH, TDS and turbidity are screening indicators only; organic load (BOD/COD) and pathogens decide reuse suitability.`];
    case 'lake': return ['Lake readings change with depth, season, time of day and algal activity. Compare like with like.'];
    case 'river': return ['River turbidity is highly flow-dependent; a single reading reflects conditions at that moment.'];
    case 'rain': return ['Low TDS and slightly acidic pH are normal for rainwater and are not, on their own, a sign of contamination.'];
    case 'industrial': return ['These limits are placeholders. Set them from your process specification in Profile → Reference limits.'];
  }
}

const STATUS_META: Record<Status, { label: string; tone: 'ok' | 'warn' | 'bad' | 'na' }> = {
  within: { label: 'Within limits', tone: 'ok' },
  caution: { label: 'Caution', tone: 'warn' },
  assess: { label: 'Needs assessment', tone: 'warn' },
  outside: { label: 'Outside limits', tone: 'bad' },
  calibration: { label: 'Calibration required', tone: 'na' },
  unavailable: { label: 'Unavailable', tone: 'na' },
};

// ---------- Device service (modular; ESP32 BLE-ready) ----------
interface DeviceInfo { id: string; name: string; rssi: number; simulated: boolean; firmware?: string; failsToConnect?: boolean; }
type ConnState = 'idle' | 'scanning' | 'connecting' | 'connected' | 'reconnecting' | 'error';
interface DeviceStatus { state: ConnState; device?: DeviceInfo; battery: number | null; rssi: number | null; sensors: Record<ParamKey, 'ok' | 'warming' | 'fault' | 'off'>; error?: string; mode: Mode; }
type ReadingListener = (r: Readings) => void;
type StatusListener = (s: DeviceStatus) => void;

interface DeviceService {
  readonly kind: Mode;
  scan(): Promise<DeviceInfo[]>;
  connect(d: DeviceInfo): Promise<void>;
  disconnect(): Promise<void>;
  startStream(target: Readings): void;
  stopStream(): void;
  onReading(cb: ReadingListener): () => void;
  onStatus(cb: StatusListener): () => void;
  getStatus(): DeviceStatus;
}

const emptySensors = (): DeviceStatus['sensors'] => ({ ph: 'off', tds: 'off', turbidity: 'off' });

class Emitter<T> { private ls = new Set<(v: T) => void>(); on(cb: (v: T) => void) { this.ls.add(cb); return () => { this.ls.delete(cb); }; } emit(v: T) { this.ls.forEach(l => l(v)); } }

/** Simulated ESP32. Every value it produces is DEMO data. */
class DemoDeviceService implements DeviceService {
  readonly kind: Mode = 'demo';
  private status: DeviceStatus = { state: 'idle', battery: null, rssi: null, sensors: emptySensors(), mode: 'demo' };
  private rEm = new Emitter<Readings>(); private sEm = new Emitter<DeviceStatus>();
  private timer: any = null; private hb: any = null; private t0 = 0; private cur: Readings = { ph: 7, tds: 0, turbidity: 0 }; private target: Readings = { ph: 7, tds: 0, turbidity: 0 };
  autoReconnect = true;

  private set(p: Partial<DeviceStatus>) { this.status = { ...this.status, ...p }; this.sEm.emit(this.status); }
  getStatus() { return this.status; }
  onReading(cb: ReadingListener) { return this.rEm.on(cb); }
  onStatus(cb: StatusListener) { return this.sEm.on(cb); }

  async scan(): Promise<DeviceInfo[]> {
    this.set({ state: 'scanning', error: undefined });
    await wait(1800);
    this.set({ state: this.status.device ? 'connected' : 'idle' });
    return [
      { id: 'demo-01', name: 'AquaCheck-ESP32 · DEMO-01', rssi: -52, simulated: true, firmware: 'demo-fw 1.4.2' },
      { id: 'demo-02', name: 'AquaCheck-ESP32 · DEMO-02', rssi: -71, simulated: true, firmware: 'demo-fw 1.3.0' },
      { id: 'demo-03', name: 'AquaCheck-ESP32 · DEMO-03 (out of range)', rssi: -94, simulated: true, firmware: 'demo-fw 1.3.0', failsToConnect: true },
    ];
  }

  async connect(d: DeviceInfo) {
    this.set({ state: 'connecting', device: d, error: undefined });
    await wait(1600);
    if (d.failsToConnect) {
      this.set({ state: 'error', device: undefined, error: `Couldn't connect to ${d.name}. The signal is too weak (${d.rssi} dBm). Move closer to the device and try again.` });
      throw new Error('weak-signal');
    }
    this.set({ state: 'connected', device: d, battery: 86, rssi: d.rssi, sensors: { ph: 'warming', tds: 'warming', turbidity: 'warming' } });
    setTimeout(() => { if (this.status.state === 'connected') this.set({ sensors: { ph: 'ok', tds: 'ok', turbidity: 'ok' } }); }, 1500);
    clearInterval(this.hb);
    this.hb = setInterval(() => {
      if (this.status.state !== 'connected' || !this.status.device) return;
      const base = this.status.device.rssi;
      this.set({ rssi: Math.round(base + (Math.random() * 8 - 4)), battery: Math.max(5, (this.status.battery || 80) - (Math.random() < 0.05 ? 1 : 0)) });
    }, 2500);
  }

  async disconnect() {
    this.stopStream(); clearInterval(this.hb);
    this.set({ state: 'idle', device: undefined, battery: null, rssi: null, sensors: emptySensors(), error: undefined });
  }

  /** Demo helper: simulate the link dropping, then reconnect if enabled. */
  async simulateDrop() {
    const d = this.status.device; if (!d) return;
    const streaming = !!this.timer; this.stopStream();
    this.set({ state: 'reconnecting', error: 'Connection lost. Trying to reconnect…' });
    if (!this.autoReconnect) { await wait(800); this.set({ state: 'error', device: undefined, sensors: emptySensors(), battery: null, rssi: null, error: 'Connection lost. Auto-reconnect is off — reconnect from the device list.' }); return; }
    await wait(2200);
    this.set({ state: 'connected', error: undefined });
    if (streaming) this.startStream(this.target);
  }

  startStream(target: Readings) {
    this.stopStream(); this.target = target; this.t0 = Date.now();
    this.cur = { ph: 7 + (Math.random() - 0.5), tds: (target.tds || 0) * 0.35, turbidity: (target.turbidity || 0) * 1.8 + 2 };
    this.timer = setInterval(() => {
      const t = (Date.now() - this.t0) / 1000;
      const k = Math.min(0.35, 0.08 + t * 0.012); // probe settling
      const noise = Math.max(0.12, 1.2 - t * 0.09);
      const step = (c: number, g: number, n: number) => c + (g - c) * k + (Math.random() - 0.5) * n;
      this.cur = {
        ph: step(this.cur.ph as number, this.target.ph as number, 0.08 * noise),
        tds: Math.max(0, step(this.cur.tds as number, this.target.tds as number, Math.max(4, (this.target.tds as number) * 0.02) * noise)),
        turbidity: Math.max(0, step(this.cur.turbidity as number, this.target.turbidity as number, Math.max(0.15, (this.target.turbidity as number) * 0.05) * noise)),
      };
      this.rEm.emit({ ...this.cur });
    }, 400);
  }
  stopStream() { clearInterval(this.timer); this.timer = null; }
}

/** Web Bluetooth adapter for the Water Checker ESP32 firmware.
 *  Expected GATT layout (set in firmware): service AQUA_SERVICE, one notify
 *  characteristic AQUA_READINGS sending UTF-8 "ph,tds,ntu" and an optional
 *  standard Battery Service. Untested against hardware in this prototype. */
const AQUA_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const AQUA_READINGS = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
class BleDeviceService implements DeviceService {
  readonly kind: Mode = 'device';
  private status: DeviceStatus = { state: 'idle', battery: null, rssi: null, sensors: emptySensors(), mode: 'device' };
  private rEm = new Emitter<Readings>(); private sEm = new Emitter<DeviceStatus>();
  private gatt: any = null; private ch: any = null; private dev: any = null; private streaming = false;
  static available(): boolean { return typeof navigator !== 'undefined' && !!(navigator as any).bluetooth; }
  private set(p: Partial<DeviceStatus>) { this.status = { ...this.status, ...p }; this.sEm.emit(this.status); }
  getStatus() { return this.status; }
  onReading(cb: ReadingListener) { return this.rEm.on(cb); }
  onStatus(cb: StatusListener) { return this.sEm.on(cb); }
  async scan(): Promise<DeviceInfo[]> {
    if (!BleDeviceService.available()) { this.set({ state: 'error', error: 'Bluetooth is not available in this view. Browsers block Web Bluetooth inside embedded pages; use Demo mode here.' }); throw new Error('no-ble'); }
    this.set({ state: 'scanning', error: undefined });
    try {
      this.dev = await (navigator as any).bluetooth.requestDevice({ filters: [{ namePrefix: 'AquaCheck' }], optionalServices: [AQUA_SERVICE, 'battery_service'] });
      this.set({ state: 'idle' });
      return [{ id: this.dev.id, name: this.dev.name || 'Water Checker device', rssi: -60, simulated: false }];
    } catch (e: any) { this.set({ state: 'error', error: e?.message || 'Bluetooth scan was cancelled or blocked.' }); throw e; }
  }
  async connect(d: DeviceInfo) {
    this.set({ state: 'connecting', device: d });
    try {
      this.gatt = await this.dev.gatt.connect();
      const svc = await this.gatt.getPrimaryService(AQUA_SERVICE);
      this.ch = await svc.getCharacteristic(AQUA_READINGS);
      this.ch.addEventListener('characteristicvaluechanged', (ev: any) => {
        if (!this.streaming) return;
        const [ph, tds, ntu] = new TextDecoder().decode(ev.target.value).split(',').map(Number);
        this.rEm.emit({ ph: isFinite(ph) ? ph : null, tds: isFinite(tds) ? tds : null, turbidity: isFinite(ntu) ? ntu : null });
      });
      await this.ch.startNotifications();
      let battery: number | null = null;
      try { const b = await this.gatt.getPrimaryService('battery_service'); const v = await (await b.getCharacteristic('battery_level')).readValue(); battery = v.getUint8(0); } catch { /* optional */ }
      this.dev.addEventListener('gattserverdisconnected', () => this.set({ state: 'error', error: 'Device disconnected.', sensors: emptySensors() }));
      this.set({ state: 'connected', battery, sensors: { ph: 'ok', tds: 'ok', turbidity: 'ok' } });
    } catch (e: any) { this.set({ state: 'error', error: e?.message || 'Connection failed.' }); throw e; }
  }
  async disconnect() { try { this.gatt?.disconnect(); } catch { } this.set({ state: 'idle', device: undefined, sensors: emptySensors(), battery: null }); }
  startStream(_t: Readings) { this.streaming = true; }
  stopStream() { this.streaming = false; }
}


/** Android (Capacitor) Bluetooth LE adapter. Uses @capacitor-community/bluetooth-le, exposed
 *  as window.BleClient by native/ble-bridge.js. Same GATT layout as the web adapter.
 *  Not tested against real hardware in this prototype. */
function isNativeApp(): boolean { try { return !!(window as any).Capacitor?.isNativePlatform?.(); } catch { return false; } }
class NativeBleDeviceService implements DeviceService {
  readonly kind: Mode = 'device';
  private status: DeviceStatus = { state: 'idle', battery: null, rssi: null, sensors: emptySensors(), mode: 'device' };
  private rEm = new Emitter<Readings>(); private sEm = new Emitter<DeviceStatus>();
  private id = ''; private streaming = false;
  static available(): boolean { return isNativeApp() && !!(window as any).BleClient; }
  private set(p: Partial<DeviceStatus>) { this.status = { ...this.status, ...p }; this.sEm.emit(this.status); }
  getStatus() { return this.status; }
  onReading(cb: ReadingListener) { return this.rEm.on(cb); }
  onStatus(cb: StatusListener) { return this.sEm.on(cb); }
  async scan(): Promise<DeviceInfo[]> {
    const B = (window as any).BleClient; this.set({ state: 'scanning', error: undefined });
    try {
      await B.initialize();
      const d = await B.requestDevice({ namePrefix: 'AquaCheck', optionalServices: [AQUA_SERVICE, '0000180f-0000-1000-8000-00805f9b34fb'] });
      this.set({ state: 'idle' });
      return [{ id: d.deviceId, name: d.name || 'Water Checker device', rssi: -60, simulated: false }];
    } catch (e: any) { this.set({ state: 'error', error: 'No device selected or Bluetooth permission was refused. Turn Bluetooth on, allow the permission, and make sure the probe is powered.' }); throw e; }
  }
  async connect(d: DeviceInfo) {
    const B = (window as any).BleClient; this.set({ state: 'connecting', device: d, error: undefined });
    try {
      this.id = d.id;
      await B.connect(d.id, () => { this.streaming = false; this.set({ state: 'error', error: 'Device disconnected.', sensors: emptySensors(), battery: null }); });
      await B.startNotifications(d.id, AQUA_SERVICE, AQUA_READINGS, (v: DataView) => {
        if (!this.streaming) return;
        const [ph, tds, ntu] = new TextDecoder().decode(v).split(',').map(Number);
        this.rEm.emit({ ph: isFinite(ph) ? ph : null, tds: isFinite(tds) ? tds : null, turbidity: isFinite(ntu) ? ntu : null });
      });
      let battery: number | null = null;
      try { const v = await B.read(d.id, '0000180f-0000-1000-8000-00805f9b34fb', '00002a19-0000-1000-8000-00805f9b34fb'); battery = v.getUint8(0); } catch { /* optional */ }
      this.set({ state: 'connected', battery, sensors: { ph: 'ok', tds: 'ok', turbidity: 'ok' } });
    } catch (e: any) { this.set({ state: 'error', device: undefined, error: 'Could not connect: ' + (e?.message || 'unknown error') }); throw e; }
  }
  async disconnect() { try { if (this.id) await (window as any).BleClient.disconnect(this.id); } catch { } this.streaming = false; this.set({ state: 'idle', device: undefined, sensors: emptySensors(), battery: null }); }
  startStream(_t: Readings) { this.streaming = true; }
  stopStream() { this.streaming = false; }
}
function bleAvailable(): boolean { return NativeBleDeviceService.available() || BleDeviceService.available(); }

// ---------- Utilities ----------
function wait(ms: number) { return new Promise<void>(r => setTimeout(r, ms)); }
function uid(prefix = 'AQ'): string {
  const d = new Date(); const p = (n: number) => String(n).padStart(2, '0');
  return `${prefix}-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}
function fmtDate(ts: number, withTime = true) {
  return new Date(ts).toLocaleString(undefined, withTime ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
function relTime(ts: number) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`; const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`;
}
function stdev(a: number[]) { if (a.length < 2) return Infinity; const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); }

// ---------- Storage (local only) ----------
const LS_KEY = 'aquacheck.v1';
interface CalibrationRecord { sensor: ParamKey; at: number; mode: Mode; points: { reference: number; raw: number }[]; slope: number; offset: number; }
interface ActivityItem { at: number; kind: 'test' | 'device' | 'calibration' | 'settings'; text: string; }
interface Settings {
  name: string; org: string; theme: 'system' | 'light' | 'dark'; tdsUnit: 'mg/L' | 'ppm';
  autoReconnect: boolean; minTestSec: number; stabilityWindow: number; scanFilter: string;
  notifyStable: boolean; notifyOutside: boolean; notifyCalibration: boolean; autoStart: boolean;
  limits: Record<CategoryId, { presetId: string; limits: Limits }>;
}
interface Store { samples: Sample[]; settings: Settings; calibrations: CalibrationRecord[]; activity: ActivityItem[]; }

function defaultSettings(): Settings {
  const limits = {} as Settings['limits'];
  CATEGORIES.forEach(c => { limits[c.id] = { presetId: c.presets[0].id, limits: { ...c.presets[0].limits } }; });
  return { name: 'Ananya', org: 'Field Lab', theme: 'system', tdsUnit: 'mg/L', autoReconnect: true, minTestSec: 12, stabilityWindow: 8, scanFilter: 'AquaCheck', notifyStable: true, notifyOutside: true, notifyCalibration: true, autoStart: true, limits };
}

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) { const s = JSON.parse(raw) as Store; s.settings = { ...defaultSettings(), ...s.settings, limits: { ...defaultSettings().limits, ...(s.settings?.limits || {}) } }; return s; }
  } catch { /* storage unavailable */ }
  return { samples: demoSamples(), settings: defaultSettings(), calibrations: [], activity: demoActivity() };
}
function saveStore(s: Store) { try { localStorage.setItem(LS_KEY, JSON.stringify(s)); return true; } catch { return false; } }

// ---------- Demo data (all labelled DEMO) ----------
interface Scenario { id: string; label: string; target: Readings; }
const SCENARIOS: Record<CategoryId, Scenario[]> = {
  drinking: [{ id: 'typ', label: 'Typical municipal tap', target: { ph: 7.4, tds: 182, turbidity: 0.4 } }, { id: 'ro', label: 'RO-filtered', target: { ph: 6.9, tds: 38, turbidity: 0.2 } }, { id: 'hard', label: 'High mineral content', target: { ph: 7.9, tds: 640, turbidity: 0.8 } }],
  wastewater: [{ id: 'inf', label: 'Raw influent', target: { ph: 7.1, tds: 1180, turbidity: 142 } }, { id: 'eff', label: 'Treated effluent', target: { ph: 7.4, tds: 980, turbidity: 3.4 } }, { id: 'acid', label: 'Acidic industrial discharge', target: { ph: 4.9, tds: 2600, turbidity: 65 } }],
  lake: [{ id: 'clean', label: 'Clear-water site', target: { ph: 7.8, tds: 310, turbidity: 6.5 } }, { id: 'inlet', label: 'Storm-drain inlet', target: { ph: 8.7, tds: 720, turbidity: 38 } }],
  river: [{ id: 'up', label: 'Upstream', target: { ph: 7.6, tds: 240, turbidity: 18 } }, { id: 'mons', label: 'Monsoon flow', target: { ph: 7.3, tds: 190, turbidity: 85 } }],
  borewell: [{ id: 'bw', label: 'Hard groundwater', target: { ph: 7.7, tds: 870, turbidity: 0.6 } }, { id: 'bw2', label: 'Moderate groundwater', target: { ph: 7.2, tds: 420, turbidity: 0.5 } }],
  rain: [{ id: 'rn', label: 'Fresh harvest tank', target: { ph: 6.1, tds: 24, turbidity: 1.8 } }, { id: 'rn2', label: 'Old storage tank', target: { ph: 6.6, tds: 70, turbidity: 7.2 } }],
  industrial: [{ id: 'cool', label: 'Cooling tower make-up', target: { ph: 8.2, tds: 760, turbidity: 3.1 } }, { id: 'proc', label: 'Process rinse', target: { ph: 9.4, tds: 1350, turbidity: 12 } }],
};

function demoSamples(): Sample[] {
  const day = 86400000, now = Date.now();
  const lim = (c: CategoryId) => ({ ...catById(c).presets[0].limits });
  const pl = (c: CategoryId) => catById(c).presets[0].label;
  const mk = (i: number, name: string, c: CategoryId, daysAgo: number, r: Readings, extra: Partial<Sample> = {}): Sample => ({
    id: `AQ-DEMO-${String(i).padStart(3, '0')}`, name, category: c, createdAt: now - daysAgo * day - (i * 37 % 300) * 60000,
    readings: r, limits: lim(c), presetLabel: pl(c), mode: 'demo', stable: true, durationSec: 40 + (i * 7) % 30, deviceName: 'AquaCheck-ESP32 · DEMO-01', ...extra,
  });
  const lakeA = 'Lake Site A — north inlet';
  return [
    mk(1, 'Kitchen tap', 'drinking', 0.2, { ph: 7.38, tds: 176, turbidity: 0.42 }),
    mk(2, 'STP inlet — batch 14', 'wastewater', 1, { ph: 7.05, tds: 1210, turbidity: 138 }, { stage: 'influent', pairId: 'AQ-DEMO-003', location: 'Campus STP' }),
    mk(3, 'STP outlet — batch 14', 'wastewater', 0.9, { ph: 7.42, tds: 1010, turbidity: 3.1 }, { stage: 'effluent', pairId: 'AQ-DEMO-002', location: 'Campus STP' }),
    mk(4, 'Lake Site A — week 4', 'lake', 2, { ph: 8.62, tds: 540, turbidity: 31 }, { location: lakeA }),
    mk(5, 'Lake Site A — week 3', 'lake', 9, { ph: 8.31, tds: 468, turbidity: 22 }, { location: lakeA }),
    mk(6, 'Lake Site A — week 2', 'lake', 16, { ph: 8.05, tds: 421, turbidity: 14 }, { location: lakeA }),
    mk(7, 'Lake Site A — week 1', 'lake', 23, { ph: 7.88, tds: 395, turbidity: 9.5 }, { location: lakeA }),
    mk(8, 'Farm borewell', 'borewell', 4, { ph: 7.71, tds: 868, turbidity: 0.6 }, { location: 'Farm plot 3' }),
    mk(9, 'Rooftop harvest tank', 'rain', 6, { ph: 6.12, tds: 26, turbidity: 1.7 }),
    mk(10, 'Office RO dispenser', 'drinking', 8, { ph: 6.92, tds: 41, turbidity: 0.2 }),
    mk(11, 'River — upstream bridge', 'river', 11, { ph: 7.6, tds: 236, turbidity: 17 }, { location: 'River point R1' }),
    mk(12, 'Cooling tower make-up', 'industrial', 13, { ph: 8.18, tds: 742, turbidity: 3.0 }),
    mk(13, 'Kitchen tap', 'drinking', 20, { ph: 7.45, tds: 188, turbidity: 0.55 }),
    mk(14, 'Kitchen tap', 'drinking', 27, { ph: 7.29, tds: 171, turbidity: 0.38 }),
  ];
}
function demoActivity(): ActivityItem[] {
  const now = Date.now();
  return [
    { at: now - 0.2 * 86400000, kind: 'test', text: 'Saved DEMO result for Kitchen tap' },
    { at: now - 0.9 * 86400000, kind: 'test', text: 'Compared STP inlet and outlet (batch 14)' },
    { at: now - 2 * 86400000, kind: 'test', text: 'Lake Site A flagged: 2 parameters outside limits' },
    { at: now - 3 * 86400000, kind: 'device', text: 'Connected to AquaCheck-ESP32 · DEMO-01' },
  ];
}

// ---------- Aqua AI: transparent local rules ----------
interface AiAnswer { text: string; bullets?: string[]; source: 'rules' | 'live'; }
const SUGGESTED_QUESTIONS = ['Why is my water acidic?', 'What does high TDS mean?', 'Why is my water cloudy?', 'What should I test next?', 'How can wastewater be assessed for reuse?', 'How do drinking, lake and wastewater assessments differ?'];

function ruleAnswer(q: string, ctx?: { sample: Sample; a: Assessment }): AiAnswer {
  const t = q.toLowerCase();
  const ctxLine = (k: ParamKey) => {
    if (!ctx) return '';
    const p = ctx.a.params.find(x => x.key === k)!;
    return `Your latest sample (${ctx.sample.name}, ${catById(ctx.sample.category).short}) read ${p.label} ${fmt(k, p.value)}${p.unit ? ' ' + p.unit : ''} — ${STATUS_META[p.status].label.toLowerCase()} for the selected reference (${p.rangeText}).`;
  };
  if (/acid|low ph|ph/.test(t) && !/tds|cloud|turb/.test(t)) return { source: 'rules', text: `pH measures how acidic or alkaline water is on a 0–14 scale; 7 is neutral and each step is a tenfold change. ${ctxLine('ph')}`, bullets: [
    'Common reasons for low pH: dissolved carbon dioxide (normal in rain and some groundwater), acidic soils or peat, corroding pipes, or acidic discharges.',
    'A low reading can also come from an uncalibrated or ageing probe. Re-calibrate with pH 4.00 and 7.00 buffers and re-test.',
    'pH alone cannot tell you which of these is the cause, and it cannot identify any specific contaminant.',
    'If the low pH is confirmed, alkalinity, hardness and metals tests (e.g. copper, lead from plumbing) help explain it. Any correction should use a validated treatment system, not household chemicals.'] };
  if (/tds|dissolved|mineral|salt/.test(t)) return { source: 'rules', text: `TDS (total dissolved solids) is the combined amount of everything dissolved in the water, usually estimated from electrical conductivity. ${ctxLine('tds')}`, bullets: [
    'Elevated TDS may reflect natural minerals (calcium, magnesium, bicarbonate), salinity, fertiliser runoff, sewage or industrial inputs.',
    'TDS does not identify individual minerals or contaminants. Two waters with the same TDS can have very different compositions.',
    'To learn what makes up the TDS, test hardness, chloride, sulfate, nitrate, fluoride and sodium at a lab.',
    'Very low TDS is typical of RO, distilled or rain water and is not automatically a problem.'] };
  if (/cloud|turb|murky|muddy/.test(t)) return { source: 'rules', text: `Turbidity is how cloudy water is, measured in NTU by how much light the particles scatter. ${ctxLine('turbidity')}`, bullets: [
    'Typical causes: suspended sediment, runoff after rain, algae, disturbed pipe deposits, or air bubbles in the sample.',
    'Turbidity can shield microorganisms from disinfection, so cloudy drinking water should be tested microbiologically.',
    'Only a calibrated turbidity sensor gives NTU values. A phone camera cannot measure NTU precisely without validated calibration.',
    'Let the sample stand and re-test; if it settles quickly, the cloudiness is mostly heavier sediment.'] };
  if (/next|further|more test|what.*test/.test(t)) {
    const recs = ctx ? ctx.a.recommendations.slice(0, 5) : ['Microbiological testing (total coliforms, E. coli) for any water you might drink.', 'A chemical panel for heavy metals, nitrate and fluoride for groundwater.', 'BOD, COD and suspended solids for wastewater.', 'Dissolved oxygen and nutrients for lakes and rivers.'];
    return { source: 'rules', text: ctx ? `Based on your latest sample (${ctx.sample.name}, ${catById(ctx.sample.category).name}), these are the next tests to consider:` : 'Next tests depend on what the water is used for:', bullets: recs };
  }
  if (/reuse|wastewater|effluent|sewage/.test(t)) return { source: 'rules', text: 'Assessing treated wastewater for reuse is a step-by-step process. pH, TDS and turbidity are useful first screens, but they are not enough on their own.', bullets: [
    'Define the intended reuse (toilet flushing, landscaping, irrigation, industrial cooling); each has different requirements under local regulations.',
    'Measure treatment performance by testing influent and effluent from the same batch. Water Checker shows the change in turbidity and TDS between them.',
    'Add BOD, COD, total suspended solids, nutrients and faecal indicator bacteria (e.g. faecal coliforms or E. coli).',
    'Use an accredited lab for compliance results and follow the conditions in your permit.'] };
  if (/differ|compare|lake.*drink|drink.*lake/.test(t)) return { source: 'rules', text: 'The same three readings mean different things depending on the water and its use:', bullets: [
    'Drinking water: compared with drinking-water references (e.g. BIS IS 10500). Passing these three never proves the water is safe to drink.',
    'Wastewater: used to screen pollution load and treatment performance; reuse depends on BOD, COD, solids and pathogens too.',
    'Lake and river water: compared with ecological or designated-use references; trends at a fixed site matter more than a single reading.',
    'That is why Water Checker lets you choose and edit reference limits for each category and intended use.'] };
  if (/safe|drink|potab/.test(t)) return { source: 'rules', text: 'Water Checker cannot tell you whether water is safe to drink.', bullets: [
    'pH, TDS and turbidity within limits only means those three parameters meet the selected reference.',
    'Safety also depends on bacteria, viruses, heavy metals, nitrate, fluoride, pesticides and more, which these sensors do not measure.',
    'Use an accredited laboratory for a potability test.'] };
  return { source: 'rules', text: 'I can explain pH, TDS and turbidity, what unusual readings may point to, what to test next, and how assessments differ between drinking water, wastewater and lakes. Try one of the suggested questions.' };
}

const LIVE_AI_RULES = `You are Aqua AI inside the Water Checker water-quality app. Answer in under 170 words, plain text, short paragraphs or "- " bullets.
Rules: Never say water is safe to drink based on pH, TDS or turbidity; potability needs microbiological and wider chemical testing. Never name specific contaminants as present based only on these readings. TDS does not identify individual minerals. Do not recommend chemical dosing amounts or household neutralisers; suggest validated treatment chosen after lab analysis. A phone camera cannot measure NTU without validated calibration. If the readings are labelled DEMO, say they are simulated.`;

// ---------- PDF report (pdf-lib) ----------
declare const PDFLib: any;
function pdfSafe(s: string) {
  return s.replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/₂/g, '2').replace(/·/g, '-').replace(/→/g, '>').replace(/[^\x20-\x7E\n]/g, '');
}

async function buildPdf(sample: Sample, a: Assessment, history: Sample[], settings: Settings): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, M = 40;
  const C = { deep: rgb(0.02, 0.2, 0.32), aqua: rgb(0.05, 0.62, 0.68), ink: rgb(0.07, 0.13, 0.18), muted: rgb(0.38, 0.45, 0.5), line: rgb(0.84, 0.89, 0.92), ok: rgb(0.09, 0.55, 0.3), warn: rgb(0.8, 0.5, 0.05), bad: rgb(0.78, 0.15, 0.15), na: rgb(0.5, 0.55, 0.58), soft: rgb(0.94, 0.97, 0.98) };
  const tone = (s: Status) => ({ ok: C.ok, warn: C.warn, bad: C.bad, na: C.na } as any)[STATUS_META[s].tone];
  const text = (s: string, x: number, y: number, size = 10, f = font, color = C.ink) => page.drawText(pdfSafe(s), { x, y, size, font: f, color });
  const wrap = (s: string, width: number, size: number, f = font) => {
    const words = pdfSafe(s).split(' '); const lines: string[] = []; let cur = '';
    words.forEach(w => { const tryL = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(tryL, size) > width) { if (cur) lines.push(cur); cur = w; } else cur = tryL; });
    if (cur) lines.push(cur); return lines;
  };

  // Header band
  page.drawRectangle({ x: 0, y: 841.89 - 92, width: W, height: 92, color: C.deep });
  page.drawCircle({ x: M + 14, y: 841.89 - 46, size: 14, color: C.aqua });
  text('Water Checker', M + 36, 841.89 - 44, 18, bold, rgb(1, 1, 1));
  text('Water Quality Test Report', M + 36, 841.89 - 62, 10, font, rgb(0.75, 0.9, 0.95));
  const modeLabel = sample.mode === 'demo' ? 'DEMO - SIMULATED READINGS' : 'REAL DEVICE';
  const mw = bold.widthOfTextAtSize(modeLabel, 9) + 16;
  page.drawRectangle({ x: W - M - mw, y: 841.89 - 56, width: mw, height: 20, color: sample.mode === 'demo' ? C.warn : C.ok });
  text(modeLabel, W - M - mw + 8, 841.89 - 49, 9, bold, rgb(1, 1, 1));

  let y = 841.89 - 120;
  const field = (label: string, value: string, x: number) => { text(label.toUpperCase(), x, y, 7.5, bold, C.muted); text(value, x, y - 13, 10.5, font, C.ink); };
  field('Sample', sample.name, M); field('Sample ID', sample.id, M + 190); field('Date & time', fmtDate(sample.createdAt), M + 350);
  y -= 34;
  field('Category', catById(sample.category).name, M); field('Testing mode', sample.mode === 'demo' ? 'Demo (simulated ESP32)' : 'Real device', M + 190); field('Location', sample.location || '-', M + 350);
  y -= 34;
  field('Reference', sample.presetLabel, M); if (sample.stage && sample.stage !== 'none') field('Stage', sample.stage === 'influent' ? 'Before treatment' : 'After treatment', M + 350);
  y -= 30;

  // Overall
  page.drawRectangle({ x: M, y: y - 46, width: W - 2 * M, height: 52, color: C.soft, borderColor: tone(a.overall), borderWidth: 1 });
  page.drawRectangle({ x: M, y: y - 46, width: 5, height: 52, color: tone(a.overall) });
  text(a.title, M + 16, y - 14, 13, bold, C.ink);
  wrap(a.potabilityNote || a.summary, W - 2 * M - 30, 9).slice(0, 2).forEach((ln, i) => text(ln, M + 16, y - 29 - i * 11, 9, font, C.muted));
  y -= 70;

  // Readings table
  text('Sensor readings & parameter assessment', M, y, 12, bold, C.deep); y -= 18;
  const cols = [M, M + 85, M + 165, M + 265, M + 375];
  ['Parameter', 'Reading', 'Reference limit', 'Status', 'Position in range'].forEach((h, i) => text(h.toUpperCase(), cols[i], y, 7.5, bold, C.muted));
  y -= 8; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: C.line }); y -= 16;
  a.params.forEach(p => {
    text(p.label, cols[0], y, 10.5, bold); text(`${fmt(p.key, p.value)} ${p.unit}`, cols[1], y, 10.5); text(p.rangeText, cols[2], y, 10);
    page.drawCircle({ x: cols[3] + 4, y: y + 3.5, size: 3.5, color: tone(p.status) }); text(STATUS_META[p.status].label, cols[3] + 12, y, 9.5);
    // range bar
    const bx = cols[4], bw = W - M - bx, max = p.key === 'ph' ? 14 : p.key === 'tds' ? Math.max(sample.limits.tdsMax * 1.6, (p.value || 0) * 1.1) : Math.max(sample.limits.turbMax * 2, (p.value || 0) * 1.1);
    const lo = p.key === 'ph' ? sample.limits.phMin : 0, hi = p.key === 'ph' ? sample.limits.phMax : p.key === 'tds' ? sample.limits.tdsMax : sample.limits.turbMax;
    page.drawRectangle({ x: bx, y: y + 1, width: bw, height: 6, color: C.line });
    page.drawRectangle({ x: bx + (lo / max) * bw, y: y + 1, width: ((hi - lo) / max) * bw, height: 6, color: rgb(0.7, 0.88, 0.8) });
    if (p.value !== null) page.drawRectangle({ x: bx + Math.min(1, p.value / max) * bw - 1.5, y: y - 2, width: 3, height: 12, color: C.ink });
    y -= 14;
    wrap(p.detail, W - 2 * M - 85, 8.5).slice(0, 3).forEach(ln => { text(ln, cols[1], y, 8.5, font, C.muted); y -= 10.5; });
    y -= 8;
  });

  // Trend graph
  const same = history.filter(h => h.category === sample.category && (!sample.location || h.location === sample.location)).sort((x, z) => x.createdAt - z.createdAt).slice(-8);
  if (same.length >= 2) {
    y -= 4; text(`Trend - last ${same.length} ${catById(sample.category).short.toLowerCase()} samples${sample.location ? ' at ' + sample.location : ''}`, M, y, 12, bold, C.deep); y -= 14;
    const gw = (W - 2 * M - 20) / 3, gh = 70;
    (['ph', 'tds', 'turbidity'] as ParamKey[]).forEach((k, gi) => {
      const gx = M + gi * (gw + 10), vals = same.map(s => s.readings[k] as number);
      const mx = Math.max(...vals) * 1.15 || 1, mn = k === 'ph' ? Math.min(...vals) - 0.5 : 0;
      page.drawRectangle({ x: gx, y: y - gh, width: gw, height: gh, color: C.soft });
      text(`${PARAM_META[k].label}${PARAM_META[k].unit ? ' (' + PARAM_META[k].unit + ')' : ''}`, gx + 6, y - 12, 8, bold, C.muted);
      const px = (i: number) => gx + 10 + (i / (vals.length - 1)) * (gw - 20), py = (v: number) => y - gh + 8 + ((v - mn) / (mx - mn)) * (gh - 26);
      for (let i = 1; i < vals.length; i++) page.drawLine({ start: { x: px(i - 1), y: py(vals[i - 1]) }, end: { x: px(i), y: py(vals[i]) }, thickness: 1.4, color: C.aqua });
      vals.forEach((v, i) => page.drawCircle({ x: px(i), y: py(v), size: same[i].id === sample.id ? 3 : 1.8, color: same[i].id === sample.id ? C.deep : C.aqua }));
      text(`latest ${fmt(k, vals[vals.length - 1])}`, gx + gw - 60, y - 12, 7.5, font, C.muted);
    });
    y -= gh + 18;
  }

  // Recommendations
  text('Recommendations', M, y, 12, bold, C.deep); y -= 15;
  for (const r of a.recommendations) {
    const lines = wrap(r, W - 2 * M - 14, 9); if (y - lines.length * 11 < 120) break;
    page.drawCircle({ x: M + 3, y: y + 3, size: 1.8, color: C.aqua });
    lines.forEach(ln => { text(ln, M + 12, y, 9); y -= 11; }); y -= 3;
  }

  // Disclaimer footer
  const disc = 'Safety disclaimer: Status colours describe the reference limits selected for this sample, not universal water safety. pH, TDS and turbidity cannot establish that water is safe to drink; potability requires microbiological testing and further chemical analysis (e.g. heavy metals, nitrate, fluoride, pesticides) by an accredited laboratory. TDS does not identify individual minerals. ' + (sample.mode === 'demo' ? 'This report contains DEMO data from a simulated device and must not be used for decisions.' : 'Results depend on sensor calibration and sampling practice.');
  const dl = wrap(disc, W - 2 * M - 20, 8);
  const dh = dl.length * 10 + 16;
  page.drawRectangle({ x: M, y: 46, width: W - 2 * M, height: dh, color: C.soft });
  dl.forEach((ln, i) => text(ln, M + 10, 46 + dh - 14 - i * 10, 8, i === 0 ? font : font, C.muted));
  text(`Generated by Water Checker - ${fmtDate(Date.now())} - ${settings.name}${settings.org ? ', ' + settings.org : ''}`, M, 28, 7.5, font, C.muted);
  text('Page 1 of 1', W - M - 40, 28, 7.5, font, C.muted);
  return await doc.save();
}


// ---------- Auto mode: sample-type estimate, pH medium, drinkability ----------
interface Detection { category: CategoryId; label: string; confidence: 'high' | 'medium' | 'low'; reason: string; }

/** Estimates the likely sample type from pH, TDS and turbidity. This is a best guess:
 *  very different waters can share the same three readings, so the user can always change it. */
function detectSampleType(r: Readings): Detection | null {
  if (r.ph === null || r.tds === null || r.turbidity === null) return null;
  const ph = r.ph, tds = r.tds, ntu = r.turbidity;
  if ((ph < 5 || ph > 9) && tds > 1000) return { category: 'industrial', label: 'Industrial / process water', confidence: 'medium', reason: `Extreme pH (${ph.toFixed(1)}) with high dissolved solids (${Math.round(tds)} mg/L) is typical of process or industrial water.` };
  if (ntu > 50 && tds > 800) return { category: 'wastewater', label: 'Wastewater (untreated)', confidence: 'high', reason: `Very cloudy (${ntu.toFixed(0)} NTU) and high in dissolved solids (${Math.round(tds)} mg/L), which matches raw sewage or effluent.` };
  if (tds > 800 && ntu > 2) return { category: 'wastewater', label: 'Wastewater (treated)', confidence: 'medium', reason: `High dissolved solids (${Math.round(tds)} mg/L) with some cloudiness (${ntu.toFixed(1)} NTU) matches treated effluent.` };
  if (tds < 100 && (ph < 6.6 || ntu > 0.8)) return { category: 'rain', label: 'Rainwater', confidence: 'medium', reason: `Very low dissolved solids (${Math.round(tds)} mg/L)${ph < 6.6 ? ' and slightly acidic pH' : ''} is typical of harvested rain.` };
  if (ntu <= 1.5 && tds > 600) return { category: 'borewell', label: 'Borewell / groundwater', confidence: 'medium', reason: `Clear water with high mineral content (${Math.round(tds)} mg/L) is typical of groundwater.` };
  if (ntu <= 1.5) return { category: 'drinking', label: 'Drinking / tap water', confidence: 'medium', reason: `Clear water (${ntu.toFixed(1)} NTU) with moderate dissolved solids (${Math.round(tds)} mg/L) looks like tap, filtered or packaged water.` };
  if (tds <= 800) return { category: 'lake', label: 'Lake / river (surface water)', confidence: 'medium', reason: `Noticeably cloudy (${ntu.toFixed(1)} NTU) with moderate dissolved solids is typical of lakes and rivers.` };
  return { category: 'lake', label: 'Surface water (uncertain)', confidence: 'low', reason: 'The readings don\u2019t match a typical pattern. Please choose the sample type yourself.' };
}

type MediumKind = 'acidic' | 'neutral' | 'basic';
interface Medium { kind: MediumKind; label: string; detail: string; }
function phMedium(ph: number | null): Medium | null {
  if (ph === null || ph < 0 || ph > 14) return null;
  if (ph < 4) return { kind: 'acidic', label: 'Strongly acidic', detail: `pH ${ph.toFixed(2)} is far below neutral (7).` };
  if (ph < 6.5) return { kind: 'acidic', label: 'Acidic', detail: `pH ${ph.toFixed(2)} is below neutral (7).` };
  if (ph < 6.8) return { kind: 'acidic', label: 'Slightly acidic', detail: `pH ${ph.toFixed(2)} is a little below neutral (7).` };
  if (ph <= 7.2) return { kind: 'neutral', label: 'Neutral', detail: `pH ${ph.toFixed(2)} is close to neutral (7).` };
  if (ph <= 8.5) return { kind: 'basic', label: 'Slightly basic (alkaline)', detail: `pH ${ph.toFixed(2)} is a little above neutral (7).` };
  if (ph <= 10) return { kind: 'basic', label: 'Basic (alkaline)', detail: `pH ${ph.toFixed(2)} is above neutral (7).` };
  return { kind: 'basic', label: 'Strongly basic (alkaline)', detail: `pH ${ph.toFixed(2)} is far above neutral (7).` };
}

type DrinkKind = 'not' | 'treat' | 'pass' | 'unknown';
interface Drinkability { kind: DrinkKind; title: string; subtitle: string; reasons: string[]; }
/** Drinking verdict against the user's drinking-water limits. A fail is a firm "not drinkable";
 *  a pass is never called "safe" because bacteria and most chemicals are not measured. */
function drinkability(r: Readings, category: CategoryId, dl: Limits): Drinkability {
  if ([r.ph, r.tds, r.turbidity].some(v => v === null || Number.isNaN(v as number))) return { kind: 'unknown', title: 'Can\u2019t decide yet', subtitle: 'Waiting for all three readings.', reasons: [] };
  const ph = r.ph as number, tds = r.tds as number, ntu = r.turbidity as number;
  const reasons: string[] = [];
  if (ph < dl.phMin) reasons.push(`pH ${ph.toFixed(1)} is too acidic (drinking range ${dl.phMin}\u2013${dl.phMax})`);
  if (ph > dl.phMax) reasons.push(`pH ${ph.toFixed(1)} is too alkaline (drinking range ${dl.phMin}\u2013${dl.phMax})`);
  if (tds > dl.tdsMax) reasons.push(`TDS ${Math.round(tds)} mg/L is above the drinking limit of ${dl.tdsMax} mg/L`);
  if (ntu > dl.turbMax) reasons.push(`Turbidity ${ntu.toFixed(1)} NTU is above the drinking limit of ${dl.turbMax} NTU`);
  if (category === 'wastewater' || category === 'industrial') {
    reasons.unshift(category === 'wastewater' ? 'Wastewater is never suitable for drinking, even after basic treatment' : 'Industrial / process water is not meant for drinking');
    return { kind: 'not', title: 'Not drinkable', subtitle: 'Do not drink this water.', reasons };
  }
  if (reasons.length) return { kind: 'not', title: 'Not drinkable', subtitle: 'This water fails the drinking-water limits. Do not drink it without proper treatment and a lab test.', reasons };
  if (category === 'lake' || category === 'river' || category === 'rain') return { kind: 'treat', title: 'Not drinkable without treatment', subtitle: `The three readings are within drinking limits, but untreated ${category === 'rain' ? 'stored rainwater' : 'surface water'} often carries bacteria. Filter, disinfect and lab-test it first.`, reasons: [] };
  return { kind: 'pass', title: 'Passes the drinking check', subtitle: 'pH, TDS and turbidity meet the drinking-water limits. Bacteria and chemicals such as arsenic or lead aren\u2019t measured, so confirm with a lab test before relying on it.', reasons: [] };
}

const ALL_SCENARIOS: (Scenario & { category: CategoryId })[] = (Object.keys(SCENARIOS) as CategoryId[]).flatMap(c => SCENARIOS[c].map(s => ({ ...s, category: c })));


// ---------- Detailed guidance: how to correct a problem and make water drinkable ----------
interface GuideSection { title: string; tone: 'bad' | 'warn' | 'ok' | 'info'; intro?: string; items: string[]; }

/** Treatment guidance. Deliberately names validated approaches only and never gives chemical doses
 *  or home neutralisers: the right treatment depends on a full lab analysis. */
function treatmentGuide(r: Readings, category: CategoryId, l: Limits): GuideSection[] {
  const out: GuideSection[] = [];
  if (r.ph === null || r.tds === null || r.turbidity === null) return out;
  const ph = r.ph, tds = r.tds, ntu = r.turbidity;

  if (category === 'wastewater' || category === 'industrial') {
    out.push({ title: category === 'wastewater' ? "Wastewater can't be made drinkable on site" : "Process water isn't a drinking source", tone: 'bad', intro: 'Do not try to turn this into drinking water.', items: [
      category === 'wastewater' ? 'Raw or partly treated wastewater carries pathogens and dissolved chemicals that no simple filter removes.' : 'Industrial water may contain chemicals added for the process that these sensors cannot detect.',
      'Use a licensed treatment plant or an accredited laboratory to decide what reuse (flushing, landscaping, cooling) is allowed.',
      'To improve the reading itself, work on the treatment stages: screening and settling for turbidity, biological treatment for organic load, then polishing and disinfection. Re-test the effluent against the influent.'] });
    return out;
  }

  if (ph < l.phMin) {
    out.push({ title: `Acidic water (pH ${ph.toFixed(2)}): how to correct it`, tone: ph < l.phMin - 1 ? 'bad' : 'warn', intro: `Your limit is pH ${l.phMin}–${l.phMax}. Fix the cause first, then treat.`, items: [
      '1. Find the cause. Common ones are dissolved carbon dioxide (normal in rain and some groundwater), acidic or peaty soil, corroding pipes and tanks, or acidic discharge into the source.',
      '2. Confirm the reading. Re-calibrate the pH probe with pH 4.00 and 7.00 buffers and re-test. A drifting probe is a common reason for an unexpected low value.',
      '3. Test what the acid has dissolved. Acidic water corrodes plumbing, so test for lead, copper, iron and zinc, and check alkalinity and hardness. Low pH itself is a taste and corrosion problem; the metals are the health concern.',
      '4. Use an acid-neutralising filter. A calcite or calcite-magnesia contact filter raises pH as water passes through it. It must be sized by a water-treatment professional from a lab analysis, and the media needs topping up or replacing on a schedule.',
      '5. For larger or very acidic supplies, a metered pH-adjustment system installed and maintained by a qualified operator is the validated route. Do not add soda ash, baking soda, lime or any other chemical by hand; overdosing can push the water too alkaline and cause scaling.',
      '6. Deal with the source. Replace corroded pipes or tanks, and for rainwater use a first-flush diverter and a calcite chamber in the tank.',
      '7. Re-test the treated water. pH should land inside your range and stay there over several days.'] });
  } else if (ph > l.phMax) {
    out.push({ title: `Basic / alkaline water (pH ${ph.toFixed(2)}): how to correct it`, tone: ph > l.phMax + 1 ? 'bad' : 'warn', intro: `Your limit is pH ${l.phMin}–${l.phMax}. Fix the cause first, then treat.`, items: [
      '1. Find the cause. Common ones are carbonate-rich rock or soil, leaching from new cement or concrete tanks, algae using up carbon dioxide in sunlit water, detergent or caustic contamination, or an industrial discharge.',
      '2. Confirm the reading. Re-calibrate with pH 7.00 and 10.00 buffers and re-test. Let the sample reach room temperature first.',
      '3. Test alkalinity, hardness, sodium and fluoride. Hard, alkaline groundwater often carries high fluoride, and high alkalinity causes scale and a bitter taste.',
      '4. Flush new concrete tanks and let them cure fully before use. This is a common, temporary cause.',
      '5. Use treatment designed for the cause. Reverse osmosis or ion exchange lowers alkalinity and dissolved solids together. A metered acid-injection system, installed and maintained by a qualified operator, is used for supplies that need pH lowered. Do not add vinegar, lemon, citric acid or any other acid at home; the dose cannot be controlled and the result is not validated.',
      '6. Blending with a lower-pH source can help for borewells, but only after both sources have been analysed.',
      '7. Re-test the treated water and watch it for several days.'] });
  }

  if (tds > l.tdsMax) {
    out.push({ title: `High dissolved solids (TDS ${Math.round(tds)} mg/L): how to bring it down`, tone: tds > l.tdsMax * 2 ? 'bad' : 'warn', intro: 'TDS is the total of everything dissolved. It does not say what is dissolved, so find out before choosing treatment.', items: [
      '1. Test what makes up the TDS: hardness (calcium, magnesium), chloride, sulfate, nitrate, fluoride, sodium and arsenic. Natural minerals and harmful contaminants look the same to a TDS meter.',
      '2. Reverse osmosis is the usual way to reduce TDS in drinking water. Pick a certified unit (for example NSF/ANSI 58 or the BIS equivalent) and match it to your lab results.',
      '3. A water softener removes hardness but does not reduce total TDS. Distillation and electrodialysis are other validated options for special cases.',
      '4. Keep a reject-water plan. RO wastes a share of the water as concentrate; reuse it for cleaning or gardens where suitable.',
      '5. Very low TDS after RO is normal. Some users add a remineralisation stage for taste; ask the system supplier.'] });
  }

  if (ntu > l.turbMax) {
    out.push({ title: `Cloudy water (${ntu.toFixed(1)} NTU): how to clear it`, tone: ntu > l.turbMax * 5 ? 'bad' : 'warn', intro: 'Turbidity can shelter bacteria from disinfection, so clear it before you disinfect.', items: [
      '1. Find the source: sediment, runoff after rain, algae, disturbed pipe deposits, or a failing well casing.',
      '2. Let it settle, then draw the clear water off the top without stirring the bottom.',
      '3. Pass it through a sediment filter (cartridge, sand or multimedia). Change cartridges on schedule; a clogged one stops working.',
      '4. For large volumes, treatment plants use coagulation, settling and filtration. Do not add alum or other coagulants yourself.',
      '5. Check the result with a calibrated turbidity sensor. A camera cannot measure NTU reliably without validated calibration.'] });
  }

  const problems = ph < l.phMin || ph > l.phMax || tds > l.tdsMax || ntu > l.turbMax;
  out.push({ title: problems ? 'Steps to make this water drinkable' : 'Keeping this water drinkable', tone: problems ? 'info' : 'ok', intro: problems ? 'Correcting pH, TDS and turbidity is only part of it. Follow these steps in order.' : 'The three readings meet your drinking limits. Safety still depends on things these sensors cannot see.', items: problems ? [
    '1. Fix the physical problems above first (cloudiness, then pH, then dissolved solids).',
    '2. Disinfect after the water is clear. Boiling at a full rolling boil for at least 1 minute (3 minutes at high altitude) kills most microbes, but it does not change pH, does not remove chemicals, and concentrates dissolved solids. Chlorination, or a UV unit fitted after a sediment filter, are other validated options; follow your local health authority or the product certification for use.',
    category === 'borewell' ? '3. Add groundwater-specific tests: fluoride, arsenic, nitrate and iron.' : '3. Add a chemical panel for lead, arsenic, nitrate and, where relevant, pesticides.',
    '4. Send a sample to an accredited (e.g. NABL) laboratory for total coliforms and E. coli plus the chemical panel.',
    '5. Only treat the water as drinkable once the lab results meet the standard for your region. Until then, use water from a known safe source for drinking and cooking.',
    '6. Maintain the treatment (filters, media, UV lamps), re-test after any change, and test again every season.'] : [
    'Get a lab test for total coliforms and E. coli, and a chemical panel (lead, arsenic, nitrate, and fluoride for groundwater).',
    category === 'lake' || category === 'river' || category === 'rain' ? 'Untreated surface or stored rainwater should be filtered and disinfected before drinking, even when these three readings are fine.' : 'Clean storage tanks and taps regularly and keep the container covered.',
    'Re-test with Water Checker after rain, plumbing work or any change in taste, smell or colour.'] });
  return out;
}
