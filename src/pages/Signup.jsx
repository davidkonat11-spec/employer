import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, ArrowRight } from 'lucide-react';
import apiService from '../services/api';
import { setToken } from '../utils/authUtils';
import { validation } from '../utils/validation';

const Signup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setServerError('');
    setErrors({});
    
    // Validation client
    const newErrors = validation.validateSignup(
      formData.name,
      formData.email,
      formData.password,
      formData.phone
    );
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const data = await apiService.register(
        formData.name,
        formData.email,
        formData.phone,
        formData.password
      );

      // Stocker le JWT token retourné
      setToken(data.token);

      navigate('/dashboard');
    } catch(error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const ErrorMessage = ({ field }) => {
    if (!errors[field]) return null;
    return <span style={{ color: '#d32f2f', fontSize: '12px', marginTop: '4px', display: 'block' }}>{errors[field]}</span>;
  };

  return (
    <div style={{ minHeight: '100vh', background: '#FCFAF7', display: 'flex', flexDirection: 'column', animation: 'fadeIn 0.3s ease-in-out' }}>
      {/* Header */}
      <div style={{ background: '#FFF', padding: '20px 40px', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
        <button onClick={() => navigate('/login')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#5C3A18', display: 'flex', alignItems: 'center' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#5C3A18' }}>Inscription</h1>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
        <div style={{ width: '100%', maxWidth: '500px' }}>
          
          <div style={{ background: '#F4F3EF', borderRadius: '12px', padding: '40px', textAlign: 'center', marginBottom: '40px' }}>
            <h2 style={{ margin: 0, fontSize: '36px', fontWeight: '800', color: '#4A3419', letterSpacing: '-0.5px' }}>Inscription</h2>
          </div>

          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {serverError && (
              <div style={{ background: '#fee', color: '#c33', padding: '12px', borderRadius: '4px', fontSize: '14px' }}>
                {serverError}
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#6A4F32', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
                NOM ET PRENOM
              </label>
              <input 
                type="text" 
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Votre nom complet" 
                style={{ width: '100%', padding: '16px', background: '#EAE8E1', border: 'none', borderRadius: '4px', fontSize: '15px', outline: 'none', color: '#333' }}
              />
              <ErrorMessage field="name" />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#6A4F32', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
                ADRESSE EMAIL
              </label>
              <input 
                type="email" 
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="nom@exemple.com" 
                style={{ width: '100%', padding: '16px', background: '#EAE8E1', border: 'none', borderRadius: '4px', fontSize: '15px', outline: 'none', color: '#333' }}
              />
              <ErrorMessage field="email" />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#6A4F32', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
                NUMERO TELEPHONIQUE (optionnel)
              </label>
              <input 
                type="tel" 
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+223 00 00 00 00" 
                style={{ width: '100%', padding: '16px', background: '#EAE8E1', border: 'none', borderRadius: '4px', fontSize: '15px', outline: 'none', color: '#333' }}
              />
              <ErrorMessage field="phone" />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#6A4F32', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
                MOT DE PASSE
              </label>
              <div style={{ position: 'relative' }}>
                <input 
                  type={showPassword ? "text" : "password"} 
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••" 
                  style={{ width: '100%', padding: '16px', paddingRight: '50px', background: '#EAE8E1', border: 'none', borderRadius: '4px', fontSize: '15px', outline: 'none', color: '#333' }}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#8C6C42', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <ErrorMessage field="password" />
              <small style={{ color: '#888', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                Minimum 6 caractères
              </small>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              style={{ width: '100%', padding: '18px', background: loading ? '#bbb' : '#5C3A18', color: '#FFF', border: 'none', borderRadius: '4px', fontSize: '15px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '10px', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Inscription en cours...' : <>Soumettre <ArrowRight size={18} /></>}
            </button>
            
            <p style={{ textAlign: 'center', fontSize: '13px', color: '#666', marginTop: '20px' }}>
              Vous avez déjà un compte ? <Link to="/login" style={{ color: '#5C3A18', fontWeight: '700', textDecoration: 'none' }}>se connecter</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signup;
