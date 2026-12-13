import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { api, getApiErrorMessage } from '../../services/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSentMessage(data.message);
      if (data.devResetToken) setDevToken(data.devResetToken);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-sm pn-card p-6">
        <Link to="/" className="inline-block mb-4">
          <Logo size="md" />
        </Link>
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Reset your password</h1>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Enter your account email and we will send a single-use reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-[10px] bg-red-50 border border-red-200 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300">
            {error}
          </div>
        )}
        {sentMessage && (
          <div className="mt-4 rounded-[10px] bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900/60 dark:text-emerald-300">
            <p>{sentMessage}</p>
            {devToken && (
              <Link
                to={`/reset-password?token=${devToken}`}
                className="mt-2 inline-block font-medium text-[#5E6AD2] underline"
              >
                Dev Mode: Open Reset Password Link
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Email address
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pn-input"
              placeholder="you@example.com"
            />
          </div>
          <button type="submit" disabled={loading} className="pn-btn-primary w-full">
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
          <Link to="/login" className="text-[#5E6AD2] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
