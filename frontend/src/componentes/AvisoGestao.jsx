export function AvisoGestao({ carregando, aviso, mensagemCarregando }) {
  return (
    <div aria-live="polite" aria-atomic="true">
      {carregando && <p className="operacao-aviso">{mensagemCarregando}</p>}
      {aviso && <p className={aviso.erro ? 'operacao-aviso operacao-erro' : 'operacao-aviso'}>{aviso.texto}</p>}
    </div>
  );
}
