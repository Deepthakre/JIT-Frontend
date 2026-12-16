import { useCallback, useEffect, useState } from 'react';
import { Download, UserPlus, ShieldBan, KeyRound, FileDown } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

export default function AdminGovernanceSection({ section }) {
  const { showToast } = useToast();

  // Ledger & Reports
  const [fromDate, setFromDate] = useState(
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  );
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [ledgerRows, setLedgerRows] = useState([]);

  // Users
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    collegeId: '',
    password: '',
    role: 'staff',
  });

  // Audit & Settings
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditEntity, setAuditEntity] = useState('');
  const [settings, setSettings] = useState({});

  const loadSection = useCallback(async () => {
    if (section === 'ledger') {
      const res = await api.get(`/reports/ledger?from=${fromDate}&to=${toDate}&format=json`);
      setLedgerRows(res.data.data || []);
    } else if (section === 'users') {
      const params = new URLSearchParams();
      if (roleFilter) params.set('role', roleFilter);
      if (userSearch) params.set('search', userSearch);
      const res = await api.get(`/users?${params.toString()}`);
      setUsers(res.data.data || []);
    } else if (section === 'audit') {
      const params = new URLSearchParams();
      if (auditEntity) params.set('entity', auditEntity);
      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      setAuditLogs(res.data.data || []);
    } else if (section === 'settings') {
      const res = await api.get('/admin/settings');
      setSettings(res.data.data || {});
    }
  }, [section, fromDate, toDate, roleFilter, userSearch, auditEntity]);

  useEffect(() => {
    loadSection();
  }, [loadSection]);

  const downloadExport = async (path, filename) => {
    try {
      const res = await api.get(path, { responseType: 'blob' });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (_err) {
      showToast({ title: 'Export Failed', variant: 'error' });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', newUser);
      showToast({ title: 'User Created', variant: 'success' });
      setCreateUserOpen(false);
      setNewUser({ name: '', email: '', phone: '', collegeId: '', password: '', role: 'staff' });
      loadSection();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleToggleUser = async (user, field) => {
    await api.patch(`/users/${user.id}`, { [field]: !user[field] });
    showToast({ title: 'User Updated', variant: 'success' });
    loadSection();
  };

  const handleResetPassword = async (user) => {
    const newPassword = window.prompt(`Enter new temporary password for ${user.name} (min 8 chars):`);
    if (!newPassword || newPassword.length < 8) return;
    await api.patch(`/users/${user.id}`, { newPassword });
    showToast({ title: 'Password Reset', variant: 'success' });
  };

  const handlePrivacyExport = async (user) => {
    const res = await api.get(`/users/${user.id}/export`);
    const blob = new Blob([JSON.stringify(res.data.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-data-${user.collegeId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAnonymizeUser = async (user) => {
    if (!window.confirm(`Anonymize personal data for ${user.name}? Order/payment ledger stays intact.`)) return;
    try {
      await api.post(`/users/${user.id}/anonymize`);
      showToast({ title: 'User Anonymized', variant: 'info' });
      loadSection();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put('/admin/settings', settings);
      showToast({ title: 'System Settings Saved', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  if (section === 'ledger') {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Digital Sales Ledger &amp; Report Exports
              </h2>
              <p className="text-xs text-slate-500">
                Export CSV, Excel (.xlsx), or PDF for Sales Summary, Item Sales, Ratings, Complaints &amp; Refunds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <span className="text-xs text-slate-500">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </CardHeader>
          <CardBody className="flex flex-wrap gap-2 border-b border-slate-100">
            {[
              ['ledger', 'Sales Ledger'],
              ['item-sales', 'Item-wise Sales'],
              ['ratings', 'Ratings Report'],
              ['complaints', 'Complaints Report'],
              ['refunds', 'Refunds Report'],
            ].map(([type, label]) => (
              <div
                key={type}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-slate-800">{label}:</span>
                {['csv', 'xlsx', 'pdf'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() =>
                      downloadExport(
                        `/reports/${type}?from=${fromDate}&to=${toDate}&format=${fmt}`,
                        `jit-${type}.${fmt}`
                      )
                    }
                    className="rounded-md bg-white px-2 py-0.5 font-mono font-bold uppercase text-brand-700 border border-slate-200 hover:bg-brand-50"
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            ))}
          </CardBody>

          <CardBody className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgerRows.map((row) => (
                  <tr key={row.orderNumber}>
                    <td className="px-4 py-2.5 font-mono font-bold">{row.orderNumber}</td>
                    <td className="px-4 py-2.5 uppercase">{row.source}</td>
                    <td className="px-4 py-2.5">{row.student}</td>
                    <td className="px-4 py-2.5 max-w-xs truncate">{row.items}</td>
                    <td className="px-4 py-2.5 font-mono font-bold">₹{row.amount}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{row.paymentId}</td>
                    <td className="px-4 py-2.5">{row.paymentStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (section === 'users') {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Staff &amp; Student Account Management
              </h2>
              <p className="text-xs text-slate-500">
                Create staff accounts, reset passwords, block abusive users, or export user data.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, ID..."
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                <option value="">All Roles</option>
                <option value="student">Students / Faculty</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
              <Button size="sm" onClick={() => setCreateUserOpen(true)}>
                <UserPlus className="h-4 w-4" />
                Add Staff / Admin
              </Button>
            </div>
          </CardHeader>
          <CardBody className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">College ID</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono">{u.collegeId}</td>
                    <td className="px-4 py-3">
                      <Badge tone={u.role === 'admin' ? 'blue' : u.role === 'staff' ? 'amber' : 'slate'}>
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {u.isBlocked ? (
                        <Badge tone="red">Blocked</Badge>
                      ) : u.isActive ? (
                        <Badge tone="emerald">Active</Badge>
                      ) : (
                        <Badge tone="slate">Inactive</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <Button size="sm" variant="ghost" onClick={() => handleResetPassword(u)} title="Reset password">
                        <KeyRound className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handlePrivacyExport(u)} title="Export user data">
                        <FileDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleUser(u, 'isActive')}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant={u.isBlocked ? 'outline' : 'danger'}
                        onClick={() => handleToggleUser(u, 'isBlocked')}
                      >
                        <ShieldBan className="h-3.5 w-3.5" />
                        {u.isBlocked ? 'Unblock' : 'Block'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleAnonymizeUser(u)}
                        title="Anonymize user data (Privacy)"
                      >
                        Delete PII
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>

        <Modal
          isOpen={createUserOpen}
          onClose={() => setCreateUserOpen(false)}
          title="Create Staff or Committee Admin Account"
        >
          <form onSubmit={handleCreateUser} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={newUser.name}
              onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={newUser.email}
              onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Phone"
                value={newUser.phone}
                onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Staff ID (e.g. JIT-STAFF-03)"
                value={newUser.collegeId}
                onChange={(e) => setNewUser((p) => ({ ...p, collegeId: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newUser.role}
                onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password (min 8 chars)"
                value={newUser.password}
                onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" className="w-full">
              Create Account
            </Button>
          </form>
        </Modal>
      </div>
    );
  }

  if (section === 'audit') {
    return (
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">System Audit Logs</h2>
            <p className="text-xs text-slate-500">
              Readable trail of price updates, menu edits, refunds, complaints, quality flags &amp; user actions.
            </p>
          </div>
          <select
            value={auditEntity}
            onChange={(e) => setAuditEntity(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">All Entities</option>
            {['MenuItem', 'Order', 'Payment', 'Complaint', 'QualityFlag', 'User', 'TimeSlot', 'Settings'].map(
              (ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              )
            )}
          </select>
        </CardHeader>
        <CardBody className="overflow-x-auto p-0">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {log.actor ? `${log.actor.name} (${log.actor.role})` : 'System'}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-brand-700">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5">{log.entity}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 max-w-sm truncate">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-bold text-slate-900">System Settings</h2>
        <p className="text-xs text-slate-500">
          Configure slot defaults, cutoff rules, payment hold timeout, rating edit window, and no-show policy.
        </p>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSaveSettings} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {[
            ['slot_cutoff_minutes', 'Slot Cutoff (minutes)', 'number'],
            ['payment_hold_minutes', 'Pending Payment Hold (minutes)', 'number'],
            ['default_slot_capacity', 'Default Slot Capacity', 'number'],
            ['default_slot_length_minutes', 'Default Slot Length (minutes)', 'number'],
            ['rating_edit_hours', 'Rating Edit Window (hours)', 'number'],
            ['no_show_grace_minutes', 'No-Show Grace Period (minutes)', 'number'],
          ].map(([key, label, type]) => (
            <div key={key}>
              <label className="font-semibold text-slate-700">{label}</label>
              <input
                type={type}
                value={settings[key] ?? ''}
                onChange={(e) => setSettings((p) => ({ ...p, [key]: Number(e.target.value) }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <p className="font-semibold text-slate-900">No-Show Automatic Refund</p>
              <p className="text-slate-500">
                If enabled, uncollected orders past grace period receive an automatic Razorpay refund.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.no_show_refund_enabled)}
              onChange={(e) =>
                setSettings((p) => ({ ...p, no_show_refund_enabled: e.target.checked }))
              }
              className="h-4 w-4 accent-brand-600"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit">Save System Settings</Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
