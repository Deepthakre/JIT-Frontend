import { useEffect, useState } from 'react';
import {
  Minus,
  Plus,
  Trash2,
  Clock,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  ShoppingBag,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import VegIndicator from '../../components/common/VegIndicator';
import EmptyState from '../../components/common/EmptyState';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function CheckoutModal({ isOpen, onClose, onOrderConfirmed }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const {
    items,
    kitchenNote,
    setKitchenNote,
    cartWarnings,
    setCartWarnings,
    updateQuantity,
    syncWithServerMenu,
    clearCart,
    totalAmount,
  } = useCart();

  const [slotDate, setSlotDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [step, setStep] = useState('cart'); // cart | demo-pay | receipt
  const [pendingOrder, setPendingOrder] = useState(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (!isOpen) return;
    setSlotsLoading(true);
    Promise.all([api.get(`/slots?date=${slotDate}`), api.get('/menu')])
      .then(([slotRes, menuRes]) => {
        const list = slotRes.data.data || [];
        setSlots(list);
        const firstAvailable = list.find((s) => s.isSelectable);
        setSelectedSlotId(firstAvailable ? firstAvailable.id : '');
        syncWithServerMenu(menuRes.data.data || []);
      })
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [isOpen, slotDate, syncWithServerMenu]);

  const handleClose = () => {
    if (step === 'receipt') {
      setStep('cart');
      setConfirmedReceipt(null);
      setPendingOrder(null);
      setIdempotencyKey(crypto.randomUUID());
    }
    onClose();
  };

  const handleCreateOrderAndPay = async () => {
    if (!selectedSlotId) {
      showToast({
        title: 'Pickup Slot Required',
        message: 'Select an available break-time slot before paying.',
        variant: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        slotId: selectedSlotId,
        items: items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
        note: kitchenNote,
        idempotencyKey,
      });

      const { order, razorpayOrder } = res.data.data;

      if (razorpayOrder?.isDemoMode) {
        setPendingOrder({ order, razorpayOrder });
        setStep('demo-pay');
        setSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        showToast({
          title: 'Razorpay SDK Failed',
          message: 'Unable to load Razorpay Checkout. Check internet connectivity.',
          variant: 'error',
        });
        setSubmitting(false);
        return;
      }

      const options = {
        key: razorpayOrder.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: 'INR',
        name: 'JIT Smart Canteen',
        description: `Order ${order.orderNumber}`,
        order_id: razorpayOrder.id,
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              method: 'upi',
            });
            setConfirmedReceipt(verifyRes.data.data);
            setStep('receipt');
            clearCart();
            onOrderConfirmed?.();
          } catch (err) {
            showToast({
              title: 'Verification Error',
              message: getErrorMessage(err),
              variant: 'error',
            });
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/fail', {
              orderId: order.id,
              reason: 'Payment modal closed by student',
            });
            setIdempotencyKey(crypto.randomUUID());
            showToast({
              title: 'Payment Cancelled',
              message: 'Slot hold released. You can retry whenever ready.',
              variant: 'warning',
            });
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      showToast({
        title: 'Checkout Error',
        message: getErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatedDemoPay = async (succeed) => {
    if (!pendingOrder) return;
    setSubmitting(true);
    try {
      if (!succeed) {
        await api.post('/payments/fail', {
          orderId: pendingOrder.order.id,
          reason: 'Simulated payment failure/cancel',
        });
        setIdempotencyKey(crypto.randomUUID());
        setPendingOrder(null);
        setStep('cart');
        showToast({
          title: 'Payment Failed (Simulated)',
          message: 'Slot hold has been released cleanly. You can retry.',
          variant: 'warning',
        });
        return;
      }

      const verifyRes = await api.post('/payments/verify', {
        orderId: pendingOrder.order.id,
        razorpayOrderId: pendingOrder.razorpayOrder.id,
        razorpayPaymentId: `pay_demo_${Date.now()}`,
        razorpaySignature: 'demo_verified_signature',
        method: 'upi',
      });

      setConfirmedReceipt(verifyRes.data.data);
      setStep('receipt');
      clearCart();
      onOrderConfirmed?.();
    } catch (err) {
      showToast({ title: 'Payment Verification Failed', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        step === 'receipt'
          ? 'Order Confirmed & QR Receipt'
          : step === 'demo-pay'
          ? 'Razorpay Sandbox (Demo Mode)'
          : 'Cart & Pickup Slot'
      }
      subtitle={
        step === 'cart'
          ? 'Server-verified fixed prices — zero hidden charges'
          : step === 'demo-pay'
          ? 'Razorpay live test keys are not set in .env — simulated test mode active'
          : 'Show this single-use QR code at the canteen counter'
      }
      maxWidth="max-w-xl"
    >
      {step === 'cart' && (
        <>
          {cartWarnings.length > 0 && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Cart Updated from Live Menu
                </span>
                <button
                  type="button"
                  onClick={() => setCartWarnings([])}
                  className="underline"
                >
                  Dismiss
                </button>
              </div>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                {cartWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {items.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Add items from the menu to pre-order for a break-time slot."
            />
          ) : (
            <div className="space-y-5">
              {/* Items */}
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div key={item.menuItemId} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2.5">
                      <VegIndicator isVeg={item.isVeg} />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500">
                          ₹{item.price.toFixed(2)} × {item.quantity} = ₹
                          {(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, -1)}
                        className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, 1)}
                        className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, -item.quantity)}
                        className="rounded-lg p-1 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Kitchen note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Optional Note to Kitchen
                </label>
                <input
                  type="text"
                  value={kitchenNote}
                  onChange={(e) => setKitchenNote(e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Less spicy, pack separately"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              {/* Slot Selection */}
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Clock className="h-4 w-4 text-brand-600" />
                    Select Pickup Time Slot
                  </span>
                  <input
                    type="date"
                    value={slotDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                </div>

                {slotsLoading ? (
                  <p className="text-xs text-slate-500 py-2">Loading slots...</p>
                ) : slots.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No pickup slots configured for {slotDate}.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {slots.map((slot) => {
                      const active = selectedSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={!slot.isSelectable}
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`rounded-xl border p-2 text-left transition-all ${
                            !slot.isSelectable
                              ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-50'
                              : active
                              ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20'
                              : 'border-slate-200 bg-white hover:border-brand-300'
                          }`}
                        >
                          <p className="font-mono text-xs font-bold text-slate-900">
                            {slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}
                          </p>
                          <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                            {slot.isClosed
                              ? 'Closed'
                              : slot.isFull
                              ? 'Slot Full'
                              : slot.isPastCutoff
                              ? 'Cutoff Passed'
                              : `${slot.remaining} spots left`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Total & Pay CTA */}
              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <div>
                  <p className="text-xs text-slate-500">Exact Total (No Extra Fees)</p>
                  <p className="font-mono text-xl font-bold text-slate-900">
                    ₹{totalAmount.toFixed(2)}
                  </p>
                </div>
                <Button
                  size="lg"
                  loading={submitting}
                  disabled={!selectedSlotId}
                  onClick={handleCreateOrderAndPay}
                >
                  <CreditCard className="h-4 w-4" />
                  Pay &amp; Confirm
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {step === 'demo-pay' && pendingOrder && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <strong>Notice:</strong> Simulated Payment Mode is active because `RAZORPAY_KEY_ID` /
            `RAZORPAY_KEY_SECRET` are not configured in `server/.env`. Configure Razorpay Test Keys
            to open the live Razorpay Checkout popup.
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Order Number</span>
              <span className="font-mono font-bold">{pendingOrder.order.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount Payable</span>
              <span className="font-mono font-bold">
                ₹{Number(pendingOrder.order.totalAmount).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Slot Hold</span>
              <Badge tone="amber">Held for 5 mins</Badge>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              disabled={submitting}
              onClick={() => handleSimulatedDemoPay(false)}
            >
              Simulate Cancel / Fail
            </Button>
            <Button
              variant="success"
              className="flex-1"
              loading={submitting}
              onClick={() => handleSimulatedDemoPay(true)}
            >
              Complete Demo UPI Payment
            </Button>
          </div>
        </div>
      )}

      {step === 'receipt' && confirmedReceipt && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Order {confirmedReceipt.order.orderNumber} Confirmed!
            </h3>
            <p className="text-xs text-slate-500">
              Paid ₹{Number(confirmedReceipt.order.totalAmount).toFixed(2)} • Show this QR once at pickup
            </p>
          </div>

          <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <QRCodeSVG value={confirmedReceipt.order.qrToken} size={180} />
            <span className="mt-2 font-mono text-xs font-bold text-slate-700">
              {confirmedReceipt.order.orderNumber}
            </span>
          </div>

          <Button className="w-full" onClick={handleClose}>
            Done &amp; Track Order
          </Button>
        </div>
      )}
    </Modal>
  );
}
