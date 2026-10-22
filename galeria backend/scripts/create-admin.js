import 'dotenv/config';
import bcrypt from 'bcrypt';
import models from '../src/models/index.js';

const { Usuario, Rol, sequelize } = models;

const crearAdministradorInicial = async () => {
  const nombres = String(process.env.ADMIN_NOMBRES || '').trim();
  const apellidos = String(process.env.ADMIN_APELLIDOS || '').trim();
  const correo_electronico = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');

  if (!nombres || !apellidos || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo_electronico)) {
    throw new Error('Define ADMIN_NOMBRES, ADMIN_APELLIDOS y un ADMIN_EMAIL válido en el entorno.');
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres.');
  }

  const roles = await Rol.findAll({ attributes: ['id_rol', 'nombre_rol'] });
  const rolAdministrador = roles.find((rol) => rol.nombre_rol.toLocaleLowerCase('es').includes('admin'));
  if (!rolAdministrador) {
    throw new Error('No existe un rol de administrador. Ejecuta primero las migraciones y seeders de roles.');
  }
  if (await Usuario.findOne({ where: { correo_electronico } })) {
    throw new Error('Ya existe una cuenta con ese correo electrónico.');
  }

  await Usuario.create({
    nombres,
    apellidos,
    correo_electronico,
    contraseña: await bcrypt.hash(password, 10),
    id_rol: rolAdministrador.id_rol,
    id_especialidad: null,
    estado: 'Activo',
    codigo_verificacion: null,
    codigo_expiracion: null
  });
  console.log(`Administrador inicial creado: ${correo_electronico}`);
};

try {
  await crearAdministradorInicial();
} catch (error) {
  console.error(`No se pudo crear el administrador inicial: ${error.message}`);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
