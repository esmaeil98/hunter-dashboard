import { ArrowUpRight, Clock, AlertTriangle, Archive } from "lucide-react";

/**
 * LeadBreakdownCard — the dashboard view of a single scored organizer.
 *
 * Design intent: a scientific instrument readout, not a generic SaaS card.
 * Numbers are set in a tabular monospace; boldness is spent in exactly one
 * place (the quartile accent). The signature element is the way MISSING
 * dimensions are drawn as a distinct hatched "no data" state — making the
 * engine's core rule ("missing != zero, never imputed") visible at a glance.
 *
 * Props: `lead` shaped like the API's FitResult joined with the Rich Profile.
 */

const QUARTILE = {
  Q4: { rule: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", tag: "Elite" },
  Q3: { rule: "bg-blue-500", chip: "bg-blue-50 text-blue-700 ring-blue-600/20", tag: "Strong" },
  Q2: { rule: "bg-amber-500", chip: "bg-amber-50 text-amber-700 ring-amber-600/20", tag: "Watch" },
  Q1: { rule: "bg-slate-400", chip: "bg-slate-100 text-slate-600 ring-slate-500/20", tag: "Low" },
};

const DECISION = {
  OUTREACH:      { icon: ArrowUpRight,   text: "Route to outreach",            cls: "bg-emerald-600 text-white" },
  QUEUE:         { icon: Clock,          text: "Add to nurture queue",         cls: "bg-blue-600 text-white" },
  MANUAL_REVIEW: { icon: AlertTriangle,  text: "Needs human review",           cls: "bg-amber-500 text-white" },
  ARCHIVE:       { icon: Archive,        text: "Archive · re-eval next event", cls: "bg-slate-600 text-white" },
};

function DimensionRow({ d }) {
  const weight = `${Math.round(d.weight * 100)}% weight`;

  if (!d.present) {
    return (
      <div className="py-2">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-500">{d.label}</span>
          <span className="font-mono text-xs font-medium text-amber-600">NO DATA</span>
        </div>
        <div
          className="mt-1.5 h-2 w-full rounded-full ring-1 ring-inset ring-amber-200"
          style={{ backgroundImage: "repeating-linear-gradient(45deg,#fef3c7,#fef3c7 5px,#fffbeb 5px,#fffbeb 10px)" }}
          aria-label={`${d.label}: no data, excluded from score`}
        />
        <div className="mt-1 font-mono text-xs text-slate-400">{weight} · excluded, not imputed</div>
      </div>
    );
  }

  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-slate-700">{d.label}</span>
        <span className="font-mono text-xs tabular-nums text-slate-900">{d.value.toFixed(2)}</span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-slate-800 transition-all duration-700 motion-reduce:transition-none"
          style={{ width: `${Math.round(d.value * 100)}%` }}
        />
      </div>
      <div className="mt-1 font-mono text-xs text-slate-400">{weight} · conf {d.confidence.toFixed(2)}</div>
    </div>
  );
}

function ConfidenceMeter({ value, gate = 0.6 }) {
  const ok = value >= gate;
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Data confidence</span>
        <span className={`font-mono text-xs tabular-nums ${ok ? "text-slate-700" : "text-amber-600"}`}>
          {value.toFixed(2)}
        </span>
      </div>
      <div className="relative mt-1.5 h-1.5 w-full rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-700 motion-reduce:transition-none ${ok ? "bg-slate-700" : "bg-amber-500"}`}
          style={{ width: `${Math.round(value * 100)}%` }}
        />
        <div className="absolute top-0 h-1.5 w-px bg-slate-400" style={{ left: `${gate * 100}%` }} title="confidence gate · 0.60" />
      </div>
    </div>
  );
}

