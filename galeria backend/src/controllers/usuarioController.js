import bcrypt from 'bcrypt';
import { randomInt, randomBytes } from 'node:crypto';
import models from '../models/index.js';
import { crearToken, esAdministradorGeneral } from '../middlewares/autenticacion.js';
import {
  enviarCodigoVerificacion as enviarCorreoVerificacion,
  enviarCodigoRecuperacion as enviarCorreoRecuperacion
} from '../config/mailer.js';

const { Usuario, Rol, Especialidad } = models;
const codigoValidado = 'VERIFICADO';
const permisosDisponibles = [
  'usuarios.consultar',
  'usuarios.activar',
  'usuarios.crear_ayudantes',
  'obras.consultar',
  'obras.subir',
  'obras.editar',
  'obras.eliminar',
  'obras.publicar',
  'exposiciones.administrar'
];
const normalizarCorreo = (correo) => String(correo || '').trim().toLowerCase();
const tienePermiso = (usuario, permiso) => (
  usuario?.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin') ||
  (Array.isArray(usuario?.permisos) && usuario.permisos.includes(permiso))
);
const vistaUsuario = (usuario) => {
  const salida = usuario.toJSON();
  delete salida.contraseña;
  delete salida.codigo_verificacion;
  delete salida.codigo_expiracion;
  return salida;
};

export const obtenerRolesRegistro = async (_req, res) => {
  try {
    const roles = await Rol.findAll({ attributes: ['id_rol', 'nombre_rol'], order: [['id_rol', 'ASC']] });
    return res.json(roles.filter((rol) => /estudiante|alumno|docente|profesor/i.test(rol.nombre_rol)));
  } catch (error) {
    console.error('Error al consultar roles:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar los roles.' });
  }
};

export const registrarUsuario = async (req, res) => {
  let nuevoUsuario;
  try {
    const { nombres, apellidos, telefono, id_rol, id_especialidad } = req.body;
    const correo_electronico = normalizarCorreo(req.body.correo_electronico);
    const rol = await Rol.findByPk(Number(id_rol));
    if (!nombres?.trim() || !apellidos?.trim() || !correo_electronico || !rol) {
      return res.status(400).json({ mensaje: 'Completa los datos personales y selecciona un rol válido.' });
    }
    if (rol.nombre_rol.toLocaleLowerCase('es').includes('admin')) {
      return res.status(403).json({ mensaje: 'Las cuentas de administrador solo pueden crearse desde el panel de administración.' });
    }
    if (!/estudiante|alumno|docente|profesor/i.test(rol.nombre_rol)) {
      return res.status(403).json({ mensaje: 'El registro público está disponible únicamente para alumnos y profesores.' });
    }
    const requiereEspecialidad = /estudiante|alumno|docente|profesor/i.test(rol.nombre_rol);
    if (requiereEspecialidad && !id_especialidad) {
      return res.status(400).json({ mensaje: 'Selecciona tu especialidad.' });
    }
    if (id_especialidad && !await Especialidad.findByPk(Number(id_especialidad))) {
      return res.status(400).json({ mensaje: 'La especialidad seleccionada no existe.' });
    }
    if (await Usuario.findOne({ where: { correo_electronico } })) {
      return res.status(409).json({ mensaje: 'El correo electrónico ya está registrado.' });
    }

    const codigo = String(randomInt(100000, 1000000));
    nuevoUsuario = await Usuario.create({
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      telefono: String(telefono || '').trim() || null,
      correo_electronico,
      contraseña: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
      id_rol: rol.id_rol,
      id_especialidad: id_especialidad ? Number(id_especialidad) : null,
      estado: 'Inactivo',
      codigo_verificacion: codigo,
      codigo_expiracion: new Date(Date.now() + 15 * 60 * 1000)
    });
    await enviarCorreoVerificacion(correo_electronico, codigo);
    return res.status(201).json({ mensaje: 'Te enviamos un código de verificación a tu correo.' });
  } catch (error) {
    if (nuevoUsuario) await nuevoUsuario.destroy().catch((cleanupError) => {
      console.error('No se pudo retirar el registro pendiente tras fallar el correo:', cleanupError);
    });
    console.error('Error al registrar usuario:', error);
    return res.status(500).json({ mensaje: 'No se pudo iniciar el registro. Verifica la configuración del correo e inténtalo nuevamente.' });
  }
};

