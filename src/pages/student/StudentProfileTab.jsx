import { useState } from 'react';
import { Save, LogOut, User } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

export default function StudentProfileTab() {
  const { user, refreshProfile, logout } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefs, setPrefs] = useState(
    user?.notificationPrefs || {
      orderUpdates: true,
      ratingReminders: true,
      complaintUpdates: true,
      promotions: true,
    }
  );
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('phone', phone);
      if (avatarFile) fd.append('avatar', avatarFile);

      await api.patch('/auth/me', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await api.patch('/auth/me', { notificationPrefs: prefs });
      await refreshProfile();

      showToast({
        title: 'Profile Updated',
        message: 'Your profile and notification preferences have been saved.',
        variant: 'success',
      });
    } catch (err) {
      showToast({ title: 'Update Failed', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-12 w-12 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                <User className="h-6 w-6" />
              </div>
            )}
            <div>
              <h2 className="text-base font-bold text-slate-900">{user?.name}</h2>
              <p className="text-xs text-slate-500">
                {user?.email} • {user?.collegeId}
              </p>
            </div>
          </div>
          <Badge tone="emerald">{user?.userType?.toUpperCase() || 'STUDENT'}</Badge>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Profile Photo (optional)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                className="mt-1 block w-full text-xs text-slate-600"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Notification Preferences (PDF Sec 7.11)
              </p>
              {[
                ['orderUpdates', 'Order & refund status updates'],
                ['ratingReminders', 'Post-pickup rating reminders'],
                ['complaintUpdates', 'Committee replies to complaints'],
                ['promotions', 'Today’s special alerts'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center justify-between text-sm text-slate-700">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[key])}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, [key]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-brand-600"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button type="button" variant="danger" onClick={logout}>
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
