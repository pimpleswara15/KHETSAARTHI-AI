import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D4838]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ks-modal-title"
    >
      <div className={`w-full ${maxWidth} rounded-2xl border border-[#2D4838]/15 bg-white p-6 max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-start justify-between gap-4 border-b border-[#2D4838]/10 pb-4">
          <div>
            <h2 id="ks-modal-title" className="text-lg font-semibold text-[#2D4838]">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs text-[#2D4838]/65">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-[#2D4838]/60 hover:bg-[#EAE3D6] hover:text-[#2D4838]"
            aria-label={t('common.closeModal')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
