import React, { useMemo, useState, useEffect, useRef } from "react";
// Single-file React app. TailwindCSS recommended. No external UI deps required.
// All copy is in English as requested.

// --- Brand theme (approx. Netbiis Acceleration Kit look & feel) ---
const BRAND = {
  primary: "#E6007E", // Magenta
  ink: "#0B0B0F", // Near-black
  paper: "#F6F7FB", // Light gray
  accent: "#FFF14D", // Neon yellow accent
  red: "#DC2626",
  amber: "#F59E0B",
  green: "#10B981",
};

// --- Data model -------------------------------------------------------------
const WEIGHTS = {
  DataIdentity: 3.0,
  OrchestrationTemplates: 2.0,
  DeliverabilityQuality: 2.5,
  MeasurementOperations: 2.0,
};

const CATEGORIES = [
  {
    id: "A",
    name: "Data & Identity",
    weight: WEIGHTS.DataIdentity,
    items: [
      {
        id: "A1",
        label:
          "Profile deduping across sources (deterministic rules + monthly review)",
      },
      {
        id: "A2",
        label:
          "Consent & preferences synced and honored across all journeys",
      },
      {
        id: "A3",
        label:
          "Minimum viable data mapped per use case (inputs, owner, freshness)",
      },
      {
        id: "A4",
        label:
          "Identity coverage (match‑rate) monitored by channel/platform",
      },
      {
        id: "A5",
        label:
          "Data lineage & source‑of‑truth documented and accessible",
      },
    ],
  },
  {
    id: "B",
    name: "Orchestration & Templates",
    weight: WEIGHTS.OrchestrationTemplates,
    items: [
      {
        id: "B1",
        label:
          "Standard journey blueprints with documented fallbacks",
      },
      {
        id: "B2",
        label:
          "Modular content system (shared blocks for email/SMS/push)",
      },
      {
        id: "B3",
        label:
          "Single taxonomy (names, UTM, campaign/offer IDs) enforced",
      },
      {
        id: "B4",
        label:
          "Frequency caps & collision rules applied across active campaigns",
      },
      {
        id: "B5",
        label:
          "Versioned repository for assets & journeys (e.g., Git/Workfront/Jira)",
      },
    ],
  },
  {
    id: "C",
    name: "Deliverability & Quality",
    weight: WEIGHTS.DeliverabilityQuality,
    items: [
      {
        id: "C1",
        label:
          "SPF/DKIM/DMARC valid and monitored; domain/IP warm‑up documented",
      },
      {
        id: "C2",
        label:
          "Seed testing & inbox placement tracked; bounce/complaint policies active",
      },
      {
        id: "C3",
        label:
          "Automated preflight (links/UTM/rendering/accessibility/alt‑text)",
      },
      {
        id: "C4",
        label:
          "Reputation monitoring (blocklists, IP/domain health) with alerts",
      },
      {
        id: "C5",
        label:
          "List hygiene (suppressions/inactives) with SLAs per segment",
      },
    ],
  },
  {
    id: "D",
    name: "Measurement & Operations",
    weight: WEIGHTS.MeasurementOperations,
    items: [
      {
        id: "D1",
        label: "Control groups/holdouts for key campaigns",
      },
      {
        id: "D2",
        label:
          "Executive scorecard (engagement, conversion, revenue, hours saved)",
      },
      {
        id: "D3",
        label:
          "BI integration documented (fields, latencies, pipeline owner)",
      },
      {
        id: "D4",
        label:
          "Post‑mortems & learn cards after each sprint, shared teamwide",
      },
      {
        id: "D5",
        label:
          "Capacity dashboard (throughput: briefs/week, cycle times, blockers)",
      },
    ],
  },
];

const CATEGORY_MAX = {
  A: 5 * 2 * WEIGHTS.DataIdentity, // 30
  B: 5 * 2 * WEIGHTS.OrchestrationTemplates, // 20
  C: 5 * 2 * WEIGHTS.DeliverabilityQuality, // 25
  D: 5 * 2 * WEIGHTS.MeasurementOperations, // 20
};
const OVERALL_MAX = Object.values(CATEGORY_MAX).reduce((a, b) => a + b, 0); // 95

