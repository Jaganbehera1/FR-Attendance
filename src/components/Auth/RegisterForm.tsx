import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { UserPlus } from 'lucide-react';

interface RegisterFormProps {
  onToggleForm: () => void;
}

export function RegisterForm({ onToggleForm }: RegisterFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'headmaster'>('student');
  const [rollNumber, setRollNumber] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [section, setSection] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const { signUp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Prevent retry if locally blocked for this email
    const blockKey = `signup_block_${email}`;
    const stored = localStorage.getItem(blockKey);
    if (stored) {
      const until = Number(stored);
      if (!Number.isNaN(until) && until > Date.now()) {
        setBlockedUntil(until);
        setLoading(false);
        setError('Signup blocked due to recent attempts. Please wait before retrying.');
        return;
      }
    }

    try {
      await signUp(email, password, {
        role,
        full_name: fullName,
        roll_number: role === 'student' ? rollNumber : null,
        class: role === 'student' ? studentClass : null,
        section: role === 'student' ? section : null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to register';
      setError(message);

      // If Supabase reports email rate limit, block retries locally for 1 hour
      if (typeof message === 'string' && message.toLowerCase().includes('email rate limit')) {
        const until = Date.now() + 60 * 60 * 1000; // 1 hour
        localStorage.setItem(blockKey, String(until));
        setBlockedUntil(until);
        setError('Email rate limit exceeded. Please wait 1 hour or delete the user in Supabase Auth users.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Track countdown for blocked state
  useEffect(() => {
    let timer: number | undefined;
    if (!email) {
      setBlockedUntil(null);
      setTimeLeft(null);
      return;
    }
    const blockKey = `signup_block_${email}`;
    const update = () => {
      const stored = localStorage.getItem(blockKey);
      if (!stored) {
        setBlockedUntil(null);
        setTimeLeft(null);
        return;
      }
      const until = Number(stored);
      if (Number.isNaN(until) || until <= Date.now()) {
        localStorage.removeItem(blockKey);
        setBlockedUntil(null);
        setTimeLeft(null);
        return;
      }
      setBlockedUntil(until);
      const ms = until - Date.now();
      const mins = Math.ceil(ms / 60000);
      setTimeLeft(`${mins} minute${mins > 1 ? 's' : ''}`);
      timer = window.setTimeout(update, 1000 * 30);
    };
    update();
    return () => { if (timer) clearTimeout(timer); };
  }, [email]);

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            PM SHRI B.C HIGH SCHOOL, RANPUR
          </h1>
          <p className="text-gray-600">Register New Account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
              Account Type
            </label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'student' | 'headmaster')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="student">Student</option>
              <option value="headmaster">Headmaster</option>
            </select>
          </div>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your full name"
            />
          </div>

          {role === 'student' && (
            <>
              <div>
                <label htmlFor="rollNumber" className="block text-sm font-medium text-gray-700 mb-2">
                  Roll Number
                </label>
                <input
                  id="rollNumber"
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter roll number"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="class" className="block text-sm font-medium text-gray-700 mb-2">
                    Class
                  </label>
                  <input
                    id="class"
                    type="text"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., 10"
                  />
                </div>

                <div>
                  <label htmlFor="section" className="block text-sm font-medium text-gray-700 mb-2">
                    Section
                  </label>
                  <input
                    id="section"
                    type="text"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., A"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Minimum 6 characters"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus size={20} />
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Already have an account?{' '}
            <button
              onClick={onToggleForm}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
