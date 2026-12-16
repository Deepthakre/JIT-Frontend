import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  QrCode,
  ShieldCheck,
  ChefHat,
  LineChart,
  ArrowRight,
  CheckCircle2,
  FileText,
  Clock,
  Star,
  Sparkles,
} from 'lucide-react';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import VegIndicator from '../components/common/VegIndicator';
import { Card, CardBody } from '../components/common/Card';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { INSTITUTION_NAME } from '../utils/constants';

export default function LandingPage() {
  const { user } = useAuth();
  const [specials, setSpecials] = useState([]);
  const [todaySlots, setTodaySlots] = useState([]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      api.get('/menu?specialOnly=true').catch(() => ({ data: { data: [] } })),
      api.get(`/slots?date=${today}`).catch(() => ({ data: { data: [] } })),
    ]).then(([menuRes, slotRes]) => {
      setSpecials((menuRes.data?.data || []).slice(0, 4));
      setTodaySlots((slotRes.data?.data || []).filter((s) => !s.isClosed).slice(0, 6));
    });
  }, []);

  const dashboardRoute =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'staff'
      ? '/staff'
      : user?.role === 'student'
      ? '/student'
      : '/login';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-base font-bold text-slate-900">
                JIT Smart Canteen
              </span>
              <p className="text-[11px] font-medium text-slate-500">{INSTITUTION_NAME}</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/price-list"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <FileText className="h-4 w-4 text-brand-600" />
              Fixed Price List
            </Link>
            {user ? (
              <Link to={dashboardRoute}>
                <Button size="sm">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Student Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge tone="brand" className="mb-4">
                {INSTITUTION_NAME} • Official Campus Canteen
              </Badge>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                Order Ahead. Skip the Break-Time Queue.
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-600 leading-relaxed sm:text-lg">
                Pre-order fresh meals between lectures, pay fixed committee-approved prices with
                zero extra charges, pick up using your instant QR pass, and rate food hygiene after
                every meal.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to={user ? dashboardRoute : '/login'}>
                  <Button size="lg">
                    {user ? 'Go to My Dashboard' : 'Order Now'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                {!user && (
                  <Link to="/register">
                    <Button variant="outline" size="lg">
                      Register with College ID
                    </Button>
                  </Link>
                )}
                <Link to="/price-list">
                  <Button variant="ghost" size="lg">
                    <FileText className="h-4 w-4 text-brand-600" />
                    Official Price List
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-elevated">
                <CardBody className="space-y-4 p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                      How It Works
                    </span>
                    <QrCode className="h-5 w-5 text-brand-400" />
                  </div>

                  <div className="space-y-3.5 text-sm">
                    <div className="flex items-start gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold">
                        1
                      </span>
                      <div>
                        <p className="font-semibold text-white">Browse Menu &amp; Pick Break Slot</p>
                        <p className="text-xs text-slate-300">
                          Choose your meal and reserve a 10-minute pickup window before class ends.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold">
                        2
                      </span>
                      <div>
                        <p className="font-semibold text-white">Pay Fixed Price Online</p>
                        <p className="text-xs text-slate-300">
                          Instant UPI / Card checkout with committee-verified pricing and zero hidden fees.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold">
                        3
                      </span>
                      <div>
                        <p className="font-semibold text-white">Scan QR &amp; Collect in Seconds</p>
                        <p className="text-xs text-slate-300">
                          Get live Ready alerts, show your single-use QR at the counter, and rate your meal.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Live Today's Specials */}
      {specials.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand-600" />
              <h2 className="font-display text-xl font-bold text-slate-900">
                Today&apos;s Specials at JIT Canteen
              </h2>
            </div>
            <Link
              to={user ? dashboardRoute : '/login'}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              View full menu →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {specials.map((item) => (
              <Card key={item.id} hover className="overflow-hidden">
                <div className="relative h-36 bg-slate-200">
                  <img
                    src={item.imageUrl || 'https://placehold.co/600x400?text=JIT+Canteen'}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-lg bg-white/95 p-1 shadow-sm">
                    <VegIndicator isVeg={item.isVeg} />
                  </span>
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/85 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    ₹{Number(item.price).toFixed(0)}
                  </span>
                </div>
                <CardBody className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{item.name}</h3>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(item.avgRating || 0).toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{item.description}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Live Today's Break Slots */}
      {todaySlots.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <Card>
            <CardBody className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-brand-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Today&apos;s Pickup Slots</p>
                  <p className="text-xs text-slate-500">
                    Live slot capacity — ordering closes 10 minutes before slot start
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {todaySlots.map((slot) => (
                  <span
                    key={slot.id}
                    className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold ${
                      slot.isSelectable
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-100 text-slate-500'
                    }`}
                  >
                    {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)} ({slot.remaining} left)
                  </span>
                ))}
              </div>
            </CardBody>
          </Card>
        </section>
      )}

      {/* Portal Entry Cards */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex-1">
        <div className="mb-7">
          <h2 className="font-display text-2xl font-bold text-slate-900">Campus Portals</h2>
          <p className="mt-1 text-sm text-slate-600">
            Role-protected access for students, faculty, canteen staff, and the food quality committee.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card hover>
            <CardBody className="flex h-full flex-col justify-between space-y-5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <UtensilsCrossed className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Students &amp; Faculty</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Pre-order meals, track live preparation status, collect with QR, rate Taste &amp;
                  Hygiene, and track complaints.
                </p>
              </div>
              <Link to={user?.role === 'student' ? '/student' : '/login'}>
                <Button className="w-full justify-between">
                  Student Portal
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardBody>
          </Card>

          <Card hover>
            <CardBody className="flex h-full flex-col justify-between space-y-5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ChefHat className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Canteen Staff Desk</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Manage slot-batched kitchen orders, scan student pickup QRs, toggle stock, and log
                  walk-in counter sales.
                </p>
              </div>
              <Link to={user?.role === 'staff' ? '/staff' : '/login'}>
                <Button variant="secondary" className="w-full justify-between">
                  Staff Login
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardBody>
          </Card>

          <Card hover>
            <CardBody className="flex h-full flex-col justify-between space-y-5">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <LineChart className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Canteen Committee</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Monitor automated quality flags, enforce fixed prices, manage slots, and export
                  audit-ready sales reports.
                </p>
              </div>
              <Link to={user?.role === 'admin' ? '/admin' : '/login'}>
                <Button variant="outline" className="w-full justify-between">
                  Committee Admin
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardBody>
          </Card>
        </div>

        {/* Guarantees Strip */}
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Fixed Transparent Pricing</p>
              <p className="text-xs text-slate-500">Zero hidden or extra cooling charges</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <CheckCircle2 className="h-5 w-5 text-brand-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Verified Quality Loop</p>
              <p className="text-xs text-slate-500">Auto-flagging &amp; committee follow-up</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <QrCode className="h-5 w-5 text-sky-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Single-Use QR Pickup</p>
              <p className="text-xs text-slate-500">Fast counter verification without lines</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {INSTITUTION_NAME} — Smart Canteen &amp; Food Quality System
      </footer>
    </div>
  );
}