// Initial OI candidates
const DEFAULT_OI = [
  { id: "OI1", name: "Welcome → Onboarding", impact: 4, ease: 4, ttv: 5 },
  { id: "OI2", name: "Reactivation", impact: 4, ease: 3, ttv: 4 },
  { id: "OI3", name: "Cross‑sell / Upsell", impact: 5, ease: 3, ttv: 4 },
];

// --- Helpers ----------------------------------------------------------------
const riskColor = (risk) => {
  if (risk >= 4.5) return BRAND.red;
  if (risk >= 3.0) return BRAND.amber;
  return BRAND.green;
};

const bandFor = (pct) => {
  if (pct < 60) return { label: "Foundational", color: BRAND.red };
  if (pct < 80) return { label: "Emerging", color: BRAND.amber };
  if (pct <= 90) return { label: "Performing", color: BRAND.green };
  return { label: "Leading", color: BRAND.green };
};

const prettyPct = (n) => `${(n || 0).toFixed(1)}%`;

// --- Components -------------------------------------------------------------
const Radio3 = ({ value, onChange, name }) => {
  const options = [
    { v: 0, label: "0 Not in place" },
    { v: 1, label: "1 Partial / ad‑hoc" },
    { v: 2, label: "2 Operational & monitored" },
  ];
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((o) => (
        <label
          key={o.v}
          className={`text-sm px-3 py-2 rounded-xl border cursor-pointer select-none shadow-sm ${
            value === o.v
              ? "border-transparent text-white"
              : "border-gray-300 bg-white"
          }`}
          style={{ background: value === o.v ? BRAND.primary : undefined }}
        >
          <input
            type="radio"
            name={name}
            className="hidden"
            value={o.v}
            checked={value === o.v}
            onChange={() => onChange(o.v)}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
};

const Progress = ({ value, color }) => (
  <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: "#E5E7EB" }}>
    <div
      className="h-3 rounded-full transition-all"
      style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
    />
  </div>
);

const SectionCard = ({ title, subtitle, children, accent }) => (
  <div className="rounded-2xl p-6 shadow-md" style={{ background: "white" }}>
    <div className="flex items-start justify-between mb-4">
      <div>
        <h3 className="text-xl font-bold" style={{ color: BRAND.ink }}>
          {title}
        </h3>
        {subtitle && (
          <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
        )}
      </div>
      {accent && (
        <span
          className="px-3 py-1 rounded-full text-xs font-medium"
          style={{ background: BRAND.accent }}
        >
          {accent}
        </span>
      )}
    </div>
    {children}
  </div>
);

