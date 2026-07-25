import { useState, useEffect } from 'react';
import { Users, Clock, CalendarX, Building } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import apiService from '../services/api';

const Dashboard = () => {
  const [employeesCount, setEmployeesCount] = useState(0);
  const [chartData, setChartData] = useState([]);
  const [recentEmployees, setRecentEmployees] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await apiService.getEmployees();
        setEmployeesCount(data.length);
        
        // Group by role
        const roleCounts = data.reduce((acc, emp) => {
          acc[emp.role] = (acc[emp.role] || 0) + 1;
          return acc;
        }, {});
        
        const newChartData = Object.keys(roleCounts).map(role => ({
          name: role,
          employes: roleCounts[role]
        }));
        
        setChartData(newChartData.length > 0 ? newChartData : [{ name: 'Aucun', employes: 0 }]);
        
        // Get up to 3 recent employees for the list
        setRecentEmployees(data.slice(-3).reverse());
      } catch (err) {
        console.error("Error fetching employees:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Users size={24} /></div>
          <div className="stat-info">
            <h3>{employeesCount}</h3>
            <p>Total Employés</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Clock size={24} /></div>
          <div className="stat-info">
            <h3>8H</h3>
            <p>Heures Moy. / Jour</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><CalendarX size={24} /></div>
          <div className="stat-info">
            <h3 style={{ color: 'var(--danger)' }}>72H</h3>
            <p>Heures d'Absence</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Building size={24} /></div>
          <div className="stat-info">
            <h3>30</h3>
            <p>Jours Ouvrables</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="chart-section">
          <h3 className="section-title">Statistiques des employés (Par Poste)</h3>
          <div style={{ width: '100%', minWidth: 0, height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <Bar dataKey="employes" fill="var(--primary-color)" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="list-section">
          <h3 className="section-title">Absences Récentes (Membres)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {recentEmployees.length > 0 ? (
              recentEmployees.map((emp) => (
                <div key={emp.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                  <img 
                    src={`https://i.pravatar.cc/150?img=${emp.img || (emp.id % 70)}`} 
                    style={{ width: 40, height: 40, borderRadius: '50%' }} 
                    alt={emp.name}
                  />
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 600, fontSize: '14px' }}>{emp.name}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>{emp.role}</p>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--danger)' }}>
                    -2 Jours
                  </div>
                </div>
              ))
            ) : (
              <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Aucune donnée disponible</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
