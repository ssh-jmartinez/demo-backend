const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const client = require('prom-client'); // Librería de métricas

const app = express();
const port = 8080;

// --- CONFIGURACIÓN DE OBSERVABILIDAD ---
const register = new client.Registry();
client.collectDefaultMetrics({ register }); // Métricas de sistema (CPU, RAM, Event Loop)

// Métrica personalizada: Contador de registros de visitantes
const visitorsCounter = new client.Counter({
  name: 'api_visitors_total',
  help: 'Total de visitantes registrados en la base de datos',
});
register.registerMetric(visitorsCounter);
// ---------------------------------------

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: 5432,
});

// Endpoint de Métricas para Prometheus
app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.send(await register.metrics());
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
    
    visitorsCounter.inc(); // Incrementamos la métrica cada vez que hay un POST exitoso

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error al insertar:', err);
    res.status(500).json({ error: 'Error interno al guardar' });
  }
});

app.listen(port, () => {
  console.log(`Backend escuchando en http://localhost:${port}`);
  console.log(`Métricas disponibles en http://localhost:${port}/metrics`);
});