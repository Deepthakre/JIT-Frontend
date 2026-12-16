import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer, ArrowLeft, Search, ShieldCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import VegIndicator from '../../components/common/VegIndicator';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Card, CardBody } from '../../components/common/Card';
import api from '../../services/api';
import { INSTITUTION_NAME } from '../../utils/constants';

export default function PublicPriceListPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    api
      .get('/menu/price-list')
      .then((res) => setItems(res.data.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const names = Array.from(new Set(items.map((i) => i.category?.name).filter(Boolean)));
    return ['All', ...names];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const catName = item.category?.name || '';
      const matchCat = category === 'All' || catName === category;
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [items, search, category]);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
        </div>

        <Card>
          <CardBody className="p-6 sm:p-8">
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Official Fixed Canteen Rate Card
                  </span>
                </div>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {INSTITUTION_NAME} — Canteen Price List
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Live database prices set by the Canteen Committee. Zero hidden or cooling charges.
                </p>
              </div>
              <Badge tone="emerald">No Hidden Charges</Badge>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
              <div className="relative flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search item..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      category === cat
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <LoadingSpinner label="Fetching live fixed price list..." />
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">Item</th>
                      <th className="py-3 pr-4">Category</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Fixed Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <VegIndicator isVeg={item.isVeg} />
                            <div>
                              <p className="font-semibold text-slate-900">{item.name}</p>
                              {item.priceUpdatedAt && (
                                <p className="text-[11px] text-amber-700">
                                  Price updated on{' '}
                                  {new Date(item.priceUpdatedAt).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{item.category?.name || '-'}</td>
                        <td className="py-3 pr-4">
                          <Badge tone={item.isAvailable ? 'emerald' : 'red'}>
                            {item.isAvailable ? 'Available' : 'Sold Out'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-slate-900">
                          ₹{Number(item.price).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
