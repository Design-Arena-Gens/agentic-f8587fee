"use client";
import { useParams } from "next/navigation";
import { useDb } from "@/lib/useDb";
import { formatCurrency } from "@/lib/utils";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const { db } = useDb();
  const id = params?.id as string;
  const inv = db.invoices.find(i => i.id === id);

  if (!inv) return <div className="card p-5">Invoice not found</div>;

  const contractor = db.contractors.find(c => c.id === inv.contractorId);

  return (
    <div className="card p-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Invoice</h1>
          <p className="text-sm text-zinc-600">{new Date(inv.createdAt).toLocaleString()}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => window.print()}>Print</button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <h2 className="font-semibold">Billed To</h2>
          <p className="text-zinc-700">{contractor?.name}</p>
        </div>
        <div>
          <h2 className="font-semibold">Details</h2>
          <p className="text-zinc-700">Period: {inv.from} ? {inv.to}</p>
          {inv.notes && <p className="text-zinc-700">Notes: {inv.notes}</p>}
        </div>
      </div>

      <table className="table print:text-xs">
        <thead>
          <tr>
            <th>Labourer</th>
            <th>Present</th>
            <th>Half</th>
            <th>OT Hours</th>
            <th>Base</th>
            <th>OT</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it) => {
            const l = db.labourers.find(x => x.id === it.labourerId)!;
            return (
              <tr key={it.labourerId}>
                <td>{l.fullName}</td>
                <td>{it.presentDays}</td>
                <td>{it.halfDays}</td>
                <td>{it.overtimeHours}</td>
                <td>{formatCurrency(it.baseAmount)}</td>
                <td>{formatCurrency(it.overtimeAmount)}</td>
                <td className="font-medium">{formatCurrency(it.total)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={6} className="text-right font-medium">Subtotal</td>
            <td className="font-medium">{formatCurrency(inv.subtotal)}</td>
          </tr>
          {typeof inv.adjustments === "number" && (
            <tr>
              <td colSpan={6} className="text-right font-medium">Adjustments</td>
              <td className="font-medium">{formatCurrency(inv.adjustments)}</td>
            </tr>
          )}
          <tr>
            <td colSpan={6} className="text-right font-semibold">Total</td>
            <td className="font-semibold">{formatCurrency(inv.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
