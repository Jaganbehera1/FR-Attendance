import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { loadModels, getFaceDescriptor, detectFace, compareFaceDescriptors, convertArrayToDescriptor, FACE_MATCH_THRESHOLD } from '../../lib/faceRecognition';
import { CheckCircle, AlertCircle, Loader, Clock } from 'lucide-react';
import type { FaceRegistration, Profile } from '../../lib/database.types';

interface MatchedStudent {
  id: string;
  full_name: string;
  roll_number: string;
  class: string;
  section: string;
}

interface AttendanceResult {
  student: MatchedStudent;
  type: 'check_in' | 'check_out';
  time: string;
}

export function FaceAttendancePage() {
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [error, setError] = useState('');
  const [lastAttendance, setLastAttendance] = useState<AttendanceResult | null>(null);
  const [faceRegistrations, setFaceRegistrations] = useState<Map<string, FaceRegistration & { profile: Profile }>>(new Map());
  const [modelsLoading, setModelsLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, checkedIn: 0, checkedOut: 0 });

  const videoRef = useRef<HTMLVideoElement>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastProcessedRef = useRef<number>(0);

  useEffect(() => {
    const initializeModels = async () => {
      try {
        await loadModels();
        setModelsLoading(false);
      } catch (err) {
        setError('Failed to load face recognition models. Please refresh the page.');
        setModelsLoading(false);
      }
    };

    initializeModels();
    loadFaceRegistrations();
    startCamera();
    loadStats();

    return () => {
      stopCamera();
      if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
      if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
    };
  }, []);

  const loadFaceRegistrations = async () => {
    try {
      const { data, error } = await supabase
        .from('face_registrations')
        .select(`
          *,
          profiles:profile_id (
            id,
            full_name,
            roll_number,
            class,
            section
          )
        `);

      if (error) throw error;

      const registrationMap = new Map();
      (data || []).forEach((reg: any) => {
        registrationMap.set(reg.profile_id, {
          ...reg,
          profile: reg.profiles,
        });
      });

      setFaceRegistrations(registrationMap);
      setLoading(false);
    } catch (err) {
      console.error('Error loading face registrations:', err);
      setError('Failed to load registered faces');
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: allAttendance, error: allError } = await supabase
        .from('attendance')
        .select('count', { count: 'exact' })
        .eq('attendance_date', today);

      const { data: checkedOut, error: outError } = await supabase
        .from('attendance')
        .select('count', { count: 'exact' })
        .eq('attendance_date', today)
        .eq('checked_out', true);

      if (!allError && !outError) {
        setStats({
          total: allAttendance?.length || 0,
          checkedIn: (allAttendance?.length || 0) - (checkedOut?.length || 0),
          checkedOut: checkedOut?.length || 0,
        });
      }
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Camera is not supported in this browser. Please use a modern browser like Chrome or Edge.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setError('');
        startFaceDetection();
        startFaceScanning();
      }
    } catch (err) {
      console.error('Error accessing camera for attendance:', err);

      const message =
        err instanceof DOMException
          ? err.name === 'NotAllowedError' || err.name === 'SecurityError'
            ? 'Camera access was blocked by the browser. Please allow camera access in the address bar and reload.'
            : err.name === 'NotFoundError'
            ? 'No camera device was found. Please connect a camera and try again.'
            : err.name === 'NotReadableError'
            ? 'The camera is in use by another application. Close other apps using the camera and try again.'
            : 'Unable to access camera. Please check browser and system permissions.'
          : 'Unable to access camera. Please check browser and system permissions.';

      setError(message);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
    }
  };

  const startFaceDetection = () => {
    detectionIntervalRef.current = setInterval(async () => {
      if (videoRef.current) {
        const detected = await detectFace(videoRef.current);
        setFaceDetected(detected);
      }
    }, 100);
  };

  const startFaceScanning = () => {
    scanIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || faceRegistrations.size === 0 || scanning) return;

      const now = Date.now();
      if (now - lastProcessedRef.current < 1000) return;

      try {
        const descriptor = await getFaceDescriptor(videoRef.current);
        if (!descriptor) return;

        let bestMatch: { student: MatchedStudent; distance: number } | null = null;

        for (const [, registration] of faceRegistrations) {
          const storedDescriptor = convertArrayToDescriptor(
            registration.face_descriptor as number[]
          );
          const distance = compareFaceDescriptors(descriptor, storedDescriptor);

          if (distance < FACE_MATCH_THRESHOLD) {
            if (!bestMatch || distance < bestMatch.distance) {
              bestMatch = {
                student: registration.profile,
                distance,
              };
            }
          }
        }

        if (bestMatch) {
          lastProcessedRef.current = now;
          setScanning(true);
          await performAttendance(bestMatch.student);
          setScanning(false);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      } catch (err) {
        console.error('Error scanning face:', err);
      }
    }, 500);
  };

  const performAttendance = async (student: MatchedStudent) => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: existing, error: fetchError } = await supabase
        .from('attendance')
        .select('*')
        .eq('profile_id', student.id)
        .eq('attendance_date', today)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existing) {
        if (!existing.checked_out) {
          const { error: updateError } = await supabase
            .from('attendance')
            .update({
              check_out_time: new Date().toISOString(),
              checked_out: true,
            })
            .eq('id', existing.id);

          if (updateError) throw updateError;

          setLastAttendance({
            student,
            type: 'check_out',
            time: new Date().toLocaleTimeString(),
          });
        } else {
          setError(`${student.full_name} already checked out for today`);
        }
      } else {
        const { error: insertError } = await supabase
          .from('attendance')
          .insert({
            profile_id: student.id,
            attendance_date: today,
            check_in_time: new Date().toISOString(),
          });

        if (insertError) throw insertError;

        setLastAttendance({
          student,
          type: 'check_in',
          time: new Date().toLocaleTimeString(),
        });
      }

      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record attendance');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader className="animate-spin mx-auto mb-4 text-green-600" size={40} />
          <p className="text-gray-700 font-medium">Loading face recognition system...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Face Attendance</h1>
          <p className="text-gray-600">Stand in front of the camera for automatic check-in/out</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="text-blue-600" size={24} />
              <h3 className="font-semibold text-gray-700">Total Present</h3>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="text-green-600" size={24} />
              <h3 className="font-semibold text-gray-700">Checked In</h3>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.checkedIn}</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="text-orange-600" size={24} />
              <h3 className="font-semibold text-gray-700">Checked Out</h3>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.checkedOut}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {modelsLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <Loader className="animate-spin mx-auto mb-4 text-green-600" size={40} />
                <p className="text-gray-600">Initializing face recognition...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 p-6">
              <div className="relative bg-black rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-96 object-cover"
                />
                {faceDetected && (
                  <div className="absolute inset-0 border-4 border-green-500 flex items-end justify-center pb-4">
                    <div className="bg-green-500 text-white px-4 py-2 rounded-full text-sm font-semibold">
                      Face Detected - Processing...
                    </div>
                  </div>
                )}
                {scanning && (
                  <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
                    <Loader className="animate-spin text-white" size={48} />
                  </div>
                )}
              </div>

              {lastAttendance && (
                <div className={`rounded-lg p-4 ${lastAttendance.type === 'check_in' ? 'bg-green-50 border border-green-200' : 'bg-orange-50 border border-orange-200'}`}>
                  <div className="flex gap-3">
                    <CheckCircle className={lastAttendance.type === 'check_in' ? 'text-green-600' : 'text-orange-600'} size={24} />
                    <div>
                      <p className={`font-semibold ${lastAttendance.type === 'check_in' ? 'text-green-900' : 'text-orange-900'}`}>
                        {lastAttendance.type === 'check_in' ? 'Checked In' : 'Checked Out'}
                      </p>
                      <p className={lastAttendance.type === 'check_in' ? 'text-green-700' : 'text-orange-700'}>
                        {lastAttendance.student.full_name} - {lastAttendance.time}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
                  <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
                  <p className="text-red-700">{error}</p>
                </div>
              )}

              <p className="text-center text-gray-600 text-sm">
                {faceRegistrations.size === 0
                  ? 'No registered faces. Please register students first.'
                  : `Ready to scan. ${faceRegistrations.size} student(s) registered.`}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
