import { useState } from 'react';
import { QrCode, RotateCcw, Star, XCircle, Flag, Edit3, Receipt } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { Card, CardBody } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

const TRACKING_STEPS = ['Confirmed', 'Preparing', 'Ready', 'Collected'];

function StarRow({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className="p-0.5"
            aria-label={`${label} ${n} stars`}
          >
            <Star
              className={`h-5 w-5 ${
                n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function StudentOrdersTab({
  orders,
  onReload,
  onReorder,
  onReportProblem,
}) {
  const { showToast } = useToast();
  const [qrOrder, setQrOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [ratingTarget, setRatingTarget] = useState(null); // { orderItem, existingRating }
  const [ratingForm, setRatingForm] = useState({
    taste: 5,
    hygiene: 5,
    healthPortion: 5,
    comment: '',
    photo: null,
  });
  const [saving, setSaving] = useState(false);

  const handleCancelOrder = async (order) => {
    if (!window.confirm(`Cancel order ${order.orderNumber}? Paid amount will be refunded.`)) return;
    try {
      await api.post(`/orders/${order.id}/cancel`, { reason: 'Cancelled by student' });
      showToast({
        title: 'Order Cancelled',
        message: 'Slot released and refund processed.',
        variant: 'success',
      });
      onReload();
    } catch (err) {
      showToast({ title: 'Cancel Failed', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const openRatingModal = (orderItem) => {
    const existing = orderItem.rating;
    setRatingTarget({ orderItem, existing });
    setRatingForm({
      taste: existing?.taste || 5,
      hygiene: existing?.hygiene || 5,
      healthPortion: existing?.healthPortion || 5,
      comment: existing?.comment || '',
      photo: null,
    });
  };

  const submitRating = async (e) => {
    e.preventDefault();
    if (!ratingTarget) return;
    setSaving(true);
    try {
      const fd = new FormData();
      if (!ratingTarget.existing) {
        fd.append('orderItemId', ratingTarget.orderItem.id);
      }
      fd.append('taste', ratingForm.taste);
      fd.append('hygiene', ratingForm.hygiene);
      fd.append('healthPortion', ratingForm.healthPortion);
      fd.append('comment', ratingForm.comment);
      if (ratingForm.photo) fd.append('photo', ratingForm.photo);

      if (ratingTarget.existing) {
        await api.put(`/ratings/${ratingTarget.existing.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/ratings', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      showToast({
        title: 'Thank You!',
        message: 'Your verified quality rating has been recorded.',
        variant: 'success',
      });
      setRatingTarget(null);
      onReload();
    } catch (err) {
      showToast({ title: 'Rating Error', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!orders.length) {
    return (
      <EmptyState
        title="No orders yet"
        description="Pre-order your first canteen meal from the Menu tab to skip the break-time queue."
      />
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const pay = order.payments?.[0];
        const stepIdx = TRACKING_STEPS.indexOf(order.status);
        const canShowQr =
          order.qrToken && ['Confirmed', 'Preparing', 'Ready'].includes(order.status);
        const canCancel = ['Pending Payment', 'Confirmed'].includes(order.status);

        return (
          <Card key={order.id}>
            <CardBody className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-base font-bold text-slate-900">
                      {order.orderNumber}
                    </span>
                    <StatusBadge status={order.status} />
                    {pay && (
                      <Badge tone={pay.status === 'Paid' ? 'emerald' : pay.status === 'Refunded' ? 'amber' : 'slate'}>
                        {pay.status}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(order.createdAt).toLocaleString()}
                    {order.slot &&
                      ` • Slot: ${order.slot.date} (${order.slot.startTime.slice(0, 5)}–${order.slot.endTime.slice(0, 5)})`}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg font-bold text-slate-900">
                    ₹{Number(order.totalAmount).toFixed(2)}
                  </p>
                  {order.note && (
                    <p className="text-[11px] text-slate-500">Note: {order.note}</p>
                  )}
                </div>
              </div>

              {/* Live progress bar */}
              {stepIdx >= 0 && (
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {TRACKING_STEPS.map((st, idx) => (
                    <div key={st} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full ${
                          idx <= stepIdx ? 'bg-brand-600' : 'bg-slate-200'
                        }`}
                      />
                      <p
                        className={`text-[11px] font-semibold ${
                          idx <= stepIdx ? 'text-brand-700' : 'text-slate-400'
                        }`}
                      >
                        {st}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Items list + Rate action */}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-3">
                {order.items.map((oi) => {
                  const canRate = order.status === 'Collected' && !oi.rating;
                  const canEditRate =
                    oi.rating && new Date() <= new Date(oi.rating.editableUntil);
                  return (
                    <div
                      key={oi.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">
                          {oi.itemNameSnapshot}
                        </span>{' '}
                        <span className="text-xs text-slate-500">
                          × {oi.quantity} (₹{Number(oi.unitPriceAtPurchase).toFixed(2)} each)
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {canRate && (
                          <Button size="sm" variant="outline" onClick={() => openRatingModal(oi)}>
                            <Star className="h-3.5 w-3.5 text-amber-500" />
                            Rate Meal
                          </Button>
                        )}
                        {oi.rating && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {Number(oi.rating.overallAvg).toFixed(1)}
                            {canEditRate && (
                              <button
                                type="button"
                                onClick={() => openRatingModal(oi)}
                                className="ml-1 text-brand-600 hover:underline inline-flex items-center gap-0.5"
                              >
                                <Edit3 className="h-3 w-3" />
                                Edit
                              </button>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canShowQr && (
                  <Button size="sm" onClick={() => setQrOrder(order)}>
                    <QrCode className="h-4 w-4" />
                    Show Pickup QR
                  </Button>
                )}
                {pay && (
                  <Button size="sm" variant="outline" onClick={() => setReceiptOrder(order)}>
                    <Receipt className="h-3.5 w-3.5" />
                    Receipt
                  </Button>
                )}
                {canCancel && (
                  <Button size="sm" variant="danger" onClick={() => handleCancelOrder(order)}>
                    <XCircle className="h-4 w-4" />
                    Cancel Order
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => onReorder(order)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Order Again
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onReportProblem(order)}>
                  <Flag className="h-3.5 w-3.5 text-red-500" />
                  Report Problem
                </Button>
              </div>
            </CardBody>
          </Card>
        );
      })}

      {/* QR Code Modal */}
      <Modal
        isOpen={Boolean(qrOrder)}
        onClose={() => setQrOrder(null)}
        title={`Pickup QR — ${qrOrder?.orderNumber}`}
        subtitle="Valid for one pickup only. Present at the canteen counter."
      >
        {qrOrder && (
          <div className="flex flex-col items-center space-y-4 py-2 text-center">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <QRCodeSVG value={qrOrder.qrToken} size={210} />
            </div>
            <p className="font-mono text-sm font-bold text-slate-900">{qrOrder.orderNumber}</p>
            <StatusBadge status={qrOrder.status} />
          </div>
        )}
      </Modal>

      {/* Payment Receipt Modal */}
      <Modal
        isOpen={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        title={`Payment Receipt — ${receiptOrder?.orderNumber}`}
        subtitle="Official JIT Canteen digital transaction record"
      >
        {receiptOrder && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Order Number</span>
                <span className="font-mono font-bold">{receiptOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment ID</span>
                <span className="font-mono">
                  {receiptOrder.payments?.[0]?.razorpayPaymentId || receiptOrder.payments?.[0]?.id || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status</span>
                <span className="font-semibold">{receiptOrder.payments?.[0]?.status || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <span>{new Date(receiptOrder.createdAt).toLocaleString()}</span>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {receiptOrder.items?.map((it) => (
                <div key={it.id} className="flex justify-between py-2 text-xs">
                  <span>
                    {it.itemNameSnapshot} × {it.quantity}
                  </span>
                  <span className="font-mono font-semibold">
                    ₹{Number(it.lineTotal).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-between border-t border-slate-200 pt-3 font-bold">
              <span>Total Paid (No Extra Fees)</span>
              <span className="font-mono">₹{Number(receiptOrder.totalAmount).toFixed(2)}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Rating Modal */}
      <Modal
        isOpen={Boolean(ratingTarget)}
        onClose={() => setRatingTarget(null)}
        title={
          ratingTarget?.existing
            ? `Edit Rating — ${ratingTarget?.orderItem?.itemNameSnapshot}`
            : `Rate ${ratingTarget?.orderItem?.itemNameSnapshot}`
        }
        subtitle="Only students who collected this item can rate (editable for 24 hours)."
      >
        <form onSubmit={submitRating} className="space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <StarRow
              label="Taste"
              value={ratingForm.taste}
              onChange={(v) => setRatingForm((p) => ({ ...p, taste: v }))}
            />
            <StarRow
              label="Hygiene & Cleanliness"
              value={ratingForm.hygiene}
              onChange={(v) => setRatingForm((p) => ({ ...p, hygiene: v }))}
            />
            <StarRow
              label="Portion Size / Health Value"
              value={ratingForm.healthPortion}
              onChange={(v) => setRatingForm((p) => ({ ...p, healthPortion: v }))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Optional Review Comment
            </label>
            <textarea
              rows={3}
              value={ratingForm.comment}
              onChange={(e) => setRatingForm((p) => ({ ...p, comment: e.target.value }))}
              placeholder="Share honest feedback on freshness, oil quality, or quantity..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Optional Food Photo
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setRatingForm((p) => ({ ...p, photo: e.target.files?.[0] || null }))}
              className="mt-1 block w-full text-xs text-slate-600"
            />
          </div>

          <Button type="submit" className="w-full" loading={saving}>
            {ratingTarget?.existing ? 'Update Rating' : 'Submit Rating'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
