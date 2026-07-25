import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Camera, Save, ArrowLeft, ScanLine } from 'lucide-react';
import apiService from '../services/api';
import faceUtils from '../utils/face';

const Employees = () => {
  const navigate = useNavigate();
  const [isAdding, setIsAdding] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [formData, setFormData] = useState({ name: '', role: '', email: '', phone: '', photo: '' });
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [hasScanned, setHasScanned] = useState(false);
  const [capturedDescriptor, setCapturedDescriptor] = useState(null);
  const [hasScannedCard, setHasScannedCard] = useState(false);
  const [isScanningCard, setIsScanningCard] = useState(false);

  const startWebcam = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      }, 100);
    } catch (err) {
      console.error("Camera access denied:", err);
      alert("Accès caméra refusé. Vous devez autoriser la caméra pour l'enrôlement biométrique.");
    }
  };

  const cleanupVideo = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch (err) {
        console.warn('Failed to clear video srcObject during cleanup', err);
      }
    }
  };

  const captureScan = () => {
    if (!stream) return;
    (async () => {
      try {
        await faceUtils.loadModels();
        const descriptor = await faceUtils.getDescriptorFromVideo(videoRef.current);
        if (!descriptor) {
          alert('Aucun visage détecté. Réessayez.');
          return;
        }
        const arr = faceUtils.descriptorToArray(descriptor);
        setCapturedDescriptor(arr);
        setHasScanned(true);
      } catch (err) {
        console.error('Erreur capture biométrique:', err);
        alert('Erreur lors de la capture biométrique.');
      } finally {
        cleanupVideo();
      }
    })();
  };

  const resetForm = () => {
    setFormData({ name: '', role: '', email: '', phone: '', photo: '' });
    setHasScanned(false);
    setHasScannedCard(false);
    setIsScanningCard(false);
    cleanupVideo();
  };

  const simulateScanCard = () => {
    setIsScanningCard(true);
    setTimeout(() => {
      setIsScanningCard(false);
      setHasScannedCard(true);
    }, 1500);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await apiService.getEmployees();
        setEmployees(data);
      } catch (err) {
        console.error("Error fetching employees:", err);
      }
    };
    fetchData();
  }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.email) {
      alert("Veuillez remplir les informations de l'employé.");
      return;
    }
    if (!hasScanned && !hasScannedCard) {
      alert("L'enrôlement biométrique (caméra) ou par carte (scanner) est OBLIGATOIRE avant d'enregistrer.");
      return;
    }
    try {
      const newEmp = await apiService.addEmployee(formData);
      setEmployees([...employees, newEmp]);
      setIsAdding(false);
      // If we captured a face descriptor, save it locally (prototype storage)
      if (capturedDescriptor) {
        try {
          const dbRaw = localStorage.getItem('face_db') || '[]';
          const db = JSON.parse(dbRaw);
          db.push({ id: newEmp.id, label: newEmp.name, descriptor: capturedDescriptor });
          localStorage.setItem('face_db', JSON.stringify(db));
        } catch (err) {
          console.error('Erreur en sauvegardant descriptor localement:', err);
        }
      }
      resetForm();
    } catch(err) {
      console.error(err);
      alert("Erreur : " + (err.message || "Erreur inconnue"));
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  if (isAdding) {
    return (
      <div style={{ animation: 'fadeIn 0.3s ease-in-out' }}>
        <button 
          onClick={() => { setIsAdding(false); resetForm(); }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', color: 'var(--text-muted)', marginBottom: '24px', fontWeight: '500' }}
        >
          <ArrowLeft size={20} />
          Retour à la liste
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.5fr', gap: '20px' }}>
          {/* Left Panel: Biometric Enrollment */}
          <div style={{ background: '#F4F3EF', borderRadius: '16px', padding: '30px', border: '1px solid #EAE8E1' }}>
            <p style={{ fontSize: '11px', fontWeight: '700', color: 'var(--primary-color)', letterSpacing: '1px', marginBottom: '8px', textTransform: 'uppercase' }}>
              Security Protocol
            </p>
            <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '30px', color: '#222' }}>
              Biometric Enrollment
            </h2>

            <div style={{ 
              background: '#0A0A0A', 
              borderRadius: '16px', 
              height: '240px', 
              display: 'flex', 
              flexDirection: 'column',
              alignItems: 'center', 
              justifyContent: 'center',
              position: 'relative',
              marginBottom: '24px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
              overflow: 'hidden'
            }}>
              {stream ? (
                <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : hasScanned ? (
                <div style={{ color: '#4CAF50', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(76, 175, 80, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                    <ScanLine size={30} />
                  </div>
                  <span style={{ fontWeight: '600' }}>Biométrie Enregistrée</span>
                </div>
              ) : (
                <div style={{
                  width: '100px',
                  height: '140px',
                  border: '1px dashed #333',
                  borderRadius: '50% 50% 40% 40%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  opacity: 0.5
                }}>
                  <div style={{ display: 'flex', gap: '15px', marginTop: '-20px' }}>
                    <div style={{ width: '12px', height: '2px', background: '#444', borderRadius: '2px', transform: 'rotate(-10deg)' }} />
                    <div style={{ width: '12px', height: '2px', background: '#444', borderRadius: '2px', transform: 'rotate(10deg)' }} />
                  </div>
                  <div style={{ width: '15px', height: '6px', borderBottom: '2px solid #444', borderRadius: '50%', marginTop: '20px' }} />
                </div>
              )}
              
              {!hasScanned && (
                <div style={{
                  position: 'absolute',
                  bottom: '15px',
                  background: 'rgba(20,20,20,0.8)',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid #333'
                }}>
                  <div style={{ width: '6px', height: '6px', background: stream ? '#4CAF50' : '#D97706', borderRadius: '50%' }} />
                  <span style={{ color: '#FFF', fontSize: '10px', fontWeight: '600', letterSpacing: '0.5px' }}>
                    {stream ? 'SCANNING...' : 'READY TO SCAN'}
                  </span>
                </div>
              )}
            </div>

            {!hasScanned ? (
              <button 
                onClick={stream ? captureScan : startWebcam}
                style={{ 
                  width: '100%', 
                  background: stream ? '#4CAF50' : '#222', 
                  color: 'white', 
                  padding: '16px', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '10px',
                  fontWeight: '600',
                  marginBottom: '16px',
                  transition: 'background 0.2s',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Camera size={20} />
                {stream ? 'Capturer et Valider' : 'Démarrer Caméra'}
              </button>
            ) : (
              <div style={{ 
                width: '100%', padding: '16px', background: 'rgba(76, 175, 80, 0.1)', color: '#4CAF50',
                borderRadius: '8px', textAlign: 'center', fontWeight: '600', marginBottom: '16px', border: '1px solid #4CAF50'
              }}>
                Biométrie validée
              </div>
            )}

            <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: '1.5', padding: '0 10px' }}>
              Alignment required. Ensure the face is centered.
            </p>
          </div>

          {/* Middle Panel: Scanner Method */}
          <div style={{ background: '#F4F3EF', borderRadius: '16px', padding: '30px', border: '1px solid #EAE8E1' }}>
            <p style={{ fontSize: '11px', fontWeight: '700', color: 'var(--primary-color)', letterSpacing: '1px', marginBottom: '8px', textTransform: 'uppercase' }}>
              Alternative Protocol
            </p>
            <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '30px', color: '#222' }}>
              ID Card Scanner
            </h2>

            <div style={{ 
              background: '#0A0A0A', 
              borderRadius: '16px', 
              height: '240px', 
              display: 'flex', 
              flexDirection: 'column',
              alignItems: 'center', 
              justifyContent: 'center',
              position: 'relative',
              marginBottom: '24px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
            }}>
              {/* Fake ID Card scan outline */}
              {hasScannedCard ? (
                <div style={{ color: '#4CAF50', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(76, 175, 80, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                    <ScanLine size={30} />
                  </div>
                  <span style={{ fontWeight: '600' }}>Carte Enregistrée</span>
                </div>
              ) : (
                <div style={{
                  width: '140px',
                  height: '90px',
                  border: '2px dashed #444',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0.5,
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <ScanLine size={40} color="#444" />
                  {isScanningCard && (
                    <div style={{
                      position: 'absolute',
                      top: 0, left: 0, right: 0,
                      height: '2px',
                      background: '#4CAF50',
                      boxShadow: '0 0 10px #4CAF50',
                      animation: 'scanLine 1.5s infinite linear'
                    }} />
                  )}
                </div>
              )}
              
              {!hasScannedCard && (
                <div style={{
                  position: 'absolute',
                  bottom: '15px',
                  background: 'rgba(20,20,20,0.8)',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid #333'
                }}>
                  <div style={{ width: '6px', height: '6px', background: isScanningCard ? '#4CAF50' : '#D97706', borderRadius: '50%' }} />
                  <span style={{ color: '#FFF', fontSize: '10px', fontWeight: '600', letterSpacing: '0.5px' }}>
                    {isScanningCard ? 'SCANNING...' : 'AWAITING CARD'}
                  </span>
                </div>
              )}
            </div>

            {!hasScannedCard ? (
              <button 
                onClick={simulateScanCard}
                disabled={isScanningCard}
                style={{ 
                  width: '100%', 
                  background: isScanningCard ? '#333' : '#222', 
                  color: 'white', 
                  padding: '16px', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '10px',
                  fontWeight: '600',
                  marginBottom: '16px',
                  transition: 'background 0.2s',
                  border: 'none',
                  cursor: isScanningCard ? 'not-allowed' : 'pointer'
                }} 
                onMouseOver={e => { if (!isScanningCard) e.currentTarget.style.background = '#000'; }} 
                onMouseOut={e => { if (!isScanningCard) e.currentTarget.style.background = '#222'; }}
              >
                <ScanLine size={20} />
                {isScanningCard ? 'Scanning...' : 'Scan Card'}
              </button>
            ) : (
              <div style={{ 
                width: '100%', padding: '16px', background: 'rgba(76, 175, 80, 0.1)', color: '#4CAF50',
                borderRadius: '8px', textAlign: 'center', fontWeight: '600', marginBottom: '16px', border: '1px solid #4CAF50'
              }}>
                Carte validée
              </div>
            )}

            <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: '1.5', padding: '0 10px' }}>
              Place the ID badge or document under the scanner.
            </p>
          </div>

          {/* Right Panel: Employee Details */}
          <div style={{ background: '#FFFFFF', borderRadius: '16px', padding: '40px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <p style={{ fontSize: '11px', fontWeight: '700', color: 'var(--primary-color)', letterSpacing: '1px', marginBottom: '8px', textTransform: 'uppercase' }}>
              Onboarding Module
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '30px', color: '#222' }}>
              Employee Details
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '40px' }}>
              <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '10px' }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#F0EFEA', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px solid #EAE8E1' }}>
                  {formData.photo ? (
                    <img src={formData.photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Camera size={30} color="#999" />
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '8px', color: '#555', letterSpacing: '0.5px' }}>PHOTO DE PROFIL</label>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ fontSize: '14px', color: '#555' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '8px', color: '#555', letterSpacing: '0.5px' }}>NOM COMPLET</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} style={{ width: '100%', padding: '14px', background: '#F0EFEA', border: 'none', borderRadius: '8px', outline: 'none', fontSize: '15px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '8px', color: '#555', letterSpacing: '0.5px' }}>POSTE</label>
                <input type="text" name="role" value={formData.role} onChange={handleChange} style={{ width: '100%', padding: '14px', background: '#F0EFEA', border: 'none', borderRadius: '8px', outline: 'none', fontSize: '15px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '8px', color: '#555', letterSpacing: '0.5px' }}>GMAIL</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} style={{ width: '100%', padding: '14px', background: '#F0EFEA', border: 'none', borderRadius: '8px', outline: 'none', fontSize: '15px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '8px', color: '#555', letterSpacing: '0.5px' }}>NUMÉRO</label>
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} style={{ width: '100%', padding: '14px', background: '#F0EFEA', border: 'none', borderRadius: '8px', outline: 'none', fontSize: '15px' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '20px', borderTop: '1px solid #F0F0F0', paddingTop: '20px' }}>
              <button onClick={resetForm} style={{ background: 'none', color: '#555', fontWeight: '600', fontSize: '14px', cursor: 'pointer', border: 'none' }}>
                Effacer les<br/>modifications
              </button>
              <button onClick={handleSave} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 28px', fontSize: '15px' }}>
                Enregistrer
                <Save size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.02)', animation: 'fadeIn 0.3s ease-in-out' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
        <input 
          type="text" 
          placeholder="Rechercher un employé..." 
          className="input-field" 
          style={{ maxWidth: '300px' }} 
        />
        <button className="btn-primary" onClick={() => setIsAdding(true)}>
          + Ajouter Employé
        </button>
      </div>
      
      <table className="data-table">
        <thead>
          <tr>
            <th>Profil</th>
            <th>Nom Complet</th>
            <th>Email</th>
            <th>Rôle</th>
            <th>Statut</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {employees.map(emp => (
            <tr 
              key={emp.id} 
              onClick={() => navigate(`/profile/${emp.id}`)} 
              style={{ cursor: 'pointer', transition: 'background 0.2s' }}
              onMouseOver={e => e.currentTarget.style.backgroundColor = '#f9f9f9'}
              onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <td>
                <img 
                  src={emp.photo || `https://i.pravatar.cc/150?img=${emp.img || 1}`} 
                  style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} 
                  alt={emp.name}
                />
              </td>
              <td style={{ fontWeight: 500 }}>{emp.name}</td>
              <td style={{ color: 'var(--text-muted)' }}>{emp.email}</td>
              <td>{emp.role}</td>
              <td>
                <span className={`status-badge ${emp.status === 'Actif' ? 'status-active' : 'status-inactive'}`}>
                  {emp.status}
                </span>
              </td>
              <td>
                <button style={{ background: 'none', color: 'var(--text-muted)' }}>
                  <MoreVertical size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Employees;
