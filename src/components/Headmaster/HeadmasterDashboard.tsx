import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Download, LogOut, Calendar, Users, FileSpreadsheet, Camera, Trash2 } from 'lucide-react';
import { FaceRegistrationPage } from '../FaceRegistration/FaceRegistrationPage';

interface AttendanceRecord {
  id: string;
  attendance_date: string;
  check_in_time: string;
  check_out_time: string | null;
  checked_out: boolean;
  profile: {
    full_name: string;
    roll_number: string;
    class: string;
    section: string;
  };
}

export function HeadmasterDashboard() {
  const { profile, signOut } = useAuth();
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [stats, setStats] = useState({ totalStudents: 0, todayPresent: 0, monthlyAverage: 0 });
  const [activeTab, setActiveTab] = useState<'attendance' | 'faces'>('attendance');

  useEffect(() => {
    loadAttendanceData();
    loadStats();
  }, [selectedMonth]);

  const loadAttendanceData = async () => {
    try {
      setLoading(true);
      const startDate = `${selectedMonth}-01`;
      const endDate = new Date(selectedMonth + '-01');
      endDate.setMonth(endDate.getMonth() + 1);
      const endDateStr = endDate.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('attendance')
        .select(`
          id,
          attendance_date,
          check_in_time,
          check_out_time,
          checked_out,
          profiles:profile_id (
            full_name,
            roll_number,
            class,
            section
          )
        `)
        .gte('attendance_date', startDate)
        .lt('attendance_date', endDateStr)
        .order('attendance_date', { ascending: false })
        .order('check_in_time', { ascending: false });

      if (error) throw error;

      const formattedData = (data || []).map((record: any) => ({
        id: record.id,
        attendance_date: record.attendance_date,
        check_in_time: record.check_in_time,
        check_out_time: record.check_out_time,
        checked_out: record.checked_out,
        profile: record.profiles,
      }));

      setAttendanceRecords(formattedData);
    } catch (err) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const { count: studentCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student');

      const today = new Date().toISOString().split('T')[0];
      const { count: todayCount } = await supabase
        .from('attendance')
        .select('*', { count: 'exact', head: true })
        .eq('attendance_date', today);

      const startDate = `${selectedMonth}-01`;
      const endDate = new Date(selectedMonth + '-01');
      endDate.setMonth(endDate.getMonth() + 1);
      const endDateStr = endDate.toISOString().split('T')[0];

      const { count: monthlyCount } = await supabase
        .from('attendance')
        .select('*', { count: 'exact', head: true })
        .gte('attendance_date', startDate)
        .lt('attendance_date', endDateStr);

      const daysInMonth = new Date(endDate.getTime() - 1).getDate();
      const average = studentCount && daysInMonth
        ? ((monthlyCount || 0) / (studentCount * daysInMonth)) * 100
        : 0;

      setStats({
        totalStudents: studentCount || 0,
        todayPresent: todayCount || 0,
        monthlyAverage: Math.round(average),
      });
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  const exportToExcel = () => {
    if (attendanceRecords.length === 0) {
      alert('No attendance records to export');
      return;
    }

    const headers = ['Date', 'Check-in Time', 'Check-out Time', 'Student Name', 'Roll Number', 'Class', 'Section'];

    const csvContent = [
      headers.join(','),
      ...attendanceRecords.map(record => [
        formatDate(record.attendance_date),
        formatTime(record.check_in_time),
        record.checked_out && record.check_out_time ? formatTime(record.check_out_time) : '-',
        record.profile.full_name,
        record.profile.roll_number,
        record.profile.class,
        record.profile.section,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `attendance_${selectedMonth}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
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

  if (activeTab === 'faces') {
    return <FaceRegistrationPage />;
  }

  if (loading && attendanceRecords.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
        <div className="text-green-600 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                PM SHRI B.C HIGH SCHOOL, RANPUR
              </h1>
              <p className="text-gray-600">Headmaster Dashboard</p>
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
            <p className="font-semibold text-gray-900">Welcome, {profile?.full_name}</p>
          </div>

          <div className="border-t mt-4 pt-4 flex gap-4">
            <button
              onClick={() => setActiveTab('attendance')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'attendance'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <FileSpreadsheet className="inline mr-2" size={18} />
              Attendance Records
            </button>
            <button
              onClick={() => setActiveTab('faces')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'faces'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Camera className="inline mr-2" size={18} />
              Manage Faces
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="text-blue-600" size={24} />
              <h3 className="font-semibold text-gray-700">Total Students</h3>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.totalStudents}</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="text-green-600" size={24} />
              <h3 className="font-semibold text-gray-700">Present Today</h3>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.todayPresent}</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <FileSpreadsheet className="text-orange-600" size={24} />
              <h3 className="font-semibold text-gray-700">Monthly Average</h3>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.monthlyAverage}%</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <h2 className="text-xl font-bold text-gray-900">Attendance Records</h2>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <label htmlFor="month" className="text-sm font-medium text-gray-700 whitespace-nowrap">
                  Select Month:
                </label>
                <input
                  id="month"
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={exportToExcel}
                disabled={attendanceRecords.length === 0}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={20} />
                Export to Excel
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-600">Loading attendance records...</div>
          ) : attendanceRecords.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Check-in</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Check-out</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Student Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Roll No.</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Class</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Section</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {attendanceRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {formatDate(record.attendance_date)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatTime(record.check_in_time)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {record.checked_out && record.check_out_time
                          ? formatTime(record.check_out_time)
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {record.profile.full_name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {record.profile.roll_number}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {record.profile.class}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {record.profile.section}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No attendance records found for the selected month
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
