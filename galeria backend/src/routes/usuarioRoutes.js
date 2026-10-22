import { Router } from 'express';
import {
  registrarUsuario,
  loginUsuario,
  obtenerUsuarios,
  obtenerUsuariosInactivos,
  cambiarEstadoUsuario,
  verificarCodigo,
  reenviarCodigoVerificacion,
  completarRegistro,
  crearAdministrador,
  crearAyudante,
  enviarCodigoRecuperacion,
  verificarCodigoRecuperacion,
  actualizarContrasenaRecuperacion,
  obtenerRolesRegistro
} from '../controllers/usuarioController.js';
import { autenticar, exigirAdministradorGeneral, exigirPermiso } from '../middlewares/autenticacion.js';

const router = Router();

// ==========================================
// 1. RUTAS PÚBLICAS Y AUTENTICACIÓN
// ==========================================
router.get('/roles-registro', obtenerRolesRegistro);
router.post('/login', loginUsuario);
router.post('/registro', registrarUsuario);

// Verificación de Correo (Registro)
router.post('/verificar-codigo', verificarCodigo);
router.post('/reenviar-codigo-verificacion', reenviarCodigoVerificacion);
router.post('/completar-registro', completarRegistro);

// Recuperación de Contraseña
router.post('/solicitar-recuperacion', enviarCodigoRecuperacion);
router.post('/verificar-recuperacion', verificarCodigoRecuperacion);
router.post('/actualizar-password-recuperacion', actualizarContrasenaRecuperacion);

// ==========================================
// 2. RUTAS DE ADMINISTRACIÓN / CONSULTA
// ==========================================

// Rutas estáticas siempre primero para evitar conflictos de parámetros
router.get('/inactivos', autenticar, exigirPermiso('usuarios.consultar', 'usuarios.activar'), obtenerUsuariosInactivos);
router.get('/', autenticar, exigirPermiso('usuarios.consultar', 'usuarios.activar'), obtenerUsuarios);
router.post('/administradores', autenticar, exigirAdministradorGeneral, crearAdministrador);
router.post('/ayudantes', autenticar, exigirPermiso('usuarios.crear_ayudantes'), crearAyudante);

// Rutas dinámicas con parámetros al final
router.put('/:id/estado', autenticar, exigirPermiso('usuarios.activar'), cambiarEstadoUsuario);

export default router;