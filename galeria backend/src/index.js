import 'dotenv/config';
import express from 'express';
import cors from 'cors';

// Rutas principales
import usuarioRoutes from './routes/usuarioRoutes.js';
import especialidadRoutes from './routes/especialidadRoutes.js';
import obraRoutes from './routes/obraRoutes.js';
import exposicionRoutes from './routes/exposicionRoutes.js';

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
].join(','))
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use(express.json());

// Montar rutas principales
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/especialidades', especialidadRoutes);
app.use('/api/obras', obraRoutes);
app.use('/api/exposiciones', exposicionRoutes);
app.use((error, _req, res, _next) => {
  if (error?.name === 'MulterError' || /El archivo debe ser una imagen, audio o video\.|La portada debe ser una imagen\./.test(error?.message || '')) {
    return res.status(400).json({ mensaje: error.message });
  }
  console.error('Error no controlado en la solicitud:', error);
  return res.status(500).json({ mensaje: 'Error interno del servidor.' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor activo en http://127.0.0.1:${PORT}`);
});