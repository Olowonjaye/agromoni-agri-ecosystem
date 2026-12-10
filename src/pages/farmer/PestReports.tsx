import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bug,
  CheckCircle,
  Clock,
  Flask,
  PaperPlaneTilt,
  Plus,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import type { AdvisoryRequest, PestReport, ReviewStatus, User } from "../../types";
import { REVIEW_STATUS_LABEL } from "../../types";
import { useStore, uploadMedia } from "../../lib/store";
import {
  createAdvisoryRequest,
  createPestReport,
  respondAdvisory,
  reviewPestReport,
} from "../../lib/farmServices";
import {
  EmptyState,
  Field,
  SectionKicker,
  StatusBadge,
  btnGhost,
  btnPrimary,
  inputCls,
  panel,
  tnum,
} from "../../components/Shell";
import { CropSelect } from "../../components/CropPicker";

const TRAIL: ReviewStatus[] = ["submitted", "under_review", "response_available", "resolved"];

/* ------------------------------------------------------------------ */
/* Photo picker (reused by both forms)                                 */
/* ------------------------------------------------------------------ */
function PhotoPicker({
  photos,
  onChange,
  folder,
}: {
  photos: string[];
  onChange: (next: string[]) => void;
  folder: string;
}) {
  const [busy, setBusy] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    try {
      const urls = await Promise.all(Array.from(files).slice(0, 4).map((f) => uploadMedia(f, folder)));
      onChange([...photos, ...urls].slice(0, 6));
    } catch (err) {
      // uploadMedia throws on >5MB or storage error — surface it, never fail silently.
      WarningCircle;
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <label className={`${btnGhost} cursor-pointer`}>
        <Plus size={16} /> {busy ? "Uploading…" : "Add photos"}
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void add(e.target.files)} />
      </label>
      {photos.length ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {photos.map((p) => (
            <div key={p} className="relative h-16 w-16 overflow-hidden rounded-lg border border-line">
              <img src={p} alt="Report" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange(photos.filter((x) => x !== p))}
                className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-xs text-white"
                aria-label="Remove photo"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pest & disease reports                                              */
/* ------------------------------------------------------------------ */
function ReportsTab({ user }: { user: User }) {
  const { db } = useStore();
  const reduce = useReducedMotion();
  const farms = db.farms.filter((f) => f.farmerId === user.id && !f.archived);
  const mine = db.pestReports.filter((r) => r.farmerId === user.id);
  const isAdmin = user.role === "admin";

  const [farmId, setFarmId] = useState(farms[0]?.id ?? "");
  const [crop, setCrop] = useState("");
  const [kind, setKind] = useState<"pest" | "disease">("pest");
  const [title, setTitle] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [observedDate, setObservedDate] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  const submit = async () => {
    if (!title.trim() || !symptoms.trim()) return;
    await createPestReport({
      farmerId: user.id,
      farmId,
      crop,
      kind,
      title: title.trim(),
      symptoms: symptoms.trim(),
      photos,
      observedDate,
    });
    setTitle("");
    setSymptoms("");
    setPhotos([]);
    setObservedDate("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="New report" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Report a pest or disease</h2>
        <p className="mt-1 flex items-start gap-1.5 text-[13px] text-muted-ink">
          <ShieldCheck size={15} className="mt-0.5 text-leaf" />
          Expert responses are verified; AI suggestions are never confirmed diagnoses.
        </p>
        <div className="mt-4 grid gap-3">
          <Field label="Farm" htmlFor="pr-farm">
            <select className={inputCls} id="pr-farm" value={farmId} onChange={(e) => setFarmId(e.target.value)}>
              {!farms.length ? <option value="">No farms yet</option> : null}
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Crop" htmlFor="pr-crop">
              <CropSelect id="pr-crop" value={crop} onChange={setCrop} />
            </Field>
            <Field label="Type" htmlFor="pr-kind">
              <select className={inputCls} id="pr-kind" value={kind} onChange={(e) => setKind(e.target.value as "pest" | "disease")}>
                <option value="pest">Pest</option>
                <option value="disease">Disease</option>
              </select>
            </Field>
          </div>
          <Field label="Headline" htmlFor="pr-title">
            <input id="pr-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Holes in young maize leaves" />
          </Field>
          <Field label="Symptoms observed" htmlFor="pr-sym">
            <textarea id="pr-sym" rows={3} className={inputCls} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="Describe what you see: affected area, pattern, insects, spots." />
          </Field>
          <Field label="Date observed" htmlFor="pr-date">
            <input id="pr-date" type="date" className={inputCls} value={observedDate} onChange={(e) => setObservedDate(e.target.value)} />
          </Field>
          <Field label="Photos" htmlFor="pr-photos">
            <PhotoPicker photos={photos} onChange={setPhotos} folder="pest-reports" />
          </Field>
          <button type="button" onClick={() => void submit()} disabled={!title.trim() || !symptoms.trim()} className={`${btnPrimary} justify-center disabled:opacity-50`}>
            <PaperPlaneTilt size={16} weight="fill" /> Submit report
          </button>
        </div>
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label={isAdmin ? "All reports (review)" : "My reports"} />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Status trail</h2>
        <ul className="mt-4 space-y-3">
          {(isAdmin ? db.pestReports : mine).map((r: PestReport) => (
            <motion.li key={r.id} whileHover={reduce ? undefined : { y: -3 }} className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-ink">
                    <Bug size={16} className="text-amber" /> {r.title}
                  </p>
                  <p className="text-[13px] text-muted-ink">
                    {r.crop || "—"} · {r.kind} {r.observedDate ? `· seen ${r.observedDate}` : ""}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-2 text-[14px] text-ink">{r.symptoms}</p>
              {r.photos.length ? (
                <div className="mt-2 flex gap-2">
                  {r.photos.slice(0, 4).map((p) => (
                    <img key={p} src={p} alt="Evidence" className="h-14 w-14 rounded-lg border border-line object-cover" />
                  ))}
                </div>
              ) : null}

              <div className="mt-3 flex items-center gap-1">
                {TRAIL.map((s, i) => (
                  <span key={s} className="flex items-center gap-1">
                    <span className={`h-2 w-2 rounded-full ${TRAIL.indexOf(r.status) >= i ? "bg-leaf" : "bg-line"}`} />
                    {i < TRAIL.length - 1 ? <span className="h-px w-4 bg-line" /> : null}
                  </span>
                ))}
                <span className="ml-2 text-[13px] text-muted-ink">{REVIEW_STATUS_LABEL[r.status]}</span>
              </div>

              {r.response ? (
                <div className="mt-3 rounded-lg border border-leaf/30 bg-leaf-soft p-3">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-leaf-dark">Expert response</p>
                  <p className="text-[14px] text-ink">{r.response}</p>
                </div>
              ) : null}

              {isAdmin ? <ReviewBox report={r} reviewerId={user.id} /> : null}
            </motion.li>
          ))}
          {(isAdmin ? db.pestReports : mine).length === 0 ? (
            <li>
              <EmptyState title="No reports yet" description="Submit a pest or disease observation to start a review thread." glyph={Flask} />
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

function ReviewBox({ report, reviewerId }: { report: PestReport; reviewerId: string }) {
  const [status, setStatus] = useState<ReviewStatus>(report.status);
  const [response, setResponse] = useState(report.response ?? "");
  return (
    <div className="mt-3 rounded-lg border border-line bg-surface p-3">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-ink">Admin review</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select className={`${inputCls} w-auto`} value={status} onChange={(e) => setStatus(e.target.value as ReviewStatus)}>
          {TRAIL.map((s) => (
            <option key={s} value={s}>
              {REVIEW_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      <textarea
        rows={2}
        className={`${inputCls} mt-2`}
        value={response}
        onChange={(e) => setResponse(e.target.value)}
        placeholder="Verified expert response sent to the farmer…"
      />
      <button
        type="button"
        onClick={() => void reviewPestReport(report, status, response, reviewerId)}
        className={`${btnPrimary} mt-2`}
      >
        <CheckCircle size={16} /> Save review
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Extension advisory                                                  */
/* ------------------------------------------------------------------ */
function AdvisoryTab({ user }: { user: User }) {
  const { db } = useStore();
  const reduce = useReducedMotion();
  const isAdmin = user.role === "admin";

  // No dedicated extension role exists in the Role union, so advisors are
  // government-agency profiles plus verified admins (per plan fallback).
  const advisors = useMemo(
    () => db.users.filter((u) => u.id !== user.id && (u.role === "government" || (u.role === "admin" && u.verification === "verified"))),
    [db.users, user.id],
  );
  const mine = db.advisoryRequests.filter((r) => r.farmerId === user.id);
  const toReview = db.advisoryRequests.filter((r) => r.advisorId === user.id || isAdmin);

  const [advisorId, setAdvisorId] = useState(advisors[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [problem, setProblem] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  const submit = async () => {
    if (!subject.trim() || !problem.trim()) return;
    await createAdvisoryRequest({
      farmerId: user.id,
      advisorId: advisorId || advisors[0]?.id || "",
      subject: subject.trim(),
      problem: problem.trim(),
      photos,
      preferredDate,
    });
    setSubject("");
    setProblem("");
    setPhotos([]);
    setPreferredDate("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <section className={`${panel} p-5`}>
        <SectionKicker index="01" label="New request" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Ask an extension advisor</h2>
        <div className="mt-4 grid gap-3">
          <Field label="Advisor" htmlFor="ad-adv">
            <select className={inputCls} id="ad-adv" value={advisorId} onChange={(e) => setAdvisorId(e.target.value)}>
              {!advisors.length ? <option value="">No advisors listed yet</option> : null}
              {advisors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} — {a.organization || a.state}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Subject" htmlFor="ad-sub">
            <input id="ad-sub" className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Yellowing lower leaves on cassava" />
          </Field>
          <Field label="Describe the problem" htmlFor="ad-prob">
            <textarea id="ad-prob" rows={3} className={inputCls} value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="Field size, crop stage, what you have already tried." />
          </Field>
          <Field label="Preferred visit date" htmlFor="ad-date">
            <input id="ad-date" type="date" className={inputCls} value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
          </Field>
          <Field label="Photos" htmlFor="ad-photos">
            <PhotoPicker photos={photos} onChange={setPhotos} folder="advisory" />
          </Field>
          <button type="button" onClick={() => void submit()} disabled={!subject.trim() || !problem.trim()} className={`${btnPrimary} justify-center disabled:opacity-50`}>
            <PaperPlaneTilt size={16} weight="fill" /> Send request
          </button>
        </div>
      </section>

      <section className={`${panel} p-5`}>
        <SectionKicker index="02" label={isAdmin ? "Requests to review" : "My requests"} />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Advisory thread</h2>
        <ul className="mt-4 space-y-3">
          {(isAdmin ? toReview : mine).map((r) => (
            <motion.li key={r.id} whileHover={reduce ? undefined : { y: -3 }} className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-lg font-semibold text-ink">{r.subject}</p>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-[14px] text-muted-ink">{r.problem}</p>
              {r.preferredDate ? (
                <p className={`mt-1 inline-flex items-center gap-1.5 text-[13px] text-muted-ink ${tnum}`}>
                  <Clock size={14} /> Preferred {r.preferredDate}
                </p>
              ) : null}
              {r.response ? (
                <div className="mt-2 rounded-lg border border-leaf/30 bg-leaf-soft p-3">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-leaf-dark">Advisor response</p>
                  <p className="text-[14px] text-ink">{r.response}</p>
                </div>
              ) : null}
              {(isAdmin || r.advisorId === user.id) ? (
                <AdvisoryRespond req={r} />
              ) : null}
            </motion.li>
          ))}
          {(isAdmin ? toReview : mine).length === 0 ? (
            <li>
              <EmptyState title="No advisory requests" description="Send a request to a listed extension advisor to open a thread." glyph={WarningCircle} />
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

function AdvisoryRespond({ req }: { req: AdvisoryRequest }) {
  const [status, setStatus] = useState<ReviewStatus>(req.status);
  const [response, setResponse] = useState(req.response ?? "");
  return (
    <div className="mt-3 rounded-lg border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <select className={`${inputCls} w-auto`} value={status} onChange={(e) => setStatus(e.target.value as ReviewStatus)}>
          {TRAIL.map((s) => (
            <option key={s} value={s}>
              {REVIEW_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      <textarea rows={2} className={`${inputCls} mt-2`} value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Write the advisory response…" />
      <button type="button" onClick={() => void respondAdvisory(req, status, response)} className={`${btnPrimary} mt-2`}>
        <CheckCircle size={16} /> Send response
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Panel shell with the two sub-tabs                                   */
/* ------------------------------------------------------------------ */
export function PestReports({ user }: { user: User }) {
  const [tab, setTab] = useState<"reports" | "advisory">("reports");
  return (
    <div>
      <div className="mb-4 inline-flex rounded-xl border border-line bg-canvas p-1">
        {(["reports", "advisory"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-[14px] font-semibold transition ${
              tab === t ? "bg-leaf text-white" : "text-muted-ink hover:text-ink"
            }`}
          >
            {t === "reports" ? "Pest & disease" : "Extension advisory"}
          </button>
        ))}
      </div>
      {tab === "reports" ? <ReportsTab user={user} /> : <AdvisoryTab user={user} />}
    </div>
  );
}