export function LeadBreakdownCard({ lead = SAMPLE_Q4 }) {
  const q = QUARTILE[lead.quartile] ?? QUARTILE.Q1;
  const dec = DECISION[lead.decision] ?? DECISION.ARCHIVE;
  const DecIcon = dec.icon;
  const showWarnings = lead.decision === "MANUAL_REVIEW" || lead.reasons?.some((r) => /missing|below|cannot/i.test(r));

  return (
    <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      {/* quartile accent rule — the one bold element */}
      <div className={`h-1 w-full ${q.rule}`} />

      <div className="p-5">
        {/* header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="truncate text-xs font-medium uppercase tracking-wider text-slate-400">
              {lead.archetype} · {lead.ecosystem}
            </div>
            <h3 className="mt-0.5 truncate text-lg font-semibold text-slate-900">{lead.name}</h3>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-mono text-5xl font-semibold leading-none tracking-tight tabular-nums text-slate-900">
              {lead.fit_score ?? "—"}
            </div>
            <div className="mt-1 text-xs text-slate-400">Supsindex Fit / 100</div>
          </div>
        </div>

        {/* quartile chip */}
        <div className="mt-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${q.chip}`}>
            {lead.quartile} · {q.tag}
          </span>
        </div>

        {/* confidence */}
        <div className="mt-4">
          <ConfidenceMeter value={lead.data_confidence_factor} />
        </div>

        {/* dimensions */}
        <div className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
          {lead.dimensions.map((d) => (
            <DimensionRow key={d.key} d={d} />
          ))}
        </div>

        {/* warnings (audit trail) */}
        {showWarnings && lead.reasons?.length > 0 && (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 ring-1 ring-inset ring-amber-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" /> Why this needs a human
            </div>
            <ul className="mt-2 space-y-1">
              {lead.reasons.map((r, i) => (
                <li key={i} className="text-sm leading-snug text-amber-900">{r}</li>
              ))}
            </ul>
          </div>
        )}

        {/* footer: routing decision */}
        <div className="mt-5 flex items-center justify-between">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${dec.cls}`}>
            <DecIcon className="h-4 w-4" /> {dec.text}
          </span>
          <span className="font-mono text-xs text-slate-400">{lead.organizer_id}</span>
        </div>
      </div>
    </div>
  );
}

/* ---- sample data: mirrors the Python engine's Case A and Case B ---- */

const SAMPLE_Q4 = {
  organizer_id: "evb_org_12345",
  name: "Quantum Founders Lab",
  archetype: "accelerator",
  ecosystem: "Berlin, DE",
  fit_score: 77,
  quartile: "Q4",
  data_confidence_factor: 0.91,
  decision: "OUTREACH",
  dimensions: [
    { key: "volume",        label: "Funnel Volume",       weight: 0.30, value: 0.85, confidence: 0.99, present: true },
    { key: "centricity",    label: "Founder-Centricity",  weight: 0.25, value: 0.80, confidence: 0.86, present: true },
    { key: "authority",     label: "Ecosystem Authority", weight: 0.20, value: 0.75, confidence: 0.80, present: true },
    { key: "archetype_fit", label: "Archetype Alignment", weight: 0.15, value: 0.90, confidence: 0.95, present: true },
    { key: "calibration",   label: "Calibration Fit",     weight: 0.10, value: 1.00, confidence: 1.00, present: true },
  ],
  reasons: ["Scored on 5/5 dimensions with confidence 0.91."],
};

const SAMPLE_REVIEW = {
  organizer_id: "meetup_67890",
  name: "Indie Hackers Berlin",
  archetype: "meetup",
  ecosystem: "Berlin, DE",
  fit_score: 31,
  quartile: "Q2",
  data_confidence_factor: 0.57,
  decision: "MANUAL_REVIEW",
  dimensions: [
    { key: "volume",        label: "Funnel Volume",       weight: 0.30, value: 0.40, confidence: 0.55, present: true },
    { key: "centricity",    label: "Founder-Centricity",  weight: 0.25, value: 0.70, confidence: 0.60, present: true },
    { key: "authority",     label: "Ecosystem Authority", weight: 0.20, present: false },
    { key: "archetype_fit", label: "Archetype Alignment", weight: 0.15, present: false },
    { key: "calibration",   label: "Calibration Fit",     weight: 0.10, present: false },
  ],
  reasons: [
    "45% of scoring weight is missing (> 30% threshold).",
    "Aggregate data confidence 0.57 is below the gate of 0.60.",
    "Decision-maker contact confidence 0.00 is below the gate of 0.50.",
  ],
};

export default function Demo() {
  return (
    <div className="min-h-screen w-full bg-slate-100 p-6">
      <div className="mx-auto max-w-md space-y-5">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-400">
          Project Hunter · Lead Breakdown
        </p>
        <LeadBreakdownCard lead={SAMPLE_Q4} />
        <LeadBreakdownCard lead={SAMPLE_REVIEW} />
      </div>
    </div>
  );
}
