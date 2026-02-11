import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { CheckCircle, Clock, Calendar, LogOut, User, LogOut as LogOutIcon } from 'lucide-react';
import type { Attendance } from '../../lib/database.types';

export function StudentDashboard() {
  const { profile, signOut } = useAuth();
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [recentAttendance, setRecentAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAttendanceData();
  }, []);

  const loadAttendanceData = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      const { data: todayData } = await supabase
        .from('attendance')
        .select('*')
        .eq('profile_id', profile?.id)
        .eq('attendance_date', today)
        .maybeSingle();

      setTodayAttendance(todayData);

      const { data: recentData } = await supabase
        .from('attendance')
        .select('*')
        .eq('profile_id', profile?.id)
        .order('attendance_date', { ascending: false })
        .limit(7);

      setRecentAttendance(recentData || []);
    } catch (err) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAttendance = async () => {
    setMarking(true);
    setError('');

    try {
      const { error: insertError } = await supabase
        .from('attendance')
        .insert({
          profile_id: profile!.id,
        });

      if (insertError) throw insertError;

      await loadAttendanceData();
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes('duplicate')) {
          setError('You have already marked attendance for today');
        } else {
          setError(err.message);
        }
      }
    } finally {
      setMarking(false);
    }
  };

  const markCheckout = async () => {
    setCheckingOut(true);
    setError('');

    try {
      const { error: updateError } = await supabase
        .from('attendance')
        .update({
          check_out_time: new Date().toISOString(),
          checked_out: true,
        })
        .eq('id', todayAttendance!.id);

      if (updateError) throw updateError;

      await loadAttendanceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark checkout');
    } finally {
      setCheckingOut(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
        <div className="text-blue-600 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                PM SHRI B.C HIGH SCHOOL, RANPUR
              </h1>
              <p className="text-gray-600">Student Attendance Portal</p>
            </div>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center gap-3 mb-2">
              <User size={20} className="text-gray-600" />
              <div>
                <p className="font-semibold text-gray-900">{profile?.full_name}</p>
                <p className="text-sm text-gray-600">
                  Roll No: {profile?.roll_number} | Class: {profile?.class}-{profile?.section}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="text-blue-600" size={24} />
            <h2 className="text-xl font-bold text-gray-900">Today's Attendance</h2>
          </div>

          {todayAttendance ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="text-center mb-4">
                  <CheckCircle className="mx-auto text-green-600 mb-3" size={48} />
                  <p className="text-green-900 font-semibold text-lg mb-2">
                    Attendance Marked Successfully
                  </p>
                  <p className="text-green-700 mb-2">
                    Checked in at {formatTime(todayAttendance.check_in_time)}
                  </p>
                  {todayAttendance.checked_out && (
                    <p className="text-green-700">
                      Checked out at {formatTime(todayAttendance.check_out_time!)}
                    </p>
                  )}
                </div>
              </div>

              {!todayAttendance.checked_out && (
                <button
                  onClick={markCheckout}
                  disabled={checkingOut}
                  className="w-full bg-orange-600 text-white py-3 rounded-lg font-medium hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <LogOutIcon size={20} />
                  {checkingOut ? 'Marking Checkout...' : 'Mark Checkout'}
                </button>
              )}
            </div>
          ) : (
            <div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center mb-4">
                <Clock className="mx-auto text-blue-600 mb-3" size={48} />
                <p className="text-blue-900 font-semibold mb-2">
                  You haven't marked attendance today
                </p>
                <p className="text-blue-700 text-sm">
                  Click the button below to mark your attendance
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                  {error}
                </div>
              )}

              <button
                onClick={markAttendance}
                disabled={marking}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {marking ? 'Marking Attendance...' : 'Mark Attendance Now'}
              </button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Attendance History</h2>
          {recentAttendance.length > 0 ? (
            <div className="space-y-2">
              {recentAttendance.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle className="text-green-600" size={20} />
                    <span className="font-medium text-gray-900">
                      {formatDate(record.attendance_date)}
                    </span>
                  </div>
                  <span className="text-gray-600 text-sm">
                    {formatTime(record.check_in_time)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No attendance records found</p>
          )}
        </div>
      </div>
    </div>
  );
}
