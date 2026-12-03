import { GestaoCadastros } from '../componentes/GestaoCadastros.jsx';

const colunas = [
  { titulo: 'Nome', valor: (atendente) => atendente.nome },
  { titulo: 'Login', valor: (atendente) => atendente.login },
  { titulo: 'Perfil', valor: (atendente) => atendente.gestor ? 'Gestor' : 'Atendente' },
];
const campos = [
  { nome: 'nome', rotulo: 'Nome', maxLength: 120 },
  { nome: 'login', rotulo: 'Login', maxLength: 120 },
  { nome: 'senha', rotulo: 'Senha', senha: true },
];

export function GestaoAtendentes() {
  return <GestaoCadastros titulo="Gestão de atendentes" recurso="/atendentes" entidade="atendente"
    tituloNovo="Novo atendente" colunas={colunas} campos={campos}
    identificar={(atendente) => atendente.nome} permiteDesativar={(atendente) => !atendente.gestor} />;
}
