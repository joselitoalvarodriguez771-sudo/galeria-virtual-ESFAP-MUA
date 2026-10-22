import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import db from './models/index.js';

// Rutas principales
import usuarioRoutes from './routes/usuarioRoutes.js';
import especialidadRoutes from './routes/especialidadRoutes.js';
import obraRoutes from './routes/obraRoutes.js';
import exposicionRoutes from './routes/exposicionRoutes.js';

const app = express();

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ],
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

const iniciarServidor = async () => {
  try {
    await db.sequelize.sync();

    const queryInterface = db.sequelize.getQueryInterface();
    const columnasUsuario = await queryInterface.describeTable('usuarios');
    if (!columnasUsuario.permisos) {
      await queryInterface.addColumn('usuarios', 'permisos', {
        type: db.Sequelize.JSON,
        allowNull: true,
        defaultValue: null
      });
      console.log('Columna de permisos agregada a la tabla de usuarios.');
    }
    const columnasObra = await queryInterface.describeTable('obras');
    const columnasMultimedia = {
      media_url: { type: db.Sequelize.STRING(255), allowNull: true },
      media_tipo: {
        type: db.Sequelize.ENUM('imagen', 'audio', 'video'),
        allowNull: false,
        defaultValue: 'imagen'
      },
      detalles_especialidad: { type: db.Sequelize.JSON, allowNull: true }
    };
    for (const [columna, definicion] of Object.entries(columnasMultimedia)) {
      if (!columnasObra[columna]) {
        await queryInterface.addColumn('obras', columna, definicion);
        console.log(`Columna ${columna} agregada a la tabla de obras.`);
      }
    }

    console.log('Base de datos MySQL sincronizada correctamente.');
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor activo en http://127.0.0.1:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo preparar la base de datos e iniciar el servidor:', error);
    process.exitCode = 1;
  }
};

iniciarServidor();