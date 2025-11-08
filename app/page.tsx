import Link from "next/link";

export default function Page() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card p-5">
        <h2 className="mb-2 text-lg font-semibold">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/attendance" className="btn btn-primary">Record Attendance</Link>
          <Link href="/payroll" className="btn btn-secondary">Run Payroll</Link>
          <Link href="/invoices" className="btn btn-secondary">Generate Invoice</Link>
          <Link href="/assistant" className="btn btn-secondary">Ask AI</Link>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-2 text-lg font-semibold">Status</h2>
        <ul className="list-disc pl-5 text-sm text-zinc-700">
          <li>Manage contractors and labourers, with daily and overtime rates.</li>
          <li>Track attendance: present, absent, half-day, overtime hours.</li>
          <li>Compute totals by period and contractor; export and print invoices.</li>
          <li>Use AI assistant for allocation suggestions and anomaly checks.</li>
        </ul>
      </div>
    </div>
  );
}
