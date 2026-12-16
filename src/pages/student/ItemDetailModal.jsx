import { useEffect, useState } from 'react';
import { Star, Plus, Minus } from 'lucide-react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import VegIndicator from '../../components/common/VegIndicator';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

export default function ItemDetailModal({ itemId, onClose, onAddToCart }) {
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!itemId) return;
    setLoading(true);
    setQty(1);
    api
      .get(`/menu/${itemId}`)
      .then((res) => setDetail(res.data.data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [itemId]);

  const item = detail?.item;
  const reviews = detail?.recentRatings || [];

  return (
    <Modal
      isOpen={Boolean(itemId)}
      onClose={onClose}
      title={item?.name || 'Item Details'}
      subtitle={item?.category?.name}
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <LoadingSpinner label="Loading item details..." />
      ) : !item ? (
        <p className="text-sm text-slate-500 py-6 text-center">Unable to load item details.</p>
      ) : (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl bg-slate-100 h-52">
            <img
              src={item.imageUrl || 'https://placehold.co/600x400?text=JIT+Canteen'}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <VegIndicator isVeg={item.isVeg} showLabel />
              <Badge tone={item.isAvailable ? 'emerald' : 'red'}>
                {item.isAvailable ? 'Available' : 'Sold Out'}
              </Badge>
              {item.isSpecial && <Badge tone="brand">Today&apos;s Special</Badge>}
            </div>
            <div className="text-right">
              <span className="font-mono text-2xl font-bold text-slate-900">
                ₹{Number(item.price).toFixed(2)}
              </span>
              {item.priceUpdatedAt && (
                <p className="text-[11px] text-amber-700">
                  Price updated on {new Date(item.priceUpdatedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>

          {(item.ingredients || item.nutritionInfo) && (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
              {item.ingredients && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Ingredients
                  </p>
                  <p className="mt-1 text-xs text-slate-700">{item.ingredients}</p>
                </div>
              )}
              {item.nutritionInfo && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Nutrition Info
                  </p>
                  <p className="mt-1 text-xs text-slate-700">
                    {Object.entries(item.nutritionInfo)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' • ')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Rating Breakdown */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                <span className="text-lg font-bold text-slate-900">
                  {Number(item.avgRating || 0).toFixed(1)}
                </span>
                <span className="text-xs text-slate-500">({item.ratingCount} ratings)</span>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                <span>
                  Taste: <strong>{Number(item.avgTaste || 0).toFixed(1)}★</strong>
                </span>
                <span>
                  Hygiene: <strong>{Number(item.avgHygiene || 0).toFixed(1)}★</strong>
                </span>
                <span>
                  Portion: <strong>{Number(item.avgHealth || 0).toFixed(1)}★</strong>
                </span>
              </div>
            </div>

            {reviews.length > 0 && (
              <div className="mt-3 max-h-44 space-y-2.5 overflow-y-auto border-t border-slate-100 pt-3 scrollbar-thin">
                {reviews.map((rev) => (
                  <div key={rev.id} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">
                        {rev.student?.name || 'Student'}
                      </span>
                      <span className="font-mono font-semibold text-amber-600">
                        {Number(rev.overallAvg).toFixed(1)}★
                      </span>
                    </div>
                    {rev.comment && <p className="mt-1 text-slate-600">{rev.comment}</p>}
                    {rev.photoUrl && (
                      <img
                        src={rev.photoUrl}
                        alt="Review"
                        className="mt-2 h-20 w-28 rounded-lg object-cover border border-slate-200"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add to cart bar */}
          {item.isAvailable && (
            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
              <div className="inline-flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-1.5">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="rounded-lg p-1 text-slate-600 hover:bg-slate-100"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  className="rounded-lg p-1 text-slate-600 hover:bg-slate-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button
                className="flex-1"
                onClick={() => {
                  onAddToCart(item, qty);
                  onClose();
                }}
              >
                Add {qty} to Cart — ₹{(Number(item.price) * qty).toFixed(2)}
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
