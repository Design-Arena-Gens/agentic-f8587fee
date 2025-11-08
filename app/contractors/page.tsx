"use client";
import { useDb } from "@/lib/useDb";
import type { Contractor } from "@/lib/types";
import { uid } from "@/lib/utils";
import { useState } from "react";

export default function ContractorsPage() {
  const { db, update } = useDb();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");

  function add() {
    if (!name.trim()) return;
    const c: Contractor = { id: uid("ctr"), name: name.trim(), contact: contact.trim() || undefined, notes: notes.trim() || undefined };
    update(d => { d.contractors.push(c); });
    setName(""); setContact(""); setNotes("");
  }

  function remove(id: string) {
    update(d => { d.contractors = d.contractors.filter(c => c.id !== id); });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <h1 className="mb-4 text-xl font-semibold">Contractors</h1>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Contact</th>
              <th>Notes</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {db.contractors.map(c => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td className="text-zinc-600">{c.contact}</td>
                <td className="text-zinc-600">{c.notes}</td>
                <td className="text-right">
                  <button className="text-red-600 hover:underline" onClick={() => remove(c.id)}>Remove</button>
                </td>
              </tr>
            ))}
            {db.contractors.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-zinc-500">No contractors yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 text-lg font-semibold">Add Contractor</h2>
        <div className="mb-3">
          <label className="label">Name</label>
          <input className="input" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="label">Contact</label>
          <input className="input" value={contact} onChange={e => setContact(e.target.value)} />
        </div>
        <div className="mb-4">
          <label className="label">Notes</label>
          <textarea className="input h-24" value={notes} onChange={e => setNotes(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={add}>Save Contractor</button>
      </div>
    </div>
  );
}
