import 'dotenv/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import models from '../models/index.js';

const tokenSecret = process.env.JWT_SECRET;
if (!tokenSecret || tokenSecret.length < 32) {
  throw new Error('JWT_SECRET es obligatorio y debe tener al menos 32 caracteres.');
}

export const crearToken = (id_usuario) => {
  const payload = Buffer.from(JSON.stringify({
    id_usuario,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000
  })).toString('base64url');
  const signature = createHmac('sha256', tokenSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
};

export const autenticar = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return res.status(401).json({ mensaje: 'Inicia sesión para continuar.' });

    const [payload, signature] = token.split('.');
    if (!payload || !signature) return res.status(401).json({ mensaje: 'Sesión inválida.' });
    const expected = createHmac('sha256', tokenSecret).update(payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return res.status(401).json({ mensaje: 'Sesión inválida.' });
    }

    let claims;
    try {
      claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    } catch {
      return res.status(401).json({ mensaje: 'Sesión inválida.' });
    }
    if (!claims || !Number.isInteger(claims.id_usuario) || !Number.isFinite(claims.exp)) {
      return res.status(401).json({ mensaje: 'Sesión inválida.' });
    }
    if (claims.exp <= Date.now()) {
      return res.status(401).json({ mensaje: 'La sesión ha expirado. Inicia sesión nuevamente.' });
    }

    const usuario = await models.Usuario.findByPk(claims.id_usuario, {
      include: [
        { model: models.Rol, as: 'rol', attributes: ['id_rol', 'nombre_rol'] },
        { model: models.Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] }
      ]
    });
    if (!usuario || usuario.estado !== 'Activo') {
      return res.status(401).json({ mensaje: 'La cuenta no está activa.' });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    console.error('Error al autenticar la solicitud:', error);
    return next(error);
  }
};

export const exigirRol = (...rolesPermitidos) => (req, res, next) => {
  const nombreRol = req.usuario?.rol?.nombre_rol?.toLocaleLowerCase('es');
  if (!nombreRol || !rolesPermitidos.some((rol) => nombreRol.includes(rol))) {
    return res.status(403).json({ mensaje: 'No tienes permisos para realizar esta acción.' });
  }
  next();
};

export const esAdministradorGeneral = (usuario) => (
  usuario?.rol?.nombre_rol?.toLocaleLowerCase('es').includes('admin') &&
  usuario.permisos == null
);

export const exigirPermiso = (...permisosRequeridos) => (req, res, next) => {
  const nombreRol = req.usuario?.rol?.nombre_rol?.toLocaleLowerCase('es') || '';
  const esAdministrador = nombreRol.includes('admin');
  const tienePermiso = Array.isArray(req.usuario?.permisos) &&
    permisosRequeridos.some((permiso) => req.usuario.permisos.includes(permiso));
  if (!esAdministrador && !tienePermiso) {
    return res.status(403).json({ mensaje: 'No tienes permisos para realizar esta acción.' });
  }
  next();
};

export const exigirAdministradorGeneral = (req, res, next) => {
  if (!esAdministradorGeneral(req.usuario)) {
    return res.status(403).json({ mensaje: 'Esta acción está reservada al administrador general.' });
  }
  next();
};
