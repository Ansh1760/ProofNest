import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  FolderLock,
  BellRing,
  Scale,
  ScanText,
  FileCheck2,
  Share2,
  FileText,
  ArrowRight,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { ThemeToggle } from '../../components/ThemeToggle';

const FAQS = [
  {
    q: 'How does ProofNest store my documents?',
    a: 'Documents are stored privately in MongoDB GridFS with strict per-user ownership checks. Links are never public unless you explicitly create an expiring share link.',
  },
  {
    q: 'Does SHA-256 hashing prove a document is legally authentic?',
    a: 'No. SHA-256 verification confirms that the file bytes match the version originally uploaded to ProofNest. It helps detect accidental corruption or modification, not legal authenticity.',
  },
  {
    q: 'Is my data sent to AI automatically?',
    a: 'Never. AI complaint drafting only runs when you explicitly request it and confirm consent, with minimized case context and no automatic sending.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      {/* Frosted Glass Navbar */}
      <header className="sticky top-0 z-30 border-b pn-glass">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <Logo size="md" />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              to="/login"
              className="rounded-[10px] px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              Login
            </Link>
            <Link to="/register" className="pn-btn-primary text-sm">
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 lg:pt-24 lg:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <ShieldCheck className="h-3.5 w-3.5 text-[#5E6AD2]" />
            Personal Evidence & Document Vault
          </div>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl lg:text-6xl">
            Every proof, in one safe place.
          </h1>
          <p className="mt-5 text-base text-zinc-600 dark:text-zinc-400 sm:text-lg leading-relaxed max-w-2xl mx-auto">
            Stop digging through WhatsApp chats, emails, and photo galleries when a warranty expires
            or a rental deposit is delayed. Organize bills, agreements, reminders, and dispute
            timelines with quiet precision.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className="pn-btn-primary px-5 py-2.5">
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="pn-btn-secondary px-5 py-2.5">
              Sign In to Vault
            </Link>
          </div>
        </div>

        {/* Minimal Bento Preview */}
        <div className="mt-14 pn-card p-3 sm:p-4 max-w-4xl mx-auto">
          <div className="rounded-[10px] border border-zinc-200/80 bg-[#FAFAFA] p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#09090B]">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200/70 dark:border-zinc-800">
              <Logo size="sm" />
              <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                Private GridFS Vault
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Total Records', val: '12' },
                { label: 'Active Warranties', val: '5' },
                { label: 'Open Disputes', val: '1' },
                { label: 'Upcoming Alerts', val: '4' },
              ].map((s) => (
                <div key={s.label} className="pn-card p-3.5">
                  <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{s.label}</p>
                  <p className="mt-1 text-xl font-semibold text-zinc-900 dark:text-zinc-100">{s.val}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="pn-card p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">HP Pavilion 15 Laptop</p>
                  <p className="text-xs text-zinc-500">Invoice & Warranty Card</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60">
                  Active
                </span>
              </div>
              <div className="pn-card p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Sunrise PG — Room 204</p>
                  <p className="text-xs text-zinc-500">Deposit & Inspection Photos</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-[#5E6AD2] border border-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60">
                  Tracked
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 border-t border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Designed for structured evidence
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Every feature works together to keep personal proofs organized, verifiable, and ready.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="pn-card p-6 md:col-span-3">
            <div className="inline-flex rounded-[10px] bg-indigo-50 p-2 text-[#5E6AD2] dark:bg-indigo-950/50 dark:text-indigo-400">
              <FolderLock className="h-4 w-4" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Category-Based Evidence Vault
            </h3>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Dedicated schemas for Electronics & Warranties, PG & Rental agreements, Repair
              services, and miscellaneous documents — all backed by private MongoDB GridFS.
            </p>
          </div>

          <div className="pn-card p-6 md:col-span-3">
            <div className="inline-flex rounded-[10px] bg-indigo-50 p-2 text-[#5E6AD2] dark:bg-indigo-950/50 dark:text-indigo-400">
              <ScanText className="h-4 w-4" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Local Browser OCR Scanner
            </h3>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Extract seller names, invoice numbers, dates, and totals locally with Tesseract.js.
              Review and edit every field before saving.
            </p>
          </div>

          <div className="pn-card p-5 md:col-span-2">
            <BellRing className="h-4 w-4 text-[#5E6AD2]" />
            <h3 className="mt-3 text-sm font-semibold">Deadline Reminders</h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Idempotent alerts for warranty expiries, rent due dates, and deposit refunds.
            </p>
          </div>

          <div className="pn-card p-5 md:col-span-2">
            <Scale className="h-4 w-4 text-[#5E6AD2]" />
            <h3 className="mt-3 text-sm font-semibold">Disputes & Completeness</h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Chronological timelines, before-and-after photo comparisons, and checklist scores.
            </p>
          </div>

          <div className="pn-card p-5 md:col-span-2">
            <FileCheck2 className="h-4 w-4 text-[#5E6AD2]" />
            <h3 className="mt-3 text-sm font-semibold">SHA-256 & PDF Reports</h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Verify stored file hashes, draft consent-based complaints, and export PDF bundles.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works & Security */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 border-t border-zinc-200/80 dark:border-zinc-800/80">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="pn-card p-6">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              How ProofNest Works
            </h2>
            <ol className="mt-5 space-y-3.5">
              {[
                'Create a category-specific record (Electronics, PG/Rental, Repair, or Other).',
                'Upload invoices, agreements, and before/after photos with optional local OCR scan.',
                'Track expiry dates, rent due dates, and SHA-256 file hashes automatically.',
                'If a dispute arises, build a timeline, draft a complaint, and export a PDF report.',
              ].map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5E6AD2]/10 text-xs font-semibold text-[#5E6AD2] dark:text-indigo-300">
                    {i + 1}
                  </span>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 pt-0.5">{step}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="pn-card p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E6AD2] dark:text-indigo-400">
                <Lock className="h-3.5 w-3.5" />
                Security & Privacy First
              </div>
              <h2 className="mt-2 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Private by default. Under your control.
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                HTTP-only cookie authentication, rotating refresh tokens, server-side ownership
                verification on every GridFS stream, magic-byte upload validation, and revocable
                expiring share links.
              </p>
            </div>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>No public document URLs</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Full JSON export & deletion</span>
              </div>
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Password & download limits</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Audit-logged sensitive actions</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 border-t border-zinc-200/80 dark:border-zinc-800/80">
        <h2 className="text-xl font-semibold text-center text-zinc-900 dark:text-zinc-100">
          Frequently Asked Questions
        </h2>
        <div className="mt-7 space-y-3">
          {FAQS.map((item) => (
            <div key={item.q} className="pn-card p-5">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{item.q}</h3>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-2.5">
            <Logo size="sm" />
            <span>— Every proof, in one safe place.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/privacy-policy" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
