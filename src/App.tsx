import { useEffect, useMemo, useState, type JSX } from "react";

// Adobe Campaign V8 Acceleration Kit — Executive Self‑Audit Calculator (Modern UI)
// Fix: avoid unterminated strings in CSV builder by using explicit "\n" and keeping string literals on a single line.

// ===== Types =====
type Category =
  | "Data & Identity"
  | "Orchestration & Templates"
  | "Deliverability & Quality"
  | "Measurement & Operations";

type Item = {
  id: number;
  category: Category;
  label: string;
  weight: number;
};

type Scores = Record<number, number>; // 0 | 1 | 2 by item id

type Meta = {
  company: string;
  evaluatorName: string;
  evaluatorTitle: string;
  evaluationDate: string; // YYYY-MM-DD
};

type SaveFormat = { scores: Scores; meta: Meta };

// ===== Config from Kit (Section 6) =====
const CATEGORY_WEIGHTS: Record<Category, number> = {
  "Data & Identity": 3.0,
  "Orchestration & Templates": 2.0,
  "Deliverability & Quality": 2.5,
  "Measurement & Operations": 2.0,
};

const RAW_ITEMS: Array<Omit<Item, "weight">> = [
  // A) Data & Identity (×3.0)
  { id: 1, category: "Data & Identity", label: "Profile deduping across sources (deterministic rules + monthly review)" },
  { id: 2, category: "Data & Identity", label: "Consent & preferences synced and honored across all journeys" },
  { id: 3, category: "Data & Identity", label: "Minimum viable data mapped per use case (inputs, owner, freshness)" },
  { id: 4, category: "Data & Identity", label: "Identity coverage (match‑rate) monitored by channel/platform" },
  { id: 5, category: "Data & Identity", label: "Data lineage & source‑of‑truth documented and accessible" },
  // B) Orchestration & Templates (×2.0)
  { id: 6, category: "Orchestration & Templates", label: "Standard journey blueprints with documented fallbacks" },
  { id: 7, category: "Orchestration & Templates", label: "Modular content system (shared blocks for email/SMS/push)" },
  { id: 8, category: "Orchestration & Templates", label: "Single taxonomy (names, UTM, campaign/offer IDs) enforced" },
  { id: 9, category: "Orchestration & Templates", label: "Frequency caps & collision rules applied across active campaigns" },
  { id: 10, category: "Orchestration & Templates", label: "Versioned repository (Git/Workfront/Jira) for assets & journeys" },
  // C) Deliverability & Quality (×2.5)
  { id: 11, category: "Deliverability & Quality", label: "SPF/DKIM/DMARC valid & monitored; domain/IP warm‑up documented" },
  { id: 12, category: "Deliverability & Quality", label: "Seed testing & inbox placement tracked; bounce/complaint policies active" },
  { id: 13, category: "Deliverability & Quality", label: "Automated preflight (links/UTM/rendering/accessibility/alt‑text)" },
  { id: 14, category: "Deliverability & Quality", label: "Reputation monitoring (blocklists, IP/domain health) with alerts" },
  { id: 15, category: "Deliverability & Quality", label: "List hygiene (suppressions/inactives) with SLAs per segment" },
  // D) Measurement & Operations (×2.0)
  { id: 16, category: "Measurement & Operations", label: "Control groups/holdouts for key campaigns" },
  { id: 17, category: "Measurement & Operations", label: "Executive scorecard (engagement, conversion, revenue, hours saved)" },
  { id: 18, category: "Measurement & Operations", label: "BI integration documented (fields, latencies, pipeline owner)" },
  { id: 19, category: "Measurement & Operations", label: "Post‑mortems & learn cards after each sprint, shared team‑wide" },
  { id: 20, category: "Measurement & Operations", label: "Capacity dashboard (throughput: briefs/week, cycle times, blockers)" },
];

const ITEMS: Item[] = RAW_ITEMS.map((x) => ({ ...x, weight: CATEGORY_WEIGHTS[x.category] }));