export const verificarCodigo = async (req, res) => {
  try {
    const correo = normalizarCorreo(req.body.correo_electronico);
    const codigo = String(req.body.codigo || '').trim();
    const usuario = await Usuario.findOne({ where: { correo_electronico: correo } });
    if (!usuario || usuario.codigo_verificacion !== codigo ||
        !usuario.codigo_expiracion || new Date(usuario.codigo_expiracion) < new Date()) {
      return res.status(400).json({ mensaje: 'El código es incorrecto o ha expirado. Solicita uno nuevo.' });
    }
    usuario.codigo_verificacion = codigoValidado;
    usuario.codigo_expiracion = null;
    await usuario.save();
    return res.json({ mensaje: 'Correo verificado. Ahora crea tu contraseña.' });
  } catch (error) {
    console.error('Error al verificar el correo:', error);
    return res.status(500).json({ mensaje: 'No se pudo verificar el código.' });
  }
};

export const completarRegistro = async (req, res) => {
  try {
    const correo = normalizarCorreo(req.body.correo_electronico);
    const password = String(req.body.password || '');
    if (password.length < 8) {
      return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 8 caracteres.' });
    }
    const usuario = await Usuario.findOne({ where: { correo_electronico: correo } });
    if (!usuario || usuario.codigo_verificacion !== codigoValidado || usuario.estado !== 'Inactivo') {
      return res.status(400).json({ mensaje: 'Primero verifica tu correo con el código enviado.' });
    }
    usuario.contraseña = await bcrypt.hash(password, 10);
    usuario.codigo_verificacion = null;
    usuario.codigo_expiracion = null;
    await usuario.save();
    return res.status(201).json({ mensaje: 'Registro completado. Tu cuenta está pendiente de activación por un administrador.' });
  } catch (error) {
    console.error('Error al completar el registro:', error);
    return res.status(500).json({ mensaje: 'No se pudo completar el registro.' });
  }
};

export const reenviarCodigoVerificacion = async (req, res) => {
  try {
    const correo = normalizarCorreo(req.body.correo_electronico);
    const usuario = await Usuario.findOne({ where: { correo_electronico: correo, estado: 'Inactivo' } });
    if (!usuario || !usuario.codigo_verificacion || usuario.codigo_verificacion === codigoValidado) {
      return res.status(404).json({ mensaje: 'No hay un registro pendiente de verificar para ese correo.' });
    }
    usuario.codigo_verificacion = String(randomInt(100000, 1000000));
    usuario.codigo_expiracion = new Date(Date.now() + 15 * 60 * 1000);
    await usuario.save();
    await enviarCorreoVerificacion(correo, usuario.codigo_verificacion);
    return res.json({ mensaje: 'Enviamos un nuevo código de verificación.' });
  } catch (error) {
    console.error('Error al reenviar el código:', error);
    return res.status(500).json({ mensaje: 'No se pudo reenviar el código.' });
  }
};

export const enviarCodigoRecuperacion = async (req, res) => {
  try {
    const correo = normalizarCorreo(req.body.correo_electronico);
    const usuario = await Usuario.findOne({ where: { correo_electronico: correo, estado: 'Activo' } });
    if (!usuario) return res.status(404).json({ mensaje: 'No se encontró una cuenta activa con ese correo.' });
    usuario.codigo_verificacion = String(randomInt(100000, 1000000));
    usuario.codigo_expiracion = new Date(Date.now() + 15 * 60 * 1000);
    await usuario.save();
    await enviarCorreoRecuperacion(correo, usuario.codigo_verificacion);
    return res.json({ mensaje: 'Enviamos un código de recuperación a tu correo.' });
  } catch (error) {
    console.error('Error al enviar el código de recuperación:', error);
    return res.status(500).json({ mensaje: 'No se pudo enviar el código de recuperación.' });
  }
};

export const verificarCodigoRecuperacion = async (req, res) => {
  try {
    const usuario = await Usuario.findOne({ where: { correo_electronico: normalizarCorreo(req.body.correo_electronico) } });
    if (!usuario || usuario.codigo_verificacion !== String(req.body.codigo || '').trim() ||
        !usuario.codigo_expiracion || new Date(usuario.codigo_expiracion) < new Date()) {
      return res.status(400).json({ mensaje: 'El código es incorrecto o ha expirado.' });
    }
    return res.json({ mensaje: 'Código verificado.' });
  } catch (error) {
    console.error('Error al verificar el código de recuperación:', error);
    return res.status(500).json({ mensaje: 'No se pudo verificar el código.' });
  }
};

