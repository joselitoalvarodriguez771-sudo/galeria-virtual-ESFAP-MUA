import { useEffect } from 'react';

const tituloObra = (obra) => obra.título || obra.titulo || 'Obra sin título';
const descripcionObra = (obra) => obra.descripción || obra.descripcion || 'Sin descripción';
const etiquetaDetalle = (clave) => ({
  materiales: 'Materiales',
  soporte: 'Soporte',
  instrumento: 'Instrumento o voz',
  genero_musical: 'Género o formato musical',
  duracion: 'Duración',
  compositor: 'Compositor o autor'
}[clave] || clave);

export function PanelObraCard({ obra, subtitulo, children, onOpen }) {
  return (
    <article className="panel-card panel-work-card">
      <button
        className="panel-art-trigger"
        type="button"
        aria-label={`Ver detalles de ${tituloObra(obra)}`}
        onClick={onOpen}
      >
        <span className="panel-art-frame">
          <img className="panel-art-image" src={obra.imagen_url} alt={tituloObra(obra)} loading="lazy" />
          {obra.media_tipo && obra.media_tipo !== 'imagen' && (
            <span className="panel-media-badge">{obra.media_tipo === 'audio' ? 'Incluye audio' : 'Incluye video'}</span>
          )}
          <span className="panel-art-trigger-label">Ver detalles</span>
        </span>
      </button>
      <div className="panel-work-summary">
        <div>
          <h2>{tituloObra(obra)}</h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        {children}
      </div>
    </article>
  );
}

export function PanelObraModal({ obra, onClose, children }) {
  useEffect(() => {
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [onClose]);

  if (!obra) return null;

  const autor = obra.estudiante
    ? `${obra.estudiante.nombres || ''} ${obra.estudiante.apellidos || ''}`.trim()
    : 'No especificado';

  return (
    <div className="panel-modal-overlay" role="dialog" aria-modal="true" aria-label={`Detalles de ${tituloObra(obra)}`} onClick={onClose}>
      <button className="panel-modal-close" type="button" aria-label="Cerrar detalles" onClick={onClose}>×</button>
      <div className="panel-modal-content" onClick={(event) => event.stopPropagation()}>
        <div className="panel-modal-art-frame">
          <img src={obra.imagen_url} alt={tituloObra(obra)} />
        </div>
        <div className="panel-modal-details">
          <p className="panel-modal-eyebrow">{obra.categoria?.nombre_categoria || 'Obra artística'}</p>
          <h2>{tituloObra(obra)}</h2>
          <p className="panel-modal-description">{descripcionObra(obra)}</p>
          <dl className="panel-modal-metadata">
            <div><dt>Autor</dt><dd>{autor}</dd></div>
            <div><dt>Especialidad</dt><dd>{obra.estudiante?.especialidad?.nombre || 'No especificada'}</dd></div>
            <div><dt>Estado</dt><dd>{obra.estado_publicacion || 'No especificado'}</dd></div>
            {obra.técnica && <div><dt>{obra.media_tipo === 'audio' || obra.media_tipo === 'video' ? 'Género o formato' : 'Técnica'}</dt><dd>{obra.técnica}</dd></div>}
            {obra.dimensiones && <div><dt>Dimensiones</dt><dd>{obra.dimensiones}</dd></div>}
            <div><dt>Año</dt><dd>{obra.anio_creacion || 'No especificado'}</dd></div>
            <div><dt>Enviada</dt><dd>{String(obra.fecha_subida || '').slice(0, 10) || 'No especificada'}</dd></div>
            {Object.entries(obra.detalles_especialidad || {}).filter(([, valor]) => valor).map(([clave, valor]) => (
              <div key={clave}><dt>{etiquetaDetalle(clave)}</dt><dd>{valor}</dd></div>
            ))}
          </dl>
          {obra.media_url && obra.media_tipo === 'audio' && (
            <audio className="panel-media-player" controls preload="metadata" src={obra.media_url}>
              Tu navegador no puede reproducir este audio.
            </audio>
          )}
          {obra.media_url && obra.media_tipo === 'video' && (
            <video className="panel-media-player" controls preload="metadata" poster={obra.imagen_url} src={obra.media_url}>
              Tu navegador no puede reproducir este video.
            </video>
          )}
          {obra.revisiones?.map((revision) => (
            <div className="panel-modal-review" key={revision.id_revision}>
              <strong>Revisión · {revision.estado_evaluacion}</strong>
              {revision.calificacion !== null && <span>Calificación: {revision.calificacion}</span>}
              {revision.observaciones && <p>{revision.observaciones}</p>}
            </div>
          ))}
          {children}
        </div>
      </div>
    </div>
  );
}