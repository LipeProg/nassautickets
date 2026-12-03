import { Route, Routes } from 'react-router-dom';
import { Layout } from './componentes/Layout.jsx';
import { Atendimento } from './paginas/Atendimento.jsx';
import { GestaoAtendentes } from './paginas/GestaoAtendentes.jsx';
import { GestaoGuiches } from './paginas/GestaoGuiches.jsx';
import { Login } from './paginas/Login.jsx';
import { Painel } from './paginas/Painel.jsx';
import { Relatorios } from './paginas/Relatorios.jsx';
import { Totem } from './paginas/Totem.jsx';

const linksPublicos = [
  { caminho: '/', rotulo: 'Totem' },
  { caminho: '/painel', rotulo: 'Painel' },
  { caminho: '/login', rotulo: 'Login' },
];

const linksInternos = [
  { caminho: '/atendimento', rotulo: 'Atendimento' },
  { caminho: '/gestao/atendentes', rotulo: 'Atendentes' },
  { caminho: '/gestao/guiches', rotulo: 'Guichês' },
  { caminho: '/gestao/relatorios', rotulo: 'Relatórios e auditoria' },
];

export function App() {
  return (
    <Routes>
      <Route element={<Layout links={linksPublicos} />}>
        <Route index element={<Totem />} />
        <Route path="/painel" element={<Painel />} />
        <Route path="/login" element={<Login />} />
      </Route>
      <Route element={<Layout links={linksInternos} />}>
        <Route path="/atendimento" element={<Atendimento />} />
        <Route path="/gestao/atendentes" element={<GestaoAtendentes />} />
        <Route path="/gestao/guiches" element={<GestaoGuiches />} />
        <Route path="/gestao/relatorios" element={<Relatorios />} />
      </Route>
    </Routes>
  );
}
