import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import SiteFooter from '../components/SiteFooter';
import inicio from '../imgs/inicio.jpg';
import imagenInicio from '../imgs/imagen de inicio.jpg';
import '../styles/HomePublic.css';

export default function HomePublic() {
  const heroRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!hero || !canvas || !context) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles = [];
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let animationFrame;

    const resizeCanvas = () => {
      const bounds = hero.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const addAmbientParticles = () => {
      const amount = Math.min(56, Math.round(width / 20));
      for (let index = 0; index < amount; index += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.12 - Math.random() * 0.2,
          radius: 0.7 + Math.random() * 1.8,
          alpha: 0.2 + Math.random() * 0.5,
          color: Math.random() > 0.72 ? '#ffa000' : '#ffffff',
          ambient: true,
        });
      }
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'screen';

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        if (particle.ambient) {
          if (!reduceMotion) {
            particle.x += particle.vx;
            particle.y += particle.vy;
            if (particle.y < -5) particle.y = height + 5;
            if (particle.x < -5) particle.x = width + 5;
            if (particle.x > width + 5) particle.x = -5;
          }
          context.globalAlpha = particle.alpha * (0.72 + Math.sin(Date.now() / 800 + index) * 0.28);
        } else {
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.vx *= 0.985;
          particle.vy *= 0.985;
          particle.life -= 1;
          context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
          if (particle.life <= 0) {
            particles.splice(index, 1);
            continue;
          }
        }

        context.fillStyle = particle.color;
        context.shadowColor = particle.color;
        context.shadowBlur = particle.ambient ? 8 : 13;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();

        if (!particle.ambient) {
          context.globalAlpha *= 0.3;
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(particle.x - particle.vx * 3, particle.y - particle.vy * 3);
          context.strokeStyle = particle.color;
          context.lineWidth = particle.radius;
          context.stroke();
        }
      }

      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.shadowBlur = 0;
      if (!reduceMotion) animationFrame = window.requestAnimationFrame(draw);
    };

    const crearDestello = (event) => {
      if (reduceMotion || (event.target instanceof Element && event.target.closest('a, button'))) return;
      const bounds = hero.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const count = 34;
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + Math.random() * 0.22;
        const speed = 0.8 + Math.random() * 3.3;
        const life = 35 + Math.round(Math.random() * 35);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1 + Math.random() * 2.3,
          life,
          maxLife: life,
          color: ['#ffffff', '#ffa000', '#ffc04d', '#172e58'][Math.floor(Math.random() * 4)],
          ambient: false,
        });
      }
    };

    resizeCanvas();
    addAmbientParticles();
    draw();
    hero.addEventListener('pointerdown', crearDestello);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      hero.removeEventListener('pointerdown', crearDestello);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <div className="home-container home-public-page">
      <Header />
      <main>
        <section className="home-hero" ref={heroRef} style={{ '--home-cover': `url("${inicio}")` }}>
          <canvas className="home-particles-canvas" ref={canvasRef} aria-hidden="true" />
          <div className="home-hero-content">
            <span className="home-hero-badge"><span /> ARTE · CULTURA · CAJAMARCA</span>
            <h1 className="home-hero-title">Galería Digital <em>ESFAP MUA</em></h1>
            <p className="home-hero-subtitle">
              Las voces de nuestra tierra, expresadas en cada trazo, volumen y color.
            </p>
            <Link to="/galeria" className="home-hero-btn">
              <span>Recorrer la colección</span><span className="home-hero-arrow" aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>

        <section className="home-welcome">
          <div className="home-welcome-mark">
            <img src={imagenInicio} alt="Arte y cultura de Cajamarca" width="1068" height="909" decoding="async" />
          </div>
          <div className="home-welcome-copy">
            <p className="home-welcome-eyebrow">Escuela Superior de Formación Artística Pública</p>
            <h2>Una tierra de artistas.<br /><em>Un arte con identidad.</em></h2>
            <p>
              Cada obra guarda una historia, una mirada y una parte de Cajamarca.
              Explora la creación de nuestra comunidad y conoce el legado que nos inspira.
            </p>
            <div className="home-welcome-actions">
              <Link to="/galeria" className="home-welcome-link">Ver todas las obras <span aria-hidden="true">⟶</span></Link>
              <Link to="/historia" className="home-welcome-link home-welcome-link-secondary">Nuestra historia</Link>
            </div>
          </div>
          <span className="home-welcome-side-note">MARIO URTEAGA ALVARADO · DESDE CAJAMARCA</span>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
