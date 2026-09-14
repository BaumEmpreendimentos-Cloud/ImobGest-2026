// Parser para arquivos XML de NF-e (Nota Fiscal Eletrônica)
// Suporta versões 4.00 e 2.00 do layout da NF-e

function formatCNPJ(cnpj) {
  if (!cnpj) return '';
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length === 14) {
    return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
  if (digits.length === 11) {
    return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }
  return cnpj;
}

export function parseNFeXML(xmlString) {
  // Remove declarações de namespace e prefixos para simplificar o parsing
  const cleanXml = xmlString
    .replace(/xmlns(?::\w+)?="[^"]*"/g, '')
    .replace(/(<\/?)\w+:/g, '$1');

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanXml, 'text/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('XML inválido ou mal formatado');
  }

  const getText = (parent, tag) => {
    if (!parent) return '';
    const el = parent.getElementsByTagName(tag)[0];
    return el?.textContent?.trim() || '';
  };

  const infNFe = doc.getElementsByTagName('infNFe')[0];
  if (!infNFe) {
    throw new Error('Estrutura de NF-e não encontrada. Verifique se o arquivo é uma Nota Fiscal Eletrônica válida.');
  }

  // Identificação
  const ide = doc.getElementsByTagName('ide')[0];
  const numero = getText(ide, 'nNF');
  const serie = getText(ide, 'serie');
  const dhEmi = getText(ide, 'dhEmi') || getText(ide, 'dEmi');
  const chave = (infNFe.getAttribute('Id') || '').replace('NFe', '');

  // Emitente (fornecedor)
  const emit = doc.getElementsByTagName('emit')[0];
  const cnpj = getText(emit, 'CNPJ') || getText(emit, 'CPF');
  const xNome = getText(emit, 'xNome');
  const enderEmit = emit?.getElementsByTagName('enderEmit')[0];
  const cidade = getText(enderEmit, 'xMun');
  const estado = getText(enderEmit, 'UF');
  const telefone = getText(enderEmit, 'fone');
  const ie = getText(emit, 'IE');

  // Itens (det > prod)
  const detList = Array.from(doc.getElementsByTagName('det'));
  const itens = detList.map((det, i) => {
    const prod = det.getElementsByTagName('prod')[0];
    return {
      numero: i + 1,
      codigo: getText(prod, 'cProd'),
      descricao: getText(prod, 'xProd'),
      ncm: getText(prod, 'NCM'),
      unidade: getText(prod, 'uCom'),
      quantidade: parseFloat(getText(prod, 'qCom')) || 0,
      valorUnitario: parseFloat(getText(prod, 'vUnCom')) || 0,
      valor: parseFloat(getText(prod, 'vProd')) || 0,
      fase_obra_id: '',
    };
  });

  // Total
  const valorTotal = parseFloat(getText(doc, 'vNF')) || 0;

  // Crédito tributário ICMS (vICMS do total ICMSTot)
  const icmsTot = doc.getElementsByTagName('ICMSTot')[0];
  const valorCreditoICMS = icmsTot ? (parseFloat(getText(icmsTot, 'vICMS')) || 0) : 0;

  // Data de emissão (YYYY-MM-DD)
  let dataEmissao = '';
  if (dhEmi) {
    dataEmissao = dhEmi.substring(0, 10);
  }

  return {
    numero,
    serie,
    chave,
    dataEmissao,
    fornecedor: {
      cnpj,
      cnpjFormatado: formatCNPJ(cnpj),
      nome: xNome,
      cidade,
      estado,
      telefone,
      ie,
    },
    itens,
    valorTotal,
    valorCreditoICMS,
  };
}