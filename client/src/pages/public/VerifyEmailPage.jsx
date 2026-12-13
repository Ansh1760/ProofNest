import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { api, getApiErrorMessage } from '../../services/api';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    api
      .post('/auth/verify-email', { token })
      .then((res) => {
        setStatus('success');
        setMessage(res.data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification failed.'));
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-sm pn-card p-7 text-center">
        <Logo size="md" />
        <div className="mt-6">
          {status === 'verifying' && <p className="text-sm text-zinc-500">Verifying your email...</p>}
          {status === 'success' && (
            <>
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600 dark:text-emerald-400" />
              <h1 className="mt-3 text-base font-semibold">Email Verified</h1>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{message}</p>
            </>
          )}
          {(status === 'error' || status === 'missing') && (
            <>
              <XCircle className="mx-auto h-9 w-9 text-red-600 dark:text-red-400" />
              <h1 className="mt-3 text-base font-semibold">Verification Issue</h1>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {message || 'Verification token is missing from the URL.'}
              </p>
            </>
          )}
        </div>
        <Link to="/dashboard" className="pn-btn-primary mt-6 w-full">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
