import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { GlassSelect } from "./GlassSelect";
import { RequestUnlock, UnlockRequestList, type UnlockRequest } from "./UnlockRequests";
import { BackupIcon, PassRateIcon, ResultsIcon, StudentsIcon } from "./OverviewIcons";
import { ThemeChoices, ThemePicker, useAppearance, type Appearance } from "./Appearance";
import "./styles/appearance.css";
import {
  Activity, TriangleAlert, Archive, ArrowLeft, ArrowRight, ArrowUpRight,
  BackupDownload, BarChart3, Check, ChevronDown, DraftDocument, SavedCheck,
  CircleHelp, Clipboard, Cloud, CloudDownload, Download, FileCheck2, FileSpreadsheet,
  FileText, HardDrive, Home, Keyboard, Lock, LockKeyhole, Menu, MoreHorizontal,
  Printer, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, SpinnerBold, Upload,
  UserRound, Users, X,
} from "./icons";
import {
  COMPONENTS, INITIAL_STUDENTS, SUBJECTS, formatMark, getGrade, getTotal,
  type Mark, type Student, type SubjectId,
} from "@/data/school-results";

type ScreenKey = "foundation" | "overview" | "setup" | "entry" | "locked" | "results" | "draft" | "final" | "students" | "analytics" | "packages" | "backup" | "entryMode" | "help";
type RankBasis = "average" | "total";
type RankSubject = SubjectId | "all";

const SCREENS: { id: ScreenKey; label: string; group: "Work" | "Assurance"; icon: typeof Home }[] = [
  { id: "overview", label: "Overview", group: "Work", icon: Home },
  { id: "entry", label: "Score entry", group: "Work", icon: FileSpreadsheet },
  { id: "results", label: "Class results", group: "Work", icon: BarChart3 },
  { id: "draft", label: "Report cards", group: "Work", icon: FileText },
  { id: "students", label: "Students", group: "Work", icon: Users },
  { id: "analytics", label: "Analytics", group: "Work", icon: Activity },
  { id: "packages", label: "Packages", group: "Assurance", icon: Archive },
  { id: "backup", label: "Backup & restore", group: "Assurance", icon: Cloud },
  { id: "entryMode", label: "Entry mode", group: "Assurance", icon: LockKeyhole },
  { id: "help", label: "Help & diagnostics", group: "Assurance", icon: CircleHelp },
];

const SCREEN_TITLES: Record<ScreenKey, string> = {
  foundation: "Design system", overview: "Overview", setup: "First-run setup", entry: "Score entry", locked: "Score entry · Locked", results: "Class results", draft: "Report card preview", final: "Final report card", students: "Students", analytics: "Analytics", packages: "Packages", backup: "Backup & restore", entryMode: "Entry mode", help: "Help & diagnostics",
};

function screenFromUrl(): ScreenKey {
  const value = new URLSearchParams(window.location.search).get("screen") as ScreenKey | null;
  return value && value in SCREEN_TITLES ? value : "overview";
}

const moneylessTime = () => new Date().toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });

