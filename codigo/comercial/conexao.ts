import type { DadosComerciais } from './modelo';
import type { OperacaoComercial } from './operacoes';

export type ResultadoComercial =
  | { sucesso: true; dados: DadosComerciais; observacao?: string }
  | { sucesso: false; mensagem: string };

export interface ConexaoComercial {
  carregar(): Promise<ResultadoComercial>;
  salvar(operacao: OperacaoComercial): Promise<ResultadoComercial>;
  restaurar?(): Promise<ResultadoComercial>;
}
