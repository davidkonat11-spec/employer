// Service API centralisé pour tous les appels backend
import { getToken, removeToken } from '../utils/authUtils';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

class APIService {
  async request(endpoint, options = {}) {
    try {
      const url = `${API_BASE_URL}${endpoint}`;

      // Ajouter le token JWT à chaque requête
      const token = getToken();
      const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        ...options,
        headers,
      });

      // Gérer les réponses non-ok
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
          removeToken();
          window.location.href = '/login';
          throw new Error('Authentification requise');
        }

        throw new Error(errorData.error || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // ===== AUTH =====
  async login(email, password) {
    return this.request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(name, email, phone, password) {
    return this.request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    });
  }

  // ===== EMPLOYEES =====
  async getEmployees() {
    return this.request('/api/employees');
  }

  async getEmployee(id) {
    return this.request(`/api/employees/${id}`);
  }

  async addEmployee(data) {
    return this.request('/api/employees', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEmployee(id, data) {
    return this.request(`/api/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteEmployee(id) {
    return this.request(`/api/employees/${id}`, {
      method: 'DELETE',
    });
  }

  // ===== CLOCK-INS =====
  async getClockIns() {
    return this.request('/api/clock-ins');
  }

  async addClockIn(employee_id, type) {
    return this.request('/api/clock-ins', {
      method: 'POST',
      body: JSON.stringify({ employee_id, type }),
    });
  }
}

export default new APIService();