export const actualizarContrasenaRecuperacion = async (req, res) => {
  try {
    const usuario = await Usuario.findOne({ where: { correo_electronico: normalizarCorreo(req.body.correo_electronico) } });
    const codigo = String(req.body.codigo || '').trim();
    const password = String(req.body.password || req.body.nuevaContrasena || req.body.nuevaContraseña || '');
    if (!usuario || usuario.codigo_verificacion !== codigo || !usuario.codigo_expiracion ||
        new Date(usuario.codigo_expiracion) < new Date() || password.length < 8) {
      return res.status(400).json({ mensaje: 'Código inválido o contraseña no válida (mínimo 8 caracteres).' });
    }
    usuario.contraseña = await bcrypt.hash(password, 10);
    usuario.codigo_verificacion = null;
    usuario.codigo_expiracion = null;
    await usuario.save();
    return res.json({ mensaje: 'Contraseña actualizada.' });
  } catch (error) {
    console.error('Error al actualizar la contraseña:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar la contraseña.' });
  }
};

export const loginUsuario = async (req, res) => {
  try {
    const correo_electronico = normalizarCorreo(req.body.correo_electronico);
    const password = String(req.body.password || req.body.contrasena || req.body.contraseña || '');
    const usuario = await Usuario.findOne({
      where: { correo_electronico },
      include: [
        { model: Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] },
        { model: Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }
      ]
    });
    if (!usuario || !await bcrypt.compare(password, usuario.contraseña)) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
    }
    if (usuario.estado !== 'Activo') {
      return res.status(403).json({ mensaje: 'Tu cuenta está pendiente de activación por un administrador.' });
    }
    return res.json({ mensaje: 'Inicio de sesión exitoso.', token: crearToken(usuario.id_usuario), usuario: vistaUsuario(usuario) });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return res.status(500).json({ mensaje: 'No se pudo iniciar sesión.' });
  }
};

export const obtenerUsuarios = async (_req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: { exclude: ['contraseña', 'codigo_verificacion', 'codigo_expiracion'] },
      include: [
        { model: Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] },
        { model: Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    return res.json(usuarios);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    return res.status(500).json({ mensaje: 'No se pudieron obtener los usuarios.' });
  }
};

export const obtenerUsuariosInactivos = async (_req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      where: { estado: 'Inactivo', codigo_verificacion: null },
      attributes: { exclude: ['contraseña', 'codigo_verificacion', 'codigo_expiracion'] },
      include: [
        { model: Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] },
        { model: Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    return res.json(usuarios);
  } catch (error) {
    console.error('Error al obtener usuarios pendientes:', error);
    return res.status(500).json({ mensaje: 'No se pudieron obtener las cuentas pendientes.' });
  }
};

