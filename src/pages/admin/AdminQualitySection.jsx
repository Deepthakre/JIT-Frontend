import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Wrench, TrendingUp, Settings2, EyeOff, Eye } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

export default function AdminQualitySection() {
  const { showToast } = useToast();
  const [flags, setFlags] = useState([]);
  const [ratingsList, setRatingsList] = useState([]);
  const [settings, setSettings] = useState({});
  const [actionFlag, setActionFlag] = useState(null);
  const [actionStatus, setActionStatus] = useState('Action Taken');
  const [actionNote, setActionNote] = useState('');
  const [trendData, setTrendData] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const [flagRes, setRes, ratRes] = await Promise.all([
      api.get('/quality/flags'),
      api.get('/quality/settings'),
      api.get('/ratings/admin/all'),
    ]);
    const list = flagRes.data.data || [];
    setFlags(list);
    setSettings(setRes.data.data || {});
    setRatingsList(ratRes.data.data || []);
    if (list.length > 0 && !trendData) {
      const trRes = await api.get(`/quality/items/${list[0].menuItemId}/trend`);
      setTrendData(trRes.data.data);
    }
  }, [trendData]);

  const handleModerateRating = async (rating) => {
    await api.patch(`/ratings/${rating.id}/moderate`, { isHidden: !rating.isHidden });
    showToast({
      title: rating.isHidden ? 'Review Restored' : 'Abusive Review Hidden',
      message: 'Rolling quality averages recalculated automatically.',
      variant: 'info',
    });
    loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadTrendFor = async (menuItemId) => {
    const res = await api.get(`/quality/items/${menuItemId}/trend`);
    setTrendData(res.data.data);
  };

  const handleSaveAction = async (e) => {
    e.preventDefault();
    if (!actionFlag) return;
    setSaving(true);
    try {
      await api.patch(`/quality/flags/${actionFlag.id}`, {
        status: actionStatus,
        actionNote,
      });
      showToast({
        title: 'Corrective Action Recorded',
        message: 'System will now monitor new ratings post-action.',
        variant: 'success',
      });
      setActionFlag(null);
      loadData();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/quality/settings', settings);
      showToast({
        title: 'Quality Thresholds Saved',
        message: 'Automated quality flagging rules updated.',
        variant: 'success',
      });
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Flagged Items List */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Automated Food Quality Flags
              </h2>
              <p className="text-xs text-slate-500">
                Tracks Flagged → Action Taken → Monitoring → Resolved / Escalated
              </p>
            </div>
          </div>
          <Badge tone="red">{flags.filter((f) => f.status !== 'Resolved').length} Active</Badge>
        </CardHeader>
        <CardBody className="space-y-3">
          {flags.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No food items are currently flagged for quality issues.
            </p>
          ) : (
            flags.map((flag) => (
              <div
                key={flag.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {flag.menuItem?.name}
                    </span>
                    <StatusBadge kind="quality" status={flag.status} />
                    {flag.avgAtFlag && (
                      <Badge tone="amber">Avg at flag: {Number(flag.avgAtFlag).toFixed(2)}★</Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-700">{flag.reason}</p>
                  {flag.menuItem && (
                    <p className="text-[11px] text-slate-500">
                      Live breakdown — Taste: {Number(flag.menuItem.avgTaste).toFixed(1)}★ • Hygiene:{' '}
                      {Number(flag.menuItem.avgHygiene).toFixed(1)}★ • Portion:{' '}
                      {Number(flag.menuItem.avgHealth).toFixed(1)}★
                    </p>
                  )}
                  {flag.actionNote && (
                    <p className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
                      <strong>Corrective Action:</strong> {flag.actionNote} (Post-action ratings:{' '}
                      {flag.postActionRatingsCount})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadTrendFor(flag.menuItemId)}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    View Trend
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setActionFlag(flag);
                      setActionStatus(
                        flag.status === 'Flagged' || flag.status === 'Escalated'
                          ? 'Action Taken'
                          : flag.status
                      );
                      setActionNote(flag.actionNote || '');
                    }}
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Record Action
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>

      {/* Before / After Rating Trend Chart + Threshold Settings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <h3 className="text-sm font-bold text-slate-900">
              Rating Trend {trendData?.item ? `— ${trendData.item.name}` : ''}
            </h3>
            <p className="text-xs text-slate-500">
              Monitors Taste, Hygiene, and Overall ratings before and after corrective action
            </p>
          </CardHeader>
          <CardBody className="h-72">
            {trendData?.series?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="index" tick={{ fontSize: 11 }} />
                  <YAxis domain={[1, 5]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <ReferenceLine
                    y={Number(settings.min_rating_threshold || 3.0)}
                    stroke="#dc2626"
                    strokeDasharray="4 4"
                    label="Threshold"
                  />
                  <Line type="monotone" dataKey="overall" name="Overall" stroke="#ea580c" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="hygiene" name="Hygiene" stroke="#0284c7" strokeWidth={1.8} />
                  <Line type="monotone" dataKey="taste" name="Taste" stroke="#10b981" strokeWidth={1.8} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-xs text-slate-500">
                Select a flagged item above to inspect its rating trend.
              </p>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-brand-600" />
            <h3 className="text-sm font-bold text-slate-900">Configurable Quality Thresholds</h3>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveThresholds} className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Min Rating Threshold</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={settings.min_rating_threshold ?? 3.0}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, min_rating_threshold: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Min Ratings Before Flag</label>
                <input
                  type="number"
                  min="1"
                  value={settings.min_ratings_count ?? 10}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, min_ratings_count: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Rolling Window (Days)</label>
                <input
                  type="number"
                  min="1"
                  value={settings.rolling_window_days ?? 30}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, rolling_window_days: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Rolling Window (Count)</label>
                <input
                  type="number"
                  min="5"
                  value={settings.rolling_window_count ?? 50}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, rolling_window_count: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Complaints Threshold</label>
                <input
                  type="number"
                  min="1"
                  value={settings.complaint_threshold ?? 5}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, complaint_threshold: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700">Complaint Window (Days)</label>
                <input
                  type="number"
                  min="1"
                  value={settings.complaint_window_days ?? 14}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, complaint_window_days: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="font-semibold text-slate-700">
                  Post-Action Monitoring Ratings Count
                </label>
                <input
                  type="number"
                  min="1"
                  value={settings.monitoring_rating_count ?? 5}
                  onChange={(e) =>
                    setSettings((p) => ({ ...p, monitoring_rating_count: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="col-span-2 pt-2">
                <Button type="submit" className="w-full" loading={saving}>
                  Save Thresholds
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      {/* Ratings Moderation (PDF Sec 15: hide abusive comments) */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-bold text-slate-900">Student Reviews &amp; Comment Moderation</h3>
          <p className="text-xs text-slate-500">
            Hide abusive or spam reviews; rolling item averages update immediately.
          </p>
        </CardHeader>
        <CardBody className="divide-y divide-slate-100 max-h-80 overflow-y-auto scrollbar-thin">
          {ratingsList.slice(0, 20).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-slate-900">
                  {r.menuItem?.name} • {Number(r.overallAvg).toFixed(1)}★{' '}
                  <span className="font-normal text-slate-500">
                    by {r.student?.name} ({r.student?.collegeId})
                  </span>
                </p>
                <p className={`mt-0.5 ${r.isHidden ? 'line-through text-slate-400' : 'text-slate-600'}`}>
                  {r.comment || 'No written comment'}
                </p>
              </div>
              <Button
                size="sm"
                variant={r.isHidden ? 'outline' : 'ghost'}
                onClick={() => handleModerateRating(r)}
              >
                {r.isHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Unhide
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-red-500" /> Hide
                  </>
                )}
              </Button>
            </div>
          ))}
        </CardBody>
      </Card>

      {/* Record Corrective Action Modal */}
      <Modal
        isOpen={Boolean(actionFlag)}
        onClose={() => setActionFlag(null)}
        title={`Corrective Action — ${actionFlag?.menuItem?.name}`}
      >
        <form onSubmit={handleSaveAction} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Flag Status</label>
            <select
              value={actionStatus}
              onChange={(e) => setActionStatus(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="Action Taken">Action Taken (starts post-action monitoring)</option>
              <option value="Monitoring">Monitoring</option>
              <option value="Resolved">Resolved</option>
              <option value="Escalated">Escalated</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Corrective Action Note
            </label>
            <textarea
              rows={3}
              required
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              placeholder="e.g. Changed frying oil supplier, inspected hygiene & retrained staff"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" className="w-full" loading={saving}>
            Save Corrective Action
          </Button>
        </form>
      </Modal>
    </div>
  );
}
