import { useState } from 'react';
import { Mail, Save } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { addToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [defaultDepth, setDefaultDepth] = useState(
    user?.researchPreferences?.defaultDepth || 'standard'
  );
  const [defaultSourceMode, setDefaultSourceMode] = useState(
    user?.researchPreferences?.defaultSourceMode || 'both'
  );
  const [emailNotifications, setEmailNotifications] = useState(
    user?.researchPreferences?.emailNotifications ?? true
  );
  const [saving, setSaving] = useState(false);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true);
    try {
      const { data } = await api.post('/auth/test-email');
      addToast(`Test email sent to ${data.data.recipient} via Brevo.`, 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to send test email.'), 'error');
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/profile', {
        fullName: fullName.trim(),
        researchPreferences: {
          defaultDepth,
          defaultSourceMode,
          emailNotifications,
        },
      });
      await refreshUser();
      addToast('Workspace settings saved.', 'success');
    } catch (err) {
      addToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Workspace Settings</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your profile, default research parameters, and email notification preferences.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6"
      >
        <div className="rx-field flex flex-col">
          <label htmlFor="settings-name" className="text-sm font-medium text-slate-800 mb-1.5">
            Full Name
          </label>
          <input
            id="settings-name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="min-h-11 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900"
          />
        </div>

        <div className="flex flex-col">
          <label htmlFor="settings-email" className="text-sm font-medium text-slate-800 mb-1.5">
            Account Email
          </label>
          <input
            id="settings-email"
            type="email"
            disabled
            value={user?.email || ''}
            className="min-h-11 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex flex-col">
            <label htmlFor="default-depth" className="text-sm font-medium text-slate-800 mb-1.5">
              Default Research Depth
            </label>
            <select
              id="default-depth"
              value={defaultDepth}
              onChange={(e) => setDefaultDepth(e.target.value)}
              className="min-h-11 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
            >
              <option value="quick">Quick Research</option>
              <option value="standard">Standard Research</option>
              <option value="deep">Deep Research</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label htmlFor="default-source" className="text-sm font-medium text-slate-800 mb-1.5">
              Default Source Mode
            </label>
            <select
              id="default-source"
              value={defaultSourceMode}
              onChange={(e) => setDefaultSourceMode(e.target.value)}
              className="min-h-11 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
            >
              <option value="both">Web Search + PDFs</option>
              <option value="web">Web Search Only</option>
              <option value="documents">Uploaded Documents Only</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={emailNotifications}
            onChange={(e) => setEmailNotifications(e.target.checked)}
            className="accent-blue-600 h-4 w-4"
          />
          Receive email notifications via Brevo when long research reports finish
        </label>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={sendingTestEmail}
            onClick={handleSendTestEmail}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
          >
            <Mail className="h-4 w-4 text-blue-600" aria-hidden="true" />
            {sendingTestEmail ? 'Sending...' : 'Send Test Brevo Email'}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

