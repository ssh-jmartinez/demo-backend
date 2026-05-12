const express = require('express');
const cors = require('cors'); // Recomendado instalar: npm install cors
const { Pool } = require('pg');
const app = express();
const port = 8080;

// Middlewares
app.use(cors()); // Permite que tu frontend se comunique con el backend
app.use(express.json());

// Configuración de conexión
const pool = new Pool({
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: 5432,
});

// Rutas
app.get('/api/visitors', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM visitors ORDER BY visited_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error conectando a la base de datos' });
  }
});

app.post('/api/visitors', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'El campo "name" es obligatorio' });

  try {
    const query = 'INSERT INTO visitors (name, visited_at) VALUES ($1, NOW()) RETURNING *';
    const result = await pool.query(query, [name]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error al insertar:', err);
    res.status(500).json({ error: 'Error interno al guardar' });
  }
});

// El servidor escucha siempre al FINAL
app.listen(port, () => {
  console.log(`Backend escuchando en http://localhost:${port}`);
});