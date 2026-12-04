import { useRef, useState } from 'react';

export function VideoVistaPrevia({ src, className }) {
  return (
    <video
      className={className}
      src={src}
      muted
      autoPlay
      loop
      playsInline
      preload="auto"
      aria-label="Vista previa del video de la obra"
    />
  );
}

export default function VideoReproductor({ src, poster, className }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');

  const abrirPantallaCompleta = async () => {
    setError('');
    const video = videoRef.current;
    if (!video) {
      setError('No se pudo encontrar el reproductor de video.');
      return;
    }

    if (!video.requestFullscreen && !video.webkitEnterFullscreen) {
      setError('Este navegador no permite abrir el video en pantalla completa.');
      return;
    }

    try {
      if (video.requestFullscreen) await video.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch (requestError) {
      console.error('No se pudo abrir el video en pantalla completa:', requestError);
      setError('No se pudo abrir el video en pantalla completa.');
    }
  };

  return (
    <div className="media-video-container">
      <video
        ref={videoRef}
        className={className}
        controls
        preload="metadata"
        poster={poster || undefined}
        src={src}
      >
        Tu navegador no puede reproducir este video.
      </video>
      <button className="panel-button media-video-fullscreen" type="button" onClick={abrirPantallaCompleta}>
        Ver en pantalla completa
      </button>
      {error && <p className="panel-error" role="alert">{error}</p>}
    </div>
  );
}
