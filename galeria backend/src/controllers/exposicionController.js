import models from '../models/index.js';

const { Exposicion, Obra } = models;

const incluirObras = [{
  model: Obra,
  as: 'obras',
  attributes: ['id_obra', 'título', 'imagen_url', 'estado_publicacion'],
  through: { attributes: ['orden_presentacion'] }
}];

const validarDatos = (body) => {
  const titulo_exposicion = String(body.titulo_exposicion || '').trim();
  const fecha_inicio = String(body.fecha_inicio || '');
  const fecha_fin = String(body.fecha_fin || '');
  const fechaValida = (fecha) => (
    /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
    !Number.isNaN(Date.parse(`${fecha}T00:00:00Z`)) &&
    new Date(`${fecha}T00:00:00Z`).toISOString().slice(0, 10) === fecha
  );
  if (!titulo_exposicion || titulo_exposicion.length > 150) {
    return { error: 'El título es obligatorio y debe tener como máximo 150 caracteres.' };
  }
  if (!fechaValida(fecha_inicio) || !fechaValida(fecha_fin) ||
      fecha_fin < fecha_inicio) {
    return { error: 'Ingresa fechas válidas y asegúrate de que la fecha final no sea anterior a la inicial.' };
  }
  const ids_obras = body.ids_obras ?? [];
  if (!Array.isArray(ids_obras) || ids_obras.some((id) => !Number.isInteger(Number(id)) || Number(id) < 1)) {
    return { error: 'La lista de obras contiene identificadores inválidos.' };
  }
  return {
    datos: {
      titulo_exposicion,
      descripción: String(body.descripción || body.descripcion || '').trim() || null,
      fecha_inicio,
      fecha_fin
    },
    ids_obras: [...new Set(ids_obras.map(Number))]
  };
};

const obtenerObrasPublicadas = async (ids_obras, transaction) => {
  if (ids_obras.length === 0) return [];
  const obras = await Obra.findAll({
    where: { id_obra: ids_obras, estado_publicacion: 'Publicado' },
    attributes: ['id_obra'],
    transaction
  });
  if (obras.length !== ids_obras.length) {
    throw new Error('Solo puedes agregar obras publicadas a una exposición.');
  }
  return obras;
};

export const obtenerExposiciones = async (_req, res) => {
  try {
    const exposiciones = await Exposicion.findAll({
      include: incluirObras,
      order: [['fecha_inicio', 'DESC'], ['id_exposicion', 'DESC']]
    });
    return res.json(exposiciones);
  } catch (error) {
    console.error('Error al obtener exposiciones:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las exposiciones.' });
  }
};

export const crearExposicion = async (req, res) => {
  const resultado = validarDatos(req.body);
  if (resultado.error) return res.status(400).json({ mensaje: resultado.error });
  const transaction = await Exposicion.sequelize.transaction();
  try {
    await obtenerObrasPublicadas(resultado.ids_obras, transaction);
    const exposicion = await Exposicion.create({
      ...resultado.datos,
      id_creador: req.usuario.id_usuario
    }, { transaction });
    await exposicion.setObras(resultado.ids_obras, { transaction });
    await transaction.commit();
    const creada = await Exposicion.findByPk(exposicion.id_exposicion, { include: incluirObras });
    return res.status(201).json({ mensaje: 'Exposición creada.', exposicion: creada });
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    if (error.message === 'Solo puedes agregar obras publicadas a una exposición.') {
      return res.status(400).json({ mensaje: error.message });
    }
    console.error('Error al crear exposición:', error);
    return res.status(500).json({ mensaje: 'No se pudo crear la exposición.' });
  }
};

export const actualizarExposicion = async (req, res) => {
  const resultado = validarDatos(req.body);
  if (resultado.error) return res.status(400).json({ mensaje: resultado.error });
  const transaction = await Exposicion.sequelize.transaction();
  try {
    const exposicion = await Exposicion.findByPk(req.params.id, { transaction });
    if (!exposicion) {
      await transaction.rollback();
      return res.status(404).json({ mensaje: 'Exposición no encontrada.' });
    }
    await obtenerObrasPublicadas(resultado.ids_obras, transaction);
    await exposicion.update(resultado.datos, { transaction });
    await exposicion.setObras(resultado.ids_obras, { transaction });
    await transaction.commit();
    const actualizada = await Exposicion.findByPk(exposicion.id_exposicion, { include: incluirObras });
    return res.json({ mensaje: 'Exposición actualizada.', exposicion: actualizada });
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    if (error.message === 'Solo puedes agregar obras publicadas a una exposición.') {
      return res.status(400).json({ mensaje: error.message });
    }
    console.error('Error al actualizar exposición:', error);
    return res.status(500).json({ mensaje: 'No se pudo actualizar la exposición.' });
  }
};

export const eliminarExposicion = async (req, res) => {
  try {
    const exposicion = await Exposicion.findByPk(req.params.id);
    if (!exposicion) return res.status(404).json({ mensaje: 'Exposición no encontrada.' });
    await exposicion.destroy();
    return res.json({ mensaje: 'Exposición eliminada.' });
  } catch (error) {
    console.error('Error al eliminar exposición:', error);
    return res.status(500).json({ mensaje: 'No se pudo eliminar la exposición.' });
  }
};
