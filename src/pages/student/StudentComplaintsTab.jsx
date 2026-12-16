import { useEffect, useState } from 'react';
import { MessageSquareWarning, Send } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

const CATEGORIES = [
  'Hygiene',
  'Stale/Bad quality',
  'Wrong price/Overcharge',
  'Wrong or missing item',
  'Other',
];

const STATUS_TONE = {
  Open: 'red',
  'In review': 'amber',
  Resolved: 'emerald',
  Rejected: 'slate',
};

export default function StudentComplaintsTab({
  complaints,
  orders,
  menuItems,
  prefillOrder,
  onClearPrefill,
  onReload,
}) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    orderId: '',
    menuItemId: '',
    category: 'Hygiene',
    description: '',
    photo: null,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (prefillOrder) {
      setForm((prev) => ({
        ...prev,
        orderId: prefillOrder.id,
        menuItemId: prefillOrder.items?.[0]?.menuItemId || '',
      }));
    }
  }, [prefillOrder]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.description.trim().length < 5) {
      showToast({
        title: 'Description Too Short',
        message: 'Please describe the issue in at least 5 characters.',
        variant: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      if (form.orderId) fd.append('orderId', form.orderId);
      if (form.menuItemId) fd.append('menuItemId', form.menuItemId);
      fd.append('category', form.category);
      fd.append('description', form.description.trim());
      if (form.photo) fd.append('photo', form.photo);

      await api.post('/complaints', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      showToast({
        title: 'Complaint Submitted',
        message: 'The Canteen Committee will review and reply.',
        variant: 'success',
      });
      setForm({
        orderId: '',
        menuItemId: '',
        category: 'Hygiene',
        description: '',
        photo: null,
      });
      onClearPrefill?.();
      onReload();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Submit Form */}
      <Card className="lg:col-span-5 h-fit">
        <CardHeader>
          <h2 className="text-base font-bold text-slate-900">Report a Problem</h2>
          <p className="text-xs text-slate-500">
            Item complaints automatically feed the Quality Monitoring system.
          </p>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Related Order (optional)
              </label>
              <select
                value={form.orderId}
                onChange={(e) => setForm((p) => ({ ...p, orderId: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="">None / General</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} (₹{Number(o.totalAmount).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Related Menu Item (optional)
              </label>
              <select
                value={form.menuItemId}
                onChange={(e) => setForm((p) => ({ ...p, menuItemId: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                <option value="">None / General Canteen</option>
                {menuItems.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe what happened..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Optional Evidence Photo
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setForm((p) => ({ ...p, photo: e.target.files?.[0] || null }))}
                className="mt-1 block w-full text-xs text-slate-600"
              />
            </div>

            <Button type="submit" className="w-full" loading={submitting}>
              <Send className="h-4 w-4" />
              Submit Complaint
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* My Complaints List */}
      <div className="lg:col-span-7 space-y-3">
        <h2 className="text-base font-bold text-slate-900">My Complaint History</h2>
        {!complaints.length ? (
          <EmptyState
            icon={MessageSquareWarning}
            title="No complaints submitted"
            description="Any issue you report is tracked here until resolved by the committee."
          />
        ) : (
          complaints.map((c) => (
            <Card key={c.id}>
              <CardBody className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{c.category}</span>
                    {c.menuItem && <Badge tone="slate">{c.menuItem.name}</Badge>}
                    {c.order && <Badge tone="blue">{c.order.orderNumber}</Badge>}
                  </div>
                  <Badge tone={STATUS_TONE[c.status] || 'slate'}>{c.status}</Badge>
                </div>

                <p className="text-sm text-slate-700">{c.description}</p>

                {c.photoUrl && (
                  <img
                    src={c.photoUrl}
                    alt="Complaint attachment"
                    className="h-24 w-32 rounded-xl object-cover border border-slate-200"
                  />
                )}

                {c.adminReply && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <p className="font-bold">Committee Reply:</p>
                    <p className="mt-0.5">{c.adminReply}</p>
                  </div>
                )}

                <p className="text-[11px] text-slate-400">
                  Submitted {new Date(c.createdAt).toLocaleString()}
                </p>
              </CardBody>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
