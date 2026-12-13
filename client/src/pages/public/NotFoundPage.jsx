import { Link } from 'react-router-dom';
import { Logo } from '../../components/Logo';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex flex-col items-center justify-center px-4 text-center">
      <Logo size="lg" />
      <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">404</h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        The page you are looking for could not be found.
      </p>
      <Link to="/dashboard" className="pn-btn-primary mt-6">
        Return to Dashboard
      </Link>
    </div>
  );
}
