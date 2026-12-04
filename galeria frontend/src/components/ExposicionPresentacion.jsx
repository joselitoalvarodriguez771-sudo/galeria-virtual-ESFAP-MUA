import { useEffect, useRef, useState } from 'react';
import VideoReproductor from './VideoReproductor';

const tituloObra = (obra) => obra.título || obra.titulo || 'Obra sin título';
const especialidadObra = (obra) => (
  obra.especialidad?.nombre || obra.estudiante?.especialidad?.nombre || 'Colección ESFAP MUA'
);
const artistaObra = (obra) => (
  obra.autor_nombre || `${obra.estudiante?.nombres || ''} ${obra.estudiante?.apellidos || ''}`.trim()
);
const descripcionOriginal = (obra) => obra.descripción?.trim() || '';
const descripcionSala = (obra) => obra.ExposicionObra?.descripcion_exposicion?.trim() || '';
const etiquetaDetalle = (clave) => ({
  ubicacion: 'Ubicación',
  soporte: 'Soporte',
  instrumento: 'Instrumento o voz',
  genero_musical: 'Género o formato musical',
  duracion: 'Duración',
  compositor: 'Compositor o autor'
}[clave] || clave);
const calcularAnchoTarjeta = () => (
  window.innerWidth <= 720
    ? Math.min(window.innerWidth * 0.8, 400, window.innerHeight * 0.78 * 0.71875)
    : Math.min(window.innerWidth * 0.36, 400, window.innerHeight * 0.8 * 0.71875)
);
const calcularRadio = (totalObras) => {
  const tarjetas = Math.max(totalObras, 2);
  const anchoVisible = calcularAnchoTarjeta() * 1.2;
  const separacionAngular = 2 * Math.sin(Math.PI / tarjetas);
  return Math.max(320, (anchoVisible / separacionAngular) * 1.09);
};

function ImagenCarrusel({ obra, activa }) {
  if (obra.imagen_url) {
    return (
      <img
        className="exhibition-presentation-image"
        src={obra.imagen_url}
        alt={tituloObra(obra)}
        loading={activa ? 'eager' : 'lazy'}
      />
    );
  }
  return (
    <span className="exhibition-presentation-placeholder">
      {obra.media_tipo === 'audio' ? 'Audio' : obra.media_tipo === 'video' ? 'Video' : 'Obra'}
    </span>
  );
}

