import { useState as usarEstado } from 'react';
import enderecoDaMarca from '../../../imagens/vertice-marca.svg?url';
import { dataParaFormulario } from '../indicadores';
import type { Orcamento } from '../modelo';
import { FormularioComercial, textoDoCampo } from './controles';

async function obterMarcaEmPng() {
  const imagem = new Image();
  imagem.src = enderecoDaMarca;
  await imagem.decode();
  const tela = document.createElement('canvas');
  tela.width = 128;
  tela.height = 128;
  const desenho = tela.getContext('2d');
  if (!desenho) return undefined;
  desenho.drawImage(imagem, 0, 0, 128, 128);
  const imagemPng = await new Promise<Blob | null>((resolver) =>
    tela.toBlob(resolver, 'image/png'),
  );
  return imagemPng ? new Uint8Array(await imagemPng.arrayBuffer()) : undefined;
}

export function ExportarOrcamento({
  orcamento,
  titulo,
  cliente,
  fechar,
}: {
  orcamento: Orcamento;
  titulo: string;
  cliente?: string;
  fechar: () => void;
}) {
  const [ocupado, definirOcupado] = usarEstado(false);
  const [mensagem, definirMensagem] = usarEstado('');
  const hoje = new Date();
  const semanaQueVem = new Date(hoje);
  semanaQueVem.setDate(semanaQueVem.getDate() + 7);
  const dataDeHoje = dataParaFormulario(hoje).slice(0, 10);

  return (
    <FormularioComercial
      titulo="Gerar PDF do orçamento"
      ocupado={ocupado}
      fechar={fechar}
      mensagem={mensagem}
      rotuloEnviar="Baixar PDF"
      onSubmit={async (evento) => {
        evento.preventDefault();
        if (ocupado) return;
        const campos = new FormData(evento.currentTarget);
        const validade = textoDoCampo(campos, 'validade');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(validade) || validade < dataDeHoje) {
          definirMensagem('Informe uma validade a partir de hoje.');
          return;
        }
        definirOcupado(true);
        definirMensagem('');
        try {
          const [{ gerarPdfDoOrcamento }, marca] = await Promise.all([
            import('../pdf-do-orcamento'),
            obterMarcaEmPng().catch(() => undefined),
          ]);
          const bytes = await gerarPdfDoOrcamento({
            orcamento,
            titulo,
            cliente,
            validade,
            empresa: textoDoCampo(campos, 'empresa'),
            marca,
          });
          const arquivo = new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' });
          const endereco = URL.createObjectURL(arquivo);
          const ligacao = document.createElement('a');
          ligacao.href = endereco;
          ligacao.download = 'orcamento-' + orcamento.id + '.pdf';
          ligacao.click();
          window.setTimeout(() => URL.revokeObjectURL(endereco), 1000);
          fechar();
        } catch {
          definirMensagem('Não foi possível gerar o PDF. Tente novamente.');
        } finally {
          definirOcupado(false);
        }
      }}
    >
      <label>
        Empresa emissora (opcional)
        <input name="empresa" maxLength={120} />
      </label>
      <label>
        Validade
        <input
          name="validade"
          type="date"
          required
          min={dataDeHoje}
          defaultValue={dataParaFormulario(semanaQueVem).slice(0, 10)}
        />
      </label>
    </FormularioComercial>
  );
}
