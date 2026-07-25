import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';

const Layout = () => {
  const location = useLocation();
  
  // Define titles based on routes
  const getTitle = () => {
    switch (location.pathname) {
      case '/dashboard': return 'Tableau de Bord';
      case '/employees': return 'Liste des Employés';
      case '/clock-in': return 'Mode de Pointage';
      case '/profile': return 'Identifiant de l\'Employé';
      default: return 'Tableau de Bord';
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <header className="page-header">
          <h2 className="page-title">{getTitle()}</h2>

        </header>
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
