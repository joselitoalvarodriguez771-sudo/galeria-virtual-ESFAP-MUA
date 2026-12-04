import { useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import logoEsfap from '../imgs/pre-logo-mua.png';

export default function Header() {
  const { usuario, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const rol = usuario?.rol?.nombre_rol?.toLocaleLowerCase('es') || '';

  const handleLogout = () => {
    if (!window.confirm('¿Estás seguro de que deseas cerrar sesión?')) return;
    logout();
    navigate('/');
  };

  return (
    <header className="home-navbar">
      <Link className="home-logo-container" to="/" aria-label="Galería Digital ESFAP MUA, inicio">
        <span className="home-logo-mark">
          <img className="home-logo-image" src={logoEsfap} alt="Logo ESFAP MUA" />
        </span>
        <span className="home-logo-textos">
          <span className="home-logo-titulo">GALERIA DIGITAL</span>
          <span className="home-logo-sub">arte y patrimonio de cajamarca</span>
        </span>
      </Link>
      <nav className="home-nav-links" aria-label="Navegación principal">
        <Link className={`home-nav-link${pathname === '/' ? ' is-active' : ''}`} to="/">Inicio</Link>
        <Link className={`home-nav-link${pathname.startsWith('/galeria') ? ' is-active' : ''}`} to="/galeria">Galería</Link>
        <Link className={`home-nav-link${pathname === '/exposiciones' ? ' is-active' : ''}`} to="/exposiciones">Exposiciones</Link>
        <Link className={`home-nav-link${pathname === '/historia' ? ' is-active' : ''}`} to="/historia">Historia</Link>
      </nav>
      <div className="home-nav-actions">
        {!usuario ? (
          <Link to="/login" className="home-btn-login">Iniciar sesión</Link>
        ) : (
          <>
            {rol.includes('admin') && <Link to="/admin" className="home-btn-panel">Mi panel</Link>}
            {/docente|profesor/.test(rol) && <Link to="/profesor" className="home-btn-panel">Mi panel</Link>}
            {/estudiante|alumno/.test(rol) && <Link to="/alumno" className="home-btn-panel">Mi panel</Link>}
            <button onClick={handleLogout} className="home-btn-salir">Salir</button>
          </>
        )}
      </div>
    </header>
  );
}