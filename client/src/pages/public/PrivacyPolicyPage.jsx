import { Link } from 'react-router-dom';
import { Logo } from '../../components/Logo';

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] py-10 px-4">
      <div className="mx-auto max-w-3xl pn-card p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <Logo size="md" />
          <span className="rounded-full bg-amber-50 border border-amber-200/70 px-3 py-1 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:border-amber-800/60 dark:text-amber-300">
            DRAFT — Pending Legal Review
          </span>
        </div>
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Privacy Policy (Draft)</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          This Privacy Policy template is provided as a draft for ProofNest and should be reviewed
          by a qualified legal professional before production deployment.
        </p>
        <div className="space-y-4 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">1. Data We Collect</h2>
            <p>
              ProofNest collects only the account information (name, email, hashed password) and
              records/documents you explicitly upload. We do not require government IDs or banking
              credentials.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">2. Private Document Storage</h2>
            <p>
              Uploaded documents are stored privately in MongoDB GridFS and are accessible only to
              your authenticated account unless you create a revocable shared link.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">3. AI Processing</h2>
            <p>
              AI complaint drafting is strictly opt-in. Minimized case details are sent to the
              configured AI provider only after your explicit consent.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">4. Your Rights</h2>
            <p>
              You can export all your structured data in JSON format or permanently delete your
              account and all GridFS files from Settings at any time.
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
