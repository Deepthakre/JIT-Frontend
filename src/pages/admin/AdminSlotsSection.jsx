import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Ban, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';

export default function AdminSlotsSection() {
  const { showToast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [capacity, setCapacity] = useState(30);
  const [slotLengthMinutes, setSlotLengthMinutes] = useState(10);
  const [cutoffMinutes, setCutoffMinutes] = useState(10);
  const [breakWindows, setBreakWindows] = useState([
    { label: 'Morning Break', start: '10:30', end: '11:00' },
    { label: 'Lunch Break', start: '13:00', end: '13:45' },
  ]);
  const [loading, setLoading] = useState(false);

  const loadSlots = useCallback(async () => {
    const [slotRes, setRes] = await Promise.all([
      api.get(`/slots?date=${date}`),
      api.get('/admin/settings'),
    ]);
    setSlots(slotRes.data.data || []);
    if (Array.isArray(setRes.data.data?.break_windows)) {
      setBreakWindows(setRes.data.data.break_windows);
    }
  }, [date]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      await api.put('/admin/settings', { break_windows: breakWindows });
      await api.post('/slots/generate', {
        date,
        breakWindows,
        slotLengthMinutes: Number(slotLengthMinutes),
        capacity: Number(capacity),
        cutoffMinutes: Number(cutoffMinutes),
      });
      showToast({
        title: 'Slots Generated',
        message: `Break-time slots generated for ${date}.`,
        variant: 'success',
      });
      loadSlots();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleHolidayToggle = async (isClosed) => {
    try {
      await api.patch('/slots/holiday', { date, isClosed });
      showToast({
        title: isClosed ? 'Holiday Marked' : 'Canteen Reopened',
        message: `${date} slots updated.`,
        variant: 'info',
      });
      loadSlots();
    } catch (err) {
      showToast({ title: 'Error', message: getErrorMessage(err), variant: 'error' });
    }
  };

  const handleUpdateSlot = async (slot, updates) => {
    try {
      await api.put(`/slots/${slot.id}`, updates);
      showToast({ title: 'Slot Updated', variant: 'success' });
      loadSlots();
    } catch (err) {
      showToast({ title: 'Update Failed', message: getErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-slate-900">
            Break-Time Slots &amp; Holiday Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Generate pickup slots from college break windows, manage capacities, or close canteen on holidays.
          </p>
        </CardHeader>
        <CardBody className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Slot Length (min)</label>
            <input
              type="number"
              min="5"
              value={slotLengthMinutes}
              onChange={(e) => setSlotLengthMinutes(e.target.value)}
              className="mt-1 w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Max Orders / Slot</label>
            <input
              type="number"
              min="1"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="mt-1 w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Cutoff (min)</label>
            <input
              type="number"
              min="0"
              value={cutoffMinutes}
              onChange={(e) => setCutoffMinutes(e.target.value)}
              className="mt-1 w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <Button onClick={handleGenerate} loading={loading}>
            <CalendarPlus className="h-4 w-4" />
            Generate Break Slots
          </Button>
          <Button variant="danger" onClick={() => handleHolidayToggle(true)}>
            <Ban className="h-4 w-4" />
            Mark Holiday (Close All)
          </Button>
          <Button variant="outline" onClick={() => handleHolidayToggle(false)}>
            <CheckCircle2 className="h-4 w-4" />
            Reopen Date
          </Button>
          <div className="w-full border-t border-slate-100 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Break Timings Configuration</span>
              <button
                type="button"
                onClick={() =>
                  setBreakWindows((prev) => [
                    ...prev,
                    { label: 'Evening Break', start: '16:00', end: '16:20' },
                  ])
                }
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                + Add Break Window
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {breakWindows.map((bw, idx) => (
                <div key={idx} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                  <input
                    type="text"
                    value={bw.label}
                    onChange={(e) =>
                      setBreakWindows((prev) =>
                        prev.map((w, i) => (i === idx ? { ...w, label: e.target.value } : w))
                      )
                    }
                    className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                  <input
                    type="time"
                    value={bw.start}
                    onChange={(e) =>
                      setBreakWindows((prev) =>
                        prev.map((w, i) => (i === idx ? { ...w, start: e.target.value } : w))
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                  <span className="text-xs text-slate-400">–</span>
                  <input
                    type="time"
                    value={bw.end}
                    onChange={(e) =>
                      setBreakWindows((prev) =>
                        prev.map((w, i) => (i === idx ? { ...w, end: e.target.value } : w))
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="overflow-x-auto">
          {slots.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No slots found for {date}. Click &quot;Generate Break Slots&quot; above.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Time Window</th>
                  <th className="py-2.5 pr-4">Booked / Capacity</th>
                  <th className="py-2.5 pr-4">Cutoff</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slots.map((slot) => (
                  <tr key={slot.id}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-slate-900">
                      {slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="font-mono">{slot.bookedCount}</span> /{' '}
                      <input
                        type="number"
                        min={slot.bookedCount || 1}
                        defaultValue={slot.capacity}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== slot.capacity) handleUpdateSlot(slot, { capacity: val });
                        }}
                        className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono"
                      />
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">
                      {slot.cutoffMinutes} min
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={slot.isClosed ? 'red' : slot.isFull ? 'amber' : 'emerald'}>
                        {slot.isClosed ? 'Closed' : slot.isFull ? 'Full' : 'Open'}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUpdateSlot(slot, { isClosed: !slot.isClosed })}
                      >
                        {slot.isClosed ? 'Reopen' : 'Close Slot'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
