import { Router } from 'express';
import { autenticar, exigirPermiso } from '../middlewares/autenticacion.js';
import {
  obtenerExposiciones,
  obtenerExposicionesPublicas,
  crearExposicion,
  actualizarExposicion,
  eliminarExposicion
} from '../controllers/exposicionController.js';

const router = Router();
const administrarExposiciones = [autenticar, exigirPermiso('exposiciones.administrar')];

router.get('/', obtenerExposicionesPublicas);
router.get('/admin', ...administrarExposiciones, obtenerExposiciones);
router.post('/', ...administrarExposiciones, crearExposicion);
router.put('/:id', ...administrarExposiciones, actualizarExposicion);
router.delete('/:id', ...administrarExposiciones, eliminarExposicion);

export default router;
