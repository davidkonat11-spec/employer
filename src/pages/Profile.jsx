import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Mail, Phone, MapPin, Briefcase } from 'lucide-react';
import apiService from '../services/api';

const Profile = () => {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await apiService.getEmployees();
        if (id) {
          const emp = data.find(e => e.id === parseInt(id));
          setEmployee(emp || data[0]); // fallback to first if not found
        } else {
          setEmployee(data[0]); // fallback if no ID in URL
        }
      } catch (err) {
        console.error("Error fetching employee:", err);
      }
    };
    fetchData();
  }, [id]);

  if (!employee) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Chargement du profil...</div>;
  }

  return (
    <div>
      <div className="profile-header">
        <img 
          src={employee.photo || `https://i.pravatar.cc/150?img=${employee.img || (employee.id % 70)}`} 
          alt={employee.name} 
          className="profile-avatar"
        />
        <div className="profile-info">
          <h1>{employee.name}</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Briefcase size={16} /> {employee.role}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px' }}>
        <div style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}>
          <h3 className="section-title">Informations de contact</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <Mail size={18} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Email</p>
                <p style={{ fontSize: '14px', fontWeight: 500, margin: 0 }}>{employee.email}</p>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <Phone size={18} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Téléphone</p>
                <p style={{ fontSize: '14px', fontWeight: 500, margin: 0 }}>{employee.phone || 'Non renseigné'}</p>
              </div>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <MapPin size={18} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Adresse</p>
                <p style={{ fontSize: '14px', fontWeight: 500, margin: 0 }}>123 Avenue de Paris, 75001 Paris</p>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div className="stat-card" style={{ flex: 1 }}>
              <div className="stat-info">
                <h3>30</h3>
                <p>Jours Travaillés</p>
              </div>
            </div>
            <div className="stat-card" style={{ flex: 1 }}>
              <div className="stat-info">
                <h3>15</h3>
                <p>Heures Supp.</p>
              </div>
            </div>
            <div className="stat-card" style={{ flex: 1 }}>
              <div className="stat-info">
                <h3>2</h3>
                <p>Jours d'Absence</p>
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.02)', flex: 1 }}>
            <h3 className="section-title">Historique Récent</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[
                { date: '12 Mai 2026', time: '08:45', type: 'Entrée' },
                { date: '11 Mai 2026', time: '18:15', type: 'Sortie' },
                { date: '11 Mai 2026', time: '08:50', type: 'Entrée' },
              ].map((log, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: 500, fontSize: '14px' }}>{log.date}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>{log.time}</p>
                  </div>
                  <span className={`status-badge ${log.type === 'Entrée' ? 'status-active' : 'status-inactive'}`}>
                    Pointage - {log.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
