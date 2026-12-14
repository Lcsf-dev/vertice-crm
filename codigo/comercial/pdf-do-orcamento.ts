import {
  PDFDocument as DocumentoPdf,
  PageSizes as TamanhosDePagina,
  StandardFonts as FontesPadrao,
  rgb as cor,
} from 'pdf-lib';
import type { PDFFont as FontePdf } from 'pdf-lib';
import { formatarValor } from './indicadores';
import type { Orcamento } from './modelo';
import { subtotalDoOrcamento } from './orcamentos';

const margem = 44;
const entrelinhas = 14;
const laranja = cor(0.82, 0.34, 0.09);
const grafite = cor(0.1, 0.11, 0.1);
const cinza = cor(0.32, 0.34, 0.32);
const linhaClara = cor(0.9, 0.9, 0.88);
const branco = cor(1, 1, 1);

interface PropostaEmPdf {
  orcamento: Orcamento;
  titulo: string;
  cliente?: string;
  empresa?: string;
  validade: string;
  marca?: Uint8Array;
}

function quebrarTexto(texto: string, fonte: FontePdf, tamanho: number, largura: number) {
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    if (!palavra) continue;
    const candidata = atual ? atual + ' ' + palavra : palavra;
    if (fonte.widthOfTextAtSize(candidata, tamanho) <= largura) {
      atual = candidata;
      continue;
    }
    if (atual) linhas.push(atual);
    atual = '';
    for (const letra of palavra) {
      if (fonte.widthOfTextAtSize(atual + letra, tamanho) > largura) {
        linhas.push(atual);
        atual = '';
      }
      atual += letra;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

export async function gerarPdfDoOrcamento(proposta: PropostaEmPdf) {
  const documento = await DocumentoPdf.create();
  const fonte = await documento.embedFont(FontesPadrao.Helvetica);
  const negrito = await documento.embedFont(FontesPadrao.HelveticaBold);
  const marca = proposta.marca ? await documento.embedPng(proposta.marca) : undefined;
  const [largura, altura] = TamanhosDePagina.A4;
  const direita = largura - margem;
  const caracteres = new Set(fonte.getCharacterSet());
  const textoSeguro = (texto: string) =>
    Array.from(
      texto.normalize('NFC').replace(/\s+/gu, ' ').replace(/[–—‑]/g, '-').trim(),
      (letra) => (caracteres.has(letra.codePointAt(0) ?? 0) ? letra : '?'),
    ).join('');

  documento.setTitle(textoSeguro('Orçamento - ' + proposta.titulo));
  documento.setAuthor(textoSeguro(proposta.empresa || 'Vértice CRM'));

  function novaPagina() {
    const pagina = documento.addPage(TamanhosDePagina.A4);
    pagina.drawRectangle({ x: 0, y: altura - 102, width: largura, height: 102, color: grafite });
    pagina.drawRectangle({ x: 0, y: altura - 105, width: largura, height: 3, color: laranja });
    if (marca) pagina.drawImage(marca, { x: margem, y: altura - 76, width: 36, height: 36 });
    const inicioMarca = margem + (marca ? 46 : 0);
    pagina.drawText('Vértice CRM', {
      x: inicioMarca,
      y: altura - 47,
      font: negrito,
      size: 14,
      color: branco,
    });
    pagina.drawText('Orçamento comercial', {
      x: inicioMarca,
      y: altura - 70,
      font: fonte,
      size: 19,
      color: branco,
    });
    return pagina;
  }

  let pagina = novaPagina();
  let posicao = altura - 140;

  function escrever(texto: string, x: number, y: number, tamanho = 10, destaque = false) {
    pagina.drawText(textoSeguro(texto), {
      x,
      y,
      size: tamanho,
      font: destaque ? negrito : fonte,
      color: destaque ? grafite : cinza,
    });
  }

  function escreverADireita(texto: string, x: number, y: number, tamanho = 10, destaque = false) {
    const medida = (destaque ? negrito : fonte).widthOfTextAtSize(textoSeguro(texto), tamanho);
    escrever(texto, x - medida, y, tamanho, destaque);
  }

  function escreverBloco(texto: string, tamanho = 10, destaque = false) {
    const linhas = quebrarTexto(
      textoSeguro(texto),
      destaque ? negrito : fonte,
      tamanho,
      direita - margem,
    );
    for (const linha of linhas) {
      escrever(linha, margem, posicao, tamanho, destaque);
      posicao -= tamanho + 5;
    }
  }

  function cabecalhoDosItens() {
    pagina.drawRectangle({
      x: margem - 8,
      y: posicao - 10,
      width: direita - margem + 16,
      height: 25,
      color: linhaClara,
    });
    escrever('Item', margem, posicao, 10, true);
    escreverADireita('Qtd.', 330, posicao, 10, true);
    escreverADireita('Preço unitário', 437, posicao, 10, true);
    escreverADireita('Total', direita, posicao, 10, true);
    posicao -= 33;
  }

  escreverBloco(proposta.titulo, 21, true);
  if (proposta.empresa) escreverBloco('Emissor: ' + proposta.empresa);
  if (proposta.cliente) escreverBloco('Cliente: ' + proposta.cliente);
  escreverBloco('Validade: ' + proposta.validade.split('-').reverse().join('/'));
  posicao -= 17;
  cabecalhoDosItens();

  for (const item of proposta.orcamento.itens) {
    const linhas = quebrarTexto(textoSeguro(item.descricao), fonte, 10, 248);
    const alturaDoItem = Math.max(linhas.length, 1) * entrelinhas + 15;
    if (posicao - alturaDoItem < 66) {
      pagina = novaPagina();
      posicao = altura - 135;
      cabecalhoDosItens();
    }
    for (const [indice, linha] of linhas.entries())
      escrever(linha, margem, posicao - indice * entrelinhas);
    escreverADireita(String(item.quantidade), 330, posicao);
    escreverADireita(formatarValor(item.preco_centavos), 437, posicao);
    escreverADireita(
      formatarValor(item.preco_centavos * item.quantidade),
      direita,
      posicao,
      10,
      true,
    );
    posicao -= alturaDoItem;
    pagina.drawLine({
      start: { x: margem, y: posicao + 12 },
      end: { x: direita, y: posicao + 12 },
      thickness: 0.5,
      color: linhaClara,
    });
  }

  if (posicao < 150) {
    pagina = novaPagina();
    posicao = altura - 140;
  }
  posicao -= 18;
  escrever('Subtotal', 330, posicao);
  escreverADireita(formatarValor(subtotalDoOrcamento(proposta.orcamento.itens)), direita, posicao);
  posicao -= 20;
  escrever('Desconto', 330, posicao);
  escreverADireita(formatarValor(proposta.orcamento.desconto_centavos), direita, posicao);
  posicao -= 25;
  escrever('Total da proposta', 330, posicao, 12, true);
  escreverADireita(formatarValor(proposta.orcamento.total_centavos), direita, posicao, 14, true);

  const paginas = documento.getPages();
  for (const [indice, folha] of paginas.entries()) {
    folha.drawText('Vértice CRM', { x: margem, y: 34, font: fonte, size: 9, color: cinza });
    const numero = indice + 1 + ' / ' + paginas.length;
    folha.drawText(numero, {
      x: direita - fonte.widthOfTextAtSize(numero, 9),
      y: 34,
      font: fonte,
      size: 9,
      color: cinza,
    });
  }
  return documento.save();
}