const CATEGORY_MAX: Record<Category, number> = {
  "Data & Identity": 5 * 2 * CATEGORY_WEIGHTS["Data & Identity"], // 30.0
  "Orchestration & Templates": 5 * 2 * CATEGORY_WEIGHTS["Orchestration & Templates"], // 20.0
  "Deliverability & Quality": 5 * 2 * CATEGORY_WEIGHTS["Deliverability & Quality"], // 25.0
  "Measurement & Operations": 5 * 2 * CATEGORY_WEIGHTS["Measurement & Operations"], // 20.0
};

const OVERALL_MAX = Object.values(CATEGORY_MAX).reduce((a, b) => a + b, 0); // 95.0

const STORAGE_KEY = "adobe_campaign_self_audit_v8";

const DEFAULT_META: Meta = {
  company: "",
  evaluatorName: "",
  evaluatorTitle: "",
  evaluationDate: new Date().toISOString().slice(0, 10),
};

function bandFromPct(pct: number) {
  if (pct < 60) return { name: "Foundational", classes: "bg-rose-100 text-rose-800 ring-1 ring-rose-200" };
  if (pct < 80) return { name: "Emerging", classes: "bg-amber-100 text-amber-900 ring-1 ring-amber-200" };
  if (pct <= 90) return { name: "Performing", classes: "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200" };
  return { name: "Leading", classes: "bg-sky-100 text-sky-800 ring-1 ring-sky-200" };
}

function riskColor(risk: number) {
  if (risk >= 4.5) return "bg-rose-50 text-rose-800 ring-1 ring-rose-200";
  if (risk >= 3.0) return "bg-amber-50 text-amber-900 ring-1 ring-amber-200";
  return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200";
}

// ===== Pure compute helper (also used by tests) =====
function computeFor(givenScores: Scores) {
  const perItem = ITEMS.map((i) => {
    const score = Number(givenScores[i.id] ?? 0);
    const weighted = score * i.weight;
    const risk = (2 - score) * i.weight;
    return { ...i, score, weighted, risk };
  });

  const agg: Record<Category, { weighted: number }> = {
    "Data & Identity": { weighted: 0 },
    "Orchestration & Templates": { weighted: 0 },
    "Deliverability & Quality": { weighted: 0 },
    "Measurement & Operations": { weighted: 0 },
  };
  perItem.forEach((r) => {
    agg[r.category].weighted += r.weighted;
  });

  const byCategory: Record<Category, { weighted: number; max: number; pct: number }> = {
    "Data & Identity": { weighted: 0, max: CATEGORY_MAX["Data & Identity"], pct: 0 },
    "Orchestration & Templates": { weighted: 0, max: CATEGORY_MAX["Orchestration & Templates"], pct: 0 },
    "Deliverability & Quality": { weighted: 0, max: CATEGORY_MAX["Deliverability & Quality"], pct: 0 },
    "Measurement & Operations": { weighted: 0, max: CATEGORY_MAX["Measurement & Operations"], pct: 0 },
  };
  (Object.keys(agg) as Category[]).forEach((cat) => {
    const w = agg[cat].weighted;
    byCategory[cat].weighted = Number(w.toFixed(2));
    byCategory[cat].pct = Math.round((w / CATEGORY_MAX[cat]) * 100);
  });

  const overallWeighted = perItem.reduce((a, r) => a + r.weighted, 0);
  const pct = Math.round((overallWeighted / OVERALL_MAX) * 100);
  const overall = { weighted: Number(overallWeighted.toFixed(2)), max: OVERALL_MAX, pct, band: bandFromPct(pct) };
  return { perItem, byCategory, overall };
}

