"use client";
import { useDb } from "@/lib/useDb";
import type { Invoice, PayrollItem } from "@/lib/types";
import { eachDay, formatCurrency, uid } from "@/lib/utils";
import Link from "next/link";
import { useMemo, useState } from "react";

function computeItems(labourers: any[], attendance: any[], from: string, to: string, contractorId: string): PayrollItem[] {
  const days = new Set(eachDay(from, to));
  const items: PayrollItem[] = [];
  for (const l of labourers) {
    if (l.contractorId !== contractorId) continue;
    let presentDays = 0, halfDays = 0, absentDays = 0, overtimeHours = 0;
    for (const day of days) {
      const rec = attendance.find((a: any) => a.labourerId === l.id && a.date === day);
      const status = rec?.status ?? "absent";
      if (status === "present") presentDays++;
      if (status === "half") halfDays++;
      if (status === "absent") absentDays++;
      overtimeHours += rec?.overtimeHours ?? 0;
    }
    const baseAmount = presentDays * l.dailyRate + halfDays * (l.dailyRate / 2);
    const overtimeAmount = (l.overtimeRatePerHour ?? 0) * overtimeHours;
    const total = baseAmount + overtimeAmount;
    items.push({ labourerId: l.id, from, to, presentDays, halfDays, absentDays, overtimeHours, baseAmount, overtimeAmount, total });
  }
  return items;
}

export default function InvoicesPage() {
  const { db, update } = useDb();
  const [from, setFrom] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = useState<string>(new Date().toISOString().slice(0, 10));
  const [contractorId, setContractorId] = useState<string>(db.contractors[0]?.id ?? "");
  const [adjustments, setAdjustments] = useState<string>("0");

  const items = useMemo(() => contractorId ? computeItems(db.labourers, db.attendance, from, to, contractorId) : [], [db, from, to, contractorId]);
  const subtotal = items.reduce((s, it) => s + it.total, 0);
  const adjustmentsNum = Number(adjustments) || 0;
  const total = subtotal + adjustmentsNum;

  function createInvoice() {
    if (!contractorId) return;
    const inv: Invoice = {
      id: uid("inv"), contractorId, from, to, items, subtotal, adjustments: adjustmentsNum || undefined, total, notes: undefined, createdAt: new Date().toISOString(),
    };
    update(d => { d.invoices.unshift(inv); });
  }

  function removeInvoice(id: string) {
    update(d => { d.invoices = d.invoices.filter(i => i.id !== id); });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <h1 className="mb-4 text-xl font-semibold">Create Invoice</h1>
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
            <label className="label">Contractor</label>
            <select className="input" value={contractorId} onChange={e => setContractorId(e.target.value)}>
              <option value="">Select contractor</option>
              {db.contractors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {items.length > 0 && (
          <div className="mb-3">
            <table className="table">
              <thead>
                <tr>
                  <th>Labourer</th>
                  <th>Days</th>
                  <th>Half</th>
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
                      <td>{it.overtimeHours}</td>
                      <td>{formatCurrency(it.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="text-right font-medium">Subtotal</td>
                  <td className="font-medium">{formatCurrency(subtotal)}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="text-right font-medium">Adjustments</td>
                  <td>
                    <input className="input w-32" type="number" value={adjustments} onChange={e => setAdjustments(e.target.value)} />
                  </td>
                </tr>
                <tr>
                  <td colSpan={4} className="text-right font-semibold">Total</td>
                  <td className="font-semibold">{formatCurrency(total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <button className="btn btn-primary" onClick={createInvoice} disabled={!contractorId || items.length === 0}>Save Invoice</button>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 text-lg font-semibold">Saved Invoices</h2>
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Contractor</th>
              <th>Range</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {db.invoices.map((inv, idx) => (
              <tr key={inv.id}>
                <td>{idx + 1}</td>
                <td>{db.contractors.find(c => c.id === inv.contractorId)?.name}</td>
                <td>{inv.from} ? {inv.to}</td>
                <td>{formatCurrency(inv.total)}</td>
                <td className="text-right flex gap-3 justify-end">
                  <Link href={`/invoices/${inv.id}`} className="text-primary-700 hover:underline">View/Print</Link>
                  <button className="text-red-600 hover:underline" onClick={() => removeInvoice(inv.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {db.invoices.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-zinc-500">No invoices yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
