import { useState as usarEstado } from 'react';
import { dataDigitada, dataParaFormulario } from '../indicadores';
import { FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

export function RegistrarContatoERetorno({
  contatoId,
  enviar,
  ocupado,
  fechar,
}: {
  contatoId: string;
  enviar: EnviarOperacao;
  ocupado: boolean;
  fechar: () => void;
}) {
  const [mensagem, definirMensagem] = usarEstado('');

  return (
    <FormularioComercial
      titulo="Registrar contato e agendar retorno"
      ocupado={ocupado}
      fechar={fechar}
      mensagem={mensagem}
      onSubmit={async (evento) => {
        evento.preventDefault();
        const campos = new FormData(evento.currentTarget);
        const vencimento = dataDigitada(campos.get('vencimento'));
        if (!vencimento || new Date(vencimento).getTime() <= Date.now()) {
          definirMensagem('Escolha uma data e um horário futuros para o retorno.');
          return;
        }
        definirMensagem('');
        if (
          await enviar({
            acao: 'registrar_contato_e_retorno',
            contato_id: contatoId,
            texto: textoDoCampo(campos, 'texto'),
            titulo: textoDoCampo(campos, 'titulo'),
            vencimento_em: vencimento,
          })
        ) {
          fechar();
        }
      }}
    >
      <label className="crm-campo-inteiro">
        O que foi combinado
        <textarea name="texto" required maxLength={2000} rows={3} />
      </label>
      <label>
        Título do retorno
        <input name="titulo" required maxLength={140} defaultValue="Retorno do contato" />
      </label>
      <label>
        Data e hora do retorno
        <input
          type="datetime-local"
          name="vencimento"
          required
          min={dataParaFormulario(new Date())}
        />
      </label>
    </FormularioComercial>
  );
}
