import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Clock, User, LogOut, Calendar } from 'lucide-react';
import { removeToken } from '../utils/authUtils';

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    removeToken();
    navigate('/login');
  };

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        RH Manage
      </div>
      
      <div className="nav-links" style={{ flex: 1 }}>
        <NavLink to="/dashboard" className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={20} />
          Tableau de Bord
        </NavLink>
        <NavLink to="/employees" className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}>
          <Users size={20} />
          Employer
        </NavLink>
        <NavLink to="/schedules" className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}>
          <Calendar size={20} />
          Horaires
        </NavLink>
        <NavLink to="/clock-in" className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}>
          <Clock size={20} />
          Pointage
        </NavLink>
        <NavLink to="/profile" className={({isActive}) => `nav-link ${isActive ? 'active' : ''}`}>
          <User size={20} />
          Profil
        </NavLink>

      </div>

      <div className="nav-links" style={{ paddingBottom: '30px' }}>
        <button 
          onClick={handleLogout}
          className="nav-link"
          style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
        >
          <LogOut size={20} />
          Déconnexion
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
