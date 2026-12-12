import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { VoiceAssistantProvider } from './context/VoiceAssistantContext';
import VoiceAssistantMic from './components/common/VoiceAssistantMic';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppDataProvider>
          <BrowserRouter>
            <VoiceAssistantProvider>
              <AppRoutes />
              {/* One shared microphone for every page — the only global UI it adds. */}
              <VoiceAssistantMic />
            </VoiceAssistantProvider>
          </BrowserRouter>
        </AppDataProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
