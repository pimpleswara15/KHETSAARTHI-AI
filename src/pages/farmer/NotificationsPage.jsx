import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import EmptyState from '../../components/common/EmptyState';

const CATEGORIES = [
  'All',
  'Price Alert',
  'Surplus Warning',
  'Buyer Enquiry',
  'Verification Update',
  'BachatAI Recommendation',
];

export default function NotificationsPage() {
  const { t } = useTranslation();
  const { notifications, toggleNotificationRead, markAllNotificationsRead } = useAppData();
  useDocumentTitle(t('notifications.title'));

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filtered = notifications.filter((n) => {
    const matchesCat = selectedCategory === 'All' || n.category === selectedCategory;
    const matchesRead = !unreadOnly || !n.read;
    return matchesCat && matchesRead;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
        actions={
          <button type="button" onClick={markAllNotificationsRead} className="btn-secondary text-xs">
            <CheckCheck className="h-4 w-4 text-[#286B45]" />
            <span>{t('notifications.markAllRead')}</span>
          </button>
        }
      />

      <DemoBanner message="Sample price benchmark alerts and initial notifications are demo data; live background price monitoring is not active until external market feeds are connected." />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                selectedCategory === cat
                  ? 'border-[#286B45] bg-[#286B45] text-white'
                  : 'border-[#173F2A]/15 bg-white text-[#173F2A]/80 hover:bg-[#EDF2EE]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#173F2A] cursor-pointer">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="accent-[#286B45]"
          />
          <span>{t('notifications.unreadOnly')}</span>
        </label>
      </div>

      {/* Notification List */}
      {filtered.length === 0 ? (
        <EmptyState title="No notifications in this view" />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`surface-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                !n.read ? 'border-[#286B45]/40 bg-[#F1F7F3]/50' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                    !n.read ? 'bg-[#286B45] text-white' : 'bg-[#EDF2EE] text-[#173F2A]/60'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white border border-[#173F2A]/15 px-2 py-0.5 text-[11px] font-medium text-[#173F2A]/80">
                      {n.category}
                    </span>
                    <span className="text-[11px] text-[#173F2A]/55">
                      {formatDateTime(n.timestamp)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#173F2A]">{n.title}</h3>
                  <p className="text-xs text-[#173F2A]/75">{n.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.actionRoute && (
                  <Link to={n.actionRoute} className="btn-secondary py-1.5 px-3 text-xs">
                    {n.actionLabel || 'Open'}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => toggleNotificationRead(n.id)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#286B45] hover:bg-[#E7F6EF]"
                >
                  {n.read ? t('notifications.markUnread') : t('notifications.markRead')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
