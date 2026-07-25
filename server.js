import express from 'express';
import sqlite3 from 'sqlite3';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('ERREUR: JWT_SECRET non défini dans .env');
  process.exit(1);
}

// Middleware
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const allowedOrigins = [corsOrigin, 'http://localhost:5173'];
app.use((req, res, next) => {
  const requestOrigin = req.headers.origin;
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});
app.use(express.json());

// Initialize SQLite database
const dbPath = join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeTables();
  }
});

function addColumnIfNotExists(table, column, definition) {
  db.all(`PRAGMA table_info(${table})`, (err, columns) => {
    if (err) {
      console.error(`Erreur PRAGMA table_info ${table}:`, err.message);
      return;
    }

    const exists = columns.some((col) => col.name === column);
    if (!exists) {
      db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`, (alterErr) => {
        if (alterErr) {
          console.error(`Erreur ajout colonne ${column} à ${table}:`, alterErr.message);
        } else {
          console.log(`Colonne ${column} ajoutée à la table ${table}`);
          db.run(`UPDATE ${table} SET ${column} = datetime('now') WHERE ${column} IS NULL`, (updateErr) => {
            if (updateErr) {
              console.error(`Erreur mise à jour de la colonne ${column} dans ${table}:`, updateErr.message);
            }
          });
        }
      });
    }
  });
}

function initializeTables() {
  db.serialize(() => {
    // Create the employees table
    db.run(`
      CREATE TABLE IF NOT EXISTS employees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL,
        phone TEXT,
        status TEXT DEFAULT 'Actif',
        img TEXT,
        photo TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // If the column is missing in an existing table, add it.
    addColumnIfNotExists('employees', 'created_at', 'DATETIME');

    // Create the clock_ins table
    db.run(`
      CREATE TABLE IF NOT EXISTS clock_ins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees (id)
      )
    `);

    // Create the admins table
    db.run(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  });
}

// Utility functions
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePassword = (password) => {
  return password && password.length >= 6;
};

// ===== AUTHENTICATION MIDDLEWARE =====

// Middleware pour vérifier le JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token absent' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.error('Token verification error:', err.message);
      return res.status(403).json({ error: 'Token invalide ou expiré' });
    }
    req.user = user;
    next();
  });
};

// Middleware pour vérifier si l'utilisateur est admin
const authorizeAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Accès refusé: admin requis' });
  }
};

// ===== ERROR HANDLING MIDDLEWARE =====
const errorHandler = (err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Erreur serveur' });
};

// POST register admin
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Validation
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Le nom doit avoir au moins 2 caractères' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Email invalide' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ error: 'Le mot de passe doit avoir au moins 6 caractères' });
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 10);

    const sql = 'INSERT INTO admins (name, email, phone, password) VALUES (?, ?, ?, ?)';
    db.run(sql, [name, email, phone || '', hashedPassword], function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'Cet email est déjà utilisé' });
        }
        return res.status(400).json({ error: err.message });
      }

      // Créer un JWT pour l'utilisateur nouvellement enregistré
      const token = jwt.sign(
        { id: this.lastID, name, email, role: 'admin' },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({ 
        id: this.lastID, 
        name, 
        email, 
        phone,
        token 
      });
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'enregistrement' });
  }
});

// POST login admin
app.post('/api/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!validateEmail(email) || !password) {
      return res.status(400).json({ error: 'Email ou mot de passe invalide' });
    }

    db.get('SELECT * FROM admins WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
      }

      const isPasswordValid = await bcryptjs.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
      }

      // Créer un JWT
      const token = jwt.sign(
        { id: user.id, name: user.name, email: user.email, role: 'admin' },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({ 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        phone: user.phone,
        token 
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Erreur lors de la connexion' });
  }
});

// GET all employees (protected)
app.get('/api/employees', authenticateToken, (req, res) => {
  try {
    const sql = 'SELECT * FROM employees ORDER BY created_at DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json(rows || []);
    });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération' });
  }
});

