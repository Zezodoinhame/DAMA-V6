'use client';
import { useState, useEffect, useRef } from 'react';

const fmtCur = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v);
const fmtCurFull = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const fmtNum = v => new Intl.NumberFormat('pt-BR').format(v);
const parseVal = s => parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;

// ========== API BCB - BOLETIM FOCUS ==========
const BCB_API = 'https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata';
async function fetchFocusData() {
  const nextYear = new Date().getFullYear() + 1;
  const results = {};
  for (const ind of ['Selic', 'IPCA', 'PIB Total', 'Câmbio']) {
    try {
      const r = await fetch(`${BCB_API}/ExpectativasMercadoAnuais?$filter=Indicador eq '${ind}' and DataReferencia eq '${nextYear}'&$orderby=Data desc&$top=1&$format=json`);
      const d = await r.json();
      if (d.value?.[0]) results[ind] = { mediana: d.value[0].Mediana };
    } catch (e) {}
  }
  return results;
}

async function fetchCDI() {
  try {
    const r = await fetch('https://api.bcb.gov.br/dados/serie/bcdata.sgs.4189/dados/ultimos/1?formato=json');
    const d = await r.json();
    return d?.[0] ? { valor: parseFloat(d[0].valor) } : null;
  } catch (e) { return null; }
}

// ========== BRAPI - Ações e FIIs da B3 ==========
async function fetchBrapiQuote(ticker) {
  try {
    const r = await fetch(`https://brapi.dev/api/quote/${ticker}?token=demo`);
    const d = await r.json();
    if (d.results?.[0]) {
      const q = d.results[0];
      return {
        ticker: q.symbol,
        nome: q.shortName || q.longName || ticker,
        preco: q.regularMarketPrice,
        variacao: q.regularMarketChangePercent,
        volume: q.regularMarketVolume,
        dy: q.dividendYield
      };
    }
  } catch (e) { console.log('BRAPI error:', e); }
  return null;
}

// Base de cotações fallback
const cotacoesDB = {
  'PETR4': { nome: 'PETROBRAS PN', preco: 37.50, variacao: 1.2 },
  'VALE3': { nome: 'VALE ON', preco: 58.80, variacao: -0.8 },
  'ITUB4': { nome: 'ITAU UNIBANCO PN', preco: 32.40, variacao: 0.5 },
  'BBDC4': { nome: 'BRADESCO PN', preco: 12.80, variacao: -0.3 },
  'BBAS3': { nome: 'BANCO DO BRASIL ON', preco: 26.50, variacao: 0.9 },
  'ABEV3': { nome: 'AMBEV ON', preco: 11.20, variacao: -0.2 },
  'WEGE3': { nome: 'WEG ON', preco: 52.30, variacao: 1.5 },
  'RENT3': { nome: 'LOCALIZA ON', preco: 42.80, variacao: 0.7 },
  'SUZB3': { nome: 'SUZANO ON', preco: 54.60, variacao: -1.1 },
  'GGBR4': { nome: 'GERDAU PN', preco: 18.90, variacao: 0.4 },
  'EMBR3': { nome: 'EMBRAER ON', preco: 54.60, variacao: 2.3 },
  'B3SA3': { nome: 'B3 ON', preco: 10.80, variacao: -0.7 },
  'HGLG11': { nome: 'CGHG LOGÍSTICA FII', preco: 158.50, variacao: 0.3, dy: 8.5 },
  'MXRF11': { nome: 'MAXI RENDA FII', preco: 10.20, variacao: -0.2, dy: 12.1 },
  'XPLG11': { nome: 'XP LOG FII', preco: 98.40, variacao: 0.5, dy: 9.2 },
  'XPML11': { nome: 'XP MALLS FII', preco: 102.30, variacao: 0.4, dy: 8.8 },
  'VISC11': { nome: 'VINCI SHOPPING FII', preco: 115.60, variacao: 0.2, dy: 8.3 },
  'KNRI11': { nome: 'KINEA RENDA IMOB FII', preco: 142.80, variacao: 0.1, dy: 7.9 },
  'HGBS11': { nome: 'HEDGE BRASIL SHOP FII', preco: 198.50, variacao: 0.3, dy: 8.1 },
  'IRDM11': { nome: 'IRIDIUM RECEBÍVEIS FII', preco: 78.30, variacao: -0.4, dy: 11.5 },
  'KNCR11': { nome: 'KINEA RENDIMENTOS FII', preco: 102.40, variacao: 0.2, dy: 10.8 },
  'RECR11': { nome: 'REC RECEBÍVEIS FII', preco: 85.60, variacao: 0.1, dy: 11.2 },
  'BCFF11': { nome: 'BTG PACTUAL FOF FII', preco: 68.90, variacao: -0.3, dy: 10.5 },
};

// Fundos de investimento
const fundosDB = {
  '97929213000134': { nome: 'ALASKA BLACK FIC FIA II', tipo: 'Ações', gestor: 'Alaska Asset', rent: { mes: 2.1, ano: 18.5, m12: 22.3 }, pl: 850000000 },
  '29423059000185': { nome: 'VERDE AM DIVIDENDOS FIC FIA', tipo: 'Ações', gestor: 'Verde Asset', rent: { mes: 1.8, ano: 15.2, m12: 19.8 }, pl: 620000000 },
  '11314664000130': { nome: 'SPX NIMITZ FIC FIM', tipo: 'Multimercado', gestor: 'SPX Capital', rent: { mes: 1.2, ano: 14.8, m12: 16.5 }, pl: 2100000000 },
  '18391138000118': { nome: 'KAPITALO KAPPA FIC FIM', tipo: 'Multimercado', gestor: 'Kapitalo', rent: { mes: 0.9, ano: 12.5, m12: 14.2 }, pl: 1500000000 },
  '09143435000136': { nome: 'ADAM MACRO II FIC FIM', tipo: 'Multimercado', gestor: 'Adam Capital', rent: { mes: 1.1, ano: 13.8, m12: 15.9 }, pl: 980000000 },
  '73232530000139': { nome: 'VERDE AM FIC FIM', tipo: 'Multimercado', gestor: 'Verde Asset', rent: { mes: 1.15, ano: 14.5, m12: 16.2 }, pl: 3500000000 },
};

