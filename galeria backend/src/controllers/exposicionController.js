import models from '../models/index.js';
import { Op } from 'sequelize';

const { Exposicion, Obra } = models;

const incluirObras = [{
  model: Obra,
  as: 'obras',
  attributes: ['id_obra', 'título', 'descripción', 'técnica', 'dimensiones', 'detalles_especialidad', 'imagen_url', 'media_url', 'media_tipo', 'anio_creacion', 'estado_publicacion', 'autor_nombre'],
  include: [
    { model: models.Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] },
    { model: models.Usuario, as: 'estudiante', attributes: ['id_usuario', 'nombres', 'apellidos'] }
  ],
  through: { attributes: ['orden_presentacion', 'descripcion_exposicion'] }
}];

const incluirObrasPublicadas = [{
  model: Obra,
  as: 'obras',
  attributes: ['id_obra', 'título', 'descripción', 'técnica', 'dimensiones', 'detalles_especialidad', 'imagen_url', 'media_url', 'media_tipo', 'anio_creacion', 'autor_nombre'],
  include: [
    { model: models.Especialidad, as: 'especialidad', attributes: ['id_especialidad', 'nombre'] },
    { model: models.Usuario, as: 'estudiante', attributes: ['id_usuario', 'nombres', 'apellidos'] }
  ],
  where: { estado_publicacion: 'Publicado' },
  required: false,
  through: { attributes: ['orden_presentacion', 'descripcion_exposicion'] }
}];

const ordenarObras = (exposicion) => {
  const datos = exposicion.toJSON();
  datos.obras = (datos.obras || []).sort((a, b) => {
    const diferencia = Number(a.ExposicionObra?.orden_presentacion || 0) -
      Number(b.ExposicionObra?.orden_presentacion || 0);
    return diferencia || Number(a.id_obra) - Number(b.id_obra);
  });
  return datos;
};

const obrasOrdenadas = (exposiciones) => exposiciones.map(ordenarObras);

const validarDatos = (body) => {
  const titulo_exposicion = String(body.titulo_exposicion || '').trim();
  const descripcion = String(body.descripción || body.descripcion || '').trim();
  const pregunta_guia = String(body.pregunta_guia || '').trim();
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
  if (!descripcion || descripcion.length > 5000) {
    return { error: 'La descripción curatorial es obligatoria y debe tener como máximo 5000 caracteres.' };
  }
  if (pregunta_guia.length > 300) {
    return { error: 'La pregunta guía no puede superar los 300 caracteres.' };
  }
  if (!fechaValida(fecha_inicio) || !fechaValida(fecha_fin) ||
      fecha_fin < fecha_inicio) {
    return { error: 'Ingresa fechas válidas y asegúrate de que la fecha final no sea anterior a la inicial.' };
  }
  let obras;
  if (body.obras === undefined) {
    const ids_obras = body.ids_obras ?? [];
    if (!Array.isArray(ids_obras) || ids_obras.some((id) => !Number.isInteger(Number(id)) || Number(id) < 1)) {
      return { error: 'La lista de obras contiene identificadores inválidos.' };
    }
    obras = [...new Set(ids_obras.map(Number))].map((id_obra, index) => ({
      id_obra,
      descripcion_exposicion: null,
      orden_presentacion: index + 1
    }));
  } else {
    if (!Array.isArray(body.obras)) {
      return { error: 'La lista de obras contiene un formato inválido.' };
    }
    const idsIncluidos = new Set();
    obras = [];
    for (const [index, obra] of body.obras.entries()) {
      if (!obra || typeof obra !== 'object' || Array.isArray(obra) ||
          !Number.isInteger(Number(obra.id_obra)) || Number(obra.id_obra) < 1) {
        return { error: 'La lista de obras contiene identificadores inválidos.' };
      }
      const id_obra = Number(obra.id_obra);
      if (idsIncluidos.has(id_obra)) {
        return { error: 'No puedes agregar la misma obra más de una vez.' };
      }
      idsIncluidos.add(id_obra);
      const textoExposicion = obra.descripcion_exposicion ?? '';
      if (typeof textoExposicion !== 'string') {
        return { error: 'La descripción de cada obra debe ser texto.' };
      }
      const descripcion_exposicion = textoExposicion.trim();
      if (descripcion_exposicion.length > 1000) {
        return { error: 'La descripción de cada obra no puede superar los 1000 caracteres.' };
      }
      obras.push({
        id_obra,
        descripcion_exposicion: descripcion_exposicion || null,
        orden_presentacion: index + 1
      });
    }
  }
  return {
    datos: {
      titulo_exposicion,
      descripción: descripcion,
      pregunta_guia: pregunta_guia || null,
      fecha_inicio,
      fecha_fin
    },
    obras
  };
};

