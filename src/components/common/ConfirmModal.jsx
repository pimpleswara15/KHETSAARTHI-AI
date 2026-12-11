import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  danger = true,
}) {
  const { t } = useTranslation();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-full shrink-0 ${
              danger ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#F1F7F3] text-[#286B45]'
            }`}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="text-sm text-[#173F2A]/80 leading-relaxed">{message}</p>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary py-2 px-4 text-xs">
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={danger ? 'btn-danger py-2 px-4 text-xs' : 'btn-primary py-2 px-4 text-xs'}
          >
            {confirmLabel || t('common.confirm', 'Confirm')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
