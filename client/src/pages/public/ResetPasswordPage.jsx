import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      addToast('Password reset successful. Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-sm pn-card p-6">
        <Logo size="md" />
        <h1 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Choose a new password
        </h1>

        {error && (
          <div className="mt-4 rounded-[10px] bg-red-50 border border-red-200 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="new-pw" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pn-input"
              placeholder="8+ chars, upper, lower & number"
            />
          </div>
          <button type="submit" disabled={loading || !token} className="pn-btn-primary w-full">
            {loading ? 'Updating...' : 'Reset Password'}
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
