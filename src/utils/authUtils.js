// Utilitaires d'authentification

export const getToken = () => {
  return localStorage.getItem('token');
};

export const setToken = (token) => {
  localStorage.setItem('token', token);
};

export const removeToken = () => {
  localStorage.removeItem('token');
};

export const isAuthenticated = () => {
  return !!getToken();
};

export const getUserFromToken = () => {
  // Décode le token JWT pour extraire les infos utilisateur
  // Note: C'est juste pour le frontend, pas sécurisé pour les secrets
  const token = getToken();
  if (!token) return null;

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const decoded = JSON.parse(atob(parts[1]));
    return decoded;
  } catch (error) {
    console.error('Erreur décodage token:', error);
    return null;
  }
};
