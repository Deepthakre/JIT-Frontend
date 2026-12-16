import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, Archive, History, Tags, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import VegIndicator from '../../components/common/VegIndicator';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

const EMPTY_FORM = {
  categoryId: '',
  name: '',
  description: '',
  ingredients: '',
  price: '',
  imageUrl: '',
  isVeg: true,
  isAvailable: true,
  isSpecial: false,
  dailyLimit: '',
  imageFile: null,
};

export default function AdminMenuSection({ section }) {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [priceHistory, setPriceHistory] = useState([]);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [catName, setCatName] = useState('');
  const [catOrder, setCatOrder] = useState(0);

  const loadAll = useCallback(async () => {
    const [catRes, menuRes, histRes] = await Promise.all([
      api.get('/categories?includeInactive=true'),
      api.get('/menu'),
      api.get('/menu/price-history/all'),
    ]);
    setCategories(catRes.data.data || []);
    setItems(menuRes.data.data || []);
    setPriceHistory(histRes.data.data || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateItem = () => {
    setEditingItem(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setForm({
      categoryId: item.categoryId,
      name: item.name,
      description: item.description || '',
      ingredients: item.ingredients || '',
      price: String(item.price),
      imageUrl: item.imageUrl || '',
      isVeg: item.isVeg,
      isAvailable: item.isAvailable,
      isSpecial: item.isSpecial,
      dailyLimit: item.dailyLimit ?? '',
      imageFile: null,
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('categoryId', form.categoryId);
      fd.append('name', form.name);
      fd.append('description', form.description);
      fd.append('ingredients', form.ingredients);
      fd.append('price', form.price);
      if (form.imageUrl) fd.append('imageUrl', form.imageUrl);
      fd.append('isVeg', form.isVeg);
      fd.append('isAvailable', form.isAvailable);
      fd.append('isSpecial', form.isSpecial);
      if (form.dailyLimit !== '') fd.append('dailyLimit', form.dailyLimit);
      if (form.imageFile) fd.append('image', form.imageFile);

      if (editingItem) {
        await api.put(`/menu/${editingItem.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast({ title: 'Menu Updated', message: `${form.name} updated.`, variant: 'success' });
      } else {
        await api.post('/menu', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast({ title: 'Menu Item Created', message: `${form.name} added.`, variant: 'success' });
      }
      setItemModalOpen(false);
      loadAll();
    } catch (err) {
      showToast({ title: 'Save Failed', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveItem = async (item) => {
    if (!window.confirm(`Archive ${item.name}? Past order history remains intact.`)) return;
    await api.delete(`/menu/${item.id}`);
    showToast({ title: 'Archived', message: `${item.name} archived.`, variant: 'info' });
    loadAll();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await api.post('/categories', { name: catName.trim(), displayOrder: Number(catOrder) });
      setCatName('');
      setCatOrder(0);
      showToast({ title: 'Category Added', variant: 'success' });
      loadAll();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  if (section === 'categories') {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <h2 className="text-base font-bold text-slate-900">Add Food Category</h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Category Name</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. South Indian"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Display Order</label>
                <input
                  type="number"
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <Button type="submit" className="w-full">
                <Tags className="h-4 w-4" />
                Create Category
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <h2 className="text-base font-bold text-slate-900">Categories</h2>
          </CardHeader>
          <CardBody className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{cat.name}</p>
                  <p className="text-xs text-slate-500">Order: {cat.displayOrder}</p>
                </div>
                <Badge tone={cat.isActive ? 'emerald' : 'slate'}>
                  {cat.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    );
  }

  if (section === 'price-history') {
    return (
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Fixed Price Change History</h2>
            <p className="text-xs text-slate-500">
              Every price change is logged permanently with actor and timestamp. Past orders retain purchase-time prices.
            </p>
          </div>
          <Link to="/price-list">
            <Button size="sm" variant="outline">
              Public Price List <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardBody className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Item</th>
                <th className="py-2.5 pr-4">Old Price</th>
                <th className="py-2.5 pr-4">New Price</th>
                <th className="py-2.5 pr-4">Changed By</th>
                <th className="py-2.5">Changed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {priceHistory.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900">
                    {row.menuItem?.name || '-'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-slate-500">
                    ₹{Number(row.oldPrice).toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-brand-700">
                    ₹{Number(row.newPrice).toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600">
                    {row.changer?.name || row.changer?.email}
                  </td>
                  <td className="py-2.5 text-xs text-slate-500">
                    {new Date(row.changedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Menu &amp; Fixed Price Management</h2>
          <p className="text-xs text-slate-500">
            Admin-only price edits immediately update student menus and record PriceHistory.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/price-list">
            <Button variant="outline" size="sm">
              <History className="h-4 w-4" />
              Printable Price List
            </Button>
          </Link>
          <Button size="sm" onClick={openCreateItem}>
            <Plus className="h-4 w-4" />
            Add Menu Item
          </Button>
        </div>
      </div>

      <Card>
        <CardBody className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Fixed Price</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <VegIndicator isVeg={item.isVeg} />
                      <div>
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        {item.isSpecial && <Badge tone="brand">Special</Badge>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.category?.name}</td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    ₹{Number(item.price).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {Number(item.avgRating).toFixed(1)}★ ({item.ratingCount})
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={item.isAvailable ? 'emerald' : 'red'}>
                      {item.isAvailable ? 'Available' : 'Sold Out'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEditItem(item)}>
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleArchiveItem(item)}>
                        <Archive className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Modal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? `Edit ${editingItem.name}` : 'Add Menu Item'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveItem} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Fixed Price (₹)</label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Daily Limit (optional)
              </label>
              <input
                type="number"
                min="1"
                value={form.dailyLimit}
                onChange={(e) => setForm((p) => ({ ...p, dailyLimit: e.target.value }))}
                placeholder="Leave blank for unlimited"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Ingredients (optional)
            </label>
            <input
              type="text"
              value={form.ingredients}
              onChange={(e) => setForm((p) => ({ ...p, ingredients: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Image URL</label>
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Or Upload Image
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setForm((p) => ({ ...p, imageFile: e.target.files?.[0] || null }))}
                className="mt-1 block w-full text-xs text-slate-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isVeg}
                onChange={(e) => setForm((p) => ({ ...p, isVeg: e.target.checked }))}
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))}
              />
              Available
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isSpecial}
                onChange={(e) => setForm((p) => ({ ...p, isSpecial: e.target.checked }))}
              />
              Today&apos;s Special
            </label>
          </div>

          <Button type="submit" className="w-full" loading={saving}>
            {editingItem ? 'Save Changes' : 'Create Menu Item'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
