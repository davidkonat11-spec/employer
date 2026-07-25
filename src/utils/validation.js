// Utilitaires de validation

export const validation = {
  isEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  isPassword: (password) => {
    // Minimum 6 caractères
    return password && password.length >= 6;
  },

  isName: (name) => {
    return name && name.trim().length >= 2;
  },

  isPhone: (phone) => {
    if (!phone) return true; // Optionnel
    const phoneRegex = /^[\d\s\-\+\(\)]{7,}$/;
    return phoneRegex.test(phone);
  },

  validateEmployee: (data) => {
    const errors = {};

    if (!validation.isName(data.name)) {
      errors.name = 'Le nom doit avoir au moins 2 caractères';
    }

    if (!validation.isEmail(data.email)) {
      errors.email = 'Veuillez entrer un email valide';
    }

    if (data.phone && !validation.isPhone(data.phone)) {
      errors.phone = 'Téléphone invalide';
    }

    if (!data.role || data.role.trim() === '') {
      errors.role = 'Le rôle est obligatoire';
    }

    return errors;
  },

  validateLogin: (email, password) => {
    const errors = {};

    if (!validation.isEmail(email)) {
      errors.email = 'Email invalide';
    }

    if (!password) {
      errors.password = 'Le mot de passe est obligatoire';
    }

    return errors;
  },

  validateSignup: (name, email, password, phone) => {
    const errors = {};

    if (!validation.isName(name)) {
      errors.name = 'Le nom doit avoir au moins 2 caractères';
    }

    if (!validation.isEmail(email)) {
      errors.email = 'Email invalide';
    }

    if (!validation.isPassword(password)) {
      errors.password = 'Le mot de passe doit avoir au moins 6 caractères';
    }

    if (phone && !validation.isPhone(phone)) {
      errors.phone = 'Téléphone invalide';
    }

    return errors;
  },
};