export const crearAdministrador = async (req, res) => {
  try {
    const nombres = String(req.body.nombres || '').trim();
    const apellidos = String(req.body.apellidos || '').trim();
    const correo_electronico = normalizarCorreo(req.body.correo_electronico);
    const password = String(req.body.password || '');

    if (!nombres || !apellidos || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo_electronico)) {
      return res.status(400).json({ mensaje: 'Ingresa nombres, apellidos y un correo electrónico válido.' });
    }
    if (password.length < 12) {
      return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 12 caracteres.' });
    }

    const rolAdministrador = (await Rol.findAll({ attributes: ['id_rol', 'nombre_rol'] }))
      .find((rol) => rol.nombre_rol.toLocaleLowerCase('es').includes('admin'));
    if (!rolAdministrador) {
      return res.status(500).json({ mensaje: 'No existe un rol de administrador en la base de datos.' });
    }
    if (await Usuario.findOne({ where: { correo_electronico } })) {
      return res.status(409).json({ mensaje: 'El correo electrónico ya está registrado.' });
    }

    const administrador = await Usuario.create({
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
    return res.status(201).json({
      mensaje: 'Cuenta de administrador creada y activada.',
      usuario: {
        id_usuario: administrador.id_usuario,
        nombres: administrador.nombres,
        apellidos: administrador.apellidos,
        correo_electronico: administrador.correo_electronico,
        estado: administrador.estado,
        rol: rolAdministrador
      }
    });
  } catch (error) {
    console.error('Error al crear administrador:', error);
    return res.status(500).json({ mensaje: 'No se pudo crear la cuenta de administrador.' });
  }
};

export const actualizarPerfil = async (req, res) => {
  try {
    const nombres = String(req.body.nombres || '').trim();
    const apellidos = String(req.body.apellidos || '').trim();
    const correo_electronico = normalizarCorreo(req.body.correo_electronico);
    const telefono = String(req.body.telefono || '').trim();
    const contrasenaActual = String(req.body.contrasena_actual || '');
    const nuevaContrasena = String(req.body.nueva_contrasena || '');

    if (!nombres || !apellidos || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo_electronico)) {
      return res.status(400).json({ mensaje: 'Ingresa nombres, apellidos y un correo electrónico válido.' });
    }
    if (nombres.length > 100 || apellidos.length > 100 || correo_electronico.length > 150) {
      return res.status(400).json({ mensaje: 'Revisa la longitud de los nombres, apellidos o correo electrónico.' });
    }
    if (telefono.length > 20) {
      return res.status(400).json({ mensaje: 'Revisa la longitud del teléfono.' });
    }
    if (nuevaContrasena && nuevaContrasena.length < 12) {
      return res.status(400).json({ mensaje: 'La nueva contraseña debe tener al menos 12 caracteres.' });
    }
    if (!contrasenaActual) {
      return res.status(400).json({ mensaje: 'Confirma los cambios con tu contraseña actual.' });
    }

    const usuario = await Usuario.findByPk(req.usuario.id_usuario, {
      include: [
        { model: Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] },
        { model: Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }
      ]
    });
    if (!usuario) {
      return res.status(404).json({ mensaje: 'No se encontró tu cuenta.' });
    }
    if (!await bcrypt.compare(contrasenaActual, usuario.contraseña)) {
      return res.status(401).json({ mensaje: 'La contraseña actual es incorrecta.' });
    }

    const correoEnUso = await Usuario.findOne({ where: { correo_electronico } });
    if (correoEnUso && Number(correoEnUso.id_usuario) !== Number(usuario.id_usuario)) {
      return res.status(409).json({ mensaje: 'El correo electrónico ya está registrado.' });
    }

    usuario.nombres = nombres;
    usuario.apellidos = apellidos;
    usuario.correo_electronico = correo_electronico;
    usuario.telefono = telefono || null;
    if (nuevaContrasena) {
      usuario.contraseña = await bcrypt.hash(nuevaContrasena, 10);
    }
    await usuario.save();

    return res.json({
      mensaje: 'Tu perfil se actualizó correctamente.',
      usuario: vistaUsuario(usuario)
    });
  } catch (error) {
    console.error('Error al actualizar el perfil del usuario:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ mensaje: 'El correo electrónico ya está registrado.' });
    }
    return res.status(500).json({ mensaje: 'No se pudo actualizar el perfil.' });
  }
};

