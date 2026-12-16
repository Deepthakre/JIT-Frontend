import { Bell, CheckCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { Card, CardBody } from '../../components/common/Card';
import api from '../../services/api';

export default function StudentNotificationsTab({ notifications, onReload }) {
  const handleMarkRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    onReload();
  };

  const handleMarkAll = async () => {
    await api.patch('/notifications/read-all');
    onReload();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Notifications</h2>
          <p className="text-xs text-slate-500">
            Order readiness alerts, refunds, complaint replies, and rating reminders.
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <Button size="sm" variant="outline" onClick={handleMarkAll}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      {!notifications.length ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive real-time alerts here when your order status changes."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={n.isRead ? 'opacity-75' : 'border-brand-200 bg-brand-50/30'}
            >
              <CardBody className="flex items-start justify-between gap-4 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                    <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.isRead && (
                  <Button size="sm" variant="ghost" onClick={() => handleMarkRead(n.id)}>
                    Mark read
                  </Button>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
