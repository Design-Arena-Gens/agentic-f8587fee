"use client";
import { useDb } from "@/lib/useDb";
import { eachDay, formatCurrency } from "@/lib/utils";
import { useMemo, useState } from "react";
import { exportDb, importDb, loadDb, saveDb } from "@/lib/storage";

function analyze(db: ReturnType<typeof loadDb>, from: string, to: string) {
  const days = new Set(eachDay(from, to));
  const messages: string[] = [];

  // 1) Missing links
  const withoutContractor = db.labourers.filter(l => !l.contractorId);
  if (withoutContractor.length) messages.push(`${withoutContractor.length} labourer(s) have no contractor assigned.`);

  // 2) High overtime
  const otByLab: Record<string, number> = {};
  for (const a of db.attendance) if (days.has(a.date)) otByLab[a.labourerId] = (otByLab[a.labourerId] ?? 0) + (a.overtimeHours ?? 0);
  const highOt = Object.entries(otByLab).filter(([, h]) => h >= 20);
  if (highOt.length) messages.push(`${highOt.length} labourer(s) logged high overtime (>= 20h) in period.`);

  // 3) Absent streaks
  const absentStreaks: string[] = [];
  for (const l of db.labourers) {
    let streak = 0; let maxStreak = 0;
    for (const d of Array.from(days)) {
      const rec = db.attendance.find(a => a.labourerId === l.id && a.date === d);
      const status = rec?.status ?? "absent";
      if (status === "absent") { streak++; maxStreak = Math.max(maxStreak, streak); } else { streak = 0; }
    }
    if (maxStreak >= 3) absentStreaks.push(l.fullName);
  }
  if (absentStreaks.length) messages.push(`Absent streak (>=3 days): ${absentStreaks.join(", ")}.`);

  // 4) Underutilized: active but zero present+half
  const under: string[] = [];
  for (const l of db.labourers.filter(x => x.active)) {
    let worked = 0;
    for (const d of days) {
      const rec = db.attendance.find(a => a.labourerId === l.id && a.date === d);
      const s = rec?.status ?? "absent";
      if (s === "present" || s === "half") worked++;
    }
    if (worked === 0) under.push(l.fullName);
  }
  if (under.length) messages.push(`Active but no shifts in period: ${under.join(", ")}.`);

  if (messages.length === 0) messages.push("No anomalies detected in the selected period.");
  return messages;
}

function answerQuestion(db: ReturnType<typeof loadDb>, question: string, from: string, to: string): string {
  const q = question.toLowerCase();
  const days = new Set(eachDay(from, to));

  if (/total|amount|due|pay/i.test(q)) {
    let total = 0;
    for (const l of db.labourers) {
      let present = 0, half = 0, ot = 0;
      for (const d of days) {
        const rec = db.attendance.find(a => a.labourerId === l.id && a.date === d);
        const s = rec?.status ?? "absent";
        if (s === "present") present++;
        if (s === "half") half++;
        ot += rec?.overtimeHours ?? 0;
      }
      total += present * l.dailyRate + half * (l.dailyRate / 2) + ot * (l.overtimeRatePerHour ?? 0);
    }
    return `Estimated total wage from ${from} to ${to}: ${formatCurrency(total)}`;
  }

  if (/attendance|present|absent|days/i.test(q)) {
    const present = new Map<string, number>();
    for (const l of db.labourers) present.set(l.id, 0);
    for (const d of days) {
      for (const l of db.labourers) {
        const rec = db.attendance.find(a => a.labourerId === l.id && a.date === d);
        if ((rec?.status ?? "absent") === "present") present.set(l.id, (present.get(l.id) ?? 0) + 1);
      }
    }
    const top = [...present.entries()].sort((a,b) => (b[1] ?? 0) - (a[1] ?? 0)).slice(0, 3);
    const lines = top.map(([id, n]) => `${db.labourers.find(x => x.id === id)?.fullName}: ${n} days present`);
    return lines.length ? lines.join("; ") : "No attendance in selected period.";
  }

  if (/invoice|billed|contractor/i.test(q)) {
    const groups = new Map<string, number>();
    for (const inv of db.invoices) {
      const key = inv.contractorId;
      groups.set(key, (groups.get(key) ?? 0) + inv.total);
    }
    const lines = [...groups.entries()].map(([cid, amt]) => `${db.contractors.find(c => c.id === cid)?.name}: ${formatCurrency(amt)}`);
    return lines.length ? `Billed totals so far ? ${lines.join("; ")}` : "No invoices yet.";
  }

  return "I can help with totals, attendance, overtime, or invoices. Try: 'total this month', 'top attendance', or 'billed per contractor'.";
}

export default function AssistantPage() {
  const { db, setDb } = useDb();
  const [from, setFrom] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = useState<string>(new Date().toISOString().slice(0, 10));
  const [question, setQuestion] = useState<string>("");
  const [answer, setAnswer] = useState<string>("");

  const findings = useMemo(() => analyze(db, from, to), [db, from, to]);

  function ask() {
    setAnswer(answerQuestion(db, question, from, to));
  }

  function doExport() {
    const blob = new Blob([exportDb()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `workforce-${from}-to-${to}.json`; a.click();
    URL.revokeObjectURL(url);
  }

  function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then(text => { importDb(text); setDb(loadDb()); e.currentTarget.value = ""; });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="card p-5 lg:col-span-2">
        <h1 className="mb-4 text-xl font-semibold">AI Assistant</h1>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="label">From</label>
            <input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">To</label>
            <input className="input" type="date" value={to} onChange={e => setTo(e.target.value)} />
          </div>
        </div>

        <div className="mb-3">
          <label className="label">Ask a question</label>
          <div className="flex gap-2">
            <input className="input flex-1" value={question} onChange={e => setQuestion(e.target.value)} placeholder="e.g., total this month for all workers" onKeyDown={e => { if (e.key === 'Enter') ask(); }} />
            <button className="btn btn-primary" onClick={ask}>Ask</button>
          </div>
        </div>
        {answer && <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-sm">{answer}</div>}

        <h2 className="mt-6 mb-2 text-lg font-semibold">Findings</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
          {findings.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 text-lg font-semibold">Data</h2>
        <div className="mb-3 flex gap-2">
          <button className="btn btn-secondary" onClick={doExport}>Export JSON</button>
          <label className="btn btn-secondary cursor-pointer">
            Import JSON
            <input type="file" accept="application/json" className="hidden" onChange={onImportFile} />
          </label>
        </div>
        <p className="text-xs text-zinc-600">Data is stored in your browser (localStorage). Export regularly for backup and share across devices.</p>
      </div>
    </div>
  );
}