export const crearAyudante = async (req, res) => {
  try {
    const nombres = String(req.body.nombres || '').trim();
    const apellidos = String(req.body.apellidos || '').trim();
    const correo_electronico = normalizarCorreo(req.body.correo_electronico);
    const password = String(req.body.password || '');
    const permisos = req.body.permisos;

    if (!nombres || !apellidos || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo_electronico)) {
      return res.status(400).json({ mensaje: 'Ingresa nombres, apellidos y un correo electrónico válido.' });
    }
    if (password.length < 12) {
      return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 12 caracteres.' });
    }
    if (!Array.isArray(permisos) || permisos.some((permiso) => !permisosDisponibles.includes(permiso))) {
      return res.status(400).json({ mensaje: 'Selecciona permisos válidos para el ayudante.' });
    }
    if (!esAdministradorGeneral(req.usuario) &&
        permisos.some((permiso) => !tienePermiso(req.usuario, permiso))) {
      return res.status(403).json({ mensaje: 'No puedes otorgar permisos que no tienes.' });
    }

    const rolAdministrador = (await Rol.findAll({ attributes: ['id_rol', 'nombre_rol'] }))
      .find((rol) => rol.nombre_rol.toLocaleLowerCase('es').includes('admin'));
    if (!rolAdministrador) {
      return res.status(500).json({ mensaje: 'No existe un rol de administrador en la base de datos.' });
    }
    if (await Usuario.findOne({ where: { correo_electronico } })) {
      return res.status(409).json({ mensaje: 'El correo electrónico ya está registrado.' });
    }

    const ayudante = await Usuario.create({
      nombres,
      apellidos,
      correo_electronico,
      contraseña: await bcrypt.hash(password, 10),
      id_rol: rolAdministrador.id_rol,
      id_especialidad: null,
      estado: 'Activo',
      permisos: [...new Set(permisos)],
      codigo_verificacion: null,
      codigo_expiracion: null
    });
    return res.status(201).json({
      mensaje: 'Cuenta de ayudante creada y activada.',
      usuario: {
        id_usuario: ayudante.id_usuario,
        nombres: ayudante.nombres,
        apellidos: ayudante.apellidos,
        correo_electronico: ayudante.correo_electronico,
        estado: ayudante.estado,
        permisos: ayudante.permisos,
        rol: rolAdministrador
      }
    });
  } catch (error) {
    console.error('Error al crear ayudante:', error);
    return res.status(500).json({ mensaje: 'No se pudo crear la cuenta de ayudante.' });
  }
};

export const cambiarEstadoUsuario = async (req, res) => {
  try {
    const { estado } = req.body;
    if (!['Activo', 'Inactivo'].includes(estado)) {
      return res.status(400).json({ mensaje: 'El estado debe ser Activo o Inactivo.' });
    }
    const usuario = await Usuario.findByPk(req.params.id, {
      include: [{ model: Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] }]
    });
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    if (!esAdministradorGeneral(req.usuario) && esAdministradorGeneral(usuario)) {
      return res.status(403).json({ mensaje: 'Solo un administrador general puede cambiar el estado de otro administrador general.' });
    }
    if (estado === 'Activo' && usuario.codigo_verificacion !== null) {
      return res.status(409).json({ mensaje: 'La cuenta solo puede activarse después de verificar el correo y completar el registro.' });
    }
    if (usuario.id_usuario === req.usuario.id_usuario) {
      return res.status(400).json({ mensaje: 'No puedes cambiar el estado de tu propia cuenta.' });
    }
    if (estado === 'Inactivo' && usuario.estado === 'Activo' && esAdministradorGeneral(usuario) &&
        usuario.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin')) {
      const rolesAdministrador = (await Rol.findAll({ attributes: ['id_rol', 'nombre_rol'] }))
        .filter((rol) => rol.nombre_rol.toLocaleLowerCase('es').includes('admin'))
        .map((rol) => rol.id_rol);
      const administradoresActivos = await Usuario.count({
        where: { estado: 'Activo', id_rol: rolesAdministrador, permisos: null }
      });
      if (administradoresActivos <= 1) {
        return res.status(409).json({ mensaje: 'No se puede desactivar al último administrador general activo.' });
      }
    }
    usuario.estado = estado;
    await usuario.save();
    return res.json({ mensaje: `Cuenta ${estado === 'Activo' ? 'activada' : 'desactivada'}.` });
  } catch (error) {
    console.error('Error al actualizar el estado de la cuenta:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar el estado de la cuenta.' });
  }
};

export const eliminarUsuarioInactivo = async (req, res) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id, {
      include: [{ model: Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] }]
    });
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
    if (usuario.estado !== 'Inactivo') {
      return res.status(409).json({ mensaje: 'Solo se pueden eliminar usuarios que aún no han sido activados.' });
    }
    if (usuario.id_usuario === req.usuario.id_usuario ||
        usuario.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin')) {
      return res.status(403).json({ mensaje: 'No se puede eliminar esta cuenta desde esta opción.' });
    }
    await usuario.destroy();
    return res.json({ mensaje: 'Usuario inactivo eliminado.' });
  } catch (error) {
    console.error('Error al eliminar usuario inactivo:', error);
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({ mensaje: 'No se puede eliminar este usuario porque tiene registros asociados.' });
    }
    return res.status(500).json({ mensaje: 'No se pudo eliminar el usuario.' });
  }
};
