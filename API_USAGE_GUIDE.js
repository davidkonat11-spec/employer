/**
 * Guide d'utilisation du Service API
 * 
 * Le service API centralisé (src/services/api.js) gère toutes les communications
 * avec le backend. Cela évite la duplication et assure la cohérence.
 */

// ============================================
// EXEMPLE 1: Récupérer tous les employés
// ============================================
import apiService from '../services/api';

const fetchEmployees = async () => {
  try {
    const employees = await apiService.getEmployees();
    console.log(employees);
  } catch (error) {
    console.error('Erreur:', error.message);
  }
};

// ============================================
// EXEMPLE 2: Ajouter un employé
// ============================================
const addNewEmployee = async () => {
  try {
    const newEmployee = await apiService.addEmployee({
      name: 'Jean Dupont',
      email: 'jean@example.com',
      role: 'Responsable',
      phone: '+223 70 00 00 00',
      photo: null
    });
    console.log('Employé créé:', newEmployee);
  } catch (error) {
    // L'erreur est automatiquement loggée
    alert(error.message);
  }
};

// ============================================
// EXEMPLE 3: Utiliser avec React (Composant)
// ============================================
import { useState, useEffect } from 'react';

function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const data = await apiService.getEmployees();
        setEmployees(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    loadEmployees();
  }, []);

  if (loading) return <div>Chargement...</div>;
  if (error) return <div>Erreur: {error}</div>;
  
  return (
    <ul>
      {employees.map(emp => (
        <li key={emp.id}>{emp.name}</li>
      ))}
    </ul>
  );
}

// ============================================
// EXEMPLE 4: Validation avec le service
// ============================================
import { validation } from '../utils/validation';

const handleFormSubmit = (formData) => {
  // Valider les données
  const errors = validation.validateEmployee(formData);
  
  if (Object.keys(errors).length > 0) {
    // Afficher les erreurs
    console.log('Erreurs de validation:', errors);
    return;
  }
  
  // Données valides, envoyer au serveur
  apiService.addEmployee(formData);
};

// ============================================
// EXEMPLE 5: Gestion des erreurs
// ============================================
const handleLogin = async (email, password) => {
  try {
    const user = await apiService.login(email, password);
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  } catch (error) {
    // Messages d'erreur cohérents
    if (error.message.includes('incorrect')) {
      console.log('Email ou mot de passe incorrect');
    } else if (error.message.includes('déjà utilisé')) {
      console.log('Cet email est déjà enregistré');
    } else {
      console.log('Erreur serveur:', error.message);
    }
    throw error;
  }
};

// ============================================
// MÉTHODES DISPONIBLES
// ============================================
/*
Auth:
- apiService.login(email, password)
- apiService.register(name, email, phone, password)

Employees:
- apiService.getEmployees()
- apiService.addEmployee(data)
- apiService.updateEmployee(id, data)
- apiService.deleteEmployee(id)

Clock-ins:
- apiService.getClockIns()
- apiService.createClockIn(employee_id, type)
*/

// ============================================
// CODES D'ERREUR HTTP
// ============================================
/*
200 - OK: Succès
400 - Bad Request: Données invalides
401 - Unauthorized: Non autorisé
404 - Not Found: Ressource non trouvée
409 - Conflict: Conflit (ex: email déjà utilisé)
500 - Internal Server Error: Erreur serveur
*/

export { addNewEmployee, fetchEmployees, handleLogin };
