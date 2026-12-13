import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Download, LogOut, Trash2, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { api, API_BASE_URL, getApiErrorMessage } from '../../services/api';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatBytes } from '../../utils/formatters';

export function SettingsPage() {
  const { user, setUser, logoutAll } = useAuth();
  const { addToast } = useToast();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [inAppEnabled, setInAppEnabled] = useState(user?.notificationPreferences?.inAppEnabled ?? true);
  const [emailEnabled, setEmailEnabled] = useState(user?.notificationPreferences?.emailEnabled ?? true);
  const [aiConsentGiven, setAiConsentGiven] = useState(user?.aiConsentGiven ?? false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch('/auth/me', {
        name,
        aiConsentGiven,
        notificationPreferences: { inAppEnabled, emailEnabled },
      });
      setUser(data.user);
      addToast('Profile & preferences saved.', 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      addToast('Password changed and sessions rotated.', 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleResendVerification = async () => {
    try {
      const { data } = await api.post('/auth/resend-verification');
      addToast(data.message, 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    addToast('Signed out from all devices.', 'info');
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.delete('/auth/me');
      setUser(null);
      addToast('Your account and all files have been deleted.', 'info');
      navigate('/');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Profile & Security Settings
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Manage your appearance, account preferences, active sessions, and data exports.
        </p>
      </div>

      {/* Appearance */}
      <div className="pn-card p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Appearance</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Choose between crisp light mode or low-glare dark mode.
          </p>
        </div>
        <div className="inline-flex rounded-[10px] border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition ${
              theme === 'light'
                ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition ${
              theme === 'dark'
                ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            Dark
          </button>
        </div>
      </div>

      {/* Profile & Preferences */}
      <form onSubmit={handleSaveProfile} className="pn-card p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Account & Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="pn-input" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Email Address</label>
            <div className="flex items-center gap-2">
              <input disabled value={user?.email || ''} className="pn-input bg-zinc-50 text-zinc-500 dark:bg-zinc-900" />
              {!user?.isEmailVerified && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="pn-btn-secondary shrink-0 text-xs"
                >
                  Verify
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="text-xs text-zinc-600 bg-zinc-50 rounded-[10px] p-3 border border-zinc-200/80 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-400">
          GridFS Storage Used: <strong className="text-zinc-900 dark:text-zinc-100">{formatBytes(user?.storageUsedBytes)}</strong> of{' '}
          <strong className="text-zinc-900 dark:text-zinc-100">{formatBytes(user?.storageQuotaBytes)}</strong>
        </div>

        <div className="space-y-2 pt-1 text-xs text-zinc-700 dark:text-zinc-300">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={inAppEnabled}
              onChange={(e) => setInAppEnabled(e.target.checked)}
              className="rounded border-zinc-300 text-[#5E6AD2]"
            />
            <span>Enable in-app deadline notifications</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="rounded border-zinc-300 text-[#5E6AD2]"
            />
            <span>Enable email reminder notifications (when SMTP is configured)</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={aiConsentGiven}
              onChange={(e) => setAiConsentGiven(e.target.checked)}
              className="rounded border-zinc-300 text-[#5E6AD2]"
            />
            <span>Remember my consent preference for AI complaint drafting</span>
          </label>
        </div>

        <button type="submit" className="pn-btn-primary text-xs">
          Save Preferences
        </button>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="pn-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#5E6AD2]" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Change Password</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="pn-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="pn-input"
            />
          </div>
        </div>
        <button type="submit" className="pn-btn-secondary text-xs">
          Update Password
        </button>
      </form>

      {/* Sessions, Export & Danger Zone */}
      <div className="pn-card p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Privacy, Sessions & Account
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <a href={`${API_BASE_URL}/auth/export`} className="pn-btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" />
            Export All Data (JSON)
          </a>
          <button type="button" onClick={handleLogoutAll} className="pn-btn-secondary text-xs">
            <LogOut className="h-3.5 w-3.5" />
            Logout All Devices
          </button>
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-[10px] bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700 min-h-[38px]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Account
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        danger
        title="Delete ProofNest Account"
        message="This will permanently delete your account, all records, disputes, reminders, and every file stored in MongoDB GridFS. This action cannot be undone."
        confirmLabel="Delete My Account"
        loading={deleting}
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
