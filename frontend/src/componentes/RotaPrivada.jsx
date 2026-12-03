import { Navigate, Outlet } from 'react-router-dom';
import { useSessao } from '../hooks/useSessao.js';

export function RotaPrivada({ exigeGestor = false }) {
  const { sessao } = useSessao();
  if (!sessao || sessao.expiraEm <= Date.now()) return <Navigate to="/login" replace />;
  if (exigeGestor && sessao.atendente.gestor !== true) return <Navigate to="/atendimento" replace />;
  return <Outlet />;
}
