import { Users, Lock, Camera } from 'lucide-react';

interface LandingPageProps {
  onSelectStudent: () => void;
  onSelectHeadmaster: () => void;
}

export function LandingPage({ onSelectStudent, onSelectHeadmaster }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16 pt-16">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Camera className="text-blue-600" size={40} />
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900">
              Face Attendance System
            </h1>
          </div>
          <p className="text-gray-600 text-lg">
            Automatic attendance tracking with facial recognition technology
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <button
            onClick={onSelectStudent}
            className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 border-2 border-transparent hover:border-green-500 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="relative">
              <div className="flex justify-center mb-6">
                <div className="bg-green-100 rounded-full p-6 group-hover:bg-green-200 transition-colors">
                  <Camera className="text-green-600" size={48} />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Student</h2>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Check in and check out using facial recognition. No login required.
              </p>
              <div className="space-y-2 text-left">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-green-600 rounded-full" />
                  <span>Look at camera for check-in</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-green-600 rounded-full" />
                  <span>Automatic attendance</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-green-600 rounded-full" />
                  <span>Fast and secure</span>
                </div>
              </div>
              <div className="mt-8 inline-block px-8 py-3 bg-green-600 text-white rounded-lg font-semibold group-hover:bg-green-700 transition-colors">
                Continue as Student
              </div>
            </div>
          </button>

          <button
            onClick={onSelectHeadmaster}
            className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 border-2 border-transparent hover:border-blue-500 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="relative">
              <div className="flex justify-center mb-6">
                <div className="bg-blue-100 rounded-full p-6 group-hover:bg-blue-200 transition-colors">
                  <Lock className="text-blue-600" size={48} />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Headmaster</h2>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Manage student face registrations and track attendance records.
              </p>
              <div className="space-y-2 text-left">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                  <span>Register student faces</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                  <span>View attendance records</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-blue-600 rounded-full" />
                  <span>Export data</span>
                </div>
              </div>
              <div className="mt-8 inline-block px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold group-hover:bg-blue-700 transition-colors">
                Login as Headmaster
              </div>
            </div>
          </button>
        </div>

        <div className="text-center mt-16 text-gray-600">
          <p className="text-sm">
            Secure face recognition system for educational institutions
          </p>
        </div>
      </div>
    </div>
  );
}
