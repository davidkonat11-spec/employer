import { useState, useEffect, useRef } from 'react';
import { Fingerprint, CheckCircle, Camera, Loader } from 'lucide-react';
import apiService from '../services/api';
import faceUtils, { FACE_MATCH_THRESHOLD } from '../utils/face';

const ClockIn = () => {
  const [statusMsg, setStatusMsg] = useState(null);
  const [recognitionState, setRecognitionState] = useState('idle');
  const [recognitionMessage, setRecognitionMessage] = useState('Aucune reconnaissance en cours.');
  const [faceBox, setFaceBox] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const recognitionIntervalRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [modelsReady, setModelsReady] = useState(false);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const transientErrorCountRef = useRef(0);
  const MAX_TRANSIENT_ERRORS = 3;
  const [clockIns, setClockIns] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [recognizedEmployee, setRecognizedEmployee] = useState(null);

  const formatClockInType = (type) => {
    if (type === 'in' || type === 'Entrée') return 'Entrée';
    if (type === 'out' || type === 'Sortie') return 'Sortie';
    return type || '';
  };

  const isClockInEntry = (type) => type === 'in' || type === 'Entrée';

  const fetchClockIns = async () => {
    try {
      const data = await apiService.getClockIns();
      setClockIns(data);
    } catch (err) {
      console.error('Error fetching clock-ins:', err);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await apiService.getEmployees();
      setEmployees(data);
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  useEffect(() => {
    fetchClockIns();
    fetchEmployees();
  }, []);

  const clearRecognitionLoop = () => {
    if (recognitionIntervalRef.current) {
      window.clearInterval(recognitionIntervalRef.current);
      recognitionIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const initializeModels = async () => {
      setIsLoadingModels(true);
      const loaded = await faceUtils.loadModels();
      setModelsReady(loaded);
      if (!loaded) {
        setRecognitionState('failed');
        setRecognitionMessage('Impossible de charger les modèles de reconnaissance faciale.');
      }
      setIsLoadingModels(false);
    };

    initializeModels();
  }, []);

  useEffect(() => {
    drawFaceBox(faceBox);
  }, [faceBox]);

  const startRecognitionLoop = () => {
    clearRecognitionLoop();
    recognitionIntervalRef.current = window.setInterval(async () => {
      if (!videoRef.current || !modelsReady) return;

      const result = await recognizeFaceFromVideo();
      if (result.status === 'recognized') {
        setRecognitionState('success');
        setRecognitionMessage(`Visage reconnu : ${result.employee.label}`);
        setRecognizedEmployee(result.employee);
        if (result.employee?.id) {
          setSelectedEmployeeId(result.employee.id.toString());
        }
      } else if (result.status === 'no-face') {
        setRecognitionState('searching');
        setRecognitionMessage('Aucun visage détecté. Positionnez-vous devant la caméra.');
        setRecognizedEmployee(null);
      } else if (result.status === 'retry') {
        setRecognitionState('searching');
        setRecognitionMessage('Réessai de la reconnaissance faciale...');
      } else if (result.status === 'failed') {
        setRecognitionState('failed');
        setRecognitionMessage('Erreur de reconnaissance faciale. Vérifiez la caméra.');
      }
    }, 1200);
  };

  const drawFaceBox = (box) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = video.videoWidth || video.clientWidth;
    canvas.height = video.videoHeight || video.clientHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (box) {
      ctx.strokeStyle = '#4CAF50';
      ctx.lineWidth = Math.max(2, Math.round(canvas.width / 180));
      ctx.strokeRect(box.x, box.y, box.width, box.height);
    }
  };

  const recognizeFaceFromVideo = async () => {
    try {
      if (!videoRef.current) return { status: 'no-face' };

      const detection = await faceUtils.detectFaceFromVideo(videoRef.current);
      if (!detection || !detection.descriptor) {
        setFaceBox(null);
        transientErrorCountRef.current = 0;
        return { status: 'no-face', box: null };
      }

      setFaceBox(detection.box);
      const descriptor = detection.descriptor;

      const dbRaw = localStorage.getItem('face_db') || '[]';
      let db;
      try {
        db = JSON.parse(dbRaw);
      } catch (e) {
        console.warn('Local face DB is corrupted, resetting.', e);
        localStorage.setItem('face_db', '[]');
        return { status: 'no-face', box: detection.box };
      }
      if (!Array.isArray(db) || db.length === 0) return { status: 'no-face', box: detection.box };

      const labeledDescriptors = db.map((d) => ({ label: d.label, descriptorArray: d.descriptor }));
      const bestMatch = faceUtils.findBestMatch(descriptor, labeledDescriptors, FACE_MATCH_THRESHOLD);
      if (bestMatch.label === 'unknown') {
        transientErrorCountRef.current = 0;
        return { status: 'no-face', box: detection.box };
      }

      transientErrorCountRef.current = 0;
      const employee = db.find((d) => d.label === bestMatch.label) || { label: bestMatch.label, id: null };
      return { status: 'recognized', employee, box: detection.box };
    } catch (err) {
      console.warn('Transient error during face recognition:', err);
      transientErrorCountRef.current = (transientErrorCountRef.current || 0) + 1;
      const status = transientErrorCountRef.current >= MAX_TRANSIENT_ERRORS ? 'failed' : 'retry';
      return { status, error: err, box: null };
    }
  };

  useEffect(() => {
    if (!stream) {
      clearRecognitionLoop();
      setRecognitionState('idle');
      setRecognitionMessage('Aucune reconnaissance en cours.');
      setRecognizedEmployee(null);
      return;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }

    setRecognitionState(modelsReady ? 'ready' : 'loading');
    setRecognitionMessage(isLoadingModels ? 'Chargement des modèles de reconnaissance faciale...' : 'Caméra active. Recherche de visage...');
    setRecognizedEmployee(null);
    setFaceBox(null);

    if (modelsReady) {
      startRecognitionLoop();
    }

    return () => {
      clearRecognitionLoop();
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream, modelsReady, isLoadingModels]);

  const startWebcam = async () => {
    try {
      if (stream) {
        stopWebcam();
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
    } catch (err) {
      console.error("Camera access denied:", err);
      alert("Accès caméra refusé.");
    }
  };

  const stopWebcam = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch (e) {
        console.warn('Failed to clear video srcObject', e);
      }
    }
  };

  const handlePointage = async (type) => {
    const employeeId = selectedEmployeeId || (recognizedEmployee?.id ? recognizedEmployee.id.toString() : '');
    if (!employeeId) {
      alert('Veuillez sélectionner un employé ou attendre la reconnaissance faciale.');
      return;
    }

    setIsVerifying(true);
    setRecognitionState('recognizing');
    setRecognitionMessage('Enregistrement du pointage...');

    try {
      await apiService.addClockIn(employeeId, type);
      setIsVerifying(false);
      
      const emp = employees.find(e => e.id === parseInt(employeeId));
      setStatusMsg(`Pointage (${type}) enregistré pour ${emp?.name || recognizedEmployee?.label} !`);
      setSelectedEmployeeId('');
      fetchClockIns();
      setTimeout(() => setStatusMsg(null), 4000);
    } catch(err) {
      setIsVerifying(false);
      setRecognitionState('failed');
      setRecognitionMessage('Erreur lors de l\'enregistrement du pointage.');
      console.error(err);
      alert('Erreur : ' + (err.message || 'Erreur inconnue'));
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-in-out' }}>
      <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto', marginBottom: '40px' }}>
        <p style={{ fontSize: '12px', fontWeight: '700', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>
          Terminal de Pointage
        </p>
        
      </div>

      <div style={{ background: '#FFF', borderRadius: '16px', padding: '40px', maxWidth: '600px', margin: '0 auto', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '30px', marginBottom: '30px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#555', marginBottom: '10px' }}>
              Sélectionnez un employé pour enregistrer votre pointage
            </label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #DDD', fontSize: '14px', fontFamily: 'inherit', marginBottom: '20px' }}
            >
              <option value="">-- Sélectionner un employé --</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>

            <button 
              onClick={startWebcam}
              style={{ width: '100%', padding: '16px', background: stream ? '#E8F5E9' : '#222', color: stream ? '#2E7D32' : '#FFF', borderRadius: '8px', fontWeight: '600', border: stream ? '1px solid #C8E6C9' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '20px' }}
            >
              <Camera size={20} />
              Activer la caméra (optionnel)
            </button>

            <p style={{ fontSize: '13px', color: '#666', marginBottom: '20px' }}>
              Sélectionnez votre nom et cliquez sur Entrée ou Sortie pour enregistrer votre pointage.
            </p>
          </div>

          <div>
            <div style={{
              background: '#0A0A0A', 
              borderRadius: '12px', 
              height: '100%',
              minHeight: '200px',
              display: 'flex', 
              flexDirection: 'column',
              alignItems: 'center', 
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {stream ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
                </>
              ) : (
                <div style={{ color: '#555', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Fingerprint size={40} style={{ marginBottom: '10px' }} />
                  <span style={{ fontSize: '12px', fontWeight: '600', textAlign: 'center', padding: '0 20px' }}>EN ATTENTE DE VÉRIFICATION</span>
                </div>
              )}
              
              <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', padding: '12px 16px', borderRadius: '12px', background: 'rgba(255,255,255,0.92)', color: '#111', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', fontWeight: '600' }}>
                <span>{recognitionMessage}</span>
                {recognitionState === 'success' && <span style={{ color: '#2E7D32' }}>✓</span>}
                {recognitionState === 'failed' && <span style={{ color: '#C62828' }}>✕</span>}
              </div>

              {isVerifying && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FFF' }}>
                  <Loader size={40} className="spinner" style={{ animation: 'spin 1s linear infinite', marginBottom: '10px', color: '#4CAF50' }} />
                  <span style={{ fontWeight: '600', fontSize: '14px', letterSpacing: '1px' }}>ENREGISTREMENT DU POINTAGE...</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', borderTop: '1px solid #F0F0F0', paddingTop: '30px' }}>
          <button
            onClick={() => handlePointage('in')}
            disabled={isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)}
            style={{ padding: '20px', background: (isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? '#F5F5F5' : '#E8F5E9', border: `1px solid ${(isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? '#E0E0E0' : '#C8E6C9'}`, borderRadius: '12px', color: (isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? '#9E9E9E' : '#2E7D32', fontWeight: '700', fontSize: '16px', cursor: (isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
          >
            <Fingerprint size={20} />
            Entrée
          </button>

          <button
            onClick={() => handlePointage('out')}
            disabled={isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)}
            style={{ padding: '20px', background: (isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? '#F5F5F5' : '#FFEBEE', border: `1px solid ${(isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? '#E0E0E0' : '#FFCDD2'}`, borderRadius: '12px', color: (isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? '#9E9E9E' : '#C62828', fontWeight: '700', fontSize: '16px', cursor: (isVerifying || (!selectedEmployeeId && !recognizedEmployee?.id)) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
          >
            <Fingerprint size={20} />
            Sortie
          </button>
        </div>

        {statusMsg && (
          <div style={{ marginTop: '30px', padding: '16px', background: '#E3F2FD', color: '#1565C0', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600' }}>
            <CheckCircle size={20} />
            {statusMsg}
          </div>
        )}
      </div>

      {/* Liste des Pointages Récents */}
      <div style={{ background: '#FFF', borderRadius: '16px', padding: '40px', maxWidth: '600px', margin: '40px auto 0', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#222', marginBottom: '20px', borderBottom: '1px solid #EAE8E1', paddingBottom: '10px' }}>
          Pointages Récents
        </h3>
        
        {clockIns.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {clockIns.map((record) => (
              <div key={record.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px', background: '#F9F8F6', borderRadius: '8px', border: '1px solid #EAE8E1', animation: 'fadeIn 0.3s ease' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <img 
                    src={`https://i.pravatar.cc/150?img=${record.img}`} 
                    alt={record.name} 
                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                  />
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', color: '#222', fontSize: '14px' }}>{record.name}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                      {new Date(record.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </p>
                  </div>
                </div>
                <div style={{ 
                  padding: '6px 12px', 
                  borderRadius: '20px', 
                  fontSize: '12px', 
                  fontWeight: '700',
                  background: record.type === 'in' ? '#E8F5E9' : '#FFEBEE',
                  color: record.type === 'in' ? '#2E7D32' : '#C62828'
                }}>
                  {formatClockInType(record.type)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ textAlign: 'center', color: '#888', fontSize: '14px', fontStyle: 'italic' }}>Aucun pointage récent enregistré.</p>
        )}
      </div>
    </div>
  );
};

export default ClockIn;
