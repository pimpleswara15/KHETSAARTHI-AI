import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import Modal from '../common/Modal';
import { useTranslation } from '../../hooks/useTranslation';

export default function Footer() {
  const { t } = useTranslation();
  const [legalModal, setLegalModal] = useState(null);

  return (
    <footer className="border-t border-[#1e3227]/40 bg-[#2d4838] text-[#f3ede2]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3ede2] text-[#2d4838]">
                <Sprout className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#f3ede2]">KhetSaarthi AI</p>
                <p className="text-xs font-medium text-[#d9e7dc]">{t('brand.poweredBy')}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#f3ede2]/70 leading-relaxed">
              {t('brand.tagline')} {t('brand.shortDesc')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs text-[#f3ede2]/80">
            <div className="space-y-2">
              <p className="font-semibold text-[#f3ede2] uppercase tracking-wide">{t('footer.platform')}</p>
              <Link to="/about" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('nav.about')}
              </Link>
              <Link to="/features" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('nav.features')}
              </Link>
              <Link to="/login" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('bachatAI.title')}
              </Link>
              <Link to="/register" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('landing.ctaRegister')}
              </Link>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-[#f3ede2] uppercase tracking-wide">{t('footer.portals')}</p>
              <Link to="/login" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('common.farmer')}
              </Link>
              <Link to="/login" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('common.buyer')}
              </Link>
              <Link to="/login" className="block min-h-[36px] hover:text-[#d9e7dc]">
                {t('common.admin')}
              </Link>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-[#f3ede2] uppercase tracking-wide">{t('footer.legal')}</p>
              <button
                type="button"
                onClick={() => setLegalModal('contact')}
                className="block min-h-[44px] text-left hover:text-[#d9e7dc]"
              >
                {t('footer.support')}
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="block min-h-[44px] text-left hover:text-[#d9e7dc]"
              >
                {t('footer.privacy')}
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="block min-h-[44px] text-left hover:text-[#d9e7dc]"
              >
                {t('footer.terms')}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[#f3ede2]/15 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#f3ede2]/60">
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
        <div className="space-y-3 text-sm text-[#2d4838]/80">
          {legalModal === 'contact' && (
            <>
              <p>{t('footer.contactBody')}</p>
              <p className="font-medium text-[#2d4838]">{t('footer.contactEmail')}</p>
              <p className="text-xs text-[#2d4838]/60">{t('footer.regionFocus')}</p>
            </>
          )}
          {legalModal === 'privacy' && <p>{t('footer.privacyBody')}</p>}
          {legalModal === 'terms' && <p>{t('footer.termsBody')}</p>}
        </div>
      </Modal>
    </footer>
  );
}
