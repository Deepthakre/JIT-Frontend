import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Star, Plus, Minus, Sparkles, Clock } from 'lucide-react';
import StudentLayout from '../../layouts/StudentLayout';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import VegIndicator from '../../components/common/VegIndicator';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Card, CardBody } from '../../components/common/Card';
import ItemDetailModal from './ItemDetailModal';
import CheckoutModal from './CheckoutModal';
import StudentOrdersTab from './StudentOrdersTab';
import StudentComplaintsTab from './StudentComplaintsTab';
import StudentNotificationsTab from './StudentNotificationsTab';
import StudentProfileTab from './StudentProfileTab';
import { useCart } from '../../context/CartContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export default function StudentPortal() {
  const { showToast } = useToast();
  const { socket } = useSocket();
  const {
    items: cartItems,
    addItem,
    updateQuantity,
    replaceCartFromOrder,
    syncWithServerMenu,
    totalCount,
  } = useCart();

  const [activeTab, setActiveTab] = useState('menu');
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [minRating, setMinRating] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [detailItemId, setDetailItemId] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [prefillComplaintOrder, setPrefillComplaintOrder] = useState(null);

  const loadMenu = useCallback(async () => {
    try {
      const [catRes, menuRes] = await Promise.all([
        api.get('/categories'),
        api.get('/menu'),
      ]);
      const fetchedMenu = menuRes.data.data || [];
      setCategories(catRes.data.data || []);
      setMenuItems(fetchedMenu);
      const warnings = syncWithServerMenu(fetchedMenu);
      if (warnings.length) {
        showToast({
          title: 'Cart Synced',
          message: warnings[0],
          variant: 'warning',
        });
      }
    } catch (_err) {
      // Handled gracefully
    } finally {
      setLoadingMenu(false);
    }
  }, [syncWithServerMenu, showToast]);

  const loadOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders/mine');
      setOrders(res.data.data || []);
    } catch (_err) {
      // ignore
    }
  }, []);

  const loadComplaints = useCallback(async () => {
    try {
      const res = await api.get('/complaints/mine');
      setComplaints(res.data.data || []);
    } catch (_err) {
      // ignore
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data || []);
    } catch (_err) {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadMenu();
    loadOrders();
    loadComplaints();
    loadNotifications();
  }, [loadMenu, loadOrders, loadComplaints, loadNotifications]);

  // Real-time Socket.IO updates
  useEffect(() => {
    if (!socket) return;
    const onMenuChange = () => loadMenu();
    const onOrderUpdate = (payload) => {
      loadOrders();
      loadNotifications();
      if (payload?.status) {
        showToast({
          title: 'Order Status Updated',
          message: `Your order is now ${payload.status}.`,
          variant: payload.status === 'Ready' ? 'success' : 'info',
        });
      }
    };
    const onNewNotif = (notif) => {
      loadNotifications();
      if (notif?.title) {
        showToast({ title: notif.title, message: notif.body, variant: 'info' });
      }
    };

    socket.on('menu:updated', onMenuChange);
    socket.on('menu:availability', onMenuChange);
    socket.on('order:updated', onOrderUpdate);
    socket.on('notification:new', onNewNotif);

    return () => {
      socket.off('menu:updated', onMenuChange);
      socket.off('menu:availability', onMenuChange);
      socket.off('order:updated', onOrderUpdate);
      socket.off('notification:new', onNewNotif);
    };
  }, [socket, loadMenu, loadOrders, loadNotifications, showToast]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCat =
        selectedCategoryId === 'All' || item.categoryId === selectedCategoryId;
      const matchVeg = !vegOnly || item.isVeg;
      const matchRating =
        !minRating || Number(item.avgRating) >= Number(minRating);
      const matchPrice =
        !maxPrice || Number(item.price) <= Number(maxPrice);
      const matchSearch =
        !search.trim() ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchVeg && matchRating && matchPrice && matchSearch;
    });
  }, [menuItems, selectedCategoryId, vegOnly, minRating, maxPrice, search]);

  const specialItems = useMemo(
    () => menuItems.filter((m) => m.isSpecial && m.isAvailable),
    [menuItems]
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleReorder = (order) => {
    const liveMap = new Map(menuItems.map((m) => [m.id, m]));
    const warnings = replaceCartFromOrder(order.items, liveMap);
    if (warnings.length) {
      showToast({
        title: 'Reorder Adjusted',
        message: warnings.join(' '),
        variant: 'warning',
      });
    } else {
      showToast({
        title: 'Items Added to Cart',
        message: 'Choose a pickup slot to checkout.',
        variant: 'success',
      });
    }
    setCheckoutOpen(true);
  };

  const handleReportProblem = (order) => {
    setPrefillComplaintOrder(order);
    setActiveTab('complaints');
  };

  return (
    <StudentLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      cartCount={totalCount}
      unreadNotifications={unreadCount}
      onOpenCart={() => setCheckoutOpen(true)}
    >
      {activeTab === 'menu' && (
        <div className="space-y-6">
          {/* Today's Special Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-brand-900 p-5 text-white shadow-soft sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Today&apos;s Special &amp; Break Slots
                </div>
                <h1 className="mt-2 font-display text-xl font-bold sm:text-2xl">
                  Pre-Order Fresh Canteen Meals — Zero Queue
                </h1>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                  {specialItems.length > 0
                    ? `Specials today: ${specialItems.map((s) => s.name).join(' • ')}`
                    : 'All items strictly follow Committee fixed prices — zero extra charges.'}
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-medium backdrop-blur-sm">
                <Clock className="h-4 w-4 text-emerald-400" />
                <span>Pick a slot before paying</span>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="">Any Rating</option>
                  <option value="4">4.0★ &amp; above</option>
                  <option value="3">3.0★ &amp; above</option>
                </select>

                <select
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="">Any Price</option>
                  <option value="30">Under ₹30</option>
                  <option value="50">Under ₹50</option>
                  <option value="80">Under ₹80</option>
                </select>

                <button
                  type="button"
                  onClick={() => setVegOnly((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    vegOnly
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <VegIndicator isVeg />
                  Veg Only
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('All')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                  selectedCategoryId === 'All'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                    selectedCategoryId === cat.id
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {loadingMenu ? (
            <LoadingSpinner label="Loading canteen menu..." />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              title="No matching menu items"
              description="Try clearing your search or filters."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategoryId('All');
                    setVegOnly(false);
                    setMinRating('');
                    setMaxPrice('');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => {
                const inCart = cartItems.find((c) => c.menuItemId === item.id);
                return (
                  <Card key={item.id} hover className="overflow-hidden flex flex-col">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setDetailItemId(item.id)}
                      onKeyDown={(e) => e.key === 'Enter' && setDetailItemId(item.id)}
                      className="relative h-44 w-full bg-slate-200 cursor-pointer"
                    >
                      <img
                        src={item.imageUrl || 'https://placehold.co/600x400?text=JIT+Canteen'}
                        alt={item.name}
                        className={`h-full w-full object-cover ${
                          !item.isAvailable ? 'grayscale opacity-60' : ''
                        }`}
                      />
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span className="rounded-lg bg-white/95 p-1 shadow-sm">
                          <VegIndicator isVeg={item.isVeg} />
                        </span>
                        {item.isSpecial && <Badge tone="brand">Special</Badge>}
                      </div>
                      <div className="absolute right-3 top-3">
                        <Badge tone={item.isAvailable ? 'emerald' : 'red'}>
                          {item.isAvailable ? 'Available' : 'Sold Out'}
                        </Badge>
                      </div>
                    </div>

                    <CardBody className="flex flex-1 flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailItemId(item.id)}
                            className="text-left"
                          >
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              {item.category?.name}
                            </p>
                            <h3 className="text-base font-bold text-slate-900 hover:text-brand-600">
                              {item.name}
                            </h3>
                          </button>
                          <span className="font-mono text-base font-bold text-slate-900">
                            ₹{Number(item.price).toFixed(2)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                          {item.description}
                        </p>
                        {item.priceUpdatedAt && (
                          <p className="mt-1.5 text-[11px] font-medium text-amber-700">
                            Price updated on {new Date(item.priceUpdatedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => setDetailItemId(item.id)}
                          className="flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-brand-600"
                        >
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span>{Number(item.avgRating || 0).toFixed(1)}</span>
                          <span className="text-slate-400 font-normal">
                            ({item.ratingCount})
                          </span>
                        </button>

                        {!item.isAvailable ? (
                          <Button size="sm" variant="outline" disabled>
                            Sold Out
                          </Button>
                        ) : inCart ? (
                          <div className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-2 py-1">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              className="rounded-lg p-1 text-brand-700 hover:bg-brand-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[16px] text-center text-xs font-bold text-brand-900">
                              {inCart.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              className="rounded-lg p-1 text-brand-700 hover:bg-brand-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              addItem(item, 1);
                              showToast({
                                title: 'Added to Cart',
                                message: `${item.name} added at ₹${Number(item.price).toFixed(2)}.`,
                                variant: 'success',
                                duration: 2000,
                              });
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </Button>
                        )}
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <StudentOrdersTab
          orders={orders}
          onReload={loadOrders}
          onReorder={handleReorder}
          onReportProblem={handleReportProblem}
        />
      )}

      {activeTab === 'complaints' && (
        <StudentComplaintsTab
          complaints={complaints}
          orders={orders}
          menuItems={menuItems}
          prefillOrder={prefillComplaintOrder}
          onClearPrefill={() => setPrefillComplaintOrder(null)}
          onReload={loadComplaints}
        />
      )}

      {activeTab === 'notifications' && (
        <StudentNotificationsTab
          notifications={notifications}
          onReload={loadNotifications}
        />
      )}

      {activeTab === 'profile' && <StudentProfileTab />}

      <ItemDetailModal
        itemId={detailItemId}
        onClose={() => setDetailItemId(null)}
        onAddToCart={(item, qty) => {
          addItem(item, qty);
          showToast({
            title: 'Added to Cart',
            message: `${qty} × ${item.name} added.`,
            variant: 'success',
          });
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOrderConfirmed={() => {
          loadOrders();
          loadNotifications();
          setActiveTab('orders');
        }}
      />
    </StudentLayout>
  );
}
