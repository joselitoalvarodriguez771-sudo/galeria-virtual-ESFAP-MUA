import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import SiteFooter from '../components/SiteFooter';
import ExposicionPresentacion from '../components/ExposicionPresentacion';
import VideoReproductor, { VideoVistaPrevia } from '../components/VideoReproductor';
import api from '../services/api';
import identidad from '../imgs/otra identidad.jpg';
import marioUrteaga from '../imgs/mario urteaga inicio.png';
import '../styles/HomePublic.css';
import '../styles/GalleryPages.css';

const formatearFecha = (fecha) => new Date(`${fecha}T00:00:00`).toLocaleDateString('es-PE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

const especialidadDeObra = (obra) => (
  obra.especialidad?.nombre || obra.estudiante?.especialidad?.nombre || 'Colección ESFAP MUA'
);

const autorDeObra = (obra) => (
  obra.autor_nombre || `${obra.estudiante?.nombres || ''} ${obra.estudiante?.apellidos || ''}`.trim() || 'Autor/a no consignado'
);

const textoDeSala = (obra) => obra.ExposicionObra?.descripcion_exposicion?.trim() || '';
const descripcionOriginal = (obra) => obra.descripción?.trim() || '';
const descripcionDeExposicion = (obra) => (
  textoDeSala(obra) || descripcionOriginal(obra)
);
const fuenteDescripcion = (obra) => textoDeSala(obra) ? 'Lectura curatorial' : 'Descripción de la obra';

function MedioObraExposicion({ obra, className, loading = 'lazy' }) {
  const alt = obra.título || 'Obra de la exposición';
  if (obra.media_tipo === 'video' && obra.media_url) {
    return <VideoVistaPrevia src={obra.media_url} className={className} />;
  }
  if (obra.imagen_url) {
    return <img src={obra.imagen_url} alt={alt} className={className} loading={loading} />;
  }
  return (
    <span className={`${className} exhibition-artwork-placeholder`}>
      {obra.media_tipo === 'audio' ? 'Pista de audio' : obra.media_tipo === 'video' ? 'Video' : 'Obra'}
    </span>
  );
}

export default function Exposiciones() {
  const [exposiciones, setExposiciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [medioSeleccionado, setMedioSeleccionado] = useState(null);
  const [exposicionPresentada, setExposicionPresentada] = useState(null);
  const botonPresentacionRef = useRef(null);

  const cerrarPresentacion = () => {
    setExposicionPresentada(null);
    window.requestAnimationFrame(() => botonPresentacionRef.current?.focus());
  };

  useEffect(() => {
    let activa = true;
    api.get('/exposiciones')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error('La respuesta de exposiciones no tiene el formato esperado.');
        }
        const datosValidos = data.map((exposicion) => {
          if (!exposicion || typeof exposicion !== 'object') {
            throw new Error('La respuesta contiene una exposición inválida.');
          }
          return {
            ...exposicion,
            obras: Array.isArray(exposicion.obras) ? exposicion.obras : []
          };
        });
        if (activa) setExposiciones(datosValidos);
      })
      .catch((requestError) => {
        console.error('Error al cargar exposiciones públicas:', requestError);
        if (activa) setError('No se pudieron cargar las exposiciones. Intenta nuevamente más tarde.');
      })
      .finally(() => {
        if (activa) setCargando(false);
      });
    return () => { activa = false; };
  }, []);

  return (
    <div className="home-container exhibitions-route">
      <Header />
      <main className="exhibitions-page" style={{ '--exhibitions-cover': `url("${identidad}")` }}>
        <section className="exhibitions-hero">
          <div className="exhibitions-hero-content">
            <div className="exhibitions-hero-copy">
              <p>ESFAP MUA · CAJAMARCA</p>
              <h1>Exposiciones</h1>
              <span>Encuentros con las obras y las voces de nuestra comunidad artística.</span>
            </div>
            <img
              className="exhibitions-hero-mario"
              src={marioUrteaga}
              alt="Busto de Mario Urteaga Alvarado"
            />
          </div>
        </section>

        <section className="exhibitions-list" aria-label="Exposiciones de ESFAP MUA">
          {cargando ? (
            <p className="exhibitions-message">Cargando exposiciones...</p>
          ) : error ? (
            <p className="exhibitions-message" role="alert">{error}</p>
          ) : exposiciones.length ? (
            exposiciones.map((exposicion) => {
              const obras = exposicion.obras || [];
              const obraPrincipal = obras[0];
              const otrasObras = obras.slice(1);
              return (
                <article className="exhibition-card" key={exposicion.id_exposicion}>
                <header className="exhibition-card-heading">
                  <div>
                    <p className="exhibition-dates">
                      {formatearFecha(exposicion.fecha_inicio)} — {formatearFecha(exposicion.fecha_fin)}
                    </p>
                    <h2>{exposicion.titulo_exposicion}</h2>
                  </div>
                  <div className="exhibition-card-actions">
                    <span>{String(obras.length).padStart(2, '0')} OBRAS</span>
                    <button
                      className="exhibition-present-button"
                      type="button"
                      disabled={obras.length === 0}
                      onClick={(event) => {
                        botonPresentacionRef.current = event.currentTarget;
                        setExposicionPresentada(exposicion);
                      }}
                    >
                      Presentar exposición <span aria-hidden="true">⤢</span>
                    </button>
                  </div>
                </header>
                {exposicion.descripción && <p className="exhibition-description">{exposicion.descripción}</p>}
                {exposicion.pregunta_guia && (
                  <aside className="exhibition-guiding-question">
                    <span>UNA PREGUNTA PARA RECORRER</span>
                    <p>{exposicion.pregunta_guia}</p>
                  </aside>
                )}
                {obraPrincipal ? (
                  <div className="exhibition-showcase">
                    <button className="exhibition-featured-artwork" type="button" onClick={() => setMedioSeleccionado(obraPrincipal)}>
                      <span className="exhibition-featured-visual">
                        <MedioObraExposicion obra={obraPrincipal} className="exhibition-featured-media" loading="eager" />
                        <span className="exhibition-featured-number">01 · OBRA PRINCIPAL</span>
                      </span>
                      <span className="exhibition-featured-details">
                        <span className="exhibition-featured-kicker">PIEZA DE APERTURA</span>
                        <strong>{obraPrincipal.título || 'Obra sin título'}</strong>
                        <span className="exhibition-featured-author">Autor/a: {autorDeObra(obraPrincipal)}</span>
                        <span className="exhibition-featured-meta">{especialidadDeObra(obraPrincipal)}{obraPrincipal.anio_creacion ? ` · ${obraPrincipal.anio_creacion}` : ''}</span>
                        {descripcionDeExposicion(obraPrincipal) && (
                          <span className="exhibition-featured-caption">
                            <strong>{fuenteDescripcion(obraPrincipal)}</strong>
                            {descripcionDeExposicion(obraPrincipal)}
                          </span>
                        )}
                        <span className="exhibition-featured-open">Ver obra completa <span aria-hidden="true">↗</span></span>
                      </span>
                    </button>
                    {otrasObras.length > 0 && (
                      <div className="exhibition-artworks" aria-label="Otras obras de la exposición">
                        {otrasObras.map((obra, indice) => (
                          <button
                            className="exhibition-artwork"
                            type="button"
                            key={obra.id_obra}
                            onClick={() => setMedioSeleccionado(obra)}
                          >
                            <span className="exhibition-artwork-position">{String(indice + 2).padStart(2, '0')}</span>
                            <MedioObraExposicion obra={obra} className="exhibition-artwork-image" />
                            <strong>{obra.título || 'Obra sin título'}</strong>
                            <span className="exhibition-artwork-meta">Autor/a: {autorDeObra(obra)}</span>
                            <span className="exhibition-artwork-meta">{especialidadDeObra(obra)}{obra.anio_creacion ? ` · ${obra.anio_creacion}` : ''}</span>
                            {descripcionDeExposicion(obra) && (
                              <span className="exhibition-artwork-caption">
                                <strong>{fuenteDescripcion(obra)}</strong>
                                {descripcionDeExposicion(obra)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="exhibition-empty">Próximamente se anunciarán las obras de esta exposición.</p>
                )}
                </article>
              );
            })
          ) : (
            <div className="exhibitions-empty">
              <h2>Próximamente</h2>
              <p>Las nuevas exposiciones aparecerán aquí.</p>
              <Link to="/galeria">Explorar la galería <span aria-hidden="true">↗</span></Link>
            </div>
          )}
        </section>
      </main>
      {exposicionPresentada && (
        <ExposicionPresentacion
          key={exposicionPresentada.id_exposicion}
          exposicion={exposicionPresentada}
          onClose={cerrarPresentacion}
        />
      )}
      {medioSeleccionado && (
        <div className="exhibition-media-backdrop" role="presentation" onClick={() => setMedioSeleccionado(null)}>
          <section className="exhibition-media-dialog" role="dialog" aria-modal="true" aria-label={medioSeleccionado.título || 'Obra de la exposición'} onClick={(event) => event.stopPropagation()}>
            <button type="button" className="exhibition-media-close" aria-label="Cerrar" onClick={() => setMedioSeleccionado(null)}>×</button>
            <h2>{medioSeleccionado.título || 'Obra sin título'}</h2>
            <p className="exhibition-media-meta">
              {[
                autorDeObra(medioSeleccionado),
                especialidadDeObra(medioSeleccionado),
                medioSeleccionado.anio_creacion
              ].filter(Boolean).join(' · ')}
            </p>
            {medioSeleccionado.media_tipo === 'audio' && medioSeleccionado.media_url ? (
              <audio className="exhibition-audio-player" controls src={medioSeleccionado.media_url}>
                Tu navegador no puede reproducir este audio.
              </audio>
            ) : medioSeleccionado.media_tipo === 'video' && medioSeleccionado.media_url ? (
              <VideoReproductor src={medioSeleccionado.media_url} />
            ) : medioSeleccionado.imagen_url ? (
              <img src={medioSeleccionado.imagen_url} alt={medioSeleccionado.título || 'Obra de la exposición'} />
            ) : (
              <p>Esta obra no tiene un archivo multimedia disponible.</p>
            )}
            {textoDeSala(medioSeleccionado) && (
              <section className="exhibition-media-description">
                <h3>Lectura curatorial</h3>
                <p>{textoDeSala(medioSeleccionado)}</p>
              </section>
            )}
            {descripcionOriginal(medioSeleccionado) && (
              <section className="exhibition-media-description">
                <h3>Descripción de la obra</h3>
                <p>{descripcionOriginal(medioSeleccionado)}</p>
              </section>
            )}
          </section>
        </div>
      )}
      <SiteFooter />
    </div>
  );
}