export default function ExposicionPresentacion({ exposicion, onClose }) {
  const obras = exposicion.obras || [];
  const [indiceActual, setIndiceActual] = useState(0);
  const [radio, setRadio] = useState(() => calcularRadio(obras.length));
  const [obraDetalle, setObraDetalle] = useState(null);
  const [mostrarContexto, setMostrarContexto] = useState(false);
  const botonCerrarRef = useRef(null);
  const totalObras = obras.length;
  const anguloPorObra = 360 / Math.max(totalObras, 1);
  const indiceActivo = ((indiceActual % Math.max(totalObras, 1)) + Math.max(totalObras, 1)) % Math.max(totalObras, 1);

  useEffect(() => {
    const ajustarRadio = () => setRadio(calcularRadio(obras.length));
    window.addEventListener('resize', ajustarRadio);
    return () => window.removeEventListener('resize', ajustarRadio);
  }, [obras.length]);

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    botonCerrarRef.current?.focus();
    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, []);

  useEffect(() => {
    const manejarTeclado = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (obraDetalle) setObraDetalle(null);
        else if (mostrarContexto) setMostrarContexto(false);
        else onClose();
        return;
      }
      if (obraDetalle || mostrarContexto || event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight' && totalObras > 1) {
        event.preventDefault();
        setIndiceActual((indice) => indice + 1);
      } else if (event.key === 'ArrowLeft' && totalObras > 1) {
        event.preventDefault();
        setIndiceActual((indice) => indice - 1);
      }
    };
    window.addEventListener('keydown', manejarTeclado);
    return () => window.removeEventListener('keydown', manejarTeclado);
  }, [obraDetalle, mostrarContexto, onClose, totalObras]);

  const rotar = (pasos) => setIndiceActual((indice) => indice + pasos);

  return (
    <section
      className="exhibition-presentation"
      role="dialog"
      aria-modal="true"
      aria-label={`Presentación de ${exposicion.titulo_exposicion}`}
    >
      <header className="exhibition-presentation-header">
        <div className="exhibition-presentation-heading">
          <h2 className="exhibition-presentation-title">{exposicion.titulo_exposicion}</h2>
          <button className="exhibition-presentation-context-toggle" type="button"
            aria-expanded={mostrarContexto} onClick={() => setMostrarContexto((visible) => !visible)}>
            {mostrarContexto ? 'Ocultar concepto' : exposicion.pregunta_guia ? 'Leer concepto y pregunta' : 'Leer concepto'}
          </button>
        </div>
        <button
          ref={botonCerrarRef}
          className="exhibition-presentation-close"
          type="button"
          aria-label="Cerrar presentación"
          title="Cerrar presentación (Esc)"
          onClick={onClose}
        >
          ×
        </button>
      </header>
      {mostrarContexto && (
        <aside className="exhibition-presentation-context" aria-label="Concepto de la exposición">
          <span>IDEA CURATORIAL</span>
          <p>{exposicion.descripción}</p>
          {exposicion.pregunta_guia && (
            <blockquote>
              <strong>Pregunta para recorrer</strong>
              <p>{exposicion.pregunta_guia}</p>
            </blockquote>
          )}
          <small>Recorre las piezas en el orden propuesto y abre cada una para conocer su historia y los detalles que la conectan con el tema.</small>
        </aside>
      )}

      <nav className="exhibition-presentation-navigation" aria-label="Navegación de la exposición">
        <button type="button" aria-label="Anterior" title="Anterior" onClick={() => rotar(-1)}>
          <span aria-hidden="true">‹</span>
        </button>
        <button type="button" aria-label="Siguiente" title="Siguiente" onClick={() => rotar(1)}>
          <span aria-hidden="true">›</span>
        </button>
      </nav>

      <div
        className="exhibition-presentation-scene"
        aria-label="Carrusel 3D de obras. Usa los botones Anterior y Siguiente para navegar."
      >
        <div
          className="exhibition-presentation-carousel"
          style={{ transform: `translateZ(-${Math.max(radio - 30, 0)}px)` }}
        >
          {obras.map((obra, indice) => {
            const activa = indice === indiceActivo;
              let desplazamiento = indice - indiceActivo;
              if (desplazamiento > totalObras / 2) desplazamiento -= totalObras;
              if (desplazamiento < -totalObras / 2) desplazamiento += totalObras;
              const visible = totalObras <= 5 || Math.abs(desplazamiento) <= 1;
              if (!visible) return null;
            const artista = artistaObra(obra);
            return (
              <button
                className={`exhibition-presentation-card${activa ? ' is-active' : ''}`}
                key={obra.id_obra}
                type="button"
                disabled={!activa}
                aria-current={activa ? 'true' : undefined}
                aria-label={`Ver ${tituloObra(obra)} · Autor: ${artista || 'No registrado'} · ${especialidadObra(obra)}${obra.anio_creacion ? ` · ${obra.anio_creacion}` : ''}`}
                onClick={() => setObraDetalle(obra)}
                style={{
                  transform: `rotateY(${desplazamiento * anguloPorObra}deg) translateZ(${radio}px) rotateX(20deg)`,
                  zIndex: activa ? 2 : 1
                }}
              >
                <ImagenCarrusel obra={obra} activa={activa} />
                <span className="exhibition-presentation-plaque">
                  <strong>{tituloObra(obra)}</strong>
                  <span>{artista || 'Autor/a no consignado'}</span>
                  <span>{especialidadObra(obra)}{obra.anio_creacion ? ` · ${obra.anio_creacion}` : ''}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {obraDetalle && (
        <div className="exhibition-presentation-detail-backdrop" onClick={() => setObraDetalle(null)}>
          <section className="exhibition-presentation-detail" aria-label={`Detalles de ${tituloObra(obraDetalle)}`}
            onClick={(event) => event.stopPropagation()}>
            <button type="button" className="exhibition-presentation-detail-close" aria-label="Cerrar detalle"
              onClick={() => setObraDetalle(null)}>×</button>
            <div className={`exhibition-presentation-detail-media${obraDetalle.media_tipo === 'audio' ? ' has-audio' : ''}`}>
              {obraDetalle.media_tipo === 'video' && obraDetalle.media_url ? (
                <VideoReproductor src={obraDetalle.media_url} poster={obraDetalle.imagen_url} />
              ) : obraDetalle.media_tipo === 'audio' && obraDetalle.media_url ? (
                <>
                  {obraDetalle.imagen_url && <img src={obraDetalle.imagen_url} alt={tituloObra(obraDetalle)} />}
                  <audio controls src={obraDetalle.media_url}>Tu navegador no puede reproducir este audio.</audio>
                </>
              ) : obraDetalle.imagen_url ? (
                <img src={obraDetalle.imagen_url} alt={tituloObra(obraDetalle)} />
              ) : (
                <p>No hay una vista previa disponible para esta obra.</p>
              )}
            </div>
            <div className="exhibition-presentation-detail-copy">
              <span>OBRA {String(indiceActivo + 1).padStart(2, '0')} DE {String(totalObras).padStart(2, '0')} · {especialidadObra(obraDetalle)}</span>
              <h3>{tituloObra(obraDetalle)}</h3>
              <p className="exhibition-presentation-detail-meta">
                {[
                  artistaObra(obraDetalle) || 'Autor/a no consignado',
                  obraDetalle.anio_creacion,
                  obraDetalle.técnica
                ].filter(Boolean).join(' · ')}
              </p>
              {obraDetalle.dimensiones && <p>Dimensiones: {obraDetalle.dimensiones}</p>}
              {Object.entries(obraDetalle.detalles_especialidad || {}).filter(([clave, valor]) => (
                clave.toLocaleLowerCase('es') !== 'materiales' && valor
              )).map(([clave, valor]) => (
                <p className="exhibition-presentation-detail-extra" key={clave}>
                  <strong>{etiquetaDetalle(clave)}:</strong> {String(valor)}
                </p>
              ))}
              {descripcionSala(obraDetalle) && (
                <section className="exhibition-presentation-note">
                  <h4>Lectura curatorial</h4>
                  <p>{descripcionSala(obraDetalle)}</p>
                </section>
              )}
              {descripcionOriginal(obraDetalle) && (
                <section className="exhibition-presentation-note">
                  <h4>Descripción aportada con la obra</h4>
                  <p>{descripcionOriginal(obraDetalle)}</p>
                </section>
              )}
              {!descripcionSala(obraDetalle) && !descripcionOriginal(obraDetalle) && (
                <section className="exhibition-presentation-note">
                  <h4>Sobre esta obra</h4>
                  <p>Esta pieza forma parte del recorrido curado de la exposición.</p>
                </section>
              )}
              {exposicion.pregunta_guia && (
                <blockquote className="exhibition-presentation-observation">
                  <strong>Para observar</strong>
                  <p>{exposicion.pregunta_guia}</p>
                </blockquote>
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