function initials(name: string) {
  return name.split(/[ ,]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("");
}

function downloadResultsCsv(students: Student[], subject: RankSubject) {
  const subjects = subject === "all" ? SUBJECTS : SUBJECTS.filter((item) => item.id === subject);
  const header = ["Admission no.", "Student", ...subjects.map((item) => item.name), "Average", "Grade"];
  const rows = students.map((student) => {
    const totals = subjects.map((item) => getTotal(student.scores[item.id]));
    const complete = totals.every((total) => total !== null);
    const average = complete
      ? Number((totals.reduce((sum, total) => sum + (total ?? 0), 0) / totals.length).toFixed(1))
      : null;
    return [
      student.admission,
      student.name,
      ...totals.map((total) => total === null ? "" : String(total)),
      average === null ? "" : `${average}%`,
      getGrade(average === null ? null : Math.round(average)),
    ];
  });
  const csv = [header, ...rows]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `grace-results-${subject === "all" ? "all-subjects" : subject}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function subjectProgress(students: Student[], id: SubjectId) {
  const total = students.length * COMPONENTS.length;
  const missing = students.reduce((count, student) =>
    count + student.scores[id].filter(mark => mark === null).length, 0);
  return { total, missing, entered: total - missing };
}

function StatCard({ label, value, meta, icon }: { label: string; value: React.ReactNode; meta: string; icon: React.ReactNode }) {
  return <article className="stat-card">
    <div className="stat-copy"><span className="eyebrow">{label}</span><strong className="tabular">{value}</strong><span className="stat-meta">{meta}</span></div>
    {icon}
  </article>;
}

function SectionHeading({ title, lede, action }: { title: string; lede: React.ReactNode; action?: React.ReactNode }) {
  return <header className="section-heading"><div><h1>{title}</h1><p>{lede}</p></div>{action}</header>;
}

function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "locked" | "draft" }) {
  return <span className={`tag ${tone}`}><span className="tag-dot" />{children}</span>;
}

function PrimaryButton({ children, onClick, disabled, icon: Icon, className = "" }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; icon?: typeof ArrowRight; className?: string }) {
  return <button type="button" className={`button button-primary ${className}`} onClick={onClick} disabled={disabled}>{Icon && <Icon size={15} />}<span>{children}</span></button>;
}

function SecondaryButton({ children, onClick, icon: Icon, className = "" }: { children: React.ReactNode; onClick?: () => void; icon?: typeof ArrowRight; className?: string }) {
  return <button type="button" className={`button button-secondary ${className}`} onClick={onClick}>{Icon && <Icon size={15} />}<span>{children}</span></button>;
}

function Panel({ title, subtitle, action, children, className = "" }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}

const STUDENTS_STORAGE_KEY = "grace-results:students:v1";

// Class results and Analytics share competition ranks: 1, 2, 2, 4.
// Compare the displayed scores, leaving incomplete results unranked.
function rankRows<T>(rows: T[], score: (row: T) => number | null) {
  const sorted = rows.map(row => {
    const value = score(row);
    return { row, value: value === null ? null : Number(value.toFixed(1)) };
  }).sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  let position = 0;
  return sorted.map(({ row, value }, index) => {
    const previous = sorted[index - 1]?.value;
    if (value !== previous) position = index + 1;
    const tie = value !== null && (value === previous || value === sorted[index + 1]?.value);
    return { ...row, position: value === null ? "—" : String(position), tie };
  });
}

function Position({ position, tie }: { position: string; tie: boolean }) {
  return <span className={`position-chip ${tie ? "tied" : ""}`} title={tie ? "Tied/shared position" : undefined}>
    {position}{tie && <><span className="position-tie-symbol" aria-hidden="true">↔</span><span className="sr-only">tied</span></>}
  </span>;
}

export default function App() {
  const appearance = useAppearance();
  const [screen, setScreen] = useState<ScreenKey>(screenFromUrl);
  const [subject, setSubject] = useState<RankSubject>(() => {
    const value = new URLSearchParams(window.location.search).get("subject");
    if (value === "all") return "all";
    return value && SUBJECTS.some((item) => item.id === value) ? value as SubjectId : "math";
  });
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const raw = localStorage.getItem(STUDENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Student[];
        if (Array.isArray(parsed) && parsed.length === INITIAL_STUDENTS.length && parsed.every((item) => item && typeof item.id === "string" && item.scores && SUBJECTS.every((subject) => Array.isArray(item.scores[subject.id])))) return parsed;
      }
    } catch { /* corrupted/unavailable storage falls back to demo data */ }
    return INITIAL_STUDENTS;
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [unlockRequests, setUnlockRequests] = useState<UnlockRequest[]>([]);
  const [showUnlockRequest, setShowUnlockRequest] = useState(false);
  const [lastLockedAt, setLastLockedAt] = useState<string | null>(null);
  const [basis, setBasis] = useState<RankBasis>("average");
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [selectedStudent, setSelectedStudent] = useState(() => new URLSearchParams(window.location.search).get("student") ?? "001");
  const [activeCell, setActiveCell] = useState<{ row: number; col: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState("Enter marks. Changes save as you type.");
  const [toast, setToast] = useState("");
  const [showLockConfirm, setShowLockConfirm] = useState(false);
  const [showImportSheet, setShowImportSheet] = useState(false);
  const [showPackageSheet, setShowPackageSheet] = useState(false);
  const [showRestoreSheet, setShowRestoreSheet] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [threshold, setThreshold] = useState(50);
  const [backupAt, setBackupAt] = useState("14 Dec 2026 · 8:42 PM");
  const [copied, setCopied] = useState(false);
  const [wipeAfterExport, setWipeAfterExport] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const railCloseTimer = useRef<number | undefined>(undefined);
  const [backupBusy, setBackupBusy] = useState(false);
  const refinements = true;

  // Score entry always works on one subject; "all" only applies to Results.
  const entrySubject: SubjectId = screen === "entryMode" || subject === "all" ? "math" : subject;
  const isFinal = locked || screen === "final";
  const isLockedGrid = locked || screen === "locked";
  const contextLocked = isFinal || screen === "locked";
  const totalMissing = useMemo(() => SUBJECTS.reduce((sum, item) => sum + subjectProgress(students, item.id).missing, 0), [students]);
  const pendingUnlockCount = unlockRequests.filter((request) => request.status === "Pending").length;
  const resultRows = useMemo(() => {
    const list = students.map((student) => {
      if (subject === "all") {
        // All subjects: Total is the sum of the five subject totals, Average
        // is the mean percentage. A student ranks only when every subject is
        // complete, matching how a single subject is treated.
        const totals = SUBJECTS.map((item) => getTotal(student.scores[item.id]));
        const missing = SUBJECTS.reduce((count, item) => count + student.scores[item.id].filter((mark) => mark === null).length, 0);
        if (totals.some((total) => total === null)) return { student, score: null, total: null, average: null, missing, subjectTotals: totals };
        const sum = totals.reduce<number>((running, total) => running + (total ?? 0), 0);
        return { student, score: sum, total: sum, average: Number((sum / SUBJECTS.length).toFixed(1)), missing, subjectTotals: totals };
      }
      const score = getTotal(student.scores[subject]);
      return { student, score, total: score, average: score, missing: student.scores[subject].filter((mark) => mark === null).length };
    });
    return rankRows(list, row => row[basis]);
  }, [students, subject, basis]);
  const mathRows = students.map((student) => ({ student, total: getTotal(student.scores.math) })).filter((row) => row.total !== null);
  const gradeCounts = ["A", "B", "C", "D", "E", "F"].map((grade) => ({ grade, count: mathRows.filter((row) => getGrade(row.total) === grade).length }));
  const lowestStudent = [...mathRows].sort((a, b) => a.total! - b.total!)[0];
  const highestStudent = [...mathRows].sort((a, b) => b.total! - a.total!)[0];
  const selected = students.find((student) => student.id === selectedStudent) ?? students[0];

  useEffect(() => {
    const queryScreen = screenFromUrl();
    if (queryScreen !== screen) setScreen(queryScreen);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => () => window.clearTimeout(railCloseTimer.current), []);

  // Scores really are saved on this device (browser storage) between reloads.
  useEffect(() => {
    try {
      localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(students));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [students]);

  const navigate = (next: ScreenKey, entryTarget?: SubjectId) => {
    setScreen(next);
    if (entryTarget) {
      setSubject(entryTarget);
      setActiveCell(null);
      setStatusMessage("Enter marks. Changes save as you type.");
    }
    if (window.matchMedia("(max-width: 560px)").matches) setRailOpen(false);
    setShowLockConfirm(false);
    setShowImportSheet(false);
    setShowPackageSheet(false);
    setShowRestoreSheet(false);
    const query = new URLSearchParams(window.location.search);
    query.set("screen", next);
    if (next !== "entry" && next !== "locked" && next !== "results") query.delete("subject");
    else query.set("subject", entryTarget ?? subject);
    window.history.replaceState({}, "", `${window.location.pathname}?${query.toString()}`);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const changeSubject = (next: RankSubject) => {
    setSubject(next);
    const query = new URLSearchParams(window.location.search);
    query.set("screen", screen);
    query.set("subject", next);
    window.history.replaceState({}, "", `${window.location.pathname}?${query.toString()}`);
    setActiveCell(null);
    setStatusMessage("Subject changed. Your entered marks are saved.");
  };

  const updateMark = (rowIndex: number, col: number, raw: string) => {
    const student = students[rowIndex];
    const current = student.scores[entrySubject][col];
    if (raw === "") {
      setStudents((currentStudents) => currentStudents.map((item, index) => index !== rowIndex ? item : { ...item, scores: { ...item.scores, [entrySubject]: item.scores[entrySubject].map((mark, markIndex) => markIndex === col ? null : mark) as [Mark, Mark, Mark] } }));
      setStatusMessage(`Missing score · ${student.name} · ${COMPONENTS[col].name}`);
      return;
    }
    if (!/^\d{1,2}(?:\.\d)?$/.test(raw)) return;
    const value = Number(raw);
    const max = COMPONENTS[col].max;
    if (value > max) {
      setStatusMessage(`${COMPONENTS[col].name} maximum is ${max}. You entered ${raw}.`);
      return;
    }
    setStudents((currentStudents) => currentStudents.map((item, index) => index !== rowIndex ? item : { ...item, scores: { ...item.scores, [entrySubject]: item.scores[entrySubject].map((mark, markIndex) => markIndex === col ? value : mark) as [Mark, Mark, Mark] } }));
    setStatusMessage(`Saved ${moneylessTime()} · ${student.name} · ${COMPONENTS[col].name}`);
    if (current === null) setToast("Score saved");
  };

  const setAbsent = (rowIndex: number, col: number) => {
    if (isLockedGrid) return;
    const student = students[rowIndex];
    setStudents((currentStudents) => currentStudents.map((item, index) => index !== rowIndex ? item : { ...item, scores: { ...item.scores, [entrySubject]: item.scores[entrySubject].map((mark, markIndex) => markIndex === col ? "absent" : mark) as [Mark, Mark, Mark] } }));
    setStatusMessage(`${student.name} marked Absent · counts as 0`);
  };

  const clearMark = (rowIndex: number, col: number) => {
    const student = students[rowIndex];
    setStudents((currentStudents) => currentStudents.map((item, index) => index !== rowIndex ? item : { ...item, scores: { ...item.scores, [entrySubject]: item.scores[entrySubject].map((mark, markIndex) => markIndex === col ? null : mark) as [Mark, Mark, Mark] } }));
    setStatusMessage(`Cleared ${student.name} · ${COMPONENTS[col].name} is missing`);
  };

  const lockTerm = () => {
    const now = new Date().toISOString();
    setUnlockRequests(current => current.map(r => r.status === "Pending" ? { ...r, status: "Already open", decidedAt: now, decidedBy: "Mrs. Bello" } : r));
    setLocked(true);
    setLastLockedAt(now);
    setShowLockConfirm(false);
    setToast("Term 2 locked · report cards are now final");
    navigate("final");
  };

  const backupNow = () => {
    setBackupBusy(true);
    window.setTimeout(() => setBackupBusy(false), 700);
    const payload = { app: "Grace Results", kind: "backup", version: 1, exportedAt: new Date().toISOString(), school: "Grace Model School", className: "Primary 5", term: "2026/27 Term 2", locked, students };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `grace-results-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupAt(`${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · ${moneylessTime()}`);
    setToast("Backup downloaded · keep the file somewhere safe");
    setStatusMessage(`Backup downloaded · ${moneylessTime()}`);
  };

  const mainTitle = SCREEN_TITLES[screen];
  const activeNav = screen === "final" ? "draft" : screen === "locked" ? "entry" : screen;

  if (screen === "entryMode") return <div className={`entry-mode-page${refinements ? " refinements" : ""}`}>
    <header className="entry-mode-header"><div className="brand-mark small">G</div><div><strong>Grace Model School</strong><span>Primary 5 · Term 2 · Mathematics</span></div><span className="entry-mode-badge">Entry mode</span><ThemePicker appearance={appearance} /><button type="button" className="icon-button" onClick={() => navigate("overview")} aria-label="Exit entry mode"><X size={18} /></button></header>
    <main className="entry-mode-content"><SectionHeading title="Mathematics score entry" lede="Enter marks for this class only. Your work is saved on this device." action={<span className="saved-pill"><span className="saved-pill-icon"><Check size={11} strokeWidth={3} /></span>Saved just now</span>} />
      <div className="unlock-entry-action"><span className="unlock-entry-icon"><LockKeyhole size={15} /></span><span>Need to correct locked results? Your class teacher must approve reopening.</span><SecondaryButton icon={LockKeyhole} onClick={() => setShowUnlockRequest(true)}>Request unlock</SecondaryButton></div>
      {unlockRequests.length > 0 && <section className="panel unlock-panel"><h2>Your demo requests</h2><p>Shown only in this browser session; no updates are delivered to another device.</p>{unlockRequests.map(request => <article className="unlock-item" key={request.id}><div><strong>{request.subject} · {request.reason}</strong><p>{new Date(request.createdAt).toLocaleString()} · {request.requester}</p>{request.reply && <p>Class teacher’s reply: {request.reply}</p>}</div><Tag tone="neutral">{request.status}</Tag></article>)}</section>}
      <ScoreGrid students={students} subject={entrySubject} onSubject={changeSubject} readOnly={locked} density={density} activeCell={activeCell} setActiveCell={setActiveCell} updateMark={updateMark} setAbsent={setAbsent} clearMark={clearMark} statusMessage={statusMessage} totalMissing={totalMissing} compactOnly />
      <div className="entry-mode-footer"><div className="entry-after-export-group"><div className="entry-after-export"><span className="field-label">After export</span><div className="segmented entry-segmented" role="group" aria-label="After export"><span className="entry-segmented-thumb" data-wipe={wipeAfterExport ? "true" : "false"} aria-hidden="true" /><button type="button" className={!wipeAfterExport ? "selected" : ""} aria-pressed={!wipeAfterExport} onClick={() => setWipeAfterExport(false)}><span className="segmented-dot" />Keep marks</button><button type="button" className={wipeAfterExport ? "selected" : ""} aria-pressed={wipeAfterExport} onClick={() => setWipeAfterExport(true)}><span className="segmented-dot" />Wipe this device</button></div></div><p>{wipeAfterExport ? "This device’s local scores will be removed after the package is created." : "Your marks will stay on this device after exporting."}</p></div><PrimaryButton icon={Download} onClick={() => setToast(wipeAfterExport ? "Score package exported · local marks cleared from this device" : "Score package exported for Primary 5 · Term 2")}>Export score package</PrimaryButton></div>
    </main>{showUnlockRequest && <RequestUnlock onClose={() => setShowUnlockRequest(false)} onSend={request => setUnlockRequests(current => [request, ...current])} />}{toast && <Toast message={toast} />}
  </div>;

  return <div data-tempo-locked="true" className={`app-shell ${refinements ? "refinements" : ""} ${screen === "locked" ? "locked-shell" : ""}`}>
    <header className="titlebar">
      <div className="titlebar-brand"><div className="brand-mark">G</div><div className="titlebar-copy"><strong>Grace Results</strong><span>Grace Model School</span></div></div>
      <div className="titlebar-actions"><span className="license-caption"><ShieldCheck size={14} /> Licensed school copy</span>
        <ThemePicker appearance={appearance} />
        <button type="button" className="titlebar-icon" aria-label="Settings" onClick={() => navigate("foundation")}><Settings2 size={16} /></button><button type="button" className="titlebar-icon" aria-label="More options" onClick={() => setToast("Settings are saved on this device") }><MoreHorizontal size={18} /></button><span className="window-control">—</span><span className="window-control">□</span><span className="window-close">×</span></div>
    </header>
    <div className="app-body">
      <aside className={`sidebar ${railOpen ? "expanded" : ""}`} onMouseEnter={() => { window.clearTimeout(railCloseTimer.current); setRailOpen(true); }} onMouseLeave={() => { window.clearTimeout(railCloseTimer.current); railCloseTimer.current = window.setTimeout(() => setRailOpen(false), 140); }} onFocus={() => { window.clearTimeout(railCloseTimer.current); setRailOpen(true); }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null) && !event.currentTarget.matches(":hover")) setRailOpen(false); }}>
        <div className="school-switch"><div className="school-seal">G</div><div><strong>Grace Model School</strong><span>Primary 5 · 2026/27</span></div><ChevronDown size={14} /></div>
        {(["Work", "Assurance"] as const).map((group) => <nav className="nav-group" key={group} aria-label={group}>
          <div className="nav-label">{group}</div>
          {SCREENS.filter((item) => item.group === group).map(({ id, label, icon: Icon }) => {
            const count = id === "entry" ? totalMissing : id === "results" ? pendingUnlockCount : 0;
            const description = id === "entry" ? "missing score" : "pending unlock request";
            return <button key={id} type="button" aria-label={label} aria-current={activeNav === id ? "page" : undefined}
              aria-describedby={count ? `${id}-count` : undefined} className={`nav-item ${activeNav === id ? "active" : ""}`}
              onClick={() => navigate(id === "draft" && locked ? "final" : id)}>
              <Icon size={17} strokeWidth={1.75} /><span>{label}</span>
              {count > 0 && <i id={`${id}-count`} className="nav-count" role="img"
                aria-label={`${count} ${description}${count === 1 ? "" : "s"}`}
                title={`${count} ${description}${count === 1 ? "" : "s"}`}>{count}</i>}
            </button>;
          })}
        </nav>)}
        <div className="sidebar-spacer" />
        <button type="button" aria-label="Finish first-run setup" className="nav-item nav-setup" onClick={() => navigate("setup")}><Sparkles size={17} /><span>Finish first-run setup</span></button>
        <div className="sidebar-foot"><div className="avatar">MB</div><div><strong>Mrs. Bello</strong><span>School administrator</span></div><MoreHorizontal size={17} /></div>
      </aside>
      <main className="main-column">
        <div className="contextbar"><div className="context-title"><button className="mobile-menu" type="button" onClick={() => setToast("Navigation is available in the left menu") } aria-label="Open navigation"><Menu size={17} /></button><span>{mainTitle}</span><span className="context-divider" /><span className="term-chip">2026/27 <ChevronDown size={12} /> Term 2 of 3</span></div>
        <div className="context-status">
          <Tag tone={contextLocked ? "locked" : "draft"}>
            {contextLocked ? <><Lock size={16} /> Locked · Final</> : <><DraftDocument size={17} /> Draft</>}
          </Tag>
          <span className="context-saved" role="status" data-failed={saveFailed}>
            {saveFailed ? <><TriangleAlert size={17} /> Not saved on this device</> : <><SavedCheck size={17} /> Saved on this device</>}
          </span>
          <button type="button" className="backup-pill" aria-labelledby="backup-status" onClick={() => navigate("backup")}>
            {backupBusy ? <SpinnerBold size={17} className="spin" /> : <BackupDownload size={17} />}
            <span id="backup-status">{backupBusy ? "Backing up…" : refinements && backupAt === "14 Dec 2026 · 8:42 PM" ? "Back up" : "Backed up"}</span>
          </button>
        </div></div>
        <div className={`screen-content ${screen === "entry" || screen === "locked" ? "score-screen" : ""}`}>
          {screen === "overview" && <Overview students={students} totalMissing={totalMissing} locked={locked} refinements={refinements} backupAt={backupAt} navigate={navigate} />}
          {screen === "setup" && <SetupWizard step={wizardStep} setStep={setWizardStep} navigate={navigate} />}
          {(screen === "entry" || screen === "locked") && <><SectionHeading title={refinements ? "Primary 5" : "Score entry"} lede={refinements ? "Enter scores below. Totals and grades update live." : <><span>Primary 5</span><span className="lede-dot">·</span><span>Term 2</span><span className="lede-dot">·</span><span>Type scores as you mark. Totals and grades update live.</span></>} action={
            <div className="density-control score-density" role="group" aria-label="Row density" data-density={density}>
              <button type="button" aria-pressed={density === "comfortable"} onClick={() => setDensity("comfortable")}>Comfortable</button>
              <button type="button" aria-pressed={density === "compact"} onClick={() => setDensity("compact")}>Compact</button>
              <span className="density-selection" aria-hidden="true"><span>Comfortable</span><span>Compact</span></span>
            </div>
          } />{isLockedGrid && <div className="locked-banner"><Lock size={16} /><div><strong>Term 2 is locked</strong><span>Scores are read-only after results are confirmed. This view preserves the signed record.</span></div><Tag tone="locked">Read only</Tag></div>}<ScoreGrid students={students} subject={entrySubject} onSubject={changeSubject} readOnly={isLockedGrid} density={density} activeCell={activeCell} setActiveCell={setActiveCell} updateMark={updateMark} setAbsent={setAbsent} clearMark={clearMark} statusMessage={statusMessage} totalMissing={totalMissing} />{screen === "locked" && <div className="annotation-note"><Lock size={14} /> Locked variant · the lock action becomes enabled once all missing cells are resolved in draft mode.</div>}</>}
          {screen === "results" && <Results students={students} rows={resultRows} basis={basis} setBasis={setBasis} subject={subject} onSubject={changeSubject} totalMissing={totalMissing} locked={locked} navigate={navigate} showLockConfirm={showLockConfirm} setShowLockConfirm={setShowLockConfirm} lockTerm={lockTerm} />}
          {screen === "results" && <UnlockRequestList requests={unlockRequests} locked={locked} lastLockedAt={lastLockedAt} onDecision={(id, decision, reply) => {
            const now = new Date().toISOString();
            setUnlockRequests(current => current.map(r => r.status !== "Pending" ? r : r.id === id ? { ...r, status: decision === "Approved" && !locked ? "Already open" : decision, decidedAt: now, decidedBy: "Mrs. Bello", reply } : decision === "Approved" && locked ? { ...r, status: "Already open", decidedAt: now, decidedBy: "Mrs. Bello" } : r));
            if (decision === "Approved" && locked) { setLocked(false); setToast("Term reopened · scores are draft"); }
            else setToast(decision === "Declined" ? "Request declined" : "Request marked already open");
          }} />}
          {(screen === "draft" || screen === "final") && <ReportCard students={students} selected={selected} selectedStudent={selectedStudent} setSelectedStudent={setSelectedStudent} final={isFinal} refinements={refinements} onPrint={() => window.print()} onBatch={() => setToast("Demo preview · printing the whole class is not included yet") } />}
          {screen === "students" && <StudentsScreen students={students} showImport={showImportSheet} setShowImport={setShowImportSheet} setToast={setToast} onViewReport={(id) => { setSelectedStudent(id); navigate("draft"); }} onUpdateStudent={(id, name, admission) => setStudents((current) => current.map((student) => student.id === id ? { ...student, name, admission } : student))} />}
          {screen === "analytics" && <Analytics students={students} threshold={threshold} setThreshold={setThreshold} />}
          {screen === "packages" && <PackagesScreen showSheet={showPackageSheet} setShowSheet={setShowPackageSheet} setToast={setToast} locked={locked} />}
          {screen === "backup" && <BackupScreen backupAt={backupAt} refinements={refinements} onBackup={backupNow} showRestore={showRestoreSheet} setShowRestore={setShowRestoreSheet} setToast={setToast} />}
          {screen === "help" && <HelpScreen copied={copied} onCopy={() => { setCopied(true); setToast("Support code copied: GRACE-P5-7K4D"); window.setTimeout(() => setCopied(false), 2200); }} setToast={setToast} />}
          {screen === "foundation" && <FoundationBoard appearance={appearance} />}
        </div>
      </main>
    </div>
    {toast && <Toast message={toast} />}
  </div>;
}

