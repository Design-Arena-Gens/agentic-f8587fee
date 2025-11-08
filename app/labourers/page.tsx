"use client";
import { useDb } from "@/lib/useDb";
import type { Labourer } from "@/lib/types";
import { uid } from "@/lib/utils";
import { useState } from "react";

export default function LabourersPage() {
  const { db, update } = useDb();
  const [fullName, setFullName] = useState("");
  const [contractorId, setContractorId] = useState<string>("");
  const [dailyRate, setDailyRate] = useState<string>("");
  const [overtimeRatePerHour, setOvertimeRatePerHour] = useState<string>("");

  function add() {
    const rate = Number(dailyRate);
    const ot = overtimeRatePerHour ? Number(overtimeRatePerHour) : undefined;
    if (!fullName.trim() || !Number.isFinite(rate)) return;
    const l: Labourer = { id: uid("lab"), fullName: fullName.trim(), contractorId: contractorId || undefined, dailyRate: rate, overtimeRatePerHour: ot, active: true };
    update(d => { d.labourers.push(l); });
    setFullName(""); setContractorId(""); setDailyRate(""); setOvertimeRatePerHour("");
  }

  function remove(id: string) {
    update(d => { d.labourers = d.labourers.filter(l => l.id !== id); });
  }

  function toggleActive(id: string) {
    update(d => { const l = d.labourers.find(x => x.id === id); if (l) l.active = !l.active; });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <h1 className="mb-4 text-xl font-semibold">Labourers</h1>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Contractor</th>
              <th>Daily</th>
              <th>OT/hr</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {db.labourers.map(l => (
              <tr key={l.id}>
                <td>{l.fullName}</td>
                <td className="text-zinc-600">{db.contractors.find(c => c.id === l.contractorId)?.name ?? "?"}</td>
                <td>{l.dailyRate}</td>
                <td>{l.overtimeRatePerHour ?? "?"}</td>
                <td>
                  <button className="text-primary-700 hover:underline" onClick={() => toggleActive(l.id)}>{l.active ? "Active" : "Inactive"}</button>
                </td>
                <td className="text-right">
                  <button className="text-red-600 hover:underline" onClick={() => remove(l.id)}>Remove</button>
                </td>
              </tr>
            ))}
            {db.labourers.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-zinc-500">No labourers yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 text-lg font-semibold">Add Labourer</h2>
        <div className="mb-3">
          <label className="label">Full name</label>
          <input className="input" value={fullName} onChange={e => setFullName(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="label">Contractor</label>
          <select className="input" value={contractorId} onChange={e => setContractorId(e.target.value)}>
            <option value="">?</option>
            {db.contractors.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <div>
            <label className="label">Daily rate</label>
            <input className="input" type="number" value={dailyRate} onChange={e => setDailyRate(e.target.value)} />
          </div>
          <div>
            <label className="label">OT per hour (optional)</label>
            <input className="input" type="number" value={overtimeRatePerHour} onChange={e => setOvertimeRatePerHour(e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary" onClick={add}>Save Labourer</button>
      </div>
    </div>
  );
}