const obtenerObrasPublicadas = async (obrasSeleccionadas, transaction) => {
  const ids_obras = obrasSeleccionadas.map((obra) => obra.id_obra);
  if (ids_obras.length === 0) return [];
  const obrasPublicadas = await Obra.findAll({
    where: { id_obra: ids_obras, estado_publicacion: 'Publicado' },
    attributes: ['id_obra'],
    transaction
  });
  if (obrasPublicadas.length !== ids_obras.length) {
    throw new Error('Solo puedes agregar obras publicadas a una exposición.');
  }
  return obrasPublicadas;
};

const guardarObrasExposicion = async (id_exposicion, obras, transaction) => {
  await models.ExposicionObra.destroy({ where: { id_exposicion }, transaction });
  if (obras.length === 0) return;
  await models.ExposicionObra.bulkCreate(obras.map((obra) => ({
    id_exposicion,
    id_obra: obra.id_obra,
    orden_presentacion: obra.orden_presentacion,
    descripcion_exposicion: obra.descripcion_exposicion
  })), { transaction });
};

export const obtenerExposiciones = async (_req, res) => {
  try {
    const exposiciones = await Exposicion.findAll({
      include: incluirObras,
      order: [['fecha_inicio', 'DESC'], ['id_exposicion', 'DESC']]
    });
    return res.json(obrasOrdenadas(exposiciones));
  } catch (error) {
    console.error('Error al obtener exposiciones:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las exposiciones.' });
  }
};

export const obtenerExposicionesPublicas = async (_req, res) => {
  try {
    const ahora = new Date();
    const fechaActual = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
    const exposiciones = await Exposicion.findAll({
      attributes: ['id_exposicion', 'titulo_exposicion', 'descripción', 'pregunta_guia', 'fecha_inicio', 'fecha_fin', 'banner_url'],
      where: { fecha_fin: { [Op.gte]: fechaActual } },
      include: incluirObrasPublicadas,
      order: [['fecha_inicio', 'DESC'], ['id_exposicion', 'DESC']]
    });
    return res.json(obrasOrdenadas(exposiciones));
  } catch (error) {
    console.error('Error al obtener exposiciones públicas:', error);
    return res.status(500).json({ mensaje: 'No se pudieron cargar las exposiciones.' });
  }
};

export const crearExposicion = async (req, res) => {
  const resultado = validarDatos(req.body);
  if (resultado.error) return res.status(400).json({ mensaje: resultado.error });
  const transaction = await Exposicion.sequelize.transaction();
  try {
    await obtenerObrasPublicadas(resultado.obras, transaction);
    const exposicion = await Exposicion.create({
      ...resultado.datos,
      id_creador: req.usuario.id_usuario
    }, { transaction });
    await guardarObrasExposicion(exposicion.id_exposicion, resultado.obras, transaction);
    await transaction.commit();
    const creada = await Exposicion.findByPk(exposicion.id_exposicion, { include: incluirObras });
    return res.status(201).json({ mensaje: 'Exposición creada.', exposicion: ordenarObras(creada) });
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
    await obtenerObrasPublicadas(resultado.obras, transaction);
    await exposicion.update(resultado.datos, { transaction });
    await guardarObrasExposicion(exposicion.id_exposicion, resultado.obras, transaction);
    await transaction.commit();
    const actualizada = await Exposicion.findByPk(exposicion.id_exposicion, { include: incluirObras });
    return res.json({ mensaje: 'Exposición actualizada.', exposicion: ordenarObras(actualizada) });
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
