"use client";
import { useDb } from "@/lib/useDb";
import type { AttendanceRecord, AttendanceStatus } from "@/lib/types";
import { uid, toYMD } from "@/lib/utils";
import { useMemo, useState } from "react";

export default function AttendancePage() {
  const { db, update } = useDb();
  const [date, setDate] = useState<string>(toYMD(new Date()));
  const [project, setProject] = useState<string>("");

  const indexByLabourer = useMemo(() => {
    const m = new Map<string, AttendanceRecord>();
    for (const r of db.attendance) if (r.date === date) m.set(r.labourerId, r);
    return m;
  }, [db.attendance, date]);

  function setStatus(labourerId: string, status: AttendanceStatus) {
    update(d => {
      const existing = d.attendance.find(a => a.labourerId === labourerId && a.date === date);
      if (existing) {
        existing.status = status;
        if (project) existing.project = project;
      } else {
        d.attendance.push({ id: uid("att"), labourerId, date, status, project: project || undefined });
      }
    });
  }

  function setOvertime(labourerId: string, hours: number) {
    update(d => {
      const existing = d.attendance.find(a => a.labourerId === labourerId && a.date === date);
      if (existing) {
        existing.overtimeHours = hours;
      } else {
        d.attendance.push({ id: uid("att"), labourerId, date, status: "present", overtimeHours: hours, project: project || undefined });
      }
    });
  }

  return (
    <div className="card p-5">
      <h1 className="mb-4 text-xl font-semibold">Attendance</h1>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Date</label>
          <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Project (optional)</label>
          <input className="input" value={project} onChange={e => setProject(e.target.value)} placeholder="e.g., Site A - Bathroom" />
        </div>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Labourer</th>
            <th>Contractor</th>
            <th>Status</th>
            <th>OT Hours</th>
          </tr>
        </thead>
        <tbody>
          {db.labourers.filter(l => l.active).map(l => {
            const rec = indexByLabourer.get(l.id);
            return (
              <tr key={l.id}>
                <td>{l.fullName}</td>
                <td className="text-zinc-600">{db.contractors.find(c => c.id === l.contractorId)?.name ?? "?"}</td>
                <td>
                  <div className="flex gap-2">
                    {(["present", "half", "absent"] as AttendanceStatus[]).map(s => (
                      <button
                        key={s}
                        className={`btn ${rec?.status === s ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setStatus(l.id, s)}
                      >{s}</button>
                    ))}
                  </div>
                </td>
                <td className="w-40">
                  <input
                    className="input"
                    type="number"
                    step="0.5"
                    min={0}
                    value={rec?.overtimeHours ?? ""}
                    onChange={e => setOvertime(l.id, Number(e.target.value))}
                    placeholder="0"
                  />
                </td>
              </tr>
            );
          })}
          {db.labourers.filter(l => l.active).length === 0 && (
            <tr><td colSpan={4} className="py-6 text-center text-zinc-500">Add active labourers to record attendance</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
