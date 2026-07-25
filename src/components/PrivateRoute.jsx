import { Navigate } from 'react-router-dom';
import { isAuthenticated } from '../utils/authUtils';

const PrivateRoute = ({ children }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default PrivateRoute;