// Dados Trading Economics (macro)
const tradingEconomics = {
  brasil: { selic: { valor: 14.25, proj: '15.00% mar/2025' }, ipca: { valor: 4.87, proj: '4.40% 2025' }, pib: { valor: 2.8, proj: '2.0% 2025' }, desemprego: { valor: 6.2, proj: '6.5% 2025' } },
  eua: { fed: { valor: 4.50, proj: '4.00% jun/2025' }, cpi: { valor: 2.7, proj: 'Meta 2%' }, pib: { valor: 2.8, proj: '2.2% 2025' } },
  global: { ouro: 2650, petroleo: 72.50, dxy: 107.2 }
};

export default function Home() {
  const [portfolio, setPortfolio] = useState([{ id: 1, produto: '', taxa: '', juros: 'Mensal', tributacao: 'ISENTO', prazo: '2026', valor: '' }]);
  const [client, setClient] = useState({ nome: '', idade: '', dependentes: '', temDependentes: false, estadoCivil: 'Casado', perfilRisco: 'Moderado', horizonte: 'Longo Prazo' });
  const [acoes, setAcoes] = useState([]);
  const [fiis, setFiis] = useState([]);
  const [tickerInput, setTickerInput] = useState('');
  const [qtdInput, setQtdInput] = useState('100');
  const [fiiInput, setFiiInput] = useState('');
  const [qtdFiiInput, setQtdFiiInput] = useState('100');
  const [loadingTicker, setLoadingTicker] = useState(false);
  const [fundos, setFundos] = useState([]);
  const [cnpjInput, setCnpjInput] = useState('');
  const [valorFundoInput, setValorFundoInput] = useState('');
  const [erro, setErro] = useState('');
  const [generating, setGenerating] = useState(false);
  const [focus, setFocus] = useState(null);
  const [cdi, setCdi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('cliente');
  const [logoPreview, setLogoPreview] = useState(null);
  const logoRef = useRef(null);

  useEffect(() => { loadData(); }, []);
  const loadData = async () => { setLoading(true); const [f, c] = await Promise.all([fetchFocusData(), fetchCDI()]); setFocus(f || { Selic: { mediana: 15.0 }, IPCA: { mediana: 4.4 }, 'PIB Total': { mediana: 2.0 }, Câmbio: { mediana: 5.8 } }); setCdi(c || { valor: 14.25 }); setLoading(false); };

  const addRow = () => setPortfolio([...portfolio, { id: Date.now(), produto: '', taxa: '', juros: 'Mensal', tributacao: 'ISENTO', prazo: '2026', valor: '' }]);
  const removeRow = id => portfolio.length > 1 && setPortfolio(portfolio.filter(p => p.id !== id));
  const updateRow = (id, f, v) => setPortfolio(portfolio.map(p => p.id === id ? { ...p, [f]: v } : p));
  const updateClient = (f, v) => setClient(prev => ({ ...prev, [f]: v }));
  const handleLogoUpload = (e) => { const file = e.target.files[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setLogoPreview(reader.result); reader.readAsDataURL(file); } };

  // Adicionar ação - tenta BRAPI primeiro, depois fallback
  const addAcao = async () => {
    const ticker = tickerInput.toUpperCase().replace('.SA', '');
    if (!ticker) return;
    setLoadingTicker(true); setErro('');
    
    let data = await fetchBrapiQuote(ticker);
    if (!data && cotacoesDB[ticker]) {
      data = { ticker, ...cotacoesDB[ticker] };
    }
    
    if (data) {
      const qtd = parseInt(qtdInput) || 100;
      setAcoes([...acoes, { ...data, quantidade: qtd, valorTotal: data.preco * qtd }]);
      setTickerInput(''); setQtdInput('100');
    } else {
      setErro(`Ticker "${ticker}" não encontrado.`);
    }
    setLoadingTicker(false);
  };

  // Adicionar FII
  const addFii = async () => {
    const ticker = fiiInput.toUpperCase().replace('.SA', '');
    if (!ticker) return;
    setLoadingTicker(true); setErro('');
    
    let data = await fetchBrapiQuote(ticker);
    if (!data && cotacoesDB[ticker]) {
      data = { ticker, ...cotacoesDB[ticker] };
    }
    
    if (data) {
      const qtd = parseInt(qtdFiiInput) || 100;
      setFiis([...fiis, { ...data, quantidade: qtd, valorTotal: data.preco * qtd, dividendYield: data.dy || 9.5 }]);
      setFiiInput(''); setQtdFiiInput('100');
    } else {
      setErro(`FII "${ticker}" não encontrado.`);
    }
    setLoadingTicker(false);
  };

  // Adicionar fundo
  const addFundo = () => {
    const cnpj = cnpjInput.replace(/\D/g, '');
    if (!cnpj) return;
    const data = fundosDB[cnpj];
    if (data) {
      const valor = parseVal(valorFundoInput) || 10000;
      setFundos([...fundos, { cnpj, ...data, valorInvestido: valor }]);
      setCnpjInput(''); setValorFundoInput(''); setErro('');
    } else { setErro('CNPJ não encontrado na base.'); }
  };

  const total = portfolio.reduce((s, p) => s + parseVal(p.valor), 0);
  const totalAcoes = acoes.reduce((s, a) => s + (a.valorTotal || 0), 0);
  const totalFiis = fiis.reduce((s, f) => s + (f.valorTotal || 0), 0);
  const totalFundos = fundos.reduce((s, f) => s + (f.valorInvestido || 0), 0);
  const patrimonioTotal = total + totalAcoes + totalFiis + totalFundos;
  const isentos = portfolio.filter(p => p.tributacao === 'ISENTO').reduce((s, p) => s + parseVal(p.valor), 0) + totalFiis;
  const percIsento = patrimonioTotal > 0 ? Math.round((isentos / patrimonioTotal) * 100) : 0;
  const ativos = portfolio.filter(p => p.produto && parseVal(p.valor) > 0);
  const totalAtivos = ativos.length + acoes.length + fiis.length + fundos.length;
  const isValid = totalAtivos > 0 && patrimonioTotal > 0;

  const selic = focus?.Selic?.mediana || 15.0;
  const ipca = focus?.IPCA?.mediana || 4.4;
  const cambio = focus?.Câmbio?.mediana || 5.8;
  const cdiVal = cdi?.valor || 14.25;

  const projecoes = (() => {
    const anos = [2025, 2026, 2027, 2028, 2029, 2030, 2031];
    const taxas = { otimista: [0.155, 0.14, 0.13, 0.12, 0.115, 0.11, 0.105], base: [0.15, 0.1225, 0.105, 0.10, 0.10, 0.10, 0.10], conservador: [0.13, 0.11, 0.095, 0.085, 0.08, 0.08, 0.08] };
    let o = patrimonioTotal, b = patrimonioTotal, c = patrimonioTotal;
    return anos.map((ano, i) => { if (i > 0) { o *= (1 + taxas.otimista[i]); b *= (1 + taxas.base[i]); c *= (1 + taxas.conservador[i]); } return { ano, otimista: Math.round(o), base: Math.round(b), conservador: Math.round(c) }; });
  })();
  const projFinal = projecoes[projecoes.length - 1];

  const disclaimer = `Este relatório tem caráter meramente informativo e não constitui oferta, solicitação ou recomendação de compra ou venda de qualquer instrumento financeiro. Rentabilidade passada não representa garantia de rentabilidade futura. Antes de tomar qualquer decisão de investimento, consulte um profissional qualificado.`;

  // ========== GERAR PDF ==========
  const gerarPDF = async () => {
    setGenerating(true);
    try {
      const { jsPDF } = await import('jspdf');
      await import('jspdf-autotable');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 12;
      let y = 0;
      const NAVY = [44, 62, 80], GOLD = [201, 169, 97], PURPLE = [102, 126, 234], GREEN = [40, 167, 69], WHITE = [255, 255, 255], GRAY = [108, 117, 125], LIGHT = [248, 249, 250];
      const dataAtual = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

      const drawHeader = () => {
        pdf.setFillColor(...NAVY); pdf.rect(0, 0, W, 30, 'F');
        pdf.setFillColor(...GOLD); pdf.rect(0, 30, W, 2, 'F');
        // Logo menor
        if (logoPreview) { try { pdf.addImage(logoPreview, 'PNG', M, 6, 30, 18); } catch(e) {} }
        else { pdf.setTextColor(...WHITE); pdf.setFontSize(18); pdf.setFont('helvetica', 'bold'); pdf.text('DAMA', M, 16); pdf.setFontSize(8); pdf.setTextColor(...GOLD); pdf.text('INVESTIMENTOS', M, 22); }
        pdf.setTextColor(...WHITE); pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('Relatório de Portfólio', W - M, 12, { align: 'right' });
        pdf.setFontSize(10); pdf.text(client.nome || 'Cliente', W - M, 19, { align: 'right' });
        pdf.setFontSize(8); pdf.setTextColor(200, 200, 200); pdf.text(`Data: ${dataAtual}`, W - M, 25, { align: 'right' });
        y = 38;
      };
      const newPage = () => { pdf.addPage(); drawHeader(); };
      const checkY = (n) => { if (y + n > H - 20) { newPage(); return true; } return false; };
      const sectionTitle = (t) => { checkY(15); pdf.setFillColor(...GOLD); pdf.rect(M, y, W - M*2, 0.6, 'F'); y += 6; pdf.setTextColor(...NAVY); pdf.setFontSize(12); pdf.setFont('helvetica', 'bold'); pdf.text(t, M, y); y += 8; };

      drawHeader();

      // Cards resumo - AJUSTADOS para valores grandes
      const cardW = (W - M*2 - 12) / 4, cardH = 22;
      const cards = [['Patrimônio Total', fmtCur(patrimonioTotal), `${totalAtivos} ativos`], ['Rentabilidade', 'CDI + 2,50%', 'Média'], ['Prazo Médio', '4,5 anos', 'Venc.'], ['Benefício Fiscal', `${percIsento}%`, 'Isentos']];
      cards.forEach((c, i) => {
        const x = M + i * (cardW + 4);
        pdf.setFillColor(...PURPLE); pdf.roundedRect(x, y, cardW, cardH, 2, 2, 'F');
        pdf.setTextColor(...WHITE); pdf.setFontSize(7); pdf.setFont('helvetica', 'normal'); pdf.text(c[0].toUpperCase(), x + 3, y + 6);
        // Ajuste tamanho do valor baseado no comprimento
        const valorStr = c[1];
        const fontSize = valorStr.length > 15 ? 9 : valorStr.length > 12 ? 10 : 11;
        pdf.setFontSize(fontSize); pdf.setFont('helvetica', 'bold'); pdf.text(valorStr, x + 3, y + 14);
        pdf.setFontSize(6); pdf.setTextColor(220, 220, 255); pdf.text(c[2], x + 3, y + 19);
      });
      y += cardH + 10;

      // Renda Fixa
      if (ativos.length > 0) {
        sectionTitle('Composição da Carteira - Renda Fixa');
        const rfData = ativos.map(p => [p.produto, p.taxa, p.juros, p.tributacao, p.prazo, fmtCurFull(parseVal(p.valor))]);
        rfData.push(['', '', '', '', 'TOTAL', fmtCurFull(total)]);
        pdf.autoTable({ startY: y, head: [['Produto', 'Taxa', 'Juros', 'Trib.', 'Prazo', 'Valor']], body: rfData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 8 }, bodyStyles: { fontSize: 8 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, columnStyles: { 5: { halign: 'right' } } });
        y = pdf.lastAutoTable.finalY + 10;
      }

      // Ações
      if (acoes.length > 0) {
        checkY(40); sectionTitle('Carteira de Ações (B3/BRAPI)');
        const acoesData = acoes.map(a => [a.ticker, a.nome?.substring(0,20), fmtNum(a.quantidade), fmtCurFull(a.preco), `${a.variacao >= 0 ? '+' : ''}${a.variacao?.toFixed(2)}%`, fmtCurFull(a.valorTotal)]);
        acoesData.push(['', '', '', '', 'TOTAL', fmtCurFull(totalAcoes)]);
        pdf.autoTable({ startY: y, head: [['Ticker', 'Empresa', 'Qtd', 'Preço', 'Var.', 'Total']], body: acoesData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 8 }, bodyStyles: { fontSize: 8 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, columnStyles: { 5: { halign: 'right' } } });
        y = pdf.lastAutoTable.finalY + 10;
      }

      // FIIs
      if (fiis.length > 0) {
        checkY(40); sectionTitle('Fundos Imobiliários (B3/BRAPI)');
        const fiisData = fiis.map(f => [f.ticker, f.nome?.substring(0,20), fmtNum(f.quantidade), fmtCurFull(f.preco), `${f.dividendYield?.toFixed(1)}%`, fmtCurFull(f.valorTotal)]);
        fiisData.push(['', '', '', '', 'TOTAL', fmtCurFull(totalFiis)]);
        pdf.autoTable({ startY: y, head: [['Ticker', 'Nome', 'Qtd', 'Preço', 'DY', 'Total']], body: fiisData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 8 }, bodyStyles: { fontSize: 8 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, columnStyles: { 4: { textColor: GREEN }, 5: { halign: 'right' } } });
        y = pdf.lastAutoTable.finalY + 10;
      }

      // Fundos
      if (fundos.length > 0) {
        checkY(40); sectionTitle('Fundos de Investimento');
        const fundosData = fundos.map(f => [f.nome?.substring(0,25), f.tipo, `${f.rent.mes.toFixed(2)}%`, `${f.rent.ano.toFixed(2)}%`, `${f.rent.m12.toFixed(2)}%`, fmtCurFull(f.valorInvestido)]);
        fundosData.push(['', '', '', '', 'TOTAL', fmtCurFull(totalFundos)]);
        pdf.autoTable({ startY: y, head: [['Fundo', 'Tipo', 'Mês', 'Ano', '12M', 'Valor']], body: fundosData, theme: 'grid', headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 7 }, bodyStyles: { fontSize: 7 }, alternateRowStyles: { fillColor: LIGHT }, margin: { left: M, right: M }, columnStyles: { 0: { cellWidth: 50 }, 5: { halign: 'right' } } });
        y = pdf.lastAutoTable.finalY + 10;
      }

      // Cenário Macro
      newPage();
      sectionTitle('Análise Macroeconômica');
      pdf.setFontSize(9); pdf.setTextColor(...GRAY); pdf.text('Fontes: Banco Central (Focus), Trading Economics', M, y); y += 8;
      
      pdf.setTextColor(...NAVY); pdf.setFontSize(10); pdf.setFont('helvetica', 'bold'); pdf.text('BRASIL', M, y); y += 6;
      const macroBR = [['SELIC', `${tradingEconomics.brasil.selic.valor}%`, tradingEconomics.brasil.selic.proj], ['IPCA', `${tradingEconomics.brasil.ipca.valor}%`, tradingEconomics.brasil.ipca.proj], ['PIB', `${tradingEconomics.brasil.pib.valor}%`, tradingEconomics.brasil.pib.proj], ['Desemprego', `${tradingEconomics.brasil.desemprego.valor}%`, tradingEconomics.brasil.desemprego.proj]];
      const mCardW = (W - M*2 - 12) / 4;
      macroBR.forEach((m, i) => { const x = M + i * (mCardW + 4); pdf.setFillColor(...LIGHT); pdf.roundedRect(x, y, mCardW, 18, 2, 2, 'F'); pdf.setTextColor(...PURPLE); pdf.setFontSize(7); pdf.setFont('helvetica', 'bold'); pdf.text(m[0], x + 3, y + 6); pdf.setTextColor(...NAVY); pdf.setFontSize(12); pdf.text(m[1], x + 3, y + 13); pdf.setTextColor(...GRAY); pdf.setFontSize(5); pdf.setFont('helvetica', 'normal'); pdf.text(m[2], x + 3, y + 17); });
      y += 26;

      pdf.setTextColor(...NAVY); pdf.setFontSize(10); pdf.setFont('helvetica', 'bold'); pdf.text('ESTADOS UNIDOS', M, y); y += 6;
      const macroEUA = [['Fed Rate', `${tradingEconomics.eua.fed.valor}%`, tradingEconomics.eua.fed.proj], ['CPI', `${tradingEconomics.eua.cpi.valor}%`, tradingEconomics.eua.cpi.proj], ['PIB', `${tradingEconomics.eua.pib.valor}%`, tradingEconomics.eua.pib.proj]];
      macroEUA.forEach((m, i) => { const x = M + i * (mCardW + 4); pdf.setFillColor(...LIGHT); pdf.roundedRect(x, y, mCardW, 18, 2, 2, 'F'); pdf.setTextColor(...PURPLE); pdf.setFontSize(7); pdf.setFont('helvetica', 'bold'); pdf.text(m[0], x + 3, y + 6); pdf.setTextColor(...NAVY); pdf.setFontSize(12); pdf.text(m[1], x + 3, y + 13); });
      y += 28;

      // Projeções
      sectionTitle('Projeção de Crescimento Patrimonial (2025-2031)');
      const chartH = 40, barW = 18, gap = 5, startX = M + 8, maxVal = projFinal.otimista;
      projecoes.forEach((p, i) => {
        const x = startX + i * (barW + gap);
        const h1 = (p.otimista / maxVal) * chartH, h2 = (p.base / maxVal) * chartH, h3 = (p.conservador / maxVal) * chartH;
        pdf.setFillColor(...GREEN); pdf.rect(x, y + chartH - h1, barW/3, h1, 'F');
        pdf.setFillColor(...PURPLE); pdf.rect(x + barW/3, y + chartH - h2, barW/3, h2, 'F');
        pdf.setFillColor(255, 193, 7); pdf.rect(x + 2*barW/3, y + chartH - h3, barW/3, h3, 'F');
        pdf.setTextColor(...GRAY); pdf.setFontSize(7); pdf.text(String(p.ano), x + barW/2, y + chartH + 5, { align: 'center' });
      });
      y += chartH + 12;
      [['Otimista', GREEN], ['Base', PURPLE], ['Conservador', [255, 193, 7]]].forEach((l, i) => { pdf.setFillColor(...l[1]); pdf.rect(M + i * 45, y, 6, 3, 'F'); pdf.setTextColor(...GRAY); pdf.setFontSize(7); pdf.text(l[0], M + i * 45 + 8, y + 2.5); });
      y += 12;

      // Cards cenários - AJUSTADOS
      const scW = (W - M*2 - 8) / 3;
      [[`OTIMISTA`, fmtCur(projFinal.otimista), `+${((projFinal.otimista/patrimonioTotal-1)*100).toFixed(0)}%`, GREEN], ['BASE', fmtCur(projFinal.base), `+${((projFinal.base/patrimonioTotal-1)*100).toFixed(0)}%`, PURPLE], ['CONSERV.', fmtCur(projFinal.conservador), `+${((projFinal.conservador/patrimonioTotal-1)*100).toFixed(0)}%`, [255, 193, 7]]].forEach((s, i) => {
        const x = M + i * (scW + 4);
        pdf.setFillColor(...s[3]); pdf.roundedRect(x, y, scW, 20, 2, 2, 'F');
        pdf.setTextColor(...WHITE); pdf.setFontSize(7); pdf.setFont('helvetica', 'normal'); pdf.text(s[0], x + 3, y + 6);
        pdf.setFontSize(11); pdf.setFont('helvetica', 'bold'); pdf.text(s[1], x + 3, y + 14);
        pdf.setFontSize(9); pdf.text(s[2], x + scW - 5, y + 14, { align: 'right' });
      });
      y += 28;

      // Alocação
      sectionTitle('Distribuição por Tipo de Ativo');
      const alocacoes = [];
      if (total > 0) alocacoes.push({ nome: 'Renda Fixa', valor: total, cor: PURPLE });
      if (totalAcoes > 0) alocacoes.push({ nome: 'Ações', valor: totalAcoes, cor: GREEN });
      if (totalFiis > 0) alocacoes.push({ nome: 'FIIs', valor: totalFiis, cor: [23, 162, 184] });
      if (totalFundos > 0) alocacoes.push({ nome: 'Fundos', valor: totalFundos, cor: [255, 193, 7] });
      alocacoes.forEach((a) => {
        const perc = ((a.valor / patrimonioTotal) * 100).toFixed(1);
        const barWidth = (a.valor / patrimonioTotal) * (W - M*2 - 70);
        pdf.setTextColor(...NAVY); pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.text(a.nome, M, y + 4);
        pdf.setFillColor(230, 230, 230); pdf.roundedRect(M + 40, y, W - M*2 - 70, 6, 1, 1, 'F');
        pdf.setFillColor(...a.cor); pdf.roundedRect(M + 40, y, barWidth, 6, 1, 1, 'F');
        pdf.setTextColor(...GRAY); pdf.setFontSize(8); pdf.text(`${fmtCur(a.valor)} (${perc}%)`, W - M, y + 4, { align: 'right' });
        y += 10;
      });
      y += 8;

      // Vantagens
      checkY(35);
      pdf.setFillColor(212, 237, 218); pdf.roundedRect(M, y, W - M*2, 18, 2, 2, 'F');
      pdf.setTextColor(21, 87, 36); pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.text(`${percIsento}% da carteira em ativos isentos de IR`, M + 8, y + 7);
      pdf.setFontSize(8); pdf.setFont('helvetica', 'normal'); pdf.text(`Valor isento: ${fmtCur(isentos)} | Economia estimada: ~${fmtCur(isentos * 0.15)}`, M + 8, y + 14);
      y += 24;

      // Disclaimer
      checkY(30);
      pdf.setFillColor(255, 243, 205); pdf.roundedRect(M, y, W - M*2, 22, 2, 2, 'F');
      pdf.setDrawColor(...GOLD); pdf.setLineWidth(0.4); pdf.line(M, y, M, y + 22);
      pdf.setTextColor(133, 100, 4); pdf.setFontSize(8); pdf.setFont('helvetica', 'bold'); pdf.text('Disclaimer', M + 4, y + 6);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(6);
      const dLines = pdf.splitTextToSize(disclaimer, W - M*2 - 8);
      pdf.text(dLines, M + 4, y + 11);

      // Footer
      const totalPages = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFillColor(...NAVY); pdf.rect(0, H - 12, W, 12, 'F');
        pdf.setTextColor(...WHITE); pdf.setFontSize(7); pdf.text('DAMA Investimentos | Private Banking | Dados: BCB Focus, BRAPI, Trading Economics', W/2, H - 5, { align: 'center' });
        pdf.text(`${i}/${totalPages}`, W - M, H - 5, { align: 'right' });
      }

      pdf.save(`DAMA-Relatorio-${client.nome || 'Cliente'}-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (e) { console.error(e); alert('Erro: ' + e.message); }
    setGenerating(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-amber-900/30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            {logoPreview ? <img src={logoPreview} alt="Logo" className="h-10 object-contain" /> : <div className="flex items-center gap-2"><div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-amber-700 rounded-lg flex items-center justify-center"><span className="text-white font-bold">D</span></div><div><h1 className="text-lg font-bold text-white">DAMA</h1><p className="text-amber-500 text-[10px] tracking-widest">PRIVATE BANKING</p></div></div>}
          </div>
          <button onClick={() => logoRef.current?.click()} className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded text-slate-400 hover:text-white text-xs">{logoPreview ? '✓ Logo' : '📷 Logo'}</button>
          <input ref={logoRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          {[['cliente', '👤 Cliente'], ['carteira', '💼 Renda Fixa'], ['acoes', '📈 Ações'], ['fiis', '🏢 FIIs'], ['fundos', '🏦 Fundos'], ['cenario', '🌍 Cenário']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${tab === id ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white' : 'bg-slate-800/50 text-slate-400 border border-slate-700'}`}>{label}</button>
          ))}
        </div>

        {erro && <div className="bg-red-900/30 border border-red-800 rounded-lg p-3 mb-4 text-red-400 text-sm flex justify-between items-center">{erro}<button onClick={() => setErro('')} className="text-red-400 hover:text-red-300">✕</button></div>}

        {tab === 'cliente' && (
          <div className="bg-slate-900/50 rounded-xl border border-slate-800 p-5">
            <h2 className="text-base font-semibold text-white mb-4">👤 Dados do Cliente</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div><label className="block text-slate-400 text-xs mb-1">Nome Completo</label><input type="text" value={client.nome} onChange={e => updateClient('nome', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="João da Silva" /></div>
              <div><label className="block text-slate-400 text-xs mb-1">Idade</label><input type="number" value={client.idade} onChange={e => updateClient('idade', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="45" /></div>
              <div><label className="block text-slate-400 text-xs mb-1">Estado Civil</label><select value={client.estadoCivil} onChange={e => updateClient('estadoCivil', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm">{['Solteiro', 'Casado', 'Divorciado', 'Viúvo', 'União Estável'].map(o => <option key={o}>{o}</option>)}</select></div>
              <div><label className="block text-slate-400 text-xs mb-1">Perfil de Risco</label><select value={client.perfilRisco} onChange={e => updateClient('perfilRisco', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm">{['Conservador', 'Moderado', 'Arrojado', 'Agressivo'].map(o => <option key={o}>{o}</option>)}</select></div>
              <div><label className="block text-slate-400 text-xs mb-1">Horizonte</label><select value={client.horizonte} onChange={e => updateClient('horizonte', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm">{['Curto Prazo (até 2 anos)', 'Médio Prazo (2-5 anos)', 'Longo Prazo (5+ anos)'].map(o => <option key={o}>{o}</option>)}</select></div>
            </div>
          </div>
        )}

        {tab === 'carteira' && (
          <div className="bg-slate-900/50 rounded-xl border border-slate-800 overflow-hidden">
            <div className="bg-slate-800/50 px-4 py-3 border-b border-slate-700 flex justify-between items-center"><h2 className="font-semibold text-white text-sm">💼 Renda Fixa</h2><button onClick={addRow} className="text-amber-400 text-xs">+ Adicionar</button></div>
            <div className="divide-y divide-slate-800/50">
              {portfolio.map(item => (
                <div key={item.id} className="p-3">
                  <div className="grid grid-cols-2 lg:grid-cols-12 gap-2 items-center">
                    <div className="col-span-2 lg:col-span-3"><input type="text" value={item.produto} onChange={e => updateRow(item.id, 'produto', e.target.value.toUpperCase())} placeholder="CRA BRF" className="w-full bg-slate-800/50 border border-slate-700 rounded px-2 py-2 text-white text-sm" /></div>
                    <div className="lg:col-span-2"><input type="text" value={item.taxa} onChange={e => updateRow(item.id, 'taxa', e.target.value)} placeholder="CDI + 3%" className="w-full bg-slate-800/50 border border-slate-700 rounded px-2 py-2 text-white text-sm" /></div>
                    <div className="lg:col-span-2"><select value={item.juros} onChange={e => updateRow(item.id, 'juros', e.target.value)} className="w-full bg-slate-800/50 border border-slate-700 rounded px-2 py-2 text-white text-sm">{['Mensal', 'Trimestral', 'Semestral', 'Anual', 'Bullet'].map(o => <option key={o}>{o}</option>)}</select></div>
                    <div className="lg:col-span-2"><select value={item.tributacao} onChange={e => updateRow(item.id, 'tributacao', e.target.value)} className={`w-full border rounded px-2 py-2 text-sm font-medium ${item.tributacao === 'ISENTO' ? 'bg-emerald-900/30 border-emerald-700 text-emerald-400' : 'bg-amber-900/30 border-amber-700 text-amber-400'}`}>{['ISENTO', 'REGRESSIVA'].map(o => <option key={o}>{o}</option>)}</select></div>
                    <div className="lg:col-span-1"><input type="text" value={item.prazo} onChange={e => updateRow(item.id, 'prazo', e.target.value)} placeholder="2030" maxLength={4} className="w-full bg-slate-800/50 border border-slate-700 rounded px-2 py-2 text-white text-sm text-center" /></div>
                    <div className="lg:col-span-2 flex gap-1"><input type="text" value={item.valor} onChange={e => updateRow(item.id, 'valor', e.target.value)} placeholder="80.000" className="flex-1 bg-slate-800/50 border border-slate-700 rounded px-2 py-2 text-white text-sm text-right" /><button onClick={() => removeRow(item.id)} disabled={portfolio.length === 1} className="p-2 text-slate-500 hover:text-red-400 disabled:opacity-30">✕</button></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-slate-800 bg-slate-800/30 flex items-center justify-end"><span className="text-slate-400 text-sm mr-2">Total:</span><span className="text-xl font-bold text-emerald-400">{fmtCurFull(total)}</span></div>
          </div>
        )}

        {tab === 'acoes' && (
          <div className="bg-slate-900/50 rounded-xl border border-slate-800 p-5">
            <h2 className="text-base font-semibold text-white mb-2">📈 Ações (B3 via BRAPI)</h2>
            <p className="text-slate-400 text-xs mb-3">Digite o ticker (PETR4, VALE3, ITUB4...) e quantidade</p>
            <div className="flex gap-2 mb-4 flex-wrap">
              <input type="text" value={tickerInput} onChange={e => setTickerInput(e.target.value.toUpperCase())} placeholder="Ticker" className="flex-1 min-w-[100px] bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" onKeyDown={e => e.key === 'Enter' && addAcao()} />
              <input type="number" value={qtdInput} onChange={e => setQtdInput(e.target.value)} placeholder="Qtd" className="w-20 bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm text-center" />
              <button onClick={addAcao} disabled={loadingTicker} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{loadingTicker ? '...' : 'Add'}</button>
            </div>
            {acoes.length > 0 ? (
              <table className="w-full text-sm"><thead><tr className="text-slate-400 text-xs border-b border-slate-700"><th className="text-left py-2">Ticker</th><th className="text-left py-2">Empresa</th><th className="text-right py-2">Qtd</th><th className="text-right py-2">Preço</th><th className="text-right py-2">Var.</th><th className="text-right py-2">Total</th><th></th></tr></thead>
                <tbody>{acoes.map((a, i) => <tr key={i} className="border-b border-slate-800/50"><td className="py-2 font-bold text-white">{a.ticker}</td><td className="py-2 text-slate-400 text-xs">{a.nome?.substring(0,18)}</td><td className="py-2 text-right text-white">{fmtNum(a.quantidade)}</td><td className="py-2 text-right text-white">{fmtCurFull(a.preco)}</td><td className={`py-2 text-right ${a.variacao >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{a.variacao >= 0 ? '+' : ''}{a.variacao?.toFixed(2)}%</td><td className="py-2 text-right font-bold text-white">{fmtCurFull(a.valorTotal)}</td><td><button onClick={() => setAcoes(acoes.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-400">✕</button></td></tr>)}<tr className="bg-slate-800/30"><td colSpan="5" className="py-2 text-right font-bold text-white">TOTAL</td><td className="py-2 text-right font-bold text-emerald-400">{fmtCurFull(totalAcoes)}</td><td></td></tr></tbody></table>
            ) : <div className="text-center py-8 text-slate-500 text-sm">Nenhuma ação adicionada</div>}
          </div>
        )}

        {tab === 'fiis' && (
          <div className="bg-slate-900/50 rounded-xl border border-slate-800 p-5">
            <h2 className="text-base font-semibold text-white mb-2">🏢 FIIs (B3 via BRAPI)</h2>
            <p className="text-slate-400 text-xs mb-3">Digite o ticker (HGLG11, MXRF11, XPLG11...) e quantidade</p>
            <div className="flex gap-2 mb-4 flex-wrap">
              <input type="text" value={fiiInput} onChange={e => setFiiInput(e.target.value.toUpperCase())} placeholder="Ticker" className="flex-1 min-w-[100px] bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" onKeyDown={e => e.key === 'Enter' && addFii()} />
              <input type="number" value={qtdFiiInput} onChange={e => setQtdFiiInput(e.target.value)} placeholder="Qtd" className="w-20 bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm text-center" />
              <button onClick={addFii} disabled={loadingTicker} className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{loadingTicker ? '...' : 'Add'}</button>
            </div>
            {fiis.length > 0 ? (
              <table className="w-full text-sm"><thead><tr className="text-slate-400 text-xs border-b border-slate-700"><th className="text-left py-2">Ticker</th><th className="text-left py-2">Nome</th><th className="text-right py-2">Qtd</th><th className="text-right py-2">Preço</th><th className="text-right py-2">DY</th><th className="text-right py-2">Total</th><th></th></tr></thead>
                <tbody>{fiis.map((f, i) => <tr key={i} className="border-b border-slate-800/50"><td className="py-2 font-bold text-white">{f.ticker}</td><td className="py-2 text-slate-400 text-xs">{f.nome?.substring(0,18)}</td><td className="py-2 text-right text-white">{fmtNum(f.quantidade)}</td><td className="py-2 text-right text-white">{fmtCurFull(f.preco)}</td><td className="py-2 text-right text-emerald-400">{f.dividendYield?.toFixed(1)}%</td><td className="py-2 text-right font-bold text-white">{fmtCurFull(f.valorTotal)}</td><td><button onClick={() => setFiis(fiis.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-400">✕</button></td></tr>)}<tr className="bg-slate-800/30"><td colSpan="5" className="py-2 text-right font-bold text-white">TOTAL</td><td className="py-2 text-right font-bold text-emerald-400">{fmtCurFull(totalFiis)}</td><td></td></tr></tbody></table>
            ) : <div className="text-center py-8 text-slate-500 text-sm">Nenhum FII adicionado</div>}
          </div>
        )}

        {tab === 'fundos' && (
          <div className="bg-slate-900/50 rounded-xl border border-slate-800 p-5">
            <h2 className="text-base font-semibold text-white mb-2">🏦 Fundos de Investimento</h2>
            <p className="text-slate-400 text-xs mb-3">CNPJs: Alaska (97929213000134), Verde (29423059000185), SPX (11314664000130)</p>
            <div className="flex gap-2 mb-4 flex-wrap">
              <input type="text" value={cnpjInput} onChange={e => setCnpjInput(e.target.value)} placeholder="CNPJ" className="flex-1 min-w-[150px] bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" />
              <input type="text" value={valorFundoInput} onChange={e => setValorFundoInput(e.target.value)} placeholder="Valor" className="w-28 bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" />
              <button onClick={addFundo} className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium">Add</button>
            </div>
            {fundos.length > 0 ? (
              <table className="w-full text-sm"><thead><tr className="text-slate-400 text-xs border-b border-slate-700"><th className="text-left py-2">Fundo</th><th className="text-left py-2">Tipo</th><th className="text-right py-2">Mês</th><th className="text-right py-2">Ano</th><th className="text-right py-2">12M</th><th className="text-right py-2">Valor</th><th></th></tr></thead>
                <tbody>{fundos.map((f, i) => <tr key={i} className="border-b border-slate-800/50"><td className="py-2"><div className="font-bold text-white text-xs">{f.nome?.substring(0,22)}</div><div className="text-slate-500 text-[10px]">{f.gestor}</div></td><td className="py-2 text-slate-400 text-xs">{f.tipo}</td><td className="py-2 text-right text-emerald-400">{f.rent.mes.toFixed(2)}%</td><td className="py-2 text-right text-emerald-400">{f.rent.ano.toFixed(2)}%</td><td className="py-2 text-right text-emerald-400">{f.rent.m12.toFixed(2)}%</td><td className="py-2 text-right font-bold text-white">{fmtCurFull(f.valorInvestido)}</td><td><button onClick={() => setFundos(fundos.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-400">✕</button></td></tr>)}<tr className="bg-slate-800/30"><td colSpan="5" className="py-2 text-right font-bold text-white">TOTAL</td><td className="py-2 text-right font-bold text-emerald-400">{fmtCurFull(totalFundos)}</td><td></td></tr></tbody></table>
            ) : <div className="text-center py-8 text-slate-500 text-sm">Nenhum fundo adicionado</div>}
          </div>
        )}

        {tab === 'cenario' && (
          <div className="bg-slate-900/50 rounded-xl border border-slate-800 p-5">
            <h2 className="text-base font-semibold text-white mb-4">🌍 Cenário Macroeconômico</h2>
            <p className="text-slate-500 text-xs mb-4">Fontes: Banco Central (Boletim Focus), Trading Economics</p>
            <h3 className="text-amber-400 font-medium text-sm mb-3">🇧🇷 BRASIL</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[['SELIC', `${tradingEconomics.brasil.selic.valor}%`, tradingEconomics.brasil.selic.proj, 'text-blue-400'], ['IPCA', `${tradingEconomics.brasil.ipca.valor}%`, tradingEconomics.brasil.ipca.proj, 'text-amber-400'], ['PIB', `${tradingEconomics.brasil.pib.valor}%`, tradingEconomics.brasil.pib.proj, 'text-emerald-400'], ['Desemprego', `${tradingEconomics.brasil.desemprego.valor}%`, tradingEconomics.brasil.desemprego.proj, 'text-purple-400']].map(([l, v, p, c], i) => <div key={i} className="bg-slate-800/50 rounded-lg p-3"><div className="text-slate-400 text-xs mb-1">{l}</div><div className={`text-xl font-bold ${c}`}>{v}</div><div className="text-slate-500 text-[10px] mt-1">{p}</div></div>)}
            </div>
            <h3 className="text-blue-400 font-medium text-sm mb-3">🇺🇸 ESTADOS UNIDOS</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
              {[['Fed Rate', `${tradingEconomics.eua.fed.valor}%`, tradingEconomics.eua.fed.proj], ['CPI', `${tradingEconomics.eua.cpi.valor}%`, tradingEconomics.eua.cpi.proj], ['PIB', `${tradingEconomics.eua.pib.valor}%`, tradingEconomics.eua.pib.proj]].map(([l, v, p], i) => <div key={i} className="bg-slate-800/50 rounded-lg p-3"><div className="text-slate-400 text-xs mb-1">{l}</div><div className="text-xl font-bold text-white">{v}</div><div className="text-slate-500 text-[10px] mt-1">{p}</div></div>)}
            </div>
            <div className="bg-amber-900/20 rounded-lg p-4 border border-amber-800/50"><h3 className="text-amber-400 font-semibold text-sm mb-2">⚠️ Disclaimer</h3><p className="text-amber-200/70 text-xs">{disclaimer}</p></div>
          </div>
        )}

        <div className="flex justify-center mt-6">
          <button onClick={gerarPDF} disabled={!isValid || generating} className={`flex items-center gap-2 px-8 py-3 rounded-lg font-semibold transition-all ${isValid && !generating ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg hover:scale-105' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}`}>
            {generating ? <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Gerando...</> : <><span>📄</span> Baixar PDF</>}
          </button>
        </div>
        {!isValid && <p className="text-center text-slate-500 text-xs mt-3">Adicione pelo menos um ativo para gerar o relatório.</p>}
        <div className="mt-8 text-center border-t border-slate-800 pt-4"><p className="text-slate-600 text-[10px]">DAMA Investimentos © 2025 | APIs: BCB Focus, BRAPI (B3), Trading Economics</p></div>
      </div>
    </div>
  );
}