function Overview({ students, totalMissing, locked, refinements, backupAt, navigate }: { students: Student[]; totalMissing: number; locked: boolean; refinements: boolean; backupAt: string; navigate: (screen: ScreenKey, entryTarget?: SubjectId) => void }) {
  const totalResults = students.length * SUBJECTS.length;
  const results = students.flatMap(student => SUBJECTS.map(subject => getTotal(student.scores[subject.id])))
    .filter((total): total is number => total !== null);
  const passed = results.filter(total => total >= 50).length;
  const passRate = results.length ? Math.round(passed / results.length * 100) : null;
  const backupDownloaded = backupAt !== "14 Dec 2026 · 8:42 PM";
  const subjectCompletion = SUBJECTS.map((item) => {
    const { entered, total, missing } = subjectProgress(students, item.id);
    return { ...item, entered, total, missing, percent: total ? Math.round(entered / total * 100) : 0 };
  });
  const incomplete = subjectCompletion.filter(item => item.missing > 0);
  const missingSubjects = incomplete.length;
  const refinedLede = locked
    ? "Term 2 results have been finalised. Your report cards are ready to print."
    : totalMissing
      ? `You have ${totalMissing} missing ${totalMissing === 1 ? "mark" : "marks"} across ${missingSubjects} ${missingSubjects === 1 ? "subject" : "subjects"}. Complete ${missingSubjects === 1 ? "it" : "them"} to finalise Term 2.`
      : `All ${totalResults} subject results are complete. Your class results are ready for final review.`;
  const refinedAction = locked
    ? { label: "View report cards", screen: "final" as ScreenKey }
    : totalMissing
      ? { label: "Review missing marks", screen: "entry" as ScreenKey }
      : { label: "Review class results", screen: "results" as ScreenKey };
  return <>
    <SectionHeading title="Good afternoon, Mrs. Bello" lede={refinements ? refinedLede : "Your Term 2 work is saved on this device. Here is what needs your attention."} action={refinements
      ? <PrimaryButton icon={ArrowRight} onClick={() => navigate(refinedAction.screen, refinedAction.screen === "entry" ? incomplete[0]?.id : undefined)}>{refinedAction.label}</PrimaryButton>
      : <PrimaryButton icon={ArrowRight} onClick={() => navigate("entry")}>Continue score entry</PrimaryButton>} />
    <div className="stats-grid">
      <StatCard label="Students" value="38" meta={`${students.length} in this preview`} icon={<StudentsIcon />} />
      <StatCard label="Subject results" value={<>{results.length}<span> / {totalResults}</span></>}
        meta={totalMissing ? `${totalMissing} ${totalMissing === 1 ? "mark" : "marks"} missing` : "All marks entered"}
        icon={<ResultsIcon progress={totalResults ? results.length / totalResults : 0} />} />
      <StatCard label="Pass rate" value={passRate === null ? "—" : <>{passRate}<span>%</span></>}
        meta={results.length ? `${passed} of ${results.length} passed` : "No complete results"}
        icon={<PassRateIcon rate={passRate} />} />
      <StatCard label={refinements ? "Backup" : "Backup health"} value={refinements ? "Local only" : "Verified"} meta={refinements ? (backupDownloaded ? `Downloaded ${backupAt}` : "No backup downloaded yet") : "Cloud + this device"} icon={<BackupIcon />} />
    </div>
    <div className="overview-columns">
      <Panel title="Subject progress" subtitle="Term 2 · 5 subjects" action={<button className="text-button" type="button" onClick={() => navigate("entry")}>Open score grid <ArrowRight size={13} /></button>}>
        <div className="subject-progress-list">{subjectCompletion.map((item) => <button type="button" className="subject-progress-row" key={item.id} onClick={() => navigate("entry", item.id)}><span className="subject-progress-name">{item.name}</span><span className="mini-progress"><i style={{ width: `${item.percent}%` }} /></span><span className="progress-count tabular">{item.entered}/{item.total}</span>{item.missing === 0 ? <Check size={16} className="icon-success" /> : <span className="small-alert">{item.missing}</span>}</button>)}</div>
        {totalMissing > 0 && <div className="attention-inline"><TriangleAlert size={15} /><span><strong>{totalMissing} missing {totalMissing === 1 ? "score" : "scores"}</strong> {totalMissing === 1 ? "is" : "are"} stopping the term lock.</span><button type="button" onClick={() => navigate("entry", incomplete[0]?.id)}>Review</button></div>}
      </Panel>
      <Panel title="Term at a glance" subtitle="Primary 5 · Grace Model School" className="term-panel">
        <dl className="key-value-list"><div><dt>Session</dt><dd>2026/27</dd></div><div><dt>Current term</dt><dd>Term 2 of 3</dd></div><div><dt>Ranking rule</dt><dd><span>Average</span><span className="muted-note">School setting</span></dd></div><div><dt>{refinements ? "Last backup download" : "Last cloud backup"}</dt><dd>{(!refinements || backupDownloaded) && <Cloud size={14} className="icon-success" />}{refinements ? (backupDownloaded ? backupAt : "Not yet") : "14 Dec · 8:42 PM"}</dd></div></dl>
        <div className="panel-action-row"><SecondaryButton icon={FileText} onClick={() => navigate("draft")}>Preview report card</SecondaryButton><SecondaryButton icon={Cloud} onClick={() => navigate("backup")}>Backup & restore</SecondaryButton></div>
      </Panel>
    </div>
    <div className="dashboard-footnote"><span className="info-dot">i</span> This sample shows 12 of 38 students. All totals, grades and progress are calculated from the visible sample data.</div>
  </>;
}

