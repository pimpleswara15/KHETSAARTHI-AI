import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import PageHeader from '../../components/common/PageHeader';
import LanguageSelector from '../../components/common/LanguageSelector';
import VoiceInputButton from '../../components/common/VoiceInputButton';
import ConfirmModal from '../../components/common/ConfirmModal';

export default function SettingsPage() {
  const { t } = useTranslation();
  const { farmerProfile, resetDemoData } = useAppData();
  useDocumentTitle(t('settings.title'));
  const [resetNotice, setResetNotice] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [voiceTestOutput, setVoiceTestOutput] = useState('');

  const handleReset = () => {
    resetDemoData();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#2D4838]">{t('settings.languagePref')}</h2>
        <p className="text-xs text-[#5E6B5F]">{t('settings.languageNote')}</p>
        <LanguageSelector />
      </div>

      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#2D4838]">{t('ui.browserVoiceTest')}</h2>
        <p className="text-xs text-[#5E6B5F]">{t('settings.voiceNote')}</p>
        <VoiceInputButton
          onSendText={(text) => {
            setVoiceTestOutput(text);
          }}
        />
        {voiceTestOutput && (
          <div className="rounded-lg border border-[#8FBF9E]/50 bg-[#E9F1EA] px-3.5 py-2.5 text-xs text-[#2D4838]">
            <span className="font-semibold">{t('ui.lastRecognized')}:</span> {voiceTestOutput}
          </div>
        )}
      </div>

      <div className="surface-card p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#2D4838]">{t('settings.accountPref')}</h2>
        <div className="grid gap-2 sm:grid-cols-2 text-xs text-[#2D4838]/80">
          <p>
            <span className="font-semibold">{t('ui.nameLabel')}:</span> {farmerProfile.fullName}
          </p>
          <p>
            <span className="font-semibold">{t('ui.emailLabel')}:</span> {farmerProfile.email}
          </p>
          <p>
            <span className="font-semibold">{t('ui.phoneLabel')}:</span> {farmerProfile.phone}
          </p>
          <p>
            <span className="font-semibold">{t('ui.locationLabel')}:</span> {farmerProfile.location}
          </p>
        </div>
      </div>

      <div className="surface-card p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#2D4838]">{t('ui.demoEnvironment')}</h2>
        <p className="text-xs text-[#5E6B5F]">{t('settings.resetNote')}</p>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="btn-secondary min-h-[44px] text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{t('settings.resetDemo')}</span>
        </button>
        {resetNotice && <p className="text-xs font-medium text-[#2D4838]">{t('settings.resetConfirm')}</p>}
      </div>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleReset}
        title={t('settings.resetDemo')}
        message={t('settings.resetMessage')}
        confirmLabel={t('common.confirm')}
      />
    </div>
  );
}
