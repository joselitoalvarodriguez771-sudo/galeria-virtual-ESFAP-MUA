import { Router } from 'express';
import { autenticar, exigirPermiso } from '../middlewares/autenticacion.js';
import { upload } from '../middlewares/upload.js';
import {
  obtenerCategorias,
  obtenerObrasPublicas,
  obtenerObras,
  crearObra,
  reenviarObra,
  actualizarObraEstudiante,
  eliminarObra,
  revisarObra,
  actualizarObra,
  actualizarEstadoObra
} from '../controllers/obraController.js';

const router = Router();

router.get('/publicas', obtenerObrasPublicas);
router.get('/categorias', obtenerCategorias);
router.get('/', autenticar, obtenerObras);
router.post('/', autenticar, upload.fields([{ name: 'archivo', maxCount: 1 }, { name: 'portada', maxCount: 1 }]), crearObra);
router.put('/:id/reenviar', autenticar, upload.fields([{ name: 'archivo', maxCount: 1 }, { name: 'portada', maxCount: 1 }]), reenviarObra);
router.put('/:id/editar', autenticar, upload.fields([{ name: 'archivo', maxCount: 1 }, { name: 'portada', maxCount: 1 }]), actualizarObraEstudiante);
router.delete('/:id', autenticar, eliminarObra);
router.put('/:id/revision', autenticar, revisarObra);
router.put('/:id', autenticar, exigirPermiso('obras.editar'), upload.fields([{ name: 'archivo', maxCount: 1 }, { name: 'portada', maxCount: 1 }]), actualizarObra);
router.put('/:id/estado', autenticar, exigirPermiso('obras.publicar'), actualizarEstadoObra);

export default router;