function ScoreGrid({ students, subject, onSubject, readOnly, density, activeCell, setActiveCell, updateMark, setAbsent, clearMark, statusMessage, totalMissing, compactOnly = false }: {
  students: Student[]; subject: SubjectId; onSubject: (subject: SubjectId) => void; readOnly: boolean; density: "comfortable" | "compact"; activeCell: { row: number; col: number } | null; setActiveCell: (cell: { row: number; col: number } | null) => void; updateMark: (row: number, col: number, raw: string) => void; setAbsent: (row: number, col: number) => void; clearMark: (row: number, col: number) => void; statusMessage: string; totalMissing: number; compactOnly?: boolean;
}) {
  const { missing: subjectMissing } = subjectProgress(students, subject);
  const rowTotal = (student: Student) => getTotal(student.scores[subject]);
  const handleKeys = (event: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    // Leave browser/OS shortcuts alone: Ctrl/Cmd+A must select text, not mark Absent.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Enter") {
      event.preventDefault();
      const next = Math.min(row + 1, students.length - 1);
      document.querySelector<HTMLInputElement>(`[data-score-row="${next}"] [data-score-col="${col}"]`)?.focus();
    } else if ((event.key === "a" || event.key === "A") && event.currentTarget.value === "") {
      event.preventDefault();
      setAbsent(row, col);
      event.currentTarget.blur();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      if (event.currentTarget.value !== "") {
        event.preventDefault();
        clearMark(row, col);
        event.currentTarget.value = "";
      }
    }
  };
  return <section className={`grid-panel ${density === "compact" ? "compact" : ""}`}>
    <span className="sr-only" role="status">{SUBJECTS.find(item => item.id === subject)?.name}: {subjectMissing} missing {subjectMissing === 1 ? "score" : "scores"}</span>
    {!compactOnly && <div className="grid-panel-top"><div className="subject-tabs" role="tablist" aria-label="Subjects">{SUBJECTS.map((item) => {
      const { missing, entered, total } = subjectProgress(students, item.id);
      const summary = `${item.name}: ${entered} of ${total} scores entered, ${missing} missing`;
      return <button type="button" role="tab" aria-selected={subject === item.id} aria-label={summary} title={summary}
        className={`subject-tab ${subject === item.id ? "active" : ""}`} key={item.id} onClick={() => onSubject(item.id)}>
        <span>{item.name}</span><small>{entered}/{total}</small>
        {missing > 0 && <span className="subject-missing">{missing} missing</span>}
      </button>;
    })}</div><div className="grid-top-actions"><span className="class-pill">Primary 5 · {students.length} shown</span></div></div>}
    <div className="grid-table-wrap"><table className="score-table"><thead><tr><th className="col-index">#</th><th className="col-student sticky-student">Student <span>38 enrolled</span></th><th className="col-admission">Adm. no.</th>{COMPONENTS.map((component) => <th className="score-head" key={component.name}>{component.name}<small>/{component.max}</small></th>)}<th className="col-total">Total<small>/100</small></th><th className="col-grade">Grade</th></tr></thead><tbody>{students.map((student, rowIndex) => {
      const total = rowTotal(student);
      const grade = getGrade(total);
      return <tr key={student.id} className="score-row" data-score-row={rowIndex}>
        <td className="row-number">{String(rowIndex + 1).padStart(2, "0")}</td>
        <td className="student-cell sticky-student"><span className="student-initials" aria-hidden="true">{student.name.split(",").map((part) => part.trim().charAt(0)).join("")}</span><strong>{student.name}</strong><span>{student.admission}</span></td>
        <td className="admission-cell">{student.admission}</td>
        {student.scores[subject].map((mark, col) => {
          const active = activeCell?.row === rowIndex && activeCell?.col === col;
          const state = mark === null ? "missing" : mark === "absent" ? "absent" : "entered";
          return <td className={`score-cell ${state} ${active ? "cell-active" : ""}`} key={`${student.id}-${col}`} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActiveCell(null); }} onKeyDown={(event) => { if (event.key === "Escape") { setActiveCell(null); event.stopPropagation(); } }}>
            {mark === "absent" ? (readOnly ? <span className="absent-label">Absent</span> : <button type="button" className="absent-label absent-edit" title="Clear absent mark" aria-label={`Clear absent mark for ${student.name}, ${COMPONENTS[col].name}`} onClick={() => { clearMark(rowIndex, col); setActiveCell({ row: rowIndex, col }); requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[data-score-row="${rowIndex}"] [data-score-col="${col}"]`)?.focus()); }}>Absent</button>) : <input className="score-input" type="text" inputMode="decimal" aria-label={`${student.name} ${COMPONENTS[col].name}`} data-score-col={col} value={formatMark(mark)} placeholder="—" disabled={readOnly} onFocus={() => setActiveCell({ row: rowIndex, col })} onChange={(event) => updateMark(rowIndex, col, event.target.value)} onKeyDown={(event) => handleKeys(event, rowIndex, col)} />}
            {mark === null && <span className="missing-mark" aria-hidden="true">—</span>}
            {mark === null && active && !readOnly && <div className={`cell-action ${rowIndex === 0 ? "cell-action-below" : ""}`}><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setAbsent(rowIndex, col); setActiveCell(null); }} aria-label={`Mark ${student.name}, ${COMPONENTS[col].name} absent`}><UserRound size={12} /><span>Absent</span></button></div>}
          </td>;
        })}
        <td className="total-cell tabular">{total === null ? <span className="muted-dash">—</span> : formatMark(total)}</td><td><span className={`grade grade-${grade.toLowerCase()}`}>{grade}</span></td>
      </tr>;
    })}</tbody></table></div>
    <div className="grid-status"><div className="status-message"><span className="status-indicator" />{statusMessage}</div><div className="grid-legend"><span><i className="legend-entered" /> Entered</span><span><i className="legend-absent" /> Absent</span><span><i className="legend-missing" /> Missing <b>{subjectMissing || 0}</b></span><span><Keyboard size={14} /> Enter ↓ <kbd>A</kbd> absent <kbd>Del</kbd> clear</span></div></div>
    {!compactOnly && <div className="grid-footnote"><span className="info-dot">i</span> Absent counts as 0 and prints as “Absent”. Missing scores stay separate and block term lock. <span className="footnote-right">{totalMissing} missing across all subjects</span></div>}
  </section>;
}

function Results({ students, rows, basis, setBasis, subject, onSubject, totalMissing, locked, navigate, showLockConfirm, setShowLockConfirm, lockTerm }: {
  students: Student[]; rows: { student: Student; score: number | null; average: number | null; missing: number; position: string; tie: boolean; subjectTotals?: (number | null)[] }[]; basis: RankBasis; setBasis: (basis: RankBasis) => void; subject: RankSubject; onSubject: (subject: RankSubject) => void; totalMissing: number; locked: boolean; navigate: (screen: ScreenKey) => void; showLockConfirm: boolean; setShowLockConfirm: (show: boolean) => void; lockTerm: () => void;
}) {
  const missingRows = students.filter((student) => SUBJECTS.some((item) => student.scores[item.id].some((mark) => mark === null)));
  return <>
    <SectionHeading title="Class results" lede="Review positions before locking Term 2. The school ranking rule stays visible beside the table." action={<div className="button-row"><SecondaryButton icon={Download} onClick={() => downloadResultsCsv(students, subject)}>Export CSV</SecondaryButton><GlassSelect ariaLabel="Subject" value={subject} onChange={onSubject} options={[{ id: "all", label: "All subjects", meta: `${SUBJECTS.length} subjects` }, ...SUBJECTS.map((item) => ({ id: item.id as RankSubject, label: item.name }))]} /></div>} />
    <div className="results-rule"><div className="segmented basis-control"><button type="button" className={basis === "average" ? "selected" : ""} onClick={() => setBasis("average")}>Average</button><button type="button" className={basis === "total" ? "selected" : ""} onClick={() => setBasis("total")}>Total</button></div><div><strong>{basis === "average" ? "Average" : "Total"} basis</strong><span>School setting · ties share a position</span></div><div className="results-rule-spacer" />{locked ? <Tag tone="locked">Term locked</Tag> : <button type="button" className="button button-primary" disabled={totalMissing > 0} onClick={() => setShowLockConfirm(true)}><Lock size={15} /> Lock Term 2</button>}</div>
    {totalMissing > 0 && !locked && <div className="lock-reason"><TriangleAlert size={17} /><div><strong>Cannot lock yet — {totalMissing} missing scores</strong><span>Fill each dashed cell before confirming results. Missing and Absent are different states.</span></div><button type="button" onClick={() => { const first = missingRows[0]; onSubject(first?.scores.math.includes(null) ? "math" : "science"); navigate("entry"); }}>Fix missing scores <ArrowRight size={14} /></button></div>}
    {locked && <div className="lock-success"><LockKeyhole size={16} /><span>Term 2 is locked. Scores are read-only and the report cards are final.</span><button type="button" onClick={() => navigate("final")}>View final card <ArrowRight size={14} /></button></div>}
    <Panel title={`Primary 5 · ${subject === "all" ? "All subjects" : SUBJECTS.find((item) => item.id === subject)?.name}`} subtitle="12 shown of 38 students · sorted by school ranking rule" className="results-panel">
      <div className="results-table-wrap"><table className={`data-table results-table ${subject === "all" ? "all-subjects" : ""}`}><thead><tr><th>Position</th><th>Student</th><th>Adm.</th>{subject === "all" ? SUBJECTS.map((item) => <th className="numeric" key={item.id}>{item.short}</th>) : <th className="numeric">Total</th>}<th className="numeric">Average</th><th className="numeric">Missing</th><th>Standing</th></tr></thead><tbody>{rows.map(({ student, score, average, missing, position, tie, subjectTotals }) => <tr key={student.id}><td><Position position={position} tie={tie} /></td><td><strong>{student.name}</strong></td><td className="muted-cell">{student.admission}</td>{subject === "all" ? SUBJECTS.map((item, index) => <td className="numeric tabular" key={item.id}>{formatMark(subjectTotals?.[index] ?? null) || "—"}</td>) : <td className="numeric tabular">{score === null ? "—" : formatMark(score)}</td>}<td className="numeric tabular">{average === null ? "—" : `${formatMark(average)}%`}</td><td className="numeric">{missing ? <span className="missing-count">{missing}</span> : <span className="muted-cell">0</span>}</td><td><Tag tone={score === null ? "warning" : (average ?? score) >= 50 ? "success" : "danger"}>{score === null ? "Incomplete" : (average ?? score) >= 50 ? "Pass" : "Below pass"}</Tag></td></tr>)}</tbody></table></div>
      <div className="table-note"><span className="info-dot">i</span> {subject === "all" ? `Position is computed live from all ${SUBJECTS.length} subjects (combined average). ↔ means tied/shared position.` : subject === "math" ? "Position is computed live from Mathematics. Two students share position 2↔ at an average of 72.4%; the next position is 4. ↔ means tied/shared position." : `Position is computed live from ${SUBJECTS.find((item) => item.id === subject)?.name}. ↔ means tied/shared position.`}</div>
    </Panel>
    {showLockConfirm && <div className="confirm-scrim"><div className="confirm-card"><div className="confirm-icon"><LockKeyhole size={19} /></div><button className="close-dialog" type="button" aria-label="Close" onClick={() => setShowLockConfirm(false)}><X size={17} /></button><h2>Lock Term 2 results?</h2><p>All scores will become read-only. Report cards will change from DRAFT to FINAL, with the watermark removed.</p><div className="confirm-summary"><span>Missing scores</span><strong>0 · ready to lock</strong><span>Ranking rule</span><strong>Average · ties kept</strong></div><div className="confirm-actions"><SecondaryButton onClick={() => setShowLockConfirm(false)}>Review again</SecondaryButton><PrimaryButton icon={Lock} onClick={lockTerm}>Lock Term 2</PrimaryButton></div></div></div>}
  </>;
}

function ReportCard({ students, selected, selectedStudent, setSelectedStudent, final, refinements, onPrint, onBatch }: { students: Student[]; selected: Student; selectedStudent: string; setSelectedStudent: (id: string) => void; final: boolean; refinements: boolean; onPrint: () => void; onBatch: () => void }) {
  // Position uses the same overall ranking as Class Results (all subjects):
  // mean percentage when every subject is complete, ties share a position.
  const overallAverages = students.map((student) => {
    const totals = SUBJECTS.map((item) => getTotal(student.scores[item.id]));
    return totals.some((total) => total === null) ? null : Number((totals.reduce<number>((sum, total) => sum + (total ?? 0), 0) / SUBJECTS.length).toFixed(1));
  });
  const selectedAverage = overallAverages[students.findIndex((student) => student.id === selected.id)] ?? null;
  const overallPosition = (() => {
    if (selectedAverage === null) return "—";
    const sorted = [...overallAverages].filter((value): value is number => value !== null).sort((a, b) => b - a);
    const place = sorted.indexOf(selectedAverage) + 1;
    const tied = sorted.filter((value) => value === selectedAverage).length > 1;
    const suffix = place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th";
    return `${place}${suffix}${tied ? " =" : ""}`;
  })();
  return <>
    <SectionHeading title={final ? "Final report card" : "Report card preview"} lede={final ? "This card reflects the locked Term 2 record." : "Review what a parent will see. Draft cards are clearly marked until results are locked."} action={<Tag tone={final ? "locked" : "draft"}>{final ? "FINAL · LOCKED" : "DRAFT · NOT FINAL"}</Tag>} />
    <div className="report-layout"><article className={`a4-sheet ${final ? "final-sheet" : "draft-sheet"}`}>
      {!final && <div className="draft-watermark">DRAFT</div>}
      <div className="sheet-topline"><div className="school-seal large">G</div><div><div className="sheet-school">GRACE MODEL SCHOOL</div><div className="sheet-motto">Knowledge · Character · Service</div></div></div>
      <div className="sheet-title">PUPIL REPORT CARD</div><div className="sheet-term">2026 / 2027 SESSION <span>TERM TWO</span></div>
      <div className="student-meta-grid"><div><small>STUDENT NAME</small><strong>{selected.name}</strong></div><div><small>CLASS</small><strong>Primary 5</strong></div><div><small>ADMISSION NO.</small><strong>{selected.admission}</strong></div><div><small>CLASS SIZE</small><strong>38</strong></div><div><small>POSITION</small><strong>{overallPosition}</strong></div><div><small>ATTENDANCE</small><strong>92 / 96 days</strong></div></div>
      <table className="sheet-marks"><thead><tr><th>SUBJECT</th><th>CA1<br /><small>20</small></th><th>CA2<br /><small>20</small></th><th>EXAM<br /><small>60</small></th><th>TOTAL</th><th>GRADE</th></tr></thead><tbody>{SUBJECTS.map((item) => { const marks = selected.scores[item.id]; const total = getTotal(marks); return <tr key={item.id}><th>{item.name}</th>{marks.map((mark, index) => <td key={index}>{mark === "absent" ? <em>Absent</em> : mark === null ? <em className="sheet-missing">Missing</em> : formatMark(mark)}</td>)}<td className="sheet-total">{total === null ? "—" : formatMark(total)}</td><td><span className={`grade grade-${getGrade(total).toLowerCase()}`}>{getGrade(total)}</span></td></tr>; })}</tbody><tfoot><tr><th>OVERALL</th><td colSpan={3}>Average across complete subjects</td><td className="sheet-total">{formatMark(Math.round((SUBJECTS.map((item) => getTotal(selected.scores[item.id])).filter((value): value is number => value !== null).reduce((sum, value) => sum + value, 0) / SUBJECTS.filter((item) => getTotal(selected.scores[item.id]) !== null).length) * 100) / 100)}%</td><td>—</td></tr></tfoot></table>
      <div className="sheet-remark"><div><small>CLASS TEACHER’S REMARK</small><span>{final ? "A steady effort this term. Keep building confidence in each subject." : "Continue to practise daily and ask questions when a topic is unclear."}</span></div><div><small>HEAD TEACHER’S REMARK</small><span>We are proud of your progress.</span></div></div>
      <div className="sheet-signatures"><div><span className="signature-line" /><small>Class teacher</small></div><div><span className="signature-line" /><small>Head teacher</small></div><div><span className="signature-line" /><small>Parent / guardian</small></div></div>
      <div className="sheet-footer"><span>Licensed to Grace Model School</span><span>Template grace-model v3 · 9f2c…a41d</span></div>
    </article><aside className="report-rail"><Panel title="Preview settings" subtitle="A4 · portrait · 210 × 297 mm">
      <span className="field-label">Student</span><GlassSelect id="card-student" ariaLabel="Student" className="student-select" value={selectedStudent} onChange={setSelectedStudent} options={students.map((student) => ({ id: student.id, label: student.name, meta: student.admission }))} />
      <div className="rail-divider" />{refinements ? <><div className="key-value-list compact-kv"><div><dt>Status</dt><dd><Tag tone={final ? "locked" : "draft"}>{final ? "Final · locked" : "Draft · not final"}</Tag></dd></div></div><details className="advanced-details"><summary>Advanced details</summary><div className="key-value-list compact-kv"><div><dt>Template</dt><dd>grace-model v3</dd></div><div><dt>Approval</dt><dd>Mrs. Bello · 12 Dec</dd></div><div><dt>Template hash</dt><dd className="mono">9f2c…a41d</dd></div></div></details></> : <div className="key-value-list compact-kv"><div><dt>Template</dt><dd>grace-model v3</dd></div><div><dt>Approval</dt><dd>Mrs. Bello · 12 Dec</dd></div><div><dt>Template hash</dt><dd className="mono">9f2c…a41d</dd></div><div><dt>Status</dt><dd><Tag tone={final ? "locked" : "draft"}>{final ? "Final · locked" : "Draft · not final"}</Tag></dd></div></div>}
      <div className="report-actions"><PrimaryButton icon={Printer} onClick={onPrint}>{final ? "Print this card" : "Print this draft"}</PrimaryButton><SecondaryButton icon={Download} onClick={onPrint}>Save PDF</SecondaryButton><SecondaryButton icon={Users} onClick={onBatch}>Print whole class</SecondaryButton></div><p className="rail-note">{final ? "The DRAFT watermark is removed because Term 2 is locked." : "The diagonal DRAFT mark stays until results are locked."}</p>
    </Panel></aside></div>
  </>;
}

function StudentsScreen({ students, showImport, setShowImport, setToast, onViewReport, onUpdateStudent }: { students: Student[]; showImport: boolean; setShowImport: (show: boolean) => void; setToast: (message: string) => void; onViewReport: (id: string) => void; onUpdateStudent: (id: string, name: string, admission: string) => void }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "complete" | "review">("all");
  const [showFilters, setShowFilters] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Student | null>(null);
  const [editName, setEditName] = useState("");
  const [editAdmission, setEditAdmission] = useState("");
  const [editError, setEditError] = useState("");
  const rosterRows = students.map((student, index) => { const filled = SUBJECTS.flatMap((item) => student.scores[item.id]).filter((mark) => mark !== null).length; return { student, index, filled, complete: filled === 15 }; });
  const visibleRows = rosterRows.filter(({ student, complete }) => { const search = query.trim().toLowerCase(); const matchesSearch = !search || student.name.toLowerCase().includes(search) || student.admission.toLowerCase().includes(search); const matchesStatus = statusFilter === "all" || (statusFilter === "complete" ? complete : !complete); return matchesSearch && matchesStatus; });
  const completeCount = rosterRows.filter((row) => row.complete).length;
  const openEditor = (student: Student) => { setOpenMenuId(null); setEditing(student); setEditName(student.name); setEditAdmission(student.admission); setEditError(""); };
  const saveStudent = () => { if (!editing) return; const name = editName.trim(); const admission = editAdmission.trim(); if (!name || !admission) { setEditError("Student name and admission number are required."); return; } if (students.some((item) => item.id !== editing.id && item.admission.toLowerCase() === admission.toLowerCase())) { setEditError("Another student already has this admission number."); return; } onUpdateStudent(editing.id, name, admission); setEditing(null); setToast(`Student updated · ${name}`); };
  return <><SectionHeading title="Students" lede="Manage the Primary 5 roster for Grace Model School." action={<div className="button-row"><SecondaryButton icon={Download} onClick={() => setToast("Excel import template downloaded")}>Download template</SecondaryButton><PrimaryButton icon={Upload} onClick={() => setShowImport(!showImport)}>Import from Excel…</PrimaryButton></div>} />
    <Panel title="Primary 5 roster" subtitle={`${visibleRows.length} shown of 38 enrolled`} action={<div className="table-tools"><div className="search-field"><Search size={14} /><input aria-label="Search students" placeholder="Search students" value={query} onChange={(event) => { setQuery(event.target.value); setOpenMenuId(null); }} /></div><div className="roster-filter-wrap" onKeyDown={(event) => { if (event.key === "Escape") setShowFilters(false); }}><button className={`icon-button light ${statusFilter !== "all" || showFilters ? "filter-active" : ""}`} type="button" aria-label="Filter students" aria-expanded={showFilters} title="Filter by term status" onClick={() => setShowFilters((value) => !value)}><SlidersHorizontal size={16} /></button>{showFilters && <div className="roster-filter-menu" role="group" aria-label="Filter by term status"><span className="field-label">Term status</span><button type="button" className={statusFilter === "all" ? "selected" : ""} aria-pressed={statusFilter === "all"} onClick={() => { setStatusFilter("all"); setShowFilters(false); }}><span>All students</span><span className="tabular">{rosterRows.length}</span></button><button type="button" className={statusFilter === "complete" ? "selected" : ""} aria-pressed={statusFilter === "complete"} onClick={() => { setStatusFilter("complete"); setShowFilters(false); }}><span>Complete</span><span className="tabular">{completeCount}</span></button><button type="button" className={statusFilter === "review" ? "selected" : ""} aria-pressed={statusFilter === "review"} onClick={() => { setStatusFilter("review"); setShowFilters(false); }}><span>Needs review</span><span className="tabular">{rosterRows.length - completeCount}</span></button></div>}</div></div>}>
      <table className="data-table"><thead><tr><th className="numeric">#</th><th>Student name</th><th>Admission number</th><th>Term status</th><th>Scores entered</th><th /></tr></thead><tbody>{visibleRows.map(({ student, index, filled, complete }, visibleIndex) => <tr key={student.id}><td className="numeric muted-cell">{String(index + 1).padStart(2, "0")}</td><td><div className="student-name-cell"><div className="student-initials">{initials(student.name)}</div><strong>{student.name}</strong></div></td><td className="muted-cell mono">{student.admission}</td><td>{complete ? <Tag tone="success">Complete</Tag> : <Tag tone="warning">Needs review</Tag>}</td><td><span className="tabular">{filled}/15</span><span className="muted-cell"> · subjects</span></td><td><div className="row-menu-wrap" onKeyDown={(event) => { if (event.key === "Escape") setOpenMenuId(null); }}><button type="button" className="icon-button light" aria-label={`More actions for ${student.name}`} aria-haspopup="menu" aria-expanded={openMenuId === student.id} onClick={() => setOpenMenuId(openMenuId === student.id ? null : student.id)}><MoreHorizontal size={17} /></button>{openMenuId === student.id && <div className={`row-actions-menu ${visibleIndex >= visibleRows.length - 2 ? "row-actions-menu-up" : ""}`} role="menu" aria-label={`Actions for ${student.name}`}><button type="button" role="menuitem" onClick={() => { setOpenMenuId(null); onViewReport(student.id); }}>View report card</button><button type="button" role="menuitem" onClick={() => openEditor(student)}>Edit student</button></div>}</div></td></tr>)}{visibleRows.length === 0 && <tr><td colSpan={6}><div className="roster-empty"><span>No students match your search or filter.</span><button type="button" className="text-button" onClick={() => { setQuery(""); setStatusFilter("all"); }}>Clear search and filters</button></div></td></tr>}</tbody></table>
      <div className="table-footer">Showing {visibleRows.length} of 12 sample students of 38 enrolled <span>Roster last updated 12 Dec 2026</span></div>
      {showImport && <div className="import-sheet"><div className="sheet-headline"><div className="sheet-check"><FileSpreadsheet size={17} /></div><div><h3>Import preview</h3><p>students_term2.xlsx · reviewed before changes are applied</p></div><button type="button" className="close-dialog" onClick={() => setShowImport(false)} aria-label="Close import preview"><X size={16} /></button></div><div className="verdict-list"><div><Check size={16} className="icon-success" /><span>36 rows ready to import</span><b>Clean</b></div><div><X size={16} className="icon-danger" /><span>Row 14 has a blank admission number</span><b>Skipped</b></div><div><TriangleAlert size={16} className="icon-warning" /><span>Row 22 matches an existing admission number</span><b>Duplicate</b></div><div><TriangleAlert size={16} className="icon-warning" /><span>Row 31 has extra spaces in the name</span><b>Trimmed</b></div></div><div className="sheet-action-row"><span>37 rows checked · 36 clean</span><div><SecondaryButton onClick={() => setShowImport(false)}>Cancel</SecondaryButton><PrimaryButton icon={Check} onClick={() => { setShowImport(false); setToast("36 students imported. 1 blank row was skipped."); }}>Import 37 students</PrimaryButton></div></div></div>}
      {editing && <div className="confirm-scrim"><div className="confirm-card unlock-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-student-title"><button type="button" className="close-dialog" aria-label="Close" onClick={() => setEditing(null)}>×</button><h2 id="edit-student-title">Edit student</h2><p>Changes apply to the prototype roster in this browser session.</p><label>Student name<input value={editName} maxLength={80} onChange={(event) => setEditName(event.target.value)} autoFocus /></label><label>Admission number<input value={editAdmission} maxLength={20} onChange={(event) => setEditAdmission(event.target.value)} /></label>{editError && <p role="alert" className="edit-error">{editError}</p>}<div className="confirm-actions"><SecondaryButton onClick={() => setEditing(null)}>Cancel</SecondaryButton><PrimaryButton icon={Check} onClick={saveStudent}>Save changes</PrimaryButton></div></div></div>}
    </Panel>
  </>;
}

function analyticsStats(students: Student[], subject: RankSubject) {
  const subjects = subject === "all" ? SUBJECTS.map(item => item.id) : [subject];
  const rows = students.flatMap(student => {
    let sum = 0;
    for (const id of subjects) {
      const total = getTotal(student.scores[id]);
      if (total === null) return [];
      sum += total;
    }
    // Match the one-decimal scores used for class rankings, including ties.
    return [{ student, total: Number((sum / subjects.length).toFixed(1)) }];
  });
  const totals = rows.map(row => row.total);
  const avg = rows.length ? totals.reduce((sum, total) => sum + total, 0) / rows.length : null;
  const highest = Math.max(...totals);
  const lowest = Math.min(...totals);
  const leaders = rows.filter(row => row.total === highest);
  const lowestRows = rows.filter(row => row.total === lowest);
  return { rows, avg, leaders, lowestRows };
}

function PassMarkControl({ threshold, setThreshold }: { threshold: number; setThreshold: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const valid = (value: string) => /^\d{1,3}$/.test(value) && Number(value) <= 100;
  const invalid = draft !== null && draft !== "" && !valid(draft);
  return <div className="threshold-control">
    <label htmlFor="analytics-pass-mark">Pass mark</label>
    <input aria-label="Pass mark threshold" type="range" min="0" max="100" step="1" value={threshold}
      aria-valuetext={`${threshold}%`} style={{ "--pass-fill": `${threshold}%` } as CSSProperties}
      onChange={event => { setDraft(null); setThreshold(event.currentTarget.valueAsNumber); }} />
    <div className="threshold-field">
      <input id="analytics-pass-mark" type="number" min="0" max="100" step="1" inputMode="numeric"
        aria-invalid={invalid} value={draft ?? threshold} onFocus={event => event.currentTarget.select()}
        onChange={event => {
          const value = event.currentTarget.value;
          setDraft(value);
          if (valid(value)) setThreshold(Number(value));
        }}
        onKeyDown={event => {
          if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
        }}
        onBlur={() => setDraft(null)} />
      <span aria-hidden="true">%</span>
      {invalid && <span className="threshold-error" role="alert">Use a whole number from 0 to 100.</span>}
    </div>
  </div>;
}

function Analytics({ students, threshold, setThreshold }: { students: Student[]; threshold: number; setThreshold: (value: number) => void }) {
  const [subject, setSubject] = useState<RankSubject>("math");
  const subjectStats = useMemo(() => SUBJECTS.map(item => ({ ...item, ...analyticsStats(students, item.id) }))
    .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1)), [students]);
  const selected = subjectStats.find(item => item.id === subject);
  const { rows, leaders, lowestRows } = selected ?? analyticsStats(students, "all");
  const subjectName = selected?.name ?? "All subjects";
  const excluded = students.length - rows.length;
  const gradeCounts = ["A", "B", "C", "D", "E", "F"].map(grade => ({ grade, count: rows.filter(row => getGrade(row.total) === grade).length }));
  const maxGrade = Math.max(...gradeCounts.map(item => item.count), 1);
  const ranked = rankRows(rows, row => row.total);
  const passing = ranked.filter(row => row.total >= threshold);
  const passRate = rows.length ? `${Math.round(passing.length / rows.length * 100)}%` : "—";
  const highlights = [{ label: "Highest", group: leaders }, { label: "Lowest", group: lowestRows }];

  return <>
    <SectionHeading title="Analytics" lede="Compare subject averages, grades and student rankings." />
    <div className="analytics-grid">
      <Panel title="Subject performance" subtitle="Sorted by class average · scores out of 100" className="analytics-bars">
        <div className="subject-stats-head" aria-hidden="true">
          <span>Subject</span><span>Class average</span><span>Top student</span><span>Score</span>
        </div>
        {subjectStats.map(item => <button type="button" className="bar-row" key={item.id}
          aria-pressed={subject === item.id} onClick={() => setSubject(item.id)}>
          <span className="bar-label">{item.name}</span>
          <span className="subject-avg">
            <span className="bar-track"><i style={{ width: `${item.avg ?? 0}%` }} className={subject === item.id ? "strong" : ""} /></span>
            <strong className="tabular"><span className="sr-only">Class average </span>{item.avg === null ? "—" : `${item.avg.toFixed(1)}%`}</strong>
          </span>
          <span className="subject-leaders">
            {item.leaders.length ? <><span className="sr-only">Top student: </span>
              {item.leaders.map(({ student }) => <span key={student.id}>{student.name}</span>)}</> : "No complete scores"}
          </span>
          <strong className="tabular">{item.leaders.length ? formatMark(item.leaders[0].total) : "—"}</strong>
        </button>)}
      </Panel>
      <Panel title="Grade distribution" className="grade-summary" subtitle={`${subjectName} · ${rows.length} shown${excluded ? ` · ${excluded} incomplete` : ""}`}>
        <dl className="score-highlights" aria-live="polite">
          {highlights.map(({ label, group }) => <div key={label}>
            <dt>{label}</dt>
            <dd className="highlight-score tabular">{group.length ? formatMark(group[0].total) : "—"}</dd>
            <dd className="highlight-names">{group.map(({ student }) => <span key={student.id}>{student.name}</span>)}</dd>
          </div>)}
        </dl>
        {gradeCounts.map(({ grade, count }) => <div className="grade-bar-row" key={grade}>
          <span className={`grade grade-${grade.toLowerCase()}`}>{grade}</span>
          <div className="grade-track"><i style={{ width: `${count / maxGrade * 100}%` }} /></div>
          <span className="tabular">{count}</span><span className="muted-cell">{rows.length ? `${Math.round(count / rows.length * 100)}%` : "—"}</span>
        </div>)}
        <div className="analytics-key-values">
          <div><span>Pass mark</span><strong>{threshold}%</strong></div>
          <div><span>At or above pass mark</span><strong>{passRate}</strong></div>
        </div>
      </Panel>
    </div>
    <Panel title={`Student rankings · ${passing.length} ${passing.length === 1 ? "student" : "students"}`}
      subtitle={`${subjectName} · ${passing.length} of ${ranked.length} at or above ${threshold}%`}
      action={<div className="analytics-controls">
        <GlassSelect<RankSubject> ariaLabel="Ranking subject" className="analytics-subject" value={subject} onChange={setSubject}
          options={[{ id: "all", label: "All subjects" }, ...SUBJECTS.map(item => ({ id: item.id, label: item.name }))]} />
        <PassMarkControl threshold={threshold} setThreshold={setThreshold} />
      </div>}>
      {!rows.length ? <p className="muted-note">No complete results for {subjectName} yet.</p>
        : !passing.length ? <p className="muted-note">No students reached {threshold}%.</p>
        : <table className="data-table compact-table analytics-rankings" aria-label={`${subjectName} student rankings`}>
          <thead><tr><th>Position</th><th>Student</th><th>Admission</th><th className="numeric" aria-sort="descending">{selected ? "Total" : "Average"} <span aria-hidden="true">↓</span></th><th>Grade</th></tr></thead>
          <tbody>{passing.map(({ student, total, position, tie }) => <tr key={student.id}>
            <td><Position position={position} tie={tie} /></td>
            <td><strong>{student.name}</strong></td><td className="muted-cell mono">{student.admission}</td>
            <td className="numeric tabular">{formatMark(total)}</td>
            <td><span className={`grade grade-${getGrade(total).toLowerCase()}`}>{getGrade(total)}</span></td>
          </tr>)}</tbody>
        </table>}
    </Panel>
  </>;
}

function PackagesScreen({ showSheet, setShowSheet, setToast, locked }: { showSheet: boolean; setShowSheet: (show: boolean) => void; setToast: (message: string) => void; locked: boolean }) {
  const notify = setToast;
  setToast = message => notify(message.startsWith("Scores imported") && locked ? "Import blocked · term is locked" : message);
  return <><SectionHeading title="Packages" lede="Move rosters and marks between school devices with a review before every import." />
    <div className="packages-grid"><Panel title="Export roster" subtitle="Prepare a class list for another teacher"><div className="package-illustration"><div className="package-file"><Users size={21} /><span>ROSTER</span></div><ArrowRight size={19} /><div className="package-device"><HardDrive size={21} /><span>DEVICE</span></div></div><div className="key-value-list compact-kv"><div><dt>Class</dt><dd>Primary 5 · 38 students</dd></div><div><dt>Term</dt><dd>2026/27 · Term 2</dd></div><div><dt>Format</dt><dd>School package · encrypted</dd></div></div><PrimaryButton icon={Download} onClick={() => setToast("Roster package exported for Primary 5 · Term 2")}>Export roster</PrimaryButton></Panel>
      <Panel title="Receive package" subtitle="Review contents before importing scores"><button type="button" className={`drop-zone ${showSheet ? "drag-over" : ""}`} onClick={() => setShowSheet(true)} onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add("drag-over"); }} onDragLeave={(event) => event.currentTarget.classList.remove("drag-over")} onDrop={(event) => { event.preventDefault(); setShowSheet(true); }}><span className="upload-circle"><Upload size={19} /></span><strong>Choose a score package</strong><span>or drop a .srpack file here</span><small>Imports always show a summary before scores change.</small></button></Panel></div>
    <Panel title="Recent package activity" subtitle="This device · local log"><table className="data-table"><thead><tr><th>Package</th><th>Class</th><th>Term</th><th>From</th><th>Status</th><th>Date</th></tr></thead><tbody><tr><td><strong>math_primary5_termtwo.srpack</strong></td><td>Primary 5</td><td>Term 2</td><td>Grace Model School</td><td><Tag tone="success">Imported</Tag></td><td>14 Dec · 3:12 PM</td></tr><tr><td><strong>primary5_roster.srpack</strong></td><td>Primary 5</td><td>Term 2</td><td>This device</td><td><Tag tone="neutral">Exported</Tag></td><td>12 Dec · 11:06 AM</td></tr><tr><td><strong>math_primary5_termone.srpack</strong></td><td>Primary 5</td><td>Term 1</td><td>Unknown device</td><td><Tag tone="danger">Rejected · wrong term</Tag></td><td>3 Dec · 9:24 AM</td></tr></tbody></table>{showSheet && <div className="import-sheet package-summary"><div className="sheet-headline"><div className="sheet-check"><FileCheck2 size={17} /></div><div><h3>Review package before import</h3><p>math_primary5_termtwo.srpack · 84 KB · integrity verified</p></div><button type="button" className="close-dialog" onClick={() => setShowSheet(false)} aria-label="Close summary"><X size={16} /></button></div><div className="verdict-list"><div><Check size={16} className="icon-success" /><span>Class and term match</span><b>Primary 5 · Term 2</b></div><div><Check size={16} className="icon-success" /><span>Students matched</span><b>38 / 38</b></div><div><Check size={16} className="icon-success" /><span>Package sequence</span><b>#5 · expected</b></div><div><ShieldCheck size={16} className="icon-success" /><span>Integrity check</span><b>Verified</b></div></div><div className="sheet-action-row"><span>Import summary · review complete</span><div><SecondaryButton onClick={() => setShowSheet(false)}>Cancel</SecondaryButton><PrimaryButton icon={Download} onClick={() => { setShowSheet(false); setToast("Scores imported · Primary 5 · Term 2"); }}>Import scores</PrimaryButton></div></div></div>}</Panel>
  </>;
}

function BackupScreen({ backupAt, refinements, onBackup, showRestore, setShowRestore, setToast }: { backupAt: string; refinements: boolean; onBackup: () => void; showRestore: boolean; setShowRestore: (show: boolean) => void; setToast: (message: string) => void }) {
  const backupDownloaded = backupAt !== "14 Dec 2026 · 8:42 PM";
  const [restoreChoice, setRestoreChoice] = useState<"cloud-today" | "flash-drive">("cloud-today");
  const restoreChoiceLabel = restoreChoice === "cloud-today" ? "Cloud backup · 14 Dec 2026, 8:42 PM" : "Flash-drive backup · SRMS_backup_12-14.srbak";
  return <><SectionHeading title="Backup & restore" lede="Your score data stays on this device. Verified backups help you recover after a laptop failure." action={refinements ? <Tag tone="neutral">Saved on this device</Tag> : <Tag tone="success">All systems verified</Tag>} />
    <div className="backup-grid"><Panel title="Backup health" subtitle="Grace Model School · local-first protection"><div className="backup-health-row"><div className="health-icon"><ShieldCheck size={25} /></div><div><strong>{refinements ? (backupDownloaded ? "Backup downloaded" : "No backup downloaded yet") : "Backups are up to date"}</strong><span>{refinements ? (backupDownloaded ? backupAt : "Download a backup file to protect this class") : <>Last verified {backupAt}</>}</span></div><Tag tone="neutral">{refinements ? (backupDownloaded ? "Downloaded" : "Not yet") : "Healthy"}</Tag></div><div className="key-value-list backup-kv"><div><dt>{refinements ? "Last backup download" : "Last cloud backup"}</dt><dd>{(!refinements || backupDownloaded) && <Cloud size={14} className="icon-success" />}{refinements ? (backupDownloaded ? backupAt : "Not yet") : backupAt}</dd></div><div><dt>{refinements ? "Saved on this device" : "Last local backup"}</dt><dd><HardDrive size={14} />{refinements ? "Automatically in this browser" : " Today · 2:16 PM"}</dd></div><div><dt>Reminder rule</dt><dd>Every 7 days</dd></div><div><dt>Retention</dt><dd>30 days · 4 verified copies</dd></div></div><div className="backup-actions"><PrimaryButton icon={Cloud} onClick={onBackup}>Back up now</PrimaryButton><SecondaryButton icon={Download} onClick={onBackup}>Save to flash drive</SecondaryButton></div></Panel>
      <Panel title="Restore a backup" subtitle="Choose a verified copy to recover this class"><div className="restore-list"><label className={`restore-option ${restoreChoice === "cloud-today" ? "selected" : ""}`}><input type="radio" name="restore" checked={restoreChoice === "cloud-today"} onChange={() => setRestoreChoice("cloud-today")} /><span className="restore-source"><Cloud size={16} /><strong>Cloud backup · today</strong><small>14 Dec 2026 · 8:42 PM · 5 classes</small></span><Tag tone="success">Verified</Tag></label><label className={`restore-option ${restoreChoice === "flash-drive" ? "selected" : ""}`}><input type="radio" name="restore" checked={restoreChoice === "flash-drive"} onChange={() => setRestoreChoice("flash-drive")} /><span className="restore-source"><HardDrive size={16} /><strong>Flash-drive backup</strong><small>SRMS_backup_12-14.srbak · 4 classes</small></span><Tag tone="success">Verified</Tag></label><label className="restore-option expired"><input type="radio" name="restore" disabled /><span className="restore-source"><Archive size={16} /><strong>Cloud backup · 3 Oct</strong><small>Expired after 30-day retention</small></span><Tag tone="neutral">Expired</Tag></label></div><button type="button" className="text-button restore-link" onClick={() => setShowRestore(true)}>Restore selected backup <ArrowRight size={14} /></button><p className="privacy-note"><Lock size={13} /> Expired copies are removed automatically to protect student records.</p></Panel></div>
    {showRestore && <div className="confirm-scrim"><div className="confirm-card"><div className="confirm-icon"><CloudDownload size={19} /></div><button className="close-dialog" type="button" aria-label="Close" onClick={() => setShowRestore(false)}><X size={17} /></button><h2>Restore verified backup?</h2><p>Grace Model School · Primary 5 · {restoreChoiceLabel}</p><div className="restore-warning"><TriangleAlert size={15} /> Current local data will be replaced by this verified copy.</div><div className="confirm-actions"><SecondaryButton onClick={() => setShowRestore(false)}>Cancel</SecondaryButton><PrimaryButton icon={CloudDownload} onClick={() => { setShowRestore(false); setToast("Demo preview · restoring a backup is not included yet"); }}>Restore backup</PrimaryButton></div></div></div>}
  </>;
}

function HelpScreen({ copied, onCopy, setToast }: { copied: boolean; onCopy: () => void; setToast: (message: string) => void }) {
  return <><SectionHeading title="Help & diagnostics" lede="Share only what support needs. Student names and scores are never included in diagnostics." />
    <div className="help-grid"><Panel title="School support" subtitle="Licensed to Grace Model School · Support until 30 Jun 2027"><div className="support-code-card"><span>YOUR SUPPORT CODE</span><strong>GRACE-P5-7K4D</strong><button type="button" className="copy-code" onClick={onCopy}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? "Copied" : "Copy code"}</button></div><div className="key-value-list compact-kv"><div><dt>Support hours</dt><dd>Mon–Fri · 8:00 AM–5:00 PM WAT</dd></div><div><dt>Typical response</dt><dd>Within one school day</dd></div><div><dt>Licence status</dt><dd><Tag tone="success">Active</Tag></dd></div></div><div className="support-actions"><SecondaryButton icon={ArrowUpRight} onClick={() => setToast("Support chat is ready. Share your support code to begin.")}>Contact support</SecondaryButton><span>WhatsApp support</span></div></Panel>
      <Panel title="Diagnostics export" subtitle="Review what is included before you export"><div className="diagnostic-list"><div><Check size={16} className="icon-success" /><span>App version, settings hash and device status</span><b>Included</b></div><div><Check size={16} className="icon-success" /><span>Recent error codes and backup health</span><b>Included</b></div><div><Check size={16} className="icon-success" /><span>Licence code and template version</span><b>Included</b></div><div className="redacted-row"><Lock size={16} className="icon-success" /><span>Student names, admission numbers and scores</span><b>Never included</b></div></div><div className="redaction-promise"><ShieldCheck size={16} /><span>Student information is removed before a diagnostics file is created.</span></div><PrimaryButton icon={Download} onClick={() => setToast("Diagnostics exported · student data excluded")}>Export diagnostics</PrimaryButton></Panel></div>
  </>;
}

function SetupWizard({ step, setStep, navigate }: { step: number; setStep: (step: number) => void; navigate: (screen: ScreenKey) => void }) {
  const steps = ["Machine check", "Licence", "Settings", "Account", "Students", "Done"];
  const next = () => { if (step < steps.length - 1) setStep(step + 1); else navigate("overview"); };
  return <><SectionHeading title="First-run setup" lede="A short guided setup for this school device. Your progress stays local." action={<span className="step-count">Step {step + 1} of 6</span>} /><div className="wizard-stepper">{steps.map((item, index) => <button type="button" className={`wizard-step ${index === step ? "current" : index < step ? "complete" : ""}`} key={item} onClick={() => setStep(index)}><span>{index < step ? <Check size={14} /> : index + 1}</span><small>{item}</small></button>)}</div><Panel title={steps[step]} subtitle={step === 0 ? "Checking whether this device is ready for the results system." : step === 1 ? "Confirm this installation is licensed to the right school." : "Review each item before continuing."} className="wizard-panel">{step === 0 ? <div className="check-lines">{[["Windows 10 / 11", "This device meets the supported version"], ["Memory · 4 GB", "Enough memory for 10 classes"], ["Free disk space · 18 GB", "Storage is healthy"], ["Screen · 1366 × 768", "Score grid fits at this size"], ["Printer not detected", "You can still save cards as PDF"]].map(([label, detail], index) => <div className="check-line" key={label}><span className={index === 4 ? "check-icon warning" : "check-icon"}>{index === 4 ? "!" : <Check size={14} />}</span><span><strong>{label}</strong><small>{detail}</small></span><Tag tone={index === 4 ? "warning" : "success"}>{index === 4 ? "Optional" : "Ready"}</Tag></div>)}</div> : step === 1 ? <div className="license-card"><div className="license-check"><ShieldCheck size={21} /></div><div><strong>Grace Model School</strong><span>10 classes · Active through 30 Jun 2027</span><small>Support code · GRACE-P5-7K4D</small></div><Tag tone="success">Licensed</Tag></div> : <div className="wizard-placeholder"><Check size={22} className="icon-success" /><div><strong>{step === 2 ? "Approved school settings" : step === 3 ? "Administrator account" : step === 4 ? "Student roster" : "All set"}</strong><span>{step === 2 ? "grace-model v3 · approved by Mrs. Bello · 12 Dec 2026" : step === 3 ? "Mrs. Bello · school administrator" : step === 4 ? "38 students · Primary 5 selected" : "Your device is ready for score entry."}</span></div></div>}<div className="wizard-footer"><button type="button" className="text-button" onClick={() => step > 0 ? setStep(step - 1) : navigate("overview")}><ArrowLeft size={14} /> Back</button><span>Printer warning does not block setup.</span><PrimaryButton icon={step === steps.length - 1 ? Check : ArrowRight} onClick={next}>{step === steps.length - 1 ? "Finish setup" : "Continue"}</PrimaryButton></div></Panel><div className="wizard-privacy"><Lock size={13} /> This prototype uses sample data only. No account or network connection is required.</div></>;
}

function FoundationBoard({ appearance }: { appearance: Appearance }) {
  const light = appearance.theme === "light";
  const colors = light
    ? { White: "#FFFFFF", Pearl: "#F4F6F8", Silver: "#EDF0F3", Edge: "#D4D9E0", Slate: "#56616F", Graphite: "#171A1F", Attention: "#855517", Success: "#187652", Danger: "#B3372F" }
    : { "Near-black": "#0B0D10", Graphite: "#171A1F", Ash: "#23262C", Smoke: "#8A919C", Silver: "#C9CDD3", Chrome: "#E8EAED", Attention: "#F5A83D", Success: "#4ADE80", Danger: "#F87171" };
  return <><SectionHeading title={`Foundations · ${light ? "Ash Silver" : "Ash Graphite"}`}
    lede="Choose Light or Dark, or select System to follow your device’s appearance."
    action={<ThemeChoices appearance={appearance} compact />} />
    <div className="foundation-grid">
      <Panel title="Colour tokens" subtitle={light ? "Light theme · graphite on silver" : "Dark theme · low-glare contrast"}>
        <div className="token-swatches">{Object.entries(colors).map(([name, hex]) =>
          <div className="token-swatch" key={name}><span style={{ backgroundColor: hex }} /><strong>{name}</strong><code>{hex}</code></div>
        )}</div>
      </Panel>
      <Panel title="Type scale" subtitle="Clash Display and Satoshi · tabular numerals"><div className="type-scale"><div><span>Display</span><strong className="type-display">Grace Model School</strong></div><div><span>H1</span><strong className="type-h1">Term 2 results</strong></div><div><span>H2</span><strong className="type-h2">Mathematics</strong></div><div><span>Body</span><strong>Scores update as you type.</strong></div><div><span>Cell</span><strong className="tabular">18.5 &nbsp; 100.0</strong></div><div><span>Micro</span><small>LAST SAVED 3:41:08 PM</small></div></div></Panel>
      <Panel title="States and controls" subtitle="Every state has a label, not colour alone"><div className="foundation-components"><PrimaryButton icon={Check}>Primary action</PrimaryButton><SecondaryButton icon={ArrowRight}>Secondary</SecondaryButton><Tag tone="success">Backed up</Tag><Tag tone="draft">Draft</Tag><Tag tone="locked">Locked</Tag><span className="missing-demo">— <small>Missing</small></span><span className="absent-demo">Absent</span></div><div className="progress-demo"><span>Subject progress</span><div className="mini-progress"><i style={{ width: "72%" }} /></div><strong>26/36</strong></div><div className="keyboard-hints"><Keyboard size={15} /> <kbd>Enter</kbd> next row <kbd>A</kbd> absent <kbd>Del</kbd> clear</div></Panel>
      <Panel title="Motion budget" subtitle="Respects reduced motion"><div className="motion-card"><div className="motion-mark"><Activity size={18} /></div><div><strong>≤ 200 ms</strong><span>Short transitions keep controls responsive.</span></div></div><div className="spacing-scale"><span>Spacing · 4 px base</span>{[4, 8, 12, 16, 20, 24, 32, 40, 48].map((value) => <i key={value} style={{ width: `${Math.min(value, 48) * 1.4}px` }}><small>{value}</small></i>)}</div></Panel>
    </div>
  </>;
}

function Toast({ message }: { message: string }) { return <div className="toast"><Check size={17} />{message}</div>; }
