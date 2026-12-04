import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePublic from './pages/HomePublic';
import Galeria from './pages/Galeria';
import Exposiciones from './pages/Exposiciones';
import Historia from './pages/Historia';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import ProfesorDashboard from './pages/ProfesorDashboard';
import AlumnoDashboard from './pages/AlumnoDashboard';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePublic />} />
        <Route path="/galeria" element={<Galeria />} />
        <Route path="/galeria/especialidad/:idEspecialidad" element={<Galeria />} />
        <Route path="/galeria/escuela" element={<Galeria />} />
        <Route path="/galeria/todas" element={<Galeria />} />
        <Route path="/exposiciones" element={<Exposiciones />} />
        <Route path="/historia" element={<Historia />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Register />} />
        <Route path="/admin" element={<ProtectedRoute rolPermitido="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/profesor" element={<ProtectedRoute rolPermitido="docente"><ProfesorDashboard /></ProtectedRoute>} />
        <Route path="/alumno" element={<ProtectedRoute rolPermitido="alumno"><AlumnoDashboard /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  );
}