// ===== CSV builder (pure, testable) — FIXED =====
function buildCSV(args: {
  meta: Meta;
  perItem: Array<{ id: number; category: Category; label: string; score: number; weight: number; weighted: number; risk: number }>;
  byCategory: Record<Category, { weighted: number; max: number; pct: number }>;
  overall: { weighted: number; max: number; pct: number; band: { name: string } };
}) {
  const { meta, perItem, byCategory, overall } = args;
  const e = (s: unknown) => '"' + String(s ?? "").replace(/"/g, '""') + '"';
  const headers = ["ID", "Category", "Item", "Score", "Weight", "Weighted", "Risk"];
  const rows = perItem.map((r) => [r.id, r.category, e(r.label), r.score, r.weight, r.weighted.toFixed(2), r.risk.toFixed(2)].join(","));
  const catRows = (Object.entries(byCategory) as Array<[Category, { weighted: number }]>)
    .map(([cat, v]) => ["", `${cat} Total`, "", "", "", (v as any).weighted.toFixed(2), ""].join(","))
    .join("\n"); // IMPORTANT: explicit newline
  const metaLines = [
    "Company," + e(meta.company),
    "Evaluation Date," + e(meta.evaluationDate),
    "Evaluator," + e(meta.evaluatorName),
    "Title," + e(meta.evaluatorTitle),
  ];
  const lines: string[] = [];
  lines.push(...metaLines);
  lines.push("");
  lines.push(headers.join(","));
  lines.push(...rows);
  lines.push("");
  lines.push("Category Totals,,, , ,");
  lines.push(catRows);
  lines.push("");
  lines.push(`Overall,, , , ,${overall.weighted.toFixed(2)} / ${overall.max} (${overall.pct}%)`);
  return lines.join("\n");
}

export default function SelfAuditCalculator() {

  // ---- Load initial state ----
  const buildEmptyScores = (): Scores => {
    const init: Scores = {};
    ITEMS.forEach((i) => (init[i.id] = 0));
    return init;
  };
  const [scores, setScores] = useState<Scores>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.scores) return parsed.scores as Scores;
        if (typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Scores;
      } catch {}
    }
    return buildEmptyScores();
  });
  const [meta, setMeta] = useState<Meta>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.meta) return { ...DEFAULT_META, ...parsed.meta } as Meta;
      } catch {}
    }
    return DEFAULT_META;
  });

  // Google Sheets integration
  const [webAppUrl, setWebAppUrl] = useState<string>(() => localStorage.getItem("adobe_campaign_webapp_url") || "");
  const [submitStatus, setSubmitStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [submitMsg, setSubmitMsg] = useState<string>("");

  useEffect(() => {
    const payload: SaveFormat = { scores, meta };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [scores, meta]);
  useEffect(() => {
    localStorage.setItem("adobe_campaign_webapp_url", webAppUrl);
  }, [webAppUrl]);

  // Calculations
  const perItem = useMemo(
    () =>
      ITEMS.map((i) => {
        const score = Number(scores[i.id] ?? 0);
        const weighted = score * i.weight;
        const risk = (2 - score) * i.weight;
        return { ...i, score, weighted, risk };
      }),
    [scores]
  );
  const byCategory = useMemo(() => {
    const agg: Record<Category, { weighted: number }> = {
      "Data & Identity": { weighted: 0 },
      "Orchestration & Templates": { weighted: 0 },
      "Deliverability & Quality": { weighted: 0 },
      "Measurement & Operations": { weighted: 0 },
    };
    perItem.forEach((r) => {
      agg[r.category].weighted += r.weighted;
    });
    const out: Record<Category, { weighted: number; max: number; pct: number }> = {
      "Data & Identity": { weighted: 0, max: CATEGORY_MAX["Data & Identity"], pct: 0 },
      "Orchestration & Templates": { weighted: 0, max: CATEGORY_MAX["Orchestration & Templates"], pct: 0 },
      "Deliverability & Quality": { weighted: 0, max: CATEGORY_MAX["Deliverability & Quality"], pct: 0 },
      "Measurement & Operations": { weighted: 0, max: CATEGORY_MAX["Measurement & Operations"], pct: 0 },
    };
    (Object.keys(agg) as Category[]).forEach((cat) => {
      const w = agg[cat].weighted;
      out[cat].weighted = Number(w.toFixed(2));
      out[cat].pct = Math.round((w / CATEGORY_MAX[cat]) * 100);
    });
    return out;
  }, [perItem]);
  const overall = useMemo(() => {
    const w = perItem.reduce((a, r) => a + r.weighted, 0);
    const pct = Math.round((w / OVERALL_MAX) * 100);
    return { weighted: Number(w.toFixed(2)), max: OVERALL_MAX, pct, band: bandFromPct(pct) };
  }, [perItem]);
  const riskSummary = useMemo(() => {
    const reds = perItem.filter((r) => r.risk >= 4.5);
    const ambers = perItem.filter((r) => r.risk >= 3.0 && r.risk < 4.5);
    const greens = perItem.filter((r) => r.risk < 3.0);
    const top5 = [...perItem].sort((a, b) => b.risk - a.risk).slice(0, 5);
    return { reds, ambers, greens, top5 };
  }, [perItem]);

  // Helpers
  const setAll = (val: number) => {
    const next: Scores = {};
    ITEMS.forEach((i) => (next[i.id] = val));
    setScores(next);
  };
  const handleChange = (id: number, value: string | number) =>
    setScores((s) => ({ ...s, [id]: Number(value) }));

  const exportCSV = () => {
    const csv = buildCSV({ meta, perItem, byCategory, overall });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "self_audit_results.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const submitToSheets = async () => {
    if (!webAppUrl) {
      setSubmitStatus("error");
      setSubmitMsg("Add your Google Web App URL first.");
      return;
    }
    setSubmitStatus("sending");
    setSubmitMsg("");
    try {
      const payload = {
        timestamp: new Date().toISOString(),
        meta,
        scores,
        perItem: perItem.map((r) => ({
          id: r.id,
          category: r.category,
          label: r.label,
          score: r.score,
          weight: r.weight,
          weighted: r.weighted,
          risk: r.risk,
        })),
        byCategory,
        overall,
      };
      const res = await fetch(webAppUrl, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      const text = await res.text();
      if (res.ok) {
        setSubmitStatus("ok");
        setSubmitMsg(text || "Submitted");
      } else {
        setSubmitStatus("error");
        setSubmitMsg(text || `HTTP ${res.status}`);
      }
    } catch (err: any) {
      setSubmitStatus("error");
      setSubmitMsg(String(err?.message || err));
    }
  };
  const reset = () => setAll(0);

  // ===== DEV TESTS =====
  const [showTests, setShowTests] = useState(false);
  type Test = { name: string; pass: boolean; details?: string };
  const runTests = (): Test[] => {
    const all0: Scores = {};
    ITEMS.forEach((i) => (all0[i.id] = 0));
    const all2: Scores = {};
    ITEMS.forEach((i) => (all2[i.id] = 2));
    const only1: Scores = {};
    ITEMS.forEach((i) => (only1[i.id] = 0));
    only1[1] = 2;
    const t1 = computeFor(all0);
    const t2 = computeFor(all2);
    const t3 = computeFor(only1);
    const tests: Test[] = [];
    tests.push({ name: "All zeros -> overall 0%", pass: t1.overall.weighted === 0 && t1.overall.pct === 0 });
    tests.push({ name: "All twos -> overall = OVERALL_MAX (95) and 100%", pass: t2.overall.weighted === OVERALL_MAX && t2.overall.pct === 100 });
    tests.push({ name: "Only item #1 scored 2 -> category DI weighted 6 and 20%", pass: t3.overall.weighted === 6 && t3.byCategory["Data & Identity"].weighted === 6 && t3.byCategory["Data & Identity"].pct === 20 });
    const all1: Scores = {};
    ITEMS.forEach((i) => (all1[i.id] = 1));
    const t4 = computeFor(all1);
    tests.push({ name: "All ones -> overall 50%", pass: t4.overall.weighted === 47.5 && t4.overall.pct === 50 });
    const only11: Scores = {};
    ITEMS.forEach((i) => (only11[i.id] = 0));
    only11[11] = 1;
    const t5 = computeFor(only11);
    const r11 = t5.perItem.find((x) => x.id === 11);
    tests.push({ name: "Risk check item #11: score 1 => risk 2.5 (green)", pass: !!r11 && r11.risk === 2.5 });
    tests.push({ name: "Category max: Deliverability & Quality = 25 at 100% when all twos", pass: t2.byCategory["Deliverability & Quality"].weighted === 25 && t2.byCategory["Deliverability & Quality"].pct === 100 });
    const csv7 = buildCSV({ meta: DEFAULT_META, perItem: t1.perItem, byCategory: t1.byCategory, overall: t1.overall as any });
    tests.push({ name: "CSV builder -> has headers and newlines", pass: csv7.includes("ID,Category,Item,Score,Weight,Weighted,Risk") && csv7.indexOf("\n") !== -1 });
    tests.push({ name: "Category max: Orchestration & Templates = 20 at 100% when all twos", pass: t2.byCategory["Orchestration & Templates"].weighted === 20 && t2.byCategory["Orchestration & Templates"].pct === 100 });
    tests.push({ name: "Band 59 => Foundational", pass: bandFromPct(59).name === "Foundational" });
    tests.push({ name: "Band 60 => Emerging", pass: bandFromPct(60).name === "Emerging" });
    tests.push({ name: "Band 85 => Performing", pass: bandFromPct(85).name === "Performing" });
    tests.push({ name: "Band 95 => Leading", pass: bandFromPct(95).name === "Leading" });
    // Extra: verify catRows newline logic produces at least 3 lines for category totals block
    const catRowsCount = buildCSV({ meta: DEFAULT_META, perItem: t2.perItem, byCategory: t2.byCategory as any, overall: t2.overall as any })
      .split("Category Totals")[1]
      .split("\n")
      .filter((l) => l.trim().length > 0).length;
    tests.push({ name: "CSV -> category totals section exists", pass: catRowsCount > 1 });
    return tests;
  };
  const tests = runTests();

  // ===== UI (modern) =====
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8 md:py-12 space-y-8">
        {/* Header + Actions */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight"><span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-600">Adobe Campaign V8 — Executive Self‑Audit Calculator</span></h1>
            <p className="text-slate-600 max-w-3xl">Score each of the 20 checks (0 = Not in place, 1 = Partial/ad‑hoc, 2 = Operational & monitored). The tool calculates Weighted Score, Category Maturity %, Overall Maturity %, and a Risk Heatmap.</p>
          </div>
          <div className="sticky top-3 z-10 -mx-2 flex flex-wrap items-center gap-2">
            <button className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm shadow hover:shadow-md transition hover:translate-y-px" onClick={() => setAll(2)}>Auto‑fill 2s</button>
            <button className="px-4 py-2 rounded-xl bg-white text-slate-900 ring-1 ring-slate-200 text-sm shadow-sm hover:shadow transition hover:translate-y-px" onClick={() => setAll(1)}>Auto‑fill 1s</button>
            <button className="px-4 py-2 rounded-xl bg-white text-slate-900 ring-1 ring-slate-200 text-sm shadow-sm hover:shadow transition hover:translate-y-px" onClick={reset}>Reset</button>
            <button className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm shadow hover:shadow-md transition hover:translate-y-px" onClick={exportCSV}>Export CSV</button>
          </div>
        </div>

        {/* Evaluation Details */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-900">Evaluation Details</h3>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-slate-600">Company</label>
              <input className="mt-1 w-full rounded-xl border border-slate-300/80 bg-white p-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={meta.company} onChange={(e) => setMeta((m) => ({ ...m, company: e.target.value }))} placeholder="Company name" />
            </div>
            <div>
              <label className="text-xs text-slate-600">Evaluation Date</label>
              <input type="date" className="mt-1 w-full rounded-xl border border-slate-300/80 bg-white p-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={meta.evaluationDate} onChange={(e) => setMeta((m) => ({ ...m, evaluationDate: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-slate-600">Evaluator</label>
              <input className="mt-1 w-full rounded-xl border border-slate-300/80 bg-white p-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={meta.evaluatorName} onChange={(e) => setMeta((m) => ({ ...m, evaluatorName: e.target.value }))} placeholder="Full name" />
            </div>
            <div>
              <label className="text-xs text-slate-600">Title</label>
              <input className="mt-1 w-full rounded-xl border border-slate-300/80 bg-white p-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={meta.evaluatorTitle} onChange={(e) => setMeta((m) => ({ ...m, evaluatorTitle: e.target.value }))} placeholder="Role / Title" />
            </div>
          </div>
        </section>

        {/* Google Sheets Integration */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-900">Google Sheets Integration</h3>
          <p className="text-sm text-slate-600 mt-1">Paste your Google Apps Script Web App URL and click submit to push this evaluation into a spreadsheet.</p>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            <input className="md:col-span-9 w-full rounded-xl border border-slate-300/80 bg-white p-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="https://script.google.com/macros/s/XXXXXXXXXXXXXXXX/exec" value={webAppUrl} onChange={(e) => setWebAppUrl(e.target.value)} />
            <button onClick={submitToSheets} className="md:col-span-3 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm shadow hover:shadow-md transition hover:translate-y-px disabled:opacity-60" disabled={submitStatus === "sending"}>{submitStatus === "sending" ? "Sending..." : "Send to Google Sheets"}</button>
          </div>
          {submitStatus !== "idle" && (
            <div className={`mt-3 text-sm p-2 rounded-xl ${submitStatus === "ok" ? "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200" : submitStatus === "error" ? "bg-rose-50 text-rose-900 ring-1 ring-rose-200" : "bg-amber-50 text-amber-900 ring-1 ring-amber-200"}`}>{submitMsg || (submitStatus === "ok" ? "Submitted" : submitStatus === "error" ? "Error" : "")}</div>
          )}
          <div className="text-xs text-slate-500 mt-2">Your Web App must be deployed as <em>Anyone</em>, method <em>POST</em>, and accept JSON in a <code>text/plain</code> body (we avoid CORS preflight).</div>
        </section>

        {/* Summary cards */}
        <section className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {(Object.entries(byCategory) as Array<[Category, { weighted: number; max: number; pct: number }]>).map(([cat, v]) => (
            <div key={cat} className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
              <div className="text-xs uppercase tracking-wide text-slate-500">{cat}</div>
              <div className="mt-2 text-3xl font-semibold">{v.pct}%</div>
              <div className="text-xs text-slate-500 mt-1">{v.weighted.toFixed(2)} / {v.max}</div>
            </div>
          ))}
          <div className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
            <div className="text-xs uppercase tracking-wide text-slate-500">Overall Maturity</div>
            <div className="mt-2 text-3xl font-semibold">{overall.pct}%</div>
            <div className="flex items-center gap-2 mt-2"><span className={`text-xs px-2 py-1 rounded-2xl ${overall.band.classes}`}>{overall.band.name}</span></div>
            <div className="text-xs text-slate-500 mt-1">{overall.weighted.toFixed(2)} / {OVERALL_MAX}</div>
          </div>
        </section>

        {/* Table */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3 w-12">ID</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Item</th>
                  <th className="p-3 w-28">Weight</th>
                  <th className="p-3 w-44">Score (0/1/2)</th>
                  <th className="p-3 w-28">Weighted</th>
                  <th className="p-3 w-28">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {perItem.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="p-3 text-slate-500">{r.id}</td>
                    <td className="p-3 whitespace-nowrap">{r.category}</td>
                    <td className="p-3">{r.label}</td>
                    <td className="p-3">{r.weight}</td>
                    <td className="p-3">
                      <select className="w-full rounded-xl border border-slate-300/80 bg-white p-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" value={r.score} onChange={(e) => handleChange(r.id, e.target.value)}>
                        <option value={0}>0 — Not in place</option>
                        <option value={1}>1 — Partial / ad‑hoc</option>
                        <option value={2}>2 — Operational & monitored</option>
                      </select>
                    </td>
                    <td className="p-3 font-medium">{r.weighted.toFixed(2)}</td>
                    <td className="p-3"><span className={`px-2 py-1 rounded-xl text-xs ${riskColor(r.risk)}`}>{r.risk.toFixed(2)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Heatmap summary */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
            <h3 className="font-semibold">Risk Heatmap Summary</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-rose-500"></span> Reds (≥ 4.5): <strong>{riskSummary.reds.length}</strong></span></li>
              <li><span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-amber-500"></span> Ambers (3.0–4.0): <strong>{riskSummary.ambers.length}</strong></span></li>
              <li><span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500"></span> Greens (&lt; 3.0): <strong>{riskSummary.greens.length}</strong></span></li>
            </ul>
            <div className="mt-4">
              <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Top 5 Risks</div>
              <ol className="space-y-2 text-sm list-decimal pl-5">
                {riskSummary.top5.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3">
                    <span><span className="text-slate-500 mr-1">#{r.id}</span><span className="font-medium">{r.category}:</span> {r.label}</span>
                    <span className={`px-2 py-0.5 rounded-xl text-xs whitespace-nowrap ${riskColor(r.risk)}`}>{r.risk.toFixed(2)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5 lg:col-span-2">
            <h3 className="font-semibold">30‑Day Backlog (auto‑seeded from your Reds)</h3>
            <p className="text-sm text-slate-600 mt-1">Take your top risks and turn them into actions. Edit the fields as you plan.</p>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              {riskSummary.reds.slice(0, 3).map((r, idx) => (
                <div key={r.id} className="border border-slate-200 rounded-2xl p-3">
                  <div className="text-xs text-slate-500">Red #{idx + 1}</div>
                  <div className="font-medium mt-1">{r.category}</div>
                  <div className="text-sm mt-1">{r.label}</div>
                  <textarea className="mt-2 w-full rounded-xl border border-slate-300/80 p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Action / Owner / Date / Acceptance Criteria"></textarea>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How to read */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
          <h3 className="font-semibold">How scoring works</h3>
          <ul className="mt-2 text-sm list-disc pl-5 space-y-1 text-slate-700">
            <li><strong>Weighted</strong> = Score × Weight. Category Maturity % = (Category Weighted ÷ Category Max) × 100.</li>
            <li><strong>Overall Maturity %</strong> = (Sum of all Weighted ÷ 95.0) × 100. Bands: <em>Foundational</em> (&lt;60%), <em>Emerging</em> (60–79%), <em>Performing</em> (80–90%), <em>Leading</em> (&gt;90%).</li>
            <li><strong>Risk</strong> = (2 − Score) × Weight. Heatmap: Red (≥4.5), Amber (3.0–4.0), Green (&lt; 3.0).</li>
          </ul>
        </section>

        {/* DEV TESTS panel */}
        <section className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Dev / Tests</h3>
            <button className="text-sm underline" onClick={() => setShowTests((v) => !v)}>{showTests ? "Hide" : "Show"}</button>
          </div>
          {showTests && (
            <ul className="mt-3 text-sm space-y-2">
              {tests.map((t, i) => (
                <li key={i} className={`p-2 rounded-xl ${t.pass ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}>
                  <div className="font-medium">{t.pass ? "PASS" : "FAIL"} — {t.name}</div>
                  <div className="text-xs opacity-80">{t.details}</div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="text-xs text-slate-500 text-center">Built for Netbiss · Self‑Audit Calculator for Adobe Campaign V8 Acceleration Kit · Save state persists in your browser.</footer>
      </div>
    </div>
  );
}
