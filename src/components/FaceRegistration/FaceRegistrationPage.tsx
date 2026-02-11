import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { loadModels, detectFace, getFaceDescriptor, convertDescriptorToArray } from '../../lib/faceRecognition';
import { Camera, Check, AlertCircle, Loader } from 'lucide-react';
import type { Profile } from '../../lib/database.types';

interface StudentInfo {
  id: string;
  full_name: string;
  roll_number: string;
  class: string;
  section: string;
}

export function FaceRegistrationPage() {
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [modelsLoading, setModelsLoading] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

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
    loadStudents();

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedStudent && videoRef.current && !modelsLoading) {
      startCamera();
    }

    return () => {
      stopCamera();
    };
  }, [selectedStudent, modelsLoading]);

  const loadStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, roll_number, class, section')
        .eq('role', 'student')
        .order('full_name');

      if (error) throw error;
      setStudents(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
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
      }
    } catch (err) {
      console.error('Error accessing camera for face registration:', err);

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
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }

    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
    }
    setFaceDetected(false);
  };

  const startFaceDetection = () => {
    detectionIntervalRef.current = setInterval(async () => {
      if (videoRef.current) {
        const detected = await detectFace(videoRef.current);
        setFaceDetected(detected);
      }
    }, 100);
  };

  const registerFace = async () => {
    if (!selectedStudent || !videoRef.current || !faceDetected) {
      setError('Please ensure a face is detected in the camera');
      return;
    }

    setRegistering(true);
    setError('');
    setMessage('');

    try {
      const descriptor = await getFaceDescriptor(videoRef.current);

      if (!descriptor) {
        throw new Error('Could not capture face. Please try again.');
      }

      const { error: deleteError } = await supabase
        .from('face_registrations')
        .delete()
        .eq('profile_id', selectedStudent.id);

      if (deleteError && deleteError.code !== 'PGRST116') {
        throw deleteError;
      }

      const { error: insertError } = await supabase
        .from('face_registrations')
        .insert({
          profile_id: selectedStudent.id,
          face_descriptor: convertDescriptorToArray(descriptor),
        });

      if (insertError) throw insertError;

      setMessage(`Face registered successfully for ${selectedStudent.full_name}`);
      setTimeout(() => {
        setSelectedStudent(null);
        setMessage('');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register face');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader className="animate-spin mx-auto mb-4 text-blue-600" size={40} />
          <p className="text-gray-700 font-medium">Loading students...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Face Registration</h1>
          <p className="text-gray-600 mb-8">Register student faces for attendance tracking</p>

          {!selectedStudent ? (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Select Student
              </label>
              <select
                value={selectedStudent?.id || ''}
                onChange={(e) => {
                  const student = students.find((s) => s.id === e.target.value);
                  setSelectedStudent(student || null);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose a student...</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name} ({student.roll_number}) - {student.class} {student.section}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-2">{selectedStudent.full_name}</h3>
                <p className="text-sm text-gray-600">
                  Roll: {selectedStudent.roll_number} | Class: {selectedStudent.class} {selectedStudent.section}
                </p>
              </div>

              {modelsLoading ? (
                <div className="text-center py-12">
                  <Loader className="animate-spin mx-auto mb-4 text-blue-600" size={40} />
                  <p className="text-gray-600">Loading face recognition models...</p>
                </div>
              ) : (
                <>
                  <div className="relative bg-black rounded-lg overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-80 object-cover"
                    />
                    {faceDetected && (
                      <div className="absolute inset-0 border-4 border-green-500 flex items-center justify-center">
                        <div className="bg-green-500 rounded-full p-2">
                          <Check className="text-white" size={32} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={registerFace}
                      disabled={!faceDetected || registering}
                      className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Camera size={20} />
                      {registering ? 'Registering Face...' : 'Register Face'}
                    </button>
                    <button
                      onClick={() => setSelectedStudent(null)}
                      className="flex-1 bg-gray-300 text-gray-900 py-3 rounded-lg font-medium hover:bg-gray-400 transition-colors"
                    >
                      Back
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {message && (
            <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-gap-2">
              <Check className="text-green-600 flex-shrink-0" size={20} />
              <p className="text-green-700 ml-2">{message}</p>
            </div>
          )}

          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4 flex gap-2">
              <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
              <p className="text-red-700">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