// GET single employee (protected)
app.get('/api/employees/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    db.get('SELECT * FROM employees WHERE id = ?', [id], (err, row) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      if (!row) {
        return res.status(404).json({ error: 'Employé non trouvé' });
      }
      res.json(row);
    });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET all clock ins with employee details (protected)
app.get('/api/clock-ins', authenticateToken, (req, res) => {
  try {
    const sql = `
      SELECT c.id, c.type, c.timestamp, e.name, e.email, e.img 
      FROM clock_ins c 
      JOIN employees e ON c.employee_id = e.id 
      ORDER BY c.timestamp DESC
    `;
    db.all(sql, [], (err, rows) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json(rows || []);
    });
  } catch (error) {
    console.error('Get clock-ins error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST a new clock in (protected)
app.post('/api/clock-ins', authenticateToken, (req, res) => {
  try {
    const { employee_id, type } = req.body;
    
    if (!employee_id || !type) {
      return res.status(400).json({ error: 'employee_id et type sont obligatoires' });
    }

    if (!['in', 'out'].includes(type)) {
      return res.status(400).json({ error: 'Type invalide: utilisez "in" ou "out"' });
    }

    const sql = 'INSERT INTO clock_ins (employee_id, type) VALUES (?, ?)';
    db.run(sql, [employee_id, type], function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: this.lastID, employee_id, type, timestamp: new Date().toISOString() });
    });
  } catch (error) {
    console.error('Clock-in error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST a new employee (protected + admin only)
app.post('/api/employees', authenticateToken, authorizeAdmin, (req, res) => {
  try {
    const { name, email, role, phone, photo } = req.body;
    
    // Validation
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Le nom doit avoir au moins 2 caractères' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Email invalide' });
    }

    if (!role || role.trim() === '') {
      return res.status(400).json({ error: 'Le rôle est obligatoire' });
    }

    // Generate a random avatar number
    const imgNum = Math.floor(Math.random() * 70) + 1;

    const sql = 'INSERT INTO employees (name, email, role, phone, status, img, photo) VALUES (?, ?, ?, ?, ?, ?, ?)';
    const params = [name, email, role, phone || '', 'Actif', imgNum.toString(), photo || null];
    
    db.run(sql, params, function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'Cet email est déjà utilisé' });
        }
        return res.status(400).json({ error: err.message });
      }
      
      res.json({
        id: this.lastID,
        name,
        email,
        role,
        phone: phone || '',
        status: 'Actif',
        img: imgNum.toString(),
        photo: photo || null
      });
    });
  } catch (error) {
    console.error('Add employee error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// PUT update employee (protected + admin only)
app.put('/api/employees/:id', authenticateToken, authorizeAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, phone, status } = req.body;

    if (name && name.trim().length < 2) {
      return res.status(400).json({ error: 'Le nom doit avoir au moins 2 caractères' });
    }

    if (email && !validateEmail(email)) {
      return res.status(400).json({ error: 'Email invalide' });
    }

    const sql = 'UPDATE employees SET name = ?, email = ?, role = ?, phone = ?, status = ? WHERE id = ?';
    db.run(sql, [name, email, role, phone || '', status, id], function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'Cet email est déjà utilisé' });
        }
        return res.status(400).json({ error: err.message });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Employé non trouvé' });
      }

      res.json({ id, name, email, role, phone, status });
    });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// DELETE employee (protected + admin only)
app.delete('/api/employees/:id', authenticateToken, authorizeAdmin, (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete related clock_ins first
    db.run('DELETE FROM clock_ins WHERE employee_id = ?', [id], (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }

      db.run('DELETE FROM employees WHERE id = ?', [id], function(err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Employé non trouvé' });
        }

        res.json({ message: 'Employé supprimé' });
      });
    });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint non trouvé' });
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
