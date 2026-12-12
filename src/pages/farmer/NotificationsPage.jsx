import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDateTime } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';

const CATEGORY_OPTIONS = [
  { value: 'All', key: 'notifications.categories.all' },
  { value: 'Price Alert', key: 'notifications.categories.priceAlert' },
  { value: 'Surplus Warning', key: 'notifications.categories.surplusWarning' },
  { value: 'Buyer Enquiry', key: 'notifications.categories.buyerEnquiry' },
  { value: 'Verification Update', key: 'notifications.categories.verificationUpdate' },
  { value: 'BachatAI Recommendation', key: 'notifications.categories.bachatRecommendation' },
];

const CATEGORY_KEY_BY_VALUE = {
  'Price Alert': 'priceAlert',
  'Surplus Warning': 'surplusWarning',
  'Buyer Enquiry': 'buyerEnquiry',
  'Verification Update': 'verificationUpdate',
  'BachatAI Recommendation': 'bachatRecommendation',
};

function fill(template, vars = {}) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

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
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="btn-secondary min-h-[44px] text-xs"
          >
            <CheckCheck className="h-4 w-4 text-[#286B45]" />
            <span>{t('notifications.markAllRead')}</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSelectedCategory(option.value)}
              className={`min-h-[44px] rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                selectedCategory === option.value
                  ? 'border-[#286B45] bg-[#286B45] text-white'
                  : 'border-[#173F2A]/15 bg-white text-[#173F2A]/80 hover:bg-[#EDF2EE]'
              }`}
            >
              {t(option.key)}
            </button>
          ))}
        </div>

        <label className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-[#173F2A] cursor-pointer">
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
        <EmptyState title={t('notifications.emptyTitle')} />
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
                    <span className="rounded-full bg-white border border-[#173F2A]/15 px-2 py-0.5 text-xs font-medium text-[#173F2A]/80">
                      {t(
                        `notifications.categories.${
                          CATEGORY_KEY_BY_VALUE[n.category] || 'all'
                        }`,
                        n.category
                      )}
                    </span>
                    <span className="text-xs text-[#173F2A]/55">
                      {formatDateTime(n.timestamp)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#173F2A]">
                    {fill(t(n.titleKey, n.title), n.titleParams)}
                  </h3>
                  <p className="text-xs text-[#173F2A]/75">
                    {fill(t(n.descriptionKey, n.description), n.descriptionParams)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.actionRoute && (
                  <Link
                    to={n.actionRoute}
                    className="btn-secondary inline-flex min-h-[44px] items-center py-1.5 px-3 text-xs"
                  >
                    {n.actionKey ? t(n.actionKey, n.actionLabel) : n.actionLabel || t('common.open')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => toggleNotificationRead(n.id)}
                  className="inline-flex min-h-[44px] items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#286B45] hover:bg-[#E7F6EF]"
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
