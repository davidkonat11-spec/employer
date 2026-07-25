import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import apiService from '../services/api';

const Schedules = () => {
  const [clockIns, setClockIns] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await apiService.getClockIns();
        // Group pointages by employee and day
        const grouped = {};
        data.forEach(c => {
          const dateStr = new Date(c.timestamp).toLocaleDateString();
          const key = `${c.employee_id}-${dateStr}`;
          if (!grouped[key]) {
            grouped[key] = {
              id: key,
              name: c.name,
              email: c.email,
              img: c.img,
              date: dateStr,
              entree: null,
              sortie: null
            };
          }
          const timeStr = new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          if (c.type === 'Entrée') {
            grouped[key].entree = timeStr;
          } else if (c.type === 'Sortie') {
            // Keep the latest sortie
            if (!grouped[key].sortie || new Date(c.timestamp) > new Date(`1970/01/01 ${grouped[key].sortie}`)) {
              grouped[key].sortie = timeStr;
            }
          }
        });
        setClockIns(Object.values(grouped));
      } catch (err) {
        console.error("Error fetching clock-ins:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-in-out' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#222', margin: 0 }}>Employee Schedules</h1>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
          <input
            type="text"
            placeholder="Rechercher un employé..."
            style={{ padding: '12px 16px 12px 36px', borderRadius: '8px', border: '1px solid #EAE8E1', background: '#F4F3EF', outline: 'none', width: '250px' }}
          />
        </div>
      </div>

      <div style={{ background: '#FFF9F2', borderRadius: '16px', padding: '40px', marginBottom: '30px', border: '1px solid #F0EFEA' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '700', color: '#9D8570', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '16px' }}>
              Aperçu Hebdomadaire
            </p>
            <h2 style={{ fontSize: '36px', fontWeight: '700', color: '#3D2B1F', maxWidth: '500px', lineHeight: '1.2', marginBottom: '30px' }}>
              Optimisation des flux de travail et gestion du temps.
            </h2>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {[11, 5, 13].map((img, i) => (
                <img
                  key={img}
                  src={`https://i.pravatar.cc/150?img=${img}`}
                  style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid #FFF', marginLeft: i > 0 ? '-12px' : '0' }}
                  alt="avatar"
                />
              ))}
              <div style={{ background: '#E6D3C1', color: '#5C3A18', fontSize: '12px', fontWeight: '700', padding: '6px 10px', borderRadius: '20px', marginLeft: '-12px', zIndex: 10 }}>
                +12
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h2 style={{ fontSize: '48px', fontWeight: '700', color: '#3D2B1F', margin: '0 0 5px 0' }}>98%</h2>
            <p style={{ fontSize: '11px', fontWeight: '700', color: '#9D8570', letterSpacing: '1px', textTransform: 'uppercase', margin: 0 }}>
              Taux de ponctualité
            </p>
          </div>
        </div>
      </div>

      <div style={{ background: '#F8F6F2', borderRadius: '16px', padding: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#222', margin: '0 0 5px 0' }}>Tableau des Horaires</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>Planification détaillée du personnel pour la journée en cours.</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button style={{ background: '#EAE8E1', color: '#444', fontWeight: '600', padding: '10px 20px', borderRadius: '8px', fontSize: '14px' }}>
              Exporter
            </button>
            <button className="btn-primary" style={{ padding: '10px 20px', fontSize: '14px' }}>
              Nouvelle Entrée
            </button>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#888', letterSpacing: '0.5px', borderBottom: '1px solid #EAE8E1' }}>NOM COMPLET</th>
              <th style={{ textAlign: 'left', padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#888', letterSpacing: '0.5px', borderBottom: '1px solid #EAE8E1' }}>GMAIL</th>
              <th style={{ textAlign: 'left', padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#888', letterSpacing: '0.5px', borderBottom: '1px solid #EAE8E1' }}>DÉBUT (DATE & HEURE)</th>
              <th style={{ textAlign: 'left', padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#888', letterSpacing: '0.5px', borderBottom: '1px solid #EAE8E1' }}>FIN (HEURE)</th>
            </tr>
          </thead>
          <tbody>
            {clockIns.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #EAE8E1' }}>
                <td style={{ padding: '20px 12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#F0E5D1', color: '#8C6C42', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '14px' }}>
                    {item.name.substring(0, 2).toUpperCase()}
                  </div>
                  <span style={{ fontWeight: '600', color: '#222' }}>{item.name}</span>
                </td>
                <td style={{ padding: '20px 12px', color: '#666', fontSize: '14px' }}>{item.email}</td>
                <td style={{ padding: '20px 12px' }}>
                  <div style={{ fontWeight: '600', color: '#222', fontSize: '14px', marginBottom: '4px' }}>{item.date}</div>
                  <div style={{ fontSize: '12px', color: '#888' }}>{item.entree || '---'}</div>
                </td>
                <td style={{ padding: '20px 12px', fontWeight: '600', color: '#4A3419', fontSize: '14px' }}>
                  {item.sortie || '---'}
                </td>
              </tr>
            ))}
            {clockIns.length === 0 && (
              <tr>
                <td colSpan="4" style={{ padding: '40px', textAlign: 'center', color: '#888' }}>
                  Aucun pointage enregistré.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Schedules;
