import { useCallback, useEffect, useState } from 'react';
import {
  ShoppingCart,
  IndianRupee,
  Users,
  Star,
  AlertTriangle,
  Clock,
  ShieldAlert,
  MessageSquareWarning,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import AdminLayout from '../../layouts/AdminLayout';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import AdminMenuSection from './AdminMenuSection';
import AdminSlotsSection from './AdminSlotsSection';
import AdminQualitySection from './AdminQualitySection';
import AdminOperationsSection from './AdminOperationsSection';
import AdminGovernanceSection from './AdminGovernanceSection';
import api from '../../services/api';

export default function AdminPortal() {
  const [activeSection, setActiveSection] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [ordersAnalytics, setOrdersAnalytics] = useState({ ordersPerHour: [], ordersPerDay: [] });
  const [revenueDaily, setRevenueDaily] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [ratingsTrend, setRatingsTrend] = useState([]);
  const [flags, setFlags] = useState([]);
  const [fromDate, setFromDate] = useState(
    new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10)
  );
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));

  const loadOverview = useCallback(async () => {
    try {
      const [sumRes, ordRes, revRes, topRes, ratRes, flagRes] = await Promise.all([
        api.get('/analytics/summary'),
        api.get(`/analytics/orders?from=${fromDate}&to=${toDate}`),
        api.get(`/analytics/revenue?from=${fromDate}&to=${toDate}`),
        api.get(`/analytics/top-items?from=${fromDate}&to=${toDate}`),
        api.get(`/analytics/ratings-trend?from=${fromDate}&to=${toDate}`),
        api.get('/quality/flags'),
      ]);
      setSummary(sumRes.data.data);
      setOrdersAnalytics(ordRes.data.data || { ordersPerHour: [], ordersPerDay: [] });
      setRevenueDaily(revRes.data.data || []);
      setTopItems(topRes.data.data || []);
      setRatingsTrend(ratRes.data.data || []);
      setFlags(flagRes.data.data || []);
    } catch (_err) {
      // handled
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    if (activeSection === 'overview') {
      loadOverview();
    }
  }, [activeSection, loadOverview]);

  const activeFlags = flags.filter((f) => f.status !== 'Resolved');

  return (
    <AdminLayout activeSection={activeSection} onSectionChange={setActiveSection}>
      {activeSection === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Committee Analytics Overview
              </h2>
              <p className="text-sm text-slate-500">
                Live sales, break-hour demand, prep speed &amp; automated food quality alerts.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <span className="text-xs text-slate-500">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {!summary ? (
            <LoadingSpinner label="Loading analytics..." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                {[
                  { label: 'Total Orders', value: summary.totalOrders, icon: ShoppingCart, tone: 'text-slate-700' },
                  { label: "Today's Orders", value: summary.todayOrders, icon: ShoppingCart, tone: 'text-brand-600' },
                  { label: "Today's Revenue", value: `₹${summary.todayRevenue}`, icon: IndianRupee, tone: 'text-emerald-600' },
                  { label: 'Students', value: summary.totalStudents, icon: Users, tone: 'text-sky-600' },
                  { label: 'Avg Rating', value: `${summary.avgFoodRating} ★`, icon: Star, tone: 'text-amber-500' },
                  { label: 'Avg Prep Time', value: `${summary.avgPrepMinutes} min`, icon: Clock, tone: 'text-indigo-600' },
                  { label: 'Open Complaints', value: summary.openComplaints, icon: MessageSquareWarning, tone: 'text-red-600' },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <Card key={kpi.label}>
                      <CardBody className="p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-500">{kpi.label}</span>
                          <Icon className={`h-4 w-4 ${kpi.tone}`} />
                        </div>
                        <p className="mt-2 font-display text-xl font-bold text-slate-900">
                          {kpi.value}
                        </p>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                  <CardHeader>
                    <h3 className="text-sm font-bold text-slate-900">Orders Per Hour</h3>
                    <p className="text-xs text-slate-500">Peak break-time load distribution</p>
                  </CardHeader>
                  <CardBody className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ordersAnalytics.ordersPerHour}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="orders"
                          stroke="#ea580c"
                          fill="#ffedd5"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardBody>
                </Card>

                <Card className="lg:col-span-5">
                  <CardHeader className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-red-600" />
                      <h3 className="text-sm font-bold text-slate-900">Flagged Quality Items</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('quality')}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      Manage All
                    </button>
                  </CardHeader>
                  <CardBody className="space-y-3">
                    {activeFlags.length === 0 ? (
                      <p className="py-10 text-center text-xs text-slate-500">
                        All menu items currently meet quality thresholds.
                      </p>
                    ) : (
                      activeFlags.slice(0, 4).map((f) => (
                        <div
                          key={f.id}
                          className="rounded-xl border border-red-200 bg-red-50/60 p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-900">
                              {f.menuItem?.name}
                            </span>
                            <StatusBadge kind="quality" status={f.status} />
                          </div>
                          <p className="mt-1 text-xs text-red-800">{f.reason}</p>
                        </div>
                      ))
                    )}
                  </CardBody>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-6">
                  <CardHeader>
                    <h3 className="text-sm font-bold text-slate-900">Daily Revenue (INR)</h3>
                  </CardHeader>
                  <CardBody className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueDaily}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardBody>
                </Card>

                <Card className="lg:col-span-6">
                  <CardHeader>
                    <h3 className="text-sm font-bold text-slate-900">Top-Selling Menu Items</h3>
                  </CardHeader>
                  <CardBody className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topItems.slice(0, 6)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="quantitySold" name="Units Sold" fill="#ea580c" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardBody>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <h3 className="text-sm font-bold text-slate-900">
                    Overall Food Ratings Trend (Taste, Hygiene &amp; Overall)
                  </h3>
                </CardHeader>
                <CardBody className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={ratingsTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={[1, 5]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="avgOverall" name="Overall" stroke="#ea580c" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="avgHygiene" name="Hygiene" stroke="#0284c7" strokeWidth={2} />
                      <Line type="monotone" dataKey="avgTaste" name="Taste" stroke="#10b981" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardBody>
              </Card>
            </>
          )}
        </div>
      )}

      {['menu', 'categories', 'price-history'].includes(activeSection) && (
        <AdminMenuSection section={activeSection} />
      )}

      {activeSection === 'slots' && <AdminSlotsSection />}

      {activeSection === 'quality' && <AdminQualitySection />}

      {['complaints', 'orders'].includes(activeSection) && (
        <AdminOperationsSection section={activeSection} />
      )}

      {['ledger', 'users', 'audit', 'settings'].includes(activeSection) && (
        <AdminGovernanceSection section={activeSection} />
      )}
    </AdminLayout>
  );
}
