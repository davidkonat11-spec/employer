import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiService from '../services/api';
import { setToken } from '../utils/authUtils';
import { validation } from '../utils/validation';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setServerError('');
    setErrors({});
    
    // Validation client
    const newErrors = validation.validateLogin(formData.email, formData.password);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const data = await apiService.login(formData.email, formData.password);
      
      // Stocker le JWT token au lieu de l'user object
      setToken(data.token);
      
      navigate('/dashboard');
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Connexion</h1>
        
        {serverError && (
          <div style={{ background: '#fee', color: '#c33', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '14px' }}>
            {serverError}
          </div>
        )}

        <form className="auth-form" onSubmit={handleLogin}>
          <div>
            <label>Adresse e-mail</label>
            <input 
              type="email" 
              name="email"
              className="input-field" 
              placeholder="Entrez votre email"
              value={formData.email}
              onChange={handleChange}
              required 
            />
            {errors.email && <span style={{ color: '#d32f2f', fontSize: '12px' }}>{errors.email}</span>}
          </div>
          
          <div>
            <label>Mot de passe</label>
            <input 
              type="password" 
              name="password"
              className="input-field" 
              placeholder="Entrez votre mot de passe"
              value={formData.password}
              onChange={handleChange}
              required 
            />
            {errors.password && <span style={{ color: '#d32f2f', fontSize: '12px' }}>{errors.password}</span>}
          </div>

          <button 
            type="submit" 
            className="btn-primary" 
            style={{ marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Connexion en cours...' : 'SE CONNECTER'}
          </button>
          
          <p>
            Vous n'avez pas de compte ? <Link to="/register">S'inscrire</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
