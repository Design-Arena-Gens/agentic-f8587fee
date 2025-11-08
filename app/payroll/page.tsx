"use client";
import { useDb } from "@/lib/useDb";
import type { PayrollItem } from "@/lib/types";
import { eachDay, formatCurrency } from "@/lib/utils";
import { useMemo, useState } from "react";

function computePayrollItems({
  labourers,
  attendance,
  from,
  to,
  contractorId,
}: {
  labourers: any[];
  attendance: any[];
  from: string;
  to: string;
  contractorId?: string;
}): PayrollItem[] {
  const days = new Set(eachDay(from, to));
  const items: PayrollItem[] = [];
  for (const l of labourers) {
    if (contractorId && l.contractorId !== contractorId) continue;
    let presentDays = 0;
    let halfDays = 0;
    let absentDays = 0;
    let overtimeHours = 0;

    for (const day of days) {
      const rec = attendance.find((a: any) => a.labourerId === l.id && a.date === day);
      const status = rec?.status ?? "absent";
      if (status === "present") presentDays += 1;
      if (status === "half") halfDays += 1;
      if (status === "absent") absentDays += 1;
      overtimeHours += rec?.overtimeHours ?? 0;
    }

    const baseAmount = presentDays * l.dailyRate + halfDays * (l.dailyRate / 2);
    const overtimeAmount = (l.overtimeRatePerHour ?? 0) * overtimeHours;
    const total = baseAmount + overtimeAmount;

    items.push({ labourerId: l.id, from, to, presentDays, halfDays, absentDays, overtimeHours, baseAmount, overtimeAmount, total });
  }
  return items;
}

export default function PayrollPage() {
  const { db } = useDb();
  const [from, setFrom] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = useState<string>(new Date().toISOString().slice(0, 10));
  const [contractorId, setContractorId] = useState<string>("");

  const items = useMemo(() => computePayrollItems({ labourers: db.labourers, attendance: db.attendance, from, to, contractorId: contractorId || undefined }), [db, from, to, contractorId]);
  const grandTotal = items.reduce((sum, it) => sum + it.total, 0);

  return (
    <div className="card p-5">
      <h1 className="mb-4 text-xl font-semibold">Payroll</h1>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Contractor (optional)</label>
          <select className="input" value={contractorId} onChange={e => setContractorId(e.target.value)}>
            <option value="">All</option>
            {db.contractors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Labourer</th>
            <th>Present</th>
            <th>Half</th>
            <th>Absent</th>
            <th>OT Hours</th>
            <th>Base</th>
            <th>OT</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map(it => {
            const l = db.labourers.find(x => x.id === it.labourerId)!;
            return (
              <tr key={it.labourerId}>
                <td>{l.fullName}</td>
                <td>{it.presentDays}</td>
                <td>{it.halfDays}</td>
                <td>{it.absentDays}</td>
                <td>{it.overtimeHours}</td>
                <td>{formatCurrency(it.baseAmount)}</td>
                <td>{formatCurrency(it.overtimeAmount)}</td>
                <td className="font-medium">{formatCurrency(it.total)}</td>
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr><td colSpan={8} className="py-6 text-center text-zinc-500">No items in this range</td></tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={7} className="text-right font-medium">Grand Total</td>
            <td className="font-semibold">{formatCurrency(grandTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
