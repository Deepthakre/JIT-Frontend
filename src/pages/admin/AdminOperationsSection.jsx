import { useCallback, useEffect, useState } from 'react';
import { MessageSquareWarning, RefreshCw } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

const COMPLAINT_TONE = {
  Open: 'red',
  'In review': 'amber',
  Resolved: 'emerald',
  Rejected: 'slate',
};

export default function AdminOperationsSection({ section }) {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [itemCounts, setItemCounts] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('In review');

  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');

  const loadComplaints = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    const res = await api.get(`/complaints?${params.toString()}`);
    setComplaints(res.data.data || []);
    setItemCounts(res.data.meta?.itemComplaintCounts || {});
  }, [statusFilter, categoryFilter]);

  const loadOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (orderStatusFilter) params.set('status', orderStatusFilter);
    const res = await api.get(`/orders/admin/all?${params.toString()}`);
    setOrders(res.data.data || []);
  }, [orderStatusFilter]);

  useEffect(() => {
    if (section === 'complaints') loadComplaints();
    if (section === 'orders') loadOrders();
  }, [section, loadComplaints, loadOrders]);

  const handleSaveComplaintReply = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    try {
      await api.patch(`/complaints/${selectedComplaint.id}`, {
        status: replyStatus,
        adminReply: replyText,
      });
      showToast({
        title: 'Complaint Updated',
        message: 'Student notified with your response.',
        variant: 'success',
      });
      setSelectedComplaint(null);
      loadComplaints();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleRefundOrder = async (order) => {
    const paid = order.payments?.find((p) => p.status === 'Paid');
    if (!paid) return;
    if (!window.confirm(`Initiate full refund of ₹${paid.amount} for ${order.orderNumber}?`)) return;
    try {
      await api.post(`/payments/${paid.id}/refund`, {});
      showToast({ title: 'Refund Processed', variant: 'success' });
      loadOrders();
    } catch (err) {
      showToast({ title: 'Refund Failed', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleCancelAdminOrder = async (order) => {
    if (!window.confirm(`Cancel order ${order.orderNumber} and refund if paid?`)) return;
    try {
      await api.post(`/orders/${order.id}/cancel`, { reason: 'Cancelled by committee admin' });
      showToast({ title: 'Order Cancelled', variant: 'success' });
      loadOrders();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  if (section === 'complaints') {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MessageSquareWarning className="h-5 w-5 text-brand-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Complaint Management</h2>
                <p className="text-xs text-slate-500">
                  Repeated item complaints are automatically linked &amp; counted.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <option value="">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In review">In review</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <option value="">All Categories</option>
                <option value="Hygiene">Hygiene</option>
                <option value="Stale/Bad quality">Stale/Bad quality</option>
                <option value="Wrong price/Overcharge">Wrong price/Overcharge</option>
                <option value="Wrong or missing item">Wrong or missing item</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </CardHeader>

          <CardBody className="space-y-3">
            {complaints.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{c.category}</span>
                    <Badge tone={COMPLAINT_TONE[c.status] || 'slate'}>{c.status}</Badge>
                    {c.menuItem && (
                      <Badge tone="blue">
                        {c.menuItem.name} ({itemCounts[c.menuItemId] || 1} total complaints)
                      </Badge>
                    )}
                    {c.order && <Badge tone="slate">{c.order.orderNumber}</Badge>}
                  </div>
                  <p className="text-xs text-slate-500">
                    By {c.student?.name} ({c.student?.collegeId}) •{' '}
                    {new Date(c.createdAt).toLocaleString()}
                  </p>
                  <p className="text-sm text-slate-700">{c.description}</p>
                  {c.photoUrl && (
                    <img
                      src={c.photoUrl}
                      alt="Evidence"
                      className="h-24 w-32 rounded-lg object-cover border border-slate-200"
                    />
                  )}
                  {c.adminReply && (
                    <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900">
                      <strong>Reply:</strong> {c.adminReply}
                    </p>
                  )}
                </div>

                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedComplaint(c);
                    setReplyStatus(c.status);
                    setReplyText(c.adminReply || '');
                  }}
                >
                  Respond / Update
                </Button>
              </div>
            ))}
          </CardBody>
        </Card>

        <Modal
          isOpen={Boolean(selectedComplaint)}
          onClose={() => setSelectedComplaint(null)}
          title="Update Complaint Status"
        >
          <form onSubmit={handleSaveComplaintReply} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={replyStatus}
                onChange={(e) => setReplyStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Open">Open</option>
                <option value="In review">In review</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Committee Reply (visible to student)
              </label>
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" className="w-full">
              Save &amp; Notify Student
            </Button>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">All Orders Management</h2>
          <p className="text-xs text-slate-500">
            Immutable order trail (orders are never hard-deleted).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            {['Pending Payment', 'Confirmed', 'Preparing', 'Ready', 'Collected', 'Cancelled', 'No-show'].map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              )
            )}
          </select>
          <Button size="sm" variant="outline" onClick={loadOrders}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardBody className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Student / Source</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => {
              const paid = o.payments?.find((p) => p.status === 'Paid');
              return (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    {o.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {o.student ? `${o.student.name} (${o.student.collegeId})` : 'Walk-in Counter'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {o.items?.map((i) => `${i.itemNameSnapshot} ×${i.quantity}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold">
                    ₹{Number(o.totalAmount).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1">
                    {['Confirmed', 'Preparing', 'Ready'].includes(o.status) && (
                      <Button size="sm" variant="danger" onClick={() => handleCancelAdminOrder(o)}>
                        Cancel
                      </Button>
                    )}
                    {paid && o.status !== 'Cancelled' && (
                      <Button size="sm" variant="outline" onClick={() => handleRefundOrder(o)}>
                        Refund
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}
