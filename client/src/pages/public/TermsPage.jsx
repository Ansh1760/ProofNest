import { Link } from 'react-router-dom';
import { Logo } from '../../components/Logo';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] py-10 px-4">
      <div className="mx-auto max-w-3xl pn-card p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <Logo size="md" />
          <span className="rounded-full bg-amber-50 border border-amber-200/70 px-3 py-1 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:border-amber-800/60 dark:text-amber-300">
            DRAFT — Pending Legal Review
          </span>
        </div>
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Terms & Conditions (Draft)</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          This Terms & Conditions template is a draft for ProofNest and should be professionally
          reviewed prior to public commercial launch.
        </p>
        <div className="space-y-4 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">1. Purpose of ProofNest</h2>
            <p>
              ProofNest is a personal evidence organization tool. It does not provide legal advice,
              submit legal complaints automatically, or certify the legal authenticity of uploaded
              documents.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">2. User Responsibility</h2>
            <p>
              You are responsible for verifying OCR-extracted fields, AI-generated complaint
              drafts, and the accuracy of dates and amounts you record.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">3. Evidence Integrity & Completeness</h2>
            <p>
              SHA-256 hashes confirm byte-level consistency with files stored in ProofNest.
              Completeness scores measure document organization, not legal outcomes.
            </p>
          </section>
        </div>
        <Link to="/" className="pn-btn-secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
