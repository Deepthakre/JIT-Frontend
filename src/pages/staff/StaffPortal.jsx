import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Flame,
  PackageCheck,
  QrCode,
  Plus,
  Minus,
  IndianRupee,
  XCircle,
} from 'lucide-react';
import StaffLayout from '../../layouts/StaffLayout';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import QrScannerTab from './QrScannerTab';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

const playAlertTone = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch (_e) {
    // Ignore autoplay blocks
  }
};

export default function StaffPortal() {
  const { showToast } = useToast();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState('queue');
  const [liveOrders, setLiveOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [summary, setSummary] = useState({
    handledToday: 0,
    pendingOrders: 0,
    itemsSold: 0,
    todayRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  // Counter sale state
  const [counterCart, setCounterCart] = useState([]);
  const [counterMethod, setCounterMethod] = useState('cash');
  const [counterNote, setCounterNote] = useState('');
  const [counterSubmitting, setCounterSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [queueRes, sumRes, menuRes] = await Promise.all([
        api.get('/orders/staff/live'),
        api.get('/orders/staff/summary'),
        api.get('/menu'),
      ]);
      setLiveOrders(queueRes.data.data || []);
      setSummary(sumRes.data.data || {});
      setMenuItems(menuRes.data.data || []);
    } catch (_err) {
      // handled
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const onNewOrder = (order) => {
      playAlertTone();
      showToast({
        title: `New Order ${order?.orderNumber || ''}`,
        message: 'Confirmed order added to live queue.',
        variant: 'success',
      });
      loadData();
    };
    const onOrderUpdate = () => loadData();
    const onMenuChange = () => loadData();

    socket.on('order:new', onNewOrder);
    socket.on('order:updated', onOrderUpdate);
    socket.on('menu:updated', onMenuChange);
    socket.on('menu:availability', onMenuChange);

    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('order:updated', onOrderUpdate);
      socket.off('menu:updated', onMenuChange);
      socket.off('menu:availability', onMenuChange);
    };
  }, [socket, loadData, showToast]);

  const handleStatusChange = async (orderId, nextStatus) => {
    let reason;
    if (nextStatus === 'Cancelled') {
      reason = window.prompt('Reason for canteen cancellation (auto-refunds student):', 'Item unavailable');
      if (reason === null) return;
    }
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus, reason });
      showToast({
        title: `Order -> ${nextStatus}`,
        message: 'Student notified in real time.',
        variant: 'success',
      });
      loadData();
    } catch (err) {
      showToast({ title: 'Update Failed', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleToggleStock = async (item) => {
    try {
      await api.patch(`/menu/${item.id}/availability`, {
        isAvailable: !item.isAvailable,
      });
      showToast({
        title: `${item.name}`,
        message: !item.isAvailable ? 'Marked Available' : 'Marked Sold Out',
        variant: 'info',
      });
      loadData();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleDailyLimitChange = async (item, limitStr) => {
    const dailyLimit = limitStr === '' ? null : Number(limitStr);
    try {
      await api.patch(`/menu/${item.id}/availability`, { dailyLimit });
      showToast({
        title: 'Daily Limit Saved',
        message: `${item.name} limit updated.`,
        variant: 'success',
      });
      loadData();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  // Group live orders by slot for batch kitchen prep
  const groupedBySlot = useMemo(() => {
    const groups = {};
    liveOrders.forEach((o) => {
      const label = o.slot
        ? `${o.slot.date} • ${o.slot.startTime.slice(0, 5)}–${o.slot.endTime.slice(0, 5)}`
        : 'Immediate';
      if (!groups[label]) groups[label] = [];
      groups[label].push(o);
    });
    return Object.entries(groups);
  }, [liveOrders]);

  // Counter sale helpers
  const adjustCounterItem = (item, delta) => {
    setCounterCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (!existing && delta > 0) {
        return [...prev, { menuItemId: item.id, name: item.name, price: Number(item.price), quantity: 1 }];
      }
      return prev
        .map((c) => (c.menuItemId === item.id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0);
    });
  };

  const counterTotal = counterCart.reduce((s, i) => s + i.price * i.quantity, 0);

  const submitCounterSale = async (e) => {
    e.preventDefault();
    if (!counterCart.length) return;
    setCounterSubmitting(true);
    try {
      const res = await api.post('/orders/counter', {
        items: counterCart.map((c) => ({ menuItemId: c.menuItemId, quantity: c.quantity })),
        paymentMethod: counterMethod,
        note: counterNote || 'Walk-in counter sale',
      });
      showToast({
        title: 'Walk-in Sale Recorded',
        message: `Order ${res.data.data.orderNumber} logged in digital ledger.`,
        variant: 'success',
      });
      setCounterCart([]);
      setCounterNote('');
      loadData();
    } catch (err) {
      showToast({ title: 'Counter Sale Failed', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setCounterSubmitting(false);
    }
  };

  return (
    <StaffLayout activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Canteen Staff Operations
            </h1>
            <p className="text-sm text-slate-500">
              Live slot-sorted kitchen queue, QR handover verification, stock control &amp; counter sales.
            </p>
          </div>
          <Button onClick={() => setActiveTab('scanner')}>
            <QrCode className="h-4 w-4" />
            Open QR Scanner
          </Button>
        </div>

        {/* Summary KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardBody className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">Pending Queue</p>
                <p className="mt-1 font-display text-2xl font-bold text-brand-600">
                  {summary.pendingOrders}
                </p>
              </div>
              <Clock className="h-7 w-7 text-brand-500" />
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">Orders Handled Today</p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-600">
                  {summary.handledToday}
                </p>
              </div>
              <CheckCircle2 className="h-7 w-7 text-emerald-500" />
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">Items Sold Today</p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {summary.itemsSold}
                </p>
              </div>
              <PackageCheck className="h-7 w-7 text-sky-500" />
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">Today&apos;s Revenue</p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900">
                  ₹{Number(summary.todayRevenue || 0).toFixed(0)}
                </p>
              </div>
              <IndianRupee className="h-7 w-7 text-emerald-600" />
            </CardBody>
          </Card>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading staff workspace..." />
        ) : activeTab === 'queue' ? (
          groupedBySlot.length === 0 ? (
            <EmptyState
              title="Live queue is clear"
              description="Confirmed student orders will appear here automatically in real time."
            />
          ) : (
            <div className="space-y-6">
              {groupedBySlot.map(([slotLabel, slotOrders]) => (
                <div key={slotLabel} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge tone="brand">Pickup Slot: {slotLabel}</Badge>
                    <span className="text-xs font-semibold text-slate-500">
                      {slotOrders.length} order(s)
                    </span>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {slotOrders.map((order) => {
                      const payStatus = order.payments?.[0]?.status || 'Paid';
                      return (
                        <Card key={order.id}>
                          <CardBody className="space-y-3.5">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-mono text-base font-bold text-slate-900">
                                  {order.orderNumber}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {order.student?.name} ({order.student?.collegeId})
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <StatusBadge status={order.status} />
                                <Badge tone="emerald">{payStatus}</Badge>
                              </div>
                            </div>

                            <ul className="divide-y divide-slate-100 rounded-xl bg-slate-50 px-3 py-1 text-sm">
                              {order.items?.map((it) => (
                                <li key={it.id} className="flex justify-between py-1.5 font-medium">
                                  <span>{it.itemNameSnapshot}</span>
                                  <span className="font-mono font-bold">×{it.quantity}</span>
                                </li>
                              ))}
                            </ul>

                            {order.note && (
                              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                                Note: {order.note}
                              </div>
                            )}

                            <div className="flex flex-wrap gap-2 pt-1">
                              {order.status === 'Confirmed' && (
                                <Button
                                  size="sm"
                                  className="flex-1"
                                  onClick={() => handleStatusChange(order.id, 'Preparing')}
                                >
                                  <Flame className="h-3.5 w-3.5" />
                                  Start Preparing
                                </Button>
                              )}
                              {order.status === 'Preparing' && (
                                <Button
                                  size="sm"
                                  variant="success"
                                  className="flex-1"
                                  onClick={() => handleStatusChange(order.id, 'Ready')}
                                >
                                  Mark Ready
                                </Button>
                              )}
                              {order.status === 'Ready' && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="flex-1"
                                  onClick={() => handleStatusChange(order.id, 'Collected')}
                                >
                                  Mark Collected
                                </Button>
                              )}
                              {['Confirmed', 'Preparing'].includes(order.status) && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleStatusChange(order.id, 'Cancelled')}
                                  title="Cancel if item unavailable (auto-refunds)"
                                >
                                  <XCircle className="h-4 w-4 text-red-500" />
                                </Button>
                              )}
                            </div>
                          </CardBody>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'scanner' ? (
          <QrScannerTab onOrderCollected={loadData} />
        ) : activeTab === 'stock' ? (
          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-slate-900">Live Stock &amp; Daily Limit Control</h2>
              <p className="text-xs text-slate-500">
                Toggle availability instantly across all student screens. Prices are locked to Admin only.
              </p>
            </CardHeader>
            <CardBody className="divide-y divide-slate-100">
              {menuItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {item.name}{' '}
                      <span className="font-mono text-xs font-normal text-slate-500">
                        (₹{Number(item.price).toFixed(2)})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Sold today: {item.dailySoldCount}
                      {item.dailyLimit ? ` / ${item.dailyLimit}` : ' (no daily cap)'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      defaultValue={item.dailyLimit ?? ''}
                      placeholder="Daily cap"
                      onBlur={(e) => handleDailyLimitChange(item, e.target.value)}
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <Button
                      size="sm"
                      variant={item.isAvailable ? 'success' : 'danger'}
                      onClick={() => handleToggleStock(item)}
                    >
                      {item.isAvailable ? 'Available' : 'Sold Out'}
                    </Button>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : activeTab === 'counter' ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <h2 className="text-base font-bold text-slate-900">
                  Walk-In Counter Sale Entry
                </h2>
                <p className="text-xs text-slate-500">
                  Log cash or walk-in UPI sales so the digital ledger remains 100% complete.
                </p>
              </CardHeader>
              <CardBody className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto scrollbar-thin">
                {menuItems
                  .filter((m) => m.isAvailable)
                  .map((item) => {
                    const entry = counterCart.find((c) => c.menuItemId === item.id);
                    return (
                      <div key={item.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                          <p className="font-mono text-xs text-slate-500">
                            ₹{Number(item.price).toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => adjustCounterItem(item, -1)}
                            className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold">
                            {entry?.quantity || 0}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustCounterItem(item, 1)}
                            className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </CardBody>
            </Card>

            <Card className="lg:col-span-5 h-fit">
              <CardHeader>
                <h2 className="text-base font-bold text-slate-900">Counter Bill Summary</h2>
              </CardHeader>
              <CardBody>
                <form onSubmit={submitCounterSale} className="space-y-4">
                  {counterCart.length === 0 ? (
                    <p className="text-xs text-slate-500">Select items from the left to log a counter sale.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-sm">
                      {counterCart.map((c) => (
                        <li key={c.menuItemId} className="flex justify-between py-2">
                          <span>
                            {c.name} × {c.quantity}
                          </span>
                          <span className="font-mono font-bold">
                            ₹{(c.price * c.quantity).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Payment Mode</label>
                    <select
                      value={counterMethod}
                      onChange={(e) => setCounterMethod(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">Counter UPI QR</option>
                      <option value="card">Card</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Note (optional)</label>
                    <input
                      type="text"
                      value={counterNote}
                      onChange={(e) => setCounterNote(e.target.value)}
                      placeholder="Walk-in student / faculty"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                    <span className="text-xs font-semibold text-slate-500">Total</span>
                    <span className="font-mono text-xl font-bold text-slate-900">
                      ₹{counterTotal.toFixed(2)}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={!counterCart.length}
                    loading={counterSubmitting}
                  >
                    Record Counter Sale
                  </Button>
                </form>
              </CardBody>
            </Card>
          </div>
        ) : (
          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-slate-900">Today&apos;s Shift Summary</h2>
            </CardHeader>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Total Orders Collected</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{summary.handledToday}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Pending in Queue</p>
                <p className="mt-1 text-2xl font-bold text-brand-600">{summary.pendingOrders}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Total Units Sold</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{summary.itemsSold}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Today&apos;s Total Sales</p>
                <p className="mt-1 text-2xl font-bold text-emerald-600">
                  ₹{Number(summary.todayRevenue || 0).toFixed(2)}
                </p>
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </StaffLayout>
  );
}
