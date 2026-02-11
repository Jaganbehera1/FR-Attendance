import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginForm } from './components/Auth/LoginForm';
import { RegisterForm } from './components/Auth/RegisterForm';
import { StudentDashboard } from './components/Student/StudentDashboard';
import { HeadmasterDashboard } from './components/Headmaster/HeadmasterDashboard';
import { FaceAttendancePage } from './components/FaceRecognition/FaceAttendancePage';
import { FaceRegistrationPage } from './components/FaceRegistration/FaceRegistrationPage';
import { LandingPage } from './components/LandingPage';

type AppMode = 'landing' | 'student-face' | 'headmaster-login' | 'headmaster-dashboard';

function AppContent() {
  const { user, profile, loading, error, signOut } = useAuth();
  const [appMode, setAppMode] = useState<AppMode>('landing');
  const [showRegister, setShowRegister] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-blue-600 text-lg font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Connection Error</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Please check:
            </p>
            <ul className="text-sm text-gray-600 space-y-2 text-left">
              <li>✓ Internet connection is active</li>
              <li>✓ Supabase credentials are configured in .env.local</li>
              <li>✓ VPN is not blocking the connection</li>
            </ul>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (user && profile) {
    if (profile.role === 'headmaster') {
      return (
        <div>
          <HeadmasterDashboard />
          <div className="fixed bottom-4 right-4">
            <button
              onClick={async () => {
                await signOut();
                setAppMode('landing');
              }}
              className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      );
    }
  }

  if (appMode === 'student-face') {
    return <FaceAttendancePage />;
  }

  if (appMode === 'headmaster-login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center px-4">
        <div>
          {showRegister ? (
            <RegisterForm onToggleForm={() => setShowRegister(false)} />
          ) : (
            <LoginForm onToggleForm={() => setShowRegister(true)} />
          )}
          <div className="text-center mt-6">
            <button
              onClick={() => {
                setAppMode('landing');
                setShowRegister(false);
              }}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Back to Landing
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (appMode === 'landing') {
    return (
      <LandingPage
        onSelectStudent={() => setAppMode('student-face')}
        onSelectHeadmaster={() => setAppMode('headmaster-login')}
      />
    );
  }

  return null;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