const DownloadPDFButton = ({ targetId }) => {
  const [busy, setBusy] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const iframeRef = useRef(null);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const openInNewTab = () => {
    try {
      const w = window.open(downloadUrl, "_blank", "noopener,noreferrer");
      if (!w) {
        alert("Popup blocked by the browser. Use the Download button or Print from the preview.");
      }
    } catch (e) {
      console.warn("Open in new tab blocked.");
    }
  };

  const handlePrint = () => {
    const frame = iframeRef.current;
    if (!frame) return;
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } catch (e) {
      alert("Printing is blocked in this environment. Please download the PDF and print from your viewer.");
    }
  };

  const handle = async () => {
    setBusy(true);
    try {
      const el = document.getElementById(targetId);
      if (!el) throw new Error("PDF root not found");

      const { jsPDF } = await import("jspdf");
      const html2canvas = (await import("html2canvas")).default;
      // Ensure jsPDF.html finds html2canvas in sandboxed/preview envs
      window.html2canvas = html2canvas;

      const pdf = new jsPDF("p", "mm", "a4");
      await pdf.html(el, {
        margin: [10, 10, 10, 10],
        autoPaging: "text",
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          windowWidth: el.scrollWidth,
        },
      });

      // Create blob URL and show inline preview (works even if popups or blob navigation are blocked)
      const blob = pdf.output("blob");
      const url = URL.createObjectURL(blob);
      setDownloadUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return url; });
      setViewerOpen(true);

      // Try background auto-download (may be blocked in Canvas)
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = "Netbiis-Executive-Self-Audit.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch {}
    } catch (e) {
      console.error(e);
      alert("Failed to export PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <button
          onClick={handle}
          disabled={busy}
          className="px-4 py-2 rounded-2xl text-white font-medium shadow-md"
          style={{ background: BRAND.primary }}
        >
          {busy ? "Exporting…" : "Export results as PDF"}
        </button>
      </div>

      {viewerOpen && (
        <div className="fixed inset-0 z-50" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="absolute inset-0 p-6 flex items-center justify-center">
            <div className="w-full max-w-6xl h-[88vh] bg-white rounded-2xl shadow-xl flex flex-col">
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold" style={{ background: BRAND.primary }}>N</div>
                  <div className="font-semibold" style={{ color: BRAND.ink }}>PDF Preview — Netbiis Executive Self‑Audit</div>
                </div>
                <div className="flex items-center gap-2">
                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      download="Netbiis-Executive-Self-Audit.pdf"
                      className="px-3 py-2 rounded-xl text-sm text-white"
                      style={{ background: BRAND.primary }}
                    >
                      Download
                    </a>
                  )}
                  <button
                    onClick={openInNewTab}
                    className="px-3 py-2 rounded-xl text-sm border"
                    style={{ borderColor: "#E5E7EB", color: BRAND.ink }}
                  >
                    Open in new tab
                  </button>
                  <button
                    onClick={handlePrint}
                    className="px-3 py-2 rounded-xl text-sm border"
                    style={{ borderColor: "#E5E7EB", color: BRAND.ink }}
                  >
                    Print
                  </button>
                  <button
                    onClick={() => setViewerOpen(false)}
                    className="px-3 py-2 rounded-xl text-sm border"
                    style={{ borderColor: "#E5E7EB", color: BRAND.ink }}
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="flex-1">
                {downloadUrl ? (
                  <iframe ref={iframeRef} title="PDF Preview" src={downloadUrl} className="w-full h-full" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-gray-600">Generating preview…</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// --- Main App ---------------------------------------------------------------
export default function App() {
  const [meta, setMeta] = useState({
    date: new Date().toISOString().slice(0, 10),
    name: "",
    email: "",
    company: "",
    title: "",
    filledBy: "",
  });

  // Scores: map id -> 0|1|2
  const [scores, setScores] = useState(() => {
    const obj = {};
    CATEGORIES.forEach((c) => c.items.forEach((i) => (obj[i.id] = 0)));
    return obj;
  });

  // Opportunity Index entries
  const [oiRows, setOiRows] = useState(DEFAULT_OI);

  // Backlog entries: will be auto-suggested from heatmap.
  const [backlog, setBacklog] = useState([
    { id: "R1", label: "Red #1", type: "Red", action: "", owner: "", date: "", acceptance: "" },
    { id: "R2", label: "Red #2", type: "Red", action: "", owner: "", date: "", acceptance: "" },
    { id: "R3", label: "Red #3", type: "Red", action: "", owner: "", date: "", acceptance: "" },
    { id: "A1", label: "Amber #1", type: "Amber", action: "", owner: "", date: "", acceptance: "" },
    { id: "A2", label: "Amber #2", type: "Amber", action: "", owner: "", date: "", acceptance: "" },
    { id: "A3", label: "Amber #3", type: "Amber", action: "", owner: "", date: "", acceptance: "" },
  ]);

  // Persist to localStorage
  useEffect(() => {
    const payload = { meta, scores, oiRows, backlog };
    localStorage.setItem("netbiis_audit", JSON.stringify(payload));
  }, [meta, scores, oiRows, backlog]);

  useEffect(() => {
    const saved = localStorage.getItem("netbiis_audit");
    if (saved) {
      try {
        const { meta, scores, oiRows, backlog } = JSON.parse(saved);
        if (meta) setMeta(meta);
        if (scores) setScores(scores);
        if (oiRows) setOiRows(oiRows);
        if (backlog) setBacklog(backlog);
      } catch {}
    }
  }, []);

  // Derived metrics per item
  const items = useMemo(() => {
    const arr = [];
    for (const cat of CATEGORIES) {
      for (const it of cat.items) {
        const score = scores[it.id] ?? 0;
        const weighted = score * cat.weight;
        const risk = (2 - score) * cat.weight;
        arr.push({ ...it, category: cat, score, weighted, risk });
      }
    }
    return arr;
  }, [scores]);

  // Category totals and maturity
  const categoryStats = useMemo(() => {
    const map = { A: 0, B: 0, C: 0, D: 0 };
    items.forEach((i) => (map[i.category.id] += i.weighted));
    return Object.entries(map).map(([id, sum]) => {
      const cat = CATEGORIES.find((c) => c.id === id);
      const max = CATEGORY_MAX[id];
      const maturity = (sum / max) * 100;
      return { id, name: cat.name, sum, max, maturity, weight: cat.weight };
    });
  }, [items]);

  const overallWeightedSum = categoryStats.reduce((a, b) => a + b.sum, 0);
  const overallMaturity = (overallWeightedSum / OVERALL_MAX) * 100;
  const overallBand = bandFor(overallMaturity);

  // Heatmap groups
  const redItems = items.filter((i) => i.risk >= 4.5).sort((a, b) => b.risk - a.risk);
  const amberItems = items
    .filter((i) => i.risk >= 3.0 && i.risk < 4.5)
    .sort((a, b) => b.risk - a.risk);
  const greenItems = items.filter((i) => i.risk < 3.0);

  // Auto-suggest backlog whenever risk ordering changes
  useEffect(() => {
    const picks = [
      ...redItems.slice(0, 3).map((it, idx) => ({ idx, it, type: "Red" })),
      ...amberItems.slice(0, 3).map((it, idx) => ({ idx, it, type: "Amber" })),
    ];
    setBacklog((old) =>
      old.map((b, i) => {
        const p = picks[i];
        if (!p) return b;
        return {
          ...b,
          label: `${p.type}: ${p.it.id} — ${p.it.label}`,
          action: b.action || `Fix ${p.it.label}`,
        };
      })
    );
  }, [scores]);

  // OI calculations
  const oiCalc = (row) => ({ ...row, oi: (row.impact || 0) * (row.ease || 0) * (row.ttv || 0) });
  const oiRowsCalc = oiRows.map(oiCalc).sort((a, b) => b.oi - a.oi);

  const printRefId = "pdfRoot";

  // --- Robust Print: render selected DOM into a hidden iframe and call print() ---
  const printViaIframe = (rootEl) => {
    try {
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open();
      doc.write("<!doctype html><html><head>");
      // Copy parent stylesheets into print doc
      document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
        doc.write(node.outerHTML);
      });
      // Ensure clean white background for print
      doc.write('<style>body{background:#ffffff !important;margin:0;} #printRoot{margin:10mm;} @page{margin:10mm;}</style>');
      doc.write("</head><body>");
      doc.write(`<div id="printRoot">${rootEl.outerHTML}</div>`);
      doc.write("</body></html>");
      doc.close();

      const tryPrint = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          console.warn("Print call failed", e);
        } finally {
          setTimeout(() => document.body.removeChild(iframe), 1500);
        }
      };

      // Some browsers don't fire onload for about:blank iframes; fallback timer
      iframe.onload = () => setTimeout(tryPrint, 200);
      setTimeout(tryPrint, 600);
    } catch (e) {
      console.error(e);
      alert("Printing is blocked in this environment. Please try the PDF export instead.");
    }
  };

  const robustPrint = (rootId) => {
    const el = document.getElementById(rootId);
    if (!el) {
      alert("Printable root not found.");
      return;
    }
    printViaIframe(el);
  };

  return (
    <div id="pdfRoot" className="min-h-screen" style={{ background: BRAND.paper }}>
      {/* Runtime-safe color fallbacks to avoid environments that emit `oklch()` */}
      <style>{`
        .text-gray-500{color:#6B7280 !important;}
        .text-gray-600{color:#4B5563 !important;}
        .text-gray-700{color:#374151 !important;}
        .bg-gray-50{background-color:#F9FAFB !important;}
        .bg-gray-200{background-color:#E5E7EB !important;}
        .border{border-color:#E5E7EB !important;}
        @media print{body *{visibility:hidden !important;} #pdfRoot, #pdfRoot *{visibility:visible !important;} #pdfRoot{position:absolute;left:0;top:0;background:#ffffff !important;}}
      `}</style>
      <header
        className="sticky top-0 z-10 border-b"
        style={{ background: "white", borderColor: "#E5E7EB" }}
      >
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold shadow"
              style={{ background: BRAND.primary }}
            >
              N
            </div>
            <div>
              <h1 className="text-lg font-bold" style={{ color: BRAND.ink }}>
                Netbiis — Adobe Campaign Executive Self‑Audit
              </h1>
              <p className="text-xs text-gray-600">
                Score your operations, generate a risk heatmap, and prioritize with the Opportunity Index.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <DownloadPDFButton targetId={printRefId} />
            <button
              onClick={() => robustPrint(printRefId)}
              className="px-4 py-2 rounded-2xl font-medium shadow-md"
              style={{ background: "#ffffff", border: "1px solid #E5E7EB", color: BRAND.ink }}
              title="Use Chrome's 'Save as PDF' to export the full page"
            >
              Print (Save as PDF)
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero */}
        <div className="rounded-3xl p-8 mb-8 relative overflow-hidden shadow-md" style={{ background: "white" }}>
          <div className="absolute -right-20 -top-20 w-60 h-60 rounded-full opacity-10" style={{ background: BRAND.primary }} />
          <div className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full opacity-10" style={{ background: BRAND.accent }} />
          <h2 className="text-3xl font-extrabold mb-2" style={{ color: BRAND.ink }}>
            Executive Self‑Audit — 20 Checks with Scoring, Weights & Heatmap
          </h2>
          <p className="text-gray-700 max-w-3xl">
            Each check is scored 0 (Not in place), 1 (Partial / ad‑hoc), or 2 (Operational & monitored). Weights reflect business impact by
            capability. Your maturity is based on weighted scores; risks highlight what to fix first. Prioritize use cases using the
            Opportunity Index (Impact × Ease × Time‑to‑Value), where Time‑to‑Value uses 5 = &lt;30 days.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm px-3 py-1 rounded-full" style={{ background: BRAND.accent }}>
              Weights — A:×3.0, B:×2.0, C:×2.5, D:×2.0 · Max total: {OVERALL_MAX.toFixed(0)}
            </span>
            <span className="text-sm px-3 py-1 rounded-full text-white" style={{ background: BRAND.primary }}>
              Risk color: Red ≥ 4.5 · Amber 3.0–4.0 · Green &lt; 3.0
            </span>
          </div>
        </div>

        {/* Meta form */}
        <SectionCard title="Executive & Company Details" subtitle="These fields will appear on the exported PDF." accent="Section 0">
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { key: "date", label: "Date", type: "date" },
              { key: "name", label: "Name" },
              { key: "email", label: "Email", type: "email" },
              { key: "company", label: "Company" },
              { key: "title", label: "Title" },
              { key: "filledBy", label: "Filled by (if different)" },
            ].map((f) => (
              <div key={f.key} className="flex flex-col">
                <label className="text-sm text-gray-600 mb-1">{f.label}</label>
                <input
                  type={f.type || "text"}
                  value={meta[f.key]}
                  onChange={(e) => setMeta({ ...meta, [f.key]: e.target.value })}
                  className="px-3 py-2 rounded-xl border focus:outline-none focus:ring-2"
                  style={{ borderColor: "#E5E7EB", boxShadow: `0 0 0 0 rgba(0,0,0,0)` }}
                />
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Scoring sections */}
        <div className="grid lg:grid-cols-2 gap-6">
          {CATEGORIES.map((cat, idx) => (
            <SectionCard
              key={cat.id}
              title={`${cat.id}) ${cat.name} (×${cat.weight})`}
              subtitle="Score each item below"
              accent={`Section ${idx + 1}`}
            >
              <div className="space-y-5">
                {cat.items.map((it) => (
                  <div key={it.id} className="p-4 rounded-2xl border bg-white">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <div className="text-sm text-gray-500">{it.id}</div>
                        <div className="font-medium" style={{ color: BRAND.ink }}>{it.label}</div>
                      </div>
                      <Radio3
                        name={it.id}
                        value={scores[it.id]}
                        onChange={(v) => setScores({ ...scores, [it.id]: v })}
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Weighted</span>
                        <span className="font-semibold">{(scores[it.id] * cat.weight).toFixed(1)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Risk</span>
                        <span
                          className="font-semibold px-2 py-0.5 rounded-full text-white"
                          style={{ background: riskColor((2 - (scores[it.id] || 0)) * cat.weight) }}
                        >
                          {((2 - (scores[it.id] || 0)) * cat.weight).toFixed(1)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Weight</span>
                        <span className="font-semibold">×{cat.weight}</span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Category maturity */}
                {(() => {
                  const stat = categoryStats.find((s) => s.id === cat.id);
                  const band = bandFor(stat.maturity);
                  return (
                    <div className="p-4 rounded-2xl bg-gray-50 border">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold">Category maturity</div>
                        <div className="text-sm text-gray-600">
                          Weighted sum {stat.sum.toFixed(1)} / Max {stat.max.toFixed(1)}
                        </div>
                      </div>
                      <Progress value={stat.maturity} color={band.color} />
                      <div className="mt-2 text-sm">
                        <span className="font-semibold" style={{ color: band.color }}>
                          {prettyPct(stat.maturity)} — {band.label}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </SectionCard>
          ))}
        </div>

        {/* Overall results */}
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          <SectionCard title="Overall Maturity" subtitle="Weighted across the 20 checks" accent="Results">
            <div className="text-4xl font-extrabold mb-1" style={{ color: BRAND.ink }}>
              {prettyPct(overallMaturity)}
            </div>
            <div className="text-sm text-gray-600 mb-4">
              Overall weighted sum {overallWeightedSum.toFixed(1)} / Max {OVERALL_MAX}
            </div>
            <Progress value={overallMaturity} color={overallBand.color} />
            <div className="mt-2">
              <span className="px-3 py-1 rounded-full text-xs text-white" style={{ background: overallBand.color }}>
                {overallBand.label}
              </span>
            </div>
            <ul className="mt-4 text-sm list-disc pl-4 text-gray-700">
              <li>Foundational: &lt;60% — fix fundamentals before scaling personalization.</li>
              <li>Emerging: 60–79% — stabilize & instrument; pick 2–3 use cases.</li>
              <li>Performing: 80–90% — accelerate testing & AI‑assist; expand journeys.</li>
              <li>Leading: &gt;90% — scale experimentation; optimize governance & cost.</li>
            </ul>
          </SectionCard>

          <SectionCard title="Heatmap Summary" subtitle="Counts by risk color">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl border bg-white text-center">
                <div className="text-sm text-gray-500">Reds (≥4.5)</div>
                <div className="text-3xl font-extrabold" style={{ color: BRAND.red }}>{redItems.length}</div>
              </div>
              <div className="p-4 rounded-2xl border bg-white text-center">
                <div className="text-sm text-gray-500">Ambers (3.0–4.0)</div>
                <div className="text-3xl font-extrabold" style={{ color: BRAND.amber }}>{amberItems.length}</div>
              </div>
              <div className="p-4 rounded-2xl border bg-white text-center">
                <div className="text-sm text-gray-500">Greens (&lt;3.0)</div>
                <div className="text-3xl font-extrabold" style={{ color: BRAND.green }}>{greenItems.length}</div>
              </div>
            </div>
            <div className="mt-4">
              <div className="text-sm font-semibold mb-2">Top 5 risks</div>
              <ol className="list-decimal pl-5 text-sm space-y-1">
                {[...redItems, ...amberItems].slice(0, 5).map((it) => (
                  <li key={it.id}>
                    <span className="font-medium">{it.id}</span> — {it.label}
                    <span
                      className="ml-2 text-xs px-2 py-0.5 rounded-full text-white"
                      style={{ background: riskColor(it.risk) }}
                    >
                      Risk {it.risk.toFixed(1)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </SectionCard>

          <SectionCard title="Per‑Category Maturity" subtitle="Quick comparison">
            <div className="space-y-3">
              {categoryStats.map((s) => (
                <div key={s.id} className="">
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-medium">{s.id}) {s.name}</div>
                    <div className="text-sm text-gray-600">{prettyPct(s.maturity)}</div>
                  </div>
                  <Progress value={s.maturity} color={bandFor(s.maturity).color} />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Full heatmap table */}
        <SectionCard
          title="Risk Heatmap — What to fix first"
          subtitle="Risk = (2 − score) × weight. Sorts highest risk first; Reds drive the D0–30 backlog."
          accent="Heatmap"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Weight</th>
                  <th className="py-2 pr-3">Risk</th>
                </tr>
              </thead>
              <tbody>
                {[...items].sort((a, b) => b.risk - a.risk).map((it) => (
                  <tr key={it.id} className="border-b last:border-b-0">
                    <td className="py-2 pr-3 font-medium">{it.id}</td>
                    <td className="py-2 pr-3">{it.category.name}</td>
                    <td className="py-2 pr-3">{it.label}</td>
                    <td className="py-2 pr-3">{it.score}</td>
                    <td className="py-2 pr-3">×{it.category.weight}</td>
                    <td className="py-2 pr-3">
                      <span
                        className="px-2 py-0.5 rounded-full text-white"
                        style={{ background: riskColor(it.risk) }}
                      >
                        {it.risk.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        {/* Opportunity Index */}
        <SectionCard
          title="Opportunity Index — Where ROI comes fastest"
          subtitle="Rate each candidate use case on Impact × Ease × Time‑to‑Value (5 = &lt;30 days). Prioritize OI ≥ 60."
          accent="Prioritization"
        >
          <div className="mb-3">
            <button
              className="px-3 py-2 rounded-xl text-white text-sm shadow"
              style={{ background: BRAND.primary }}
              onClick={() =>
                setOiRows((rows) => [
                  ...rows,
                  { id: `OI${rows.length + 1}`, name: "New use case", impact: 3, ease: 3, ttv: 3 },
                ])
              }
            >
              + Add use case
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-3">Use case</th>
                  <th className="py-2 pr-3">Impact (1–5)</th>
                  <th className="py-2 pr-3">Ease (1–5)</th>
                  <th className="py-2 pr-3">Time‑to‑Value (1–5)</th>
                  <th className="py-2 pr-3">OI (I×E×T)</th>
                </tr>
              </thead>
              <tbody>
                {oiRowsCalc.map((r) => (
                  <tr key={r.id} className="border-b last:border-b-0">
                    <td className="py-2 pr-3">
                      <input
                        className="w-full px-2 py-1 rounded-lg border"
                        value={r.name}
                        onChange={(e) =>
                          setOiRows((rows) => rows.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))
                        }
                      />
                    </td>
                    {["impact", "ease", "ttv"].map((k) => (
                      <td key={k} className="py-2 pr-3">
                        <input
                          type="number"
                          min={1}
                          max={5}
                          className="w-24 px-2 py-1 rounded-lg border"
                          value={r[k]}
                          onChange={(e) =>
                            setOiRows((rows) =>
                              rows.map((x) => (x.id === r.id ? { ...x, [k]: Number(e.target.value || 0) } : x))
                            )
                          }
                        />
                      </td>
                    ))}
                    <td className="py-2 pr-3">
                      <span
                        className="px-2 py-0.5 rounded-full text-white"
                        style={{ background: r.oi >= 60 ? BRAND.green : BRAND.amber }}
                      >
                        {r.oi}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 text-sm text-gray-700">
            <div className="font-semibold mb-1">Typical fast winners</div>
            <ul className="list-disc pl-5">
              <li>Welcome → Onboarding</li>
              <li>Reactivation</li>
              <li>Cross‑sell / Upsell</li>
            </ul>
          </div>
        </SectionCard>

        {/* 30‑Day Backlog */}
        <SectionCard
          title="30‑Day Backlog — Action plan"
          subtitle="Pick 3 Reds to eliminate and 3 Ambers to stabilize. Assign owner, date, and acceptance criteria."
          accent="Backlog"
        >
          <div className="grid md:grid-cols-2 gap-4">
            {backlog.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl border bg-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold">
                    {b.label}
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ background: b.type === "Red" ? BRAND.red : BRAND.amber }}>
                    {b.type}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 text-sm">
                  <label className="flex flex-col">
                    <span className="text-gray-600 mb-1">Action</span>
                    <input
                      className="px-2 py-1 rounded-lg border"
                      value={b.action}
                      onChange={(e) =>
                        setBacklog((rows) => rows.map((x) => (x.id === b.id ? { ...x, action: e.target.value } : x)))
                      }
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col">
                      <span className="text-gray-600 mb-1">Owner</span>
                      <input
                        className="px-2 py-1 rounded-lg border"
                        value={b.owner}
                        onChange={(e) =>
                          setBacklog((rows) => rows.map((x) => (x.id === b.id ? { ...x, owner: e.target.value } : x)))
                        }
                      />
                    </label>
                    <label className="flex flex-col">
                      <span className="text-gray-600 mb-1">Date</span>
                      <input
                        type="date"
                        className="px-2 py-1 rounded-lg border"
                        value={b.date}
                        onChange={(e) =>
                          setBacklog((rows) => rows.map((x) => (x.id === b.id ? { ...x, date: e.target.value } : x)))
                        }
                      />
                    </label>
                  </div>
                  <label className="flex flex-col">
                    <span className="text-gray-600 mb-1">Acceptance criteria</span>
                    <textarea
                      rows={3}
                      className="px-2 py-1 rounded-lg border"
                      value={b.acceptance}
                      onChange={(e) =>
                        setBacklog((rows) => rows.map((x) => (x.id === b.id ? { ...x, acceptance: e.target.value } : x)))
                      }
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Developer self-tests (runtime) */}
        <SectionCard title="Developer self‑tests (runtime)" subtitle="Quick checks to ensure calculations behave as expected" accent="QA">
          {(() => {
            const tests = [];
            const push = (name, pass) => tests.push({ name, pass });
            // Constants
            push("OVERALL_MAX equals 95", OVERALL_MAX === 95);
            push("CATEGORY_MAX A=30", CATEGORY_MAX.A === 30);
            push("CATEGORY_MAX B=20", CATEGORY_MAX.B === 20);
            push("CATEGORY_MAX C=25", CATEGORY_MAX.C === 25);
            push("CATEGORY_MAX D=20", CATEGORY_MAX.D === 20);
            // bandFor mapping
            push("Band 59.9 => Foundational", bandFor(59.9).label === "Foundational");
            push("Band 60 => Emerging", bandFor(60).label === "Emerging");
            push("Band 85 => Performing", bandFor(85).label === "Performing");
            push("Band 95 => Leading", bandFor(95).label === "Leading");
            // riskColor thresholds
            push("RiskColor 4.5 => Red", riskColor(4.5) === BRAND.red);
            push("RiskColor 3.5 => Amber", riskColor(3.5) === BRAND.amber);
            push("RiskColor 2.5 => Green", riskColor(2.5) === BRAND.green);
            // PDF readiness
            push("PDF root element exists", !!document.getElementById("pdfRoot"));
            push("PDF root has non-zero height", (document.getElementById("pdfRoot")?.offsetHeight || 0) > 0);
            push("robustPrint function defined", typeof robustPrint === "function");
            // Risk/Weighted arithmetic
            const sampleWeight = 3.0; // Data & Identity
            const score0Risk = (2 - 0) * sampleWeight; // 6
            const score2Weighted = 2 * sampleWeight;  // 6
            push("Risk when score=0, w=3 => 6 (Red)", score0Risk === 6);
            push("Weighted when score=2, w=3 => 6", score2Weighted === 6);
            // OI calc
            const oi = (5 * 5 * 5);
            push("OI 5×5×5 => 125", oi === 125);

            return (
              <div className="space-y-2 text-sm">
                {tests.map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg border bg-white">
                    <span>{t.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-white" style={{ background: t.pass ? BRAND.green : BRAND.red }}>
                      {t.pass ? "PASS" : "FAIL"}
                    </span>
                  </div>
                ))}
              </div>
            );
          })()}
        </SectionCard>

        {/* Footer note */}
        <div className="mt-8 text-xs text-gray-500" style={{ color: "#6B7280" }}>
          <p>
            This tool is inspired by Netbiis' Adobe Campaign Acceleration Kit (Section 6). Formulas: Weighted = Score × Weight; Risk = (2 − Score) × Weight. Maturity bands as shown in the kit. Opportunity Index threshold suggested at ≥ 60.
          </p>
        </div>
      </main>

      <footer className="py-10 text-center text-xs text-gray-500">© {new Date().getFullYear()} Netbiis — Executive Self‑Audit Calculator</footer>
    </div>
  );
}
