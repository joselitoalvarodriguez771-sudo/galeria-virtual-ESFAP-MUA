import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getUsuarios = () => api.get('/usuarios');
export const getUsuariosPendientes = () => api.get('/usuarios/inactivos');
export const updateEstadoUsuario = (id, estado) => api.put(`/usuarios/${id}/estado`, { estado });
export const getObrasPublicasApi = () => api.get('/obras/publicas');
export const getEspecialidadesApi = () => api.get('/especialidades');

export default api;
