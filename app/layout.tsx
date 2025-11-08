import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contractor & Labour Manager",
  description: "Attendance, Payroll, Invoices with AI assistant",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b bg-white">
          <div className="container-page flex items-center justify-between py-3">
            <Link href="/" className="text-lg font-semibold">Plumbing Workforce</Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/contractors" className="hover:text-primary-700">Contractors</Link>
              <Link href="/labourers" className="hover:text-primary-700">Labourers</Link>
              <Link href="/attendance" className="hover:text-primary-700">Attendance</Link>
              <Link href="/payroll" className="hover:text-primary-700">Payroll</Link>
              <Link href="/invoices" className="hover:text-primary-700">Invoices</Link>
              <Link href="/assistant" className="hover:text-primary-700">AI Assistant</Link>
            </nav>
          </div>
        </header>
        <main className="container-page py-6">
          {children}
        </main>
        <footer className="border-t py-6 text-center text-xs text-zinc-500">? {new Date().getFullYear()} Plumbing Workforce</footer>
      </body>
    </html>
  );
}
