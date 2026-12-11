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
        <h2 className="text-base font-semibold text-[#173F2A]">{t('settings.languagePref')}</h2>
        <p className="text-xs text-[#64748B]">
          Applies immediately across all pages and persists in local browser storage across refresh.
        </p>
        <LanguageSelector />
      </div>

      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#173F2A]">{t('ui.browserVoiceTest')}</h2>
        <p className="text-xs text-[#64748B]">
          Uses your browser&apos;s Web Speech API (English, Marathi, Hindi where supported by browser/OS).
        </p>
        <VoiceInputButton
          onSendText={(text) => {
            setVoiceTestOutput(text);
          }}
        />
        {voiceTestOutput && (
          <div className="rounded-lg border border-[#34D399]/50 bg-[#F1F7F3] px-3.5 py-2.5 text-xs text-[#173F2A]">
            <span className="font-semibold">{t('ui.lastRecognized')}:</span> {voiceTestOutput}
          </div>
        )}
      </div>

      <div className="surface-card p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#173F2A]">{t('settings.accountPref')}</h2>
        <div className="grid gap-2 sm:grid-cols-2 text-xs text-[#173F2A]/80">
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
        <h2 className="text-base font-semibold text-[#173F2A]">{t('ui.demoEnvironment')}</h2>
        <p className="text-xs text-[#64748B]">
          Restore crops, buyer enquiries, notifications, and verification records back to initial defaults.
        </p>
        <button type="button" onClick={() => setConfirmOpen(true)} className="btn-secondary text-xs">
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{t('settings.resetDemo')}</span>
        </button>
        {resetNotice && <p className="text-xs font-medium text-[#286B45]">{t('settings.resetConfirm')}</p>}
      </div>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleReset}
        title={t('settings.resetDemo')}
        message="Reset all crops, enquiries, notifications, and verification states back to initial demo defaults?"
        confirmLabel={t('common.confirm')}
      />
    </div>
  );
}
