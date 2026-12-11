import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import Modal from '../common/Modal';
import { useTranslation } from '../../hooks/useTranslation';

export default function Footer() {
  const { t } = useTranslation();
  const [legalModal, setLegalModal] = useState(null);

  return (
    <footer className="border-t border-[#173f2a]/10 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#173f2a] text-white">
                <Sprout className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#173f2a]">KhetSaarthi AI</p>
                <p className="text-[11px] font-medium text-[#b45309]">{t('brand.poweredBy')}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#173f2a]/70 leading-relaxed">
              {t('brand.tagline')} {t('brand.shortDesc')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs text-[#173f2a]/80">
            <div className="space-y-2">
              <p className="font-semibold text-[#0f1f18] uppercase tracking-wide">{t('footer.platform')}</p>
              <Link to="/about" className="block min-h-[36px] hover:text-[#173f2a]">
                {t('nav.about')}
              </Link>
              <Link to="/features" className="block min-h-[36px] hover:text-[#173f2a]">
                {t('nav.features')}
              </Link>
              <Link to="/login" className="block min-h-[36px] hover:text-[#173f2a]">
                {t('bachatAI.title')}
              </Link>
              <Link to="/register" className="block min-h-[36px] hover:text-[#173f2a]">
                {t('landing.ctaRegister')}
              </Link>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-[#173f2a] uppercase tracking-wide">{t('footer.portals')}</p>
              <Link to="/login" className="block min-h-[36px] hover:text-[#286b45]">
                {t('common.farmer')}
              </Link>
              <Link to="/login" className="block min-h-[36px] hover:text-[#286b45]">
                {t('common.buyer')}
              </Link>
              <Link to="/login" className="block min-h-[36px] hover:text-[#286b45]">
                {t('common.admin')}
              </Link>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-[#173f2a] uppercase tracking-wide">{t('footer.legal')}</p>
              <button
                type="button"
                onClick={() => setLegalModal('contact')}
                className="block min-h-[44px] text-left hover:text-[#286b45]"
              >
                {t('footer.support')}
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="block min-h-[44px] text-left hover:text-[#286b45]"
              >
                {t('footer.privacy')}
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="block min-h-[44px] text-left hover:text-[#286b45]"
              >
                {t('footer.terms')}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[#173f2a]/10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#173f2a]/60">
          <p>{t('footer.copyright')}</p>
          <p>{t('footer.demoLine')}</p>
        </div>
      </div>

      <Modal
        isOpen={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'contact'
            ? t('footer.contactTitle')
            : legalModal === 'privacy'
            ? t('footer.privacyTitle')
            : t('footer.termsTitle')
        }
      >
        <div className="space-y-3 text-sm text-[#173f2a]/80">
          {legalModal === 'contact' && (
            <>
              <p>{t('footer.contactBody')}</p>
              <p className="font-medium text-[#0f1f18]">{t('footer.contactEmail')}</p>
              <p className="text-xs text-[#173f2a]/60">{t('footer.regionFocus')}</p>
            </>
          )}
          {legalModal === 'privacy' && <p>{t('footer.privacyBody')}</p>}
          {legalModal === 'terms' && <p>{t('footer.termsBody')}</p>}
        </div>
      </Modal>
    </footer>
  );
}
