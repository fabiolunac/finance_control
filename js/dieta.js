/* ============================================================
   Controle Pessoal — módulo Dieta.
   Comida: calculadora de calorias e macros. Alimentos: a tabela editável
   dos alimentos dela (macros por 100 g, no servidor).
   Cafeína: bebidas cadastradas em
   Configurações (ml da unidade e mg de cafeína por ml) e o que foi
   tomado no dia. Cada consumo guarda cópia do nome, ml e mg, então
   mudar ou apagar uma bebida não mexe no histórico.
   Usa do núcleo (script.js): registrarModulo, registrarAba,
   quandoAbrir, requisitar, mostrarNotificacao, removerComDesfazer.
   ============================================================ */

// Limite diário escolhido (a FDA cita ~400 mg/dia como o que adultos saudáveis
// costumam tolerar). Não é recomendação médica; é a régua da barra e do gráfico.
const LIMITE_CAFEINA_MG = 500;

const abaDietaComida = document.getElementById('aba-dieta-comida');
const secaoDietaComida = document.getElementById('secao-dieta-comida');
const abaDietaCafeina = document.getElementById('aba-dieta-cafeina');
const secaoDietaCafeina = document.getElementById('secao-dieta-cafeina');

const cafeinaHojeTotal = document.getElementById('cafeina-hoje-total');
const cafeinaHojeSub = document.getElementById('cafeina-hoje-sub');
const cafeinaHojeBarra = document.getElementById('cafeina-hoje-barra');
const cafeinaHojeLista = document.getElementById('cafeina-hoje-lista');
const cafeinaRapidoBotoes = document.getElementById('cafeina-rapido-botoes');
const cafeinaSemBebida = document.getElementById('cafeina-sem-bebida');
const cafeinaGrafico = document.getElementById('cafeina-grafico');
const cafeinaMesNome = document.getElementById('cafeina-mes-nome');
const cafeinaMesResumo = document.getElementById('cafeina-mes-resumo');
const cafeinaDiaEscolhido = document.getElementById('cafeina-dia-escolhido');
const cafeinaDiaLista = document.getElementById('cafeina-dia-lista');

const gavetaCafeina = document.getElementById('gaveta-cafeina');
const gavetaCafeinaTitulo = document.getElementById('gaveta-cafeina-titulo');
const formCafeina = document.getElementById('form-cafeina');
const cafeinaBebida = document.getElementById('cafeina-bebida');
const cafeinaMl = document.getElementById('cafeina-ml');
const cafeinaQuando = document.getElementById('cafeina-quando');
const cafeinaPrevia = document.getElementById('cafeina-previa');
const botaoSalvarCafeina = document.getElementById('botao-salvar-cafeina');
const botaoExcluirCafeina = document.getElementById('botao-excluir-cafeina');
const erroCafeina = document.getElementById('erro-cafeina');

const listaBebidas = document.getElementById('lista-bebidas');
const formBebida = document.getElementById('form-bebida');

let bebidas = [];
let consumosCafeina = [];
let consumoEditando = null;
const consumosRemovendo = new Set();
const bebidasRemovendo = new Set();

async function carregarDieta() {
  erro.hidden = true;
  try {
    const [respostaBebidas, respostaConsumos] = await Promise.all([
      requisitar('GET', '/api/bebidas', null, 'Erro ao carregar as bebidas.'),
      requisitar('GET', '/api/cafeina', null, 'Erro ao carregar a cafeína.'),
    ]);
    bebidas = (await respostaBebidas.json()).bebidas.filter((b) => !bebidasRemovendo.has(b.id));
    consumosCafeina = (await respostaConsumos.json()).consumos.filter((c) => !consumosRemovendo.has(c.id));
    renderizarCafeina();
    renderizarBebidas();
  } catch (e) {
    mostrarErro(e.message);
  }
}

// ---------- Contas e formatação ----------

const mgDe = (bebida, ml) => ml * bebida.CafeinaPorMl;
const textoMg = (mg) => `${Math.round(mg).toLocaleString('pt-BR')} mg`;
const textoMl = (ml) => `${Math.round(ml).toLocaleString('pt-BR')} ml`;
const numeroParaCampo = (n) => String(n).replace('.', ',');

// "2026-09-30T14:05", no fuso local, como o input datetime-local usa
function agoraLocal() {
  const agora = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${formatarIso(agora)}T${p(agora.getHours())}:${p(agora.getMinutes())}`;
}

function consumosDeHoje() {
  const hoje = formatarIso(new Date());
  return consumosCafeina.filter((c) => c.DataHora.startsWith(hoje));
}

// ---------- Tela de cafeína ----------

function renderizarCafeina() {
  const hoje = consumosDeHoje();
  const total = hoje.reduce((soma, c) => soma + c.Cafeina, 0);

  cafeinaHojeTotal.textContent = textoMg(total);
  cafeinaHojeSub.textContent = `de ${textoMg(LIMITE_CAFEINA_MG)} de limite · ` +
    `${hoje.length} ${hoje.length === 1 ? 'bebida' : 'bebidas'}`;

  const fracao = total / LIMITE_CAFEINA_MG;
  cafeinaHojeBarra.style.width = `${Math.min(fracao, 1) * 100}%`;
  cafeinaHojeBarra.className = 'progresso-barra ' +
    (fracao >= 1 ? 'progresso-critico' : fracao >= 0.7 ? 'progresso-alerta' : 'progresso-ok');

  cafeinaHojeLista.innerHTML = '';
  hoje.forEach((consumo) => cafeinaHojeLista.appendChild(itemConsumo(consumo)));

  renderizarBotoesRapidos();
  renderizarGraficoCafeina();
}

// Linha de uma bebida (hora, ml e mg); tocar abre a gaveta pra editar
function itemConsumo(consumo) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'mini-lista-item';
  const textos = document.createElement('span');
  textos.className = 'parcela-textos';
  const nome = document.createElement('span');
  nome.className = 'parcela-descricao';
  nome.textContent = consumo.Bebida;
  const info = document.createElement('span');
  info.className = 'parcela-info';
  info.textContent = `${consumo.DataHora.slice(11, 16)} · ${textoMl(consumo.Ml)}`;
  textos.append(nome, info);
  const mg = document.createElement('span');
  mg.className = 'mini-lista-valor';
  mg.textContent = textoMg(consumo.Cafeina);
  item.append(textos, mg);
  item.addEventListener('click', () => abrirGavetaCafeina(consumo));
  return item;
}

// ---------- Gráfico de cafeína por dia ----------

let mesCafeina = mesAtual();
let diaCafeinaEscolhido = null; // dia do mês tocado no gráfico

// Colunas verticais (uma por dia) e uma linha tracejada na altura do limite
function renderizarGraficoCafeina() {
  const mes = mesCafeina;
  const [ano, m] = mes.split('-').map(Number);
  const nome = nomeMes(mes);
  cafeinaMesNome.textContent = nome.charAt(0).toUpperCase() + nome.slice(1);

  const totais = {}; // dia do mês → mg
  consumosCafeina
    .filter((c) => c.DataHora.slice(0, 7) === mes)
    .forEach((c) => {
      const dia = Number(c.DataHora.slice(8, 10));
      totais[dia] = (totais[dia] || 0) + c.Cafeina;
    });

  // Escala com folga acima do maior valor, e nunca abaixo do limite (a linha sempre aparece)
  const maior = Math.max(0, ...Object.values(totais));
  const escala = Math.max(maior, LIMITE_CAFEINA_MG) * 1.1;
  const diasNoMes = new Date(ano, m, 0).getDate();
  const hoje = formatarIso(new Date());
  if (diaCafeinaEscolhido && !totais[diaCafeinaEscolhido]) diaCafeinaEscolhido = null;

  const area = document.createElement('div');
  area.className = 'cafeina-area';
  const linha = document.createElement('div');
  linha.className = 'cafeina-limite';
  linha.style.bottom = `${(LIMITE_CAFEINA_MG / escala) * 100}%`;
  const rotuloLinha = document.createElement('span');
  rotuloLinha.textContent = textoMg(LIMITE_CAFEINA_MG);
  linha.appendChild(rotuloLinha);
  area.appendChild(linha);

  const eixo = document.createElement('div');
  eixo.className = 'cafeina-eixo';

  for (let dia = 1; dia <= diasNoMes; dia += 1) {
    const total = totais[dia] || 0;
    const iso = `${mes}-${String(dia).padStart(2, '0')}`;
    const coluna = document.createElement(total ? 'button' : 'div');
    coluna.className = 'cafeina-coluna';
    if (total) {
      coluna.type = 'button';
      coluna.title = `${formatarData(iso).slice(0, 5)}: ${textoMg(total)}`;
      coluna.setAttribute('aria-label', coluna.title);
      coluna.classList.toggle('cafeina-coluna-escolhida', dia === diaCafeinaEscolhido);
      coluna.addEventListener('click', () => {
        diaCafeinaEscolhido = diaCafeinaEscolhido === dia ? null : dia;
        renderizarGraficoCafeina();
      });
    }
    const barra = document.createElement('div');
    barra.className = 'cafeina-barra';
    barra.classList.toggle('cafeina-barra-acima', total > LIMITE_CAFEINA_MG);
    barra.style.height = `${(total / escala) * 100}%`;
    coluna.appendChild(barra);
    area.appendChild(coluna);

    // Número só no dia 1 e de 5 em 5, pra caber no celular; hoje sempre
    const marca = document.createElement('span');
    const ehHoje = iso === hoje;
    marca.textContent = dia === 1 || dia % 5 === 0 || ehHoje ? String(dia) : '';
    marca.classList.toggle('cafeina-eixo-hoje', ehHoje);
    eixo.appendChild(marca);
  }

  cafeinaGrafico.innerHTML = '';
  cafeinaGrafico.append(area, eixo);

  renderizarDiaCafeina(mes, totais);

  const dias = Object.keys(totais).length;
  if (!dias) {
    cafeinaMesResumo.textContent = 'Nenhum registro neste mês';
    return;
  }
  const soma = Object.values(totais).reduce((a, b) => a + b, 0);
  const acima = Object.values(totais).filter((t) => t > LIMITE_CAFEINA_MG).length;
  cafeinaMesResumo.textContent = `Média ${textoMg(soma / dias)} por dia com registro · ` +
    `${acima} ${acima === 1 ? 'dia' : 'dias'} acima de ${textoMg(LIMITE_CAFEINA_MG)}`;
}

// Dia tocado no gráfico: total e a lista das bebidas, igual à de hoje
function renderizarDiaCafeina(mes, totais) {
  cafeinaDiaLista.innerHTML = '';
  cafeinaDiaLista.hidden = !diaCafeinaEscolhido;
  if (!diaCafeinaEscolhido) {
    cafeinaDiaEscolhido.textContent = '';
    return;
  }

  const iso = `${mes}-${String(diaCafeinaEscolhido).padStart(2, '0')}`;
  const doDia = consumosCafeina
    .filter((c) => c.DataHora.startsWith(iso))
    .sort((a, b) => a.DataHora.localeCompare(b.DataHora));
  cafeinaDiaEscolhido.textContent = `${formatarData(iso).slice(0, 5)}: ${textoMg(totais[diaCafeinaEscolhido])} · ` +
    `${doDia.length} ${doDia.length === 1 ? 'bebida' : 'bebidas'}`;
  doDia.forEach((consumo) => cafeinaDiaLista.appendChild(itemConsumo(consumo)));
}

document.getElementById('cafeina-mes-anterior').addEventListener('click', () => {
  mesCafeina = somarMeses(mesCafeina, -1);
  diaCafeinaEscolhido = null;
  renderizarGraficoCafeina();
});

document.getElementById('cafeina-mes-proximo').addEventListener('click', () => {
  mesCafeina = somarMeses(mesCafeina, 1);
  diaCafeinaEscolhido = null;
  renderizarGraficoCafeina();
});

// Um botão por bebida: um toque registra uma unidade agora
function renderizarBotoesRapidos() {
  cafeinaSemBebida.hidden = bebidas.length > 0;
  cafeinaRapidoBotoes.innerHTML = '';
  bebidas.forEach((bebida) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'cafeina-rapido-botao';
    const nome = document.createElement('span');
    nome.className = 'cafeina-rapido-nome';
    nome.textContent = bebida.Nome;
    const info = document.createElement('span');
    info.className = 'cafeina-rapido-info';
    info.textContent = `${textoMl(bebida.Ml)} · ${textoMg(mgDe(bebida, bebida.Ml))}`;
    botao.append(nome, info);
    botao.addEventListener('click', () => registrarRapido(bebida, botao));
    cafeinaRapidoBotoes.appendChild(botao);
  });
}

async function registrarRapido(bebida, botao) {
  erro.hidden = true;
  botao.disabled = true;
  const consumo = {
    DataHora: agoraLocal(),
    BebidaId: bebida.id,
    Bebida: bebida.Nome,
    Ml: bebida.Ml,
    Cafeina: mgDe(bebida, bebida.Ml),
  };
  try {
    const resposta = await requisitar('POST', '/api/cafeina', consumo, 'Erro ao registrar a bebida.');
    const { id } = await resposta.json();
    mostrarNotificacao(`${bebida.Nome} registrado · ${textoMg(consumo.Cafeina)}`, 'Desfazer', async () => {
      try {
        await requisitar('DELETE', `/api/cafeina/${id}`, null, 'Erro ao desfazer.');
      } catch (e) {
        mostrarErro(e.message);
      }
      carregarDieta();
    }, 5000);
    await carregarDieta();
  } catch (e) {
    mostrarErro(e.message);
  } finally {
    botao.disabled = false;
  }
}

document.getElementById('botao-ir-bebidas').addEventListener('click', irParaBebidas);

function irParaBebidas() {
  selecionarAba(abaConfiguracoes);
  document.getElementById('cartao-bebidas').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- Gaveta de consumo ----------

// Opções do select: as bebidas cadastradas e, ao editar um consumo cuja
// bebida foi apagada, uma opção com a cópia que ele guardou
function preencherOpcoesBebida(consumo) {
  cafeinaBebida.innerHTML = '';
  bebidas.forEach((bebida) => {
    const opcao = document.createElement('option');
    opcao.value = String(bebida.id);
    opcao.textContent = bebida.Nome;
    cafeinaBebida.appendChild(opcao);
  });
  if (consumo && !bebidas.some((b) => b.id === consumo.BebidaId)) {
    const opcao = document.createElement('option');
    opcao.value = 'copia';
    opcao.textContent = `${consumo.Bebida} (removida)`;
    cafeinaBebida.appendChild(opcao);
  }
}

// Bebida escolhida, com o mg/ml; na opção "copia", o mg/ml sai do consumo
function bebidaEscolhida() {
  if (cafeinaBebida.value === 'copia' && consumoEditando) {
    return {
      id: null,
      Nome: consumoEditando.Bebida,
      Ml: consumoEditando.Ml,
      CafeinaPorMl: consumoEditando.Ml > 0 ? consumoEditando.Cafeina / consumoEditando.Ml : 0,
    };
  }
  return bebidas.find((b) => String(b.id) === cafeinaBebida.value) || null;
}

function abrirGavetaCafeina(consumo = null) {
  consumoEditando = consumo;
  erroCafeina.hidden = true;
  gavetaCafeinaTitulo.textContent = consumo ? 'Editar consumo' : 'Registrar cafeína';
  botaoSalvarCafeina.textContent = consumo ? 'Salvar' : 'Registrar';
  botaoExcluirCafeina.hidden = !consumo;
  preencherOpcoesBebida(consumo);

  if (consumo) {
    cafeinaBebida.value = bebidas.some((b) => b.id === consumo.BebidaId) ? String(consumo.BebidaId) : 'copia';
    cafeinaMl.value = numeroParaCampo(consumo.Ml);
    cafeinaQuando.value = consumo.DataHora;
  } else {
    const bebida = bebidaEscolhida();
    cafeinaMl.value = bebida ? numeroParaCampo(bebida.Ml) : '';
    cafeinaQuando.value = agoraLocal();
  }

  atualizarPreviaCafeina();
  gavetaCafeina.showModal();
}

function atualizarPreviaCafeina() {
  const bebida = bebidaEscolhida();
  const ml = lerValor(cafeinaMl.value);
  cafeinaPrevia.textContent = bebida && ml > 0 ? `${textoMg(mgDe(bebida, ml))} de cafeína` : '';
}

// Trocou a bebida: a quantidade vira a unidade dela
cafeinaBebida.addEventListener('change', () => {
  const bebida = bebidaEscolhida();
  if (bebida) cafeinaMl.value = numeroParaCampo(bebida.Ml);
  atualizarPreviaCafeina();
});
cafeinaMl.addEventListener('input', atualizarPreviaCafeina);

async function salvarConsumo(evento) {
  evento.preventDefault();
  erroCafeina.hidden = true;

  const bebida = bebidaEscolhida();
  const ml = lerValor(cafeinaMl.value);
  if (!bebida) return;
  if (!(ml > 0)) {
    erroCafeina.textContent = 'Quantidade inválida. Use os ml, como 473.';
    erroCafeina.hidden = false;
    return;
  }
  if (!cafeinaQuando.value) return;

  const consumo = {
    DataHora: cafeinaQuando.value.slice(0, 16),
    BebidaId: bebida.id,
    Bebida: bebida.Nome,
    Ml: ml,
    Cafeina: mgDe(bebida, ml),
  };

  const editando = consumoEditando;
  botaoSalvarCafeina.disabled = true;
  try {
    if (editando) {
      await requisitar('PUT', `/api/cafeina/${editando.id}`, consumo, 'Erro ao salvar.');
    } else {
      await requisitar('POST', '/api/cafeina', consumo, 'Erro ao registrar.');
    }
    gavetaCafeina.close();
    mostrarNotificacao(editando ? 'Consumo atualizado' : `${bebida.Nome} registrado · ${textoMg(consumo.Cafeina)}`);
    await carregarDieta();
  } catch (e) {
    erroCafeina.textContent = e.message;
    erroCafeina.hidden = false;
  } finally {
    botaoSalvarCafeina.disabled = false;
  }
}

formCafeina.addEventListener('submit', salvarConsumo);
document.getElementById('botao-fechar-cafeina').addEventListener('click', () => gavetaCafeina.close());
gavetaCafeina.addEventListener('click', (evento) => {
  if (evento.target === gavetaCafeina) gavetaCafeina.close();
});

botaoExcluirCafeina.addEventListener('click', () => {
  const consumo = consumoEditando;
  gavetaCafeina.close();
  removerComDesfazer(`${consumo.Bebida} removido`, {
    tirar: () => {
      consumosRemovendo.add(consumo.id);
      consumosCafeina = consumosCafeina.filter((c) => c.id !== consumo.id);
      renderizarCafeina();
    },
    devolver: () => {
      consumosRemovendo.delete(consumo.id);
      consumosCafeina = [...consumosCafeina, consumo]
        .sort((a, b) => b.DataHora.localeCompare(a.DataHora) || b.id - a.id);
      renderizarCafeina();
    },
    enviar: async () => {
      try {
        await requisitar('DELETE', `/api/cafeina/${consumo.id}`, null, 'Erro ao remover.');
        consumosRemovendo.delete(consumo.id);
      } catch (e) {
        // Não saiu do servidor: tira da lista de removendo antes de recarregar
        consumosRemovendo.delete(consumo.id);
        mostrarErro(e.message);
        carregarDieta();
      }
    },
  });
});

// ---------- Bebidas (em Configurações) ----------

function lerCamposBebida(nome, ml, mg) {
  return { Nome: nome.value.trim(), Ml: lerValor(ml.value), CafeinaPorMl: lerValor(mg.value) };
}

function bebidaValida(bebida) {
  return bebida.Nome && bebida.Ml > 0 && bebida.CafeinaPorMl >= 0;
}

function criarCampoBebida(valor, rotulo, texto) {
  const campo = document.createElement('input');
  campo.type = 'text';
  campo.required = true;
  campo.autocomplete = 'off';
  campo.value = valor;
  campo.setAttribute('aria-label', rotulo);
  if (!texto) campo.inputMode = 'decimal';
  return campo;
}

function renderizarBebidas() {
  listaBebidas.innerHTML = '';
  bebidas.forEach((bebida) => {
    const form = document.createElement('form');
    form.className = 'pendente';

    const info = document.createElement('div');
    info.className = 'pendente-info';
    const nome = document.createElement('span');
    nome.className = 'pendente-local';
    nome.textContent = `${bebida.Nome} · ${textoMg(mgDe(bebida, bebida.Ml))} por unidade`;
    const remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'botao-remover';
    remover.textContent = '×';
    remover.setAttribute('aria-label', `Remover ${bebida.Nome}`);
    remover.addEventListener('click', () => removerBebida(bebida));
    info.append(nome, remover);

    const campoNome = criarCampoBebida(bebida.Nome, 'Nome da bebida', true);
    const campoMl = criarCampoBebida(numeroParaCampo(bebida.Ml), 'Ml de uma unidade');
    const campoMg = criarCampoBebida(numeroParaCampo(bebida.CafeinaPorMl), 'Cafeína em mg por ml');
    const salvar = document.createElement('button');
    salvar.type = 'submit';
    salvar.className = 'botao-primario';
    salvar.textContent = 'Salvar';

    const campos = document.createElement('div');
    campos.className = 'cartao-campos';
    campos.append(campoNome, campoMl, campoMg, salvar);
    form.append(info, campos);

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const dados = lerCamposBebida(campoNome, campoMl, campoMg);
      if (!bebidaValida(dados)) {
        mostrarErro('Confira a bebida: ml maior que zero e mg/ml como 0,338.');
        return;
      }
      salvar.disabled = true;
      try {
        await requisitar('PUT', `/api/bebidas/${bebida.id}`, dados, 'Erro ao salvar a bebida.');
        mostrarNotificacao('Bebida atualizada');
        await carregarDieta();
      } catch (e) {
        mostrarErro(e.message);
      } finally {
        salvar.disabled = false;
      }
    });

    listaBebidas.appendChild(form);
  });
}

formBebida.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = lerCamposBebida(
    document.getElementById('bebida-nome'),
    document.getElementById('bebida-ml'),
    document.getElementById('bebida-mg'));
  if (!bebidaValida(dados)) {
    mostrarErro('Confira a bebida: ml maior que zero e mg/ml como 0,338.');
    return;
  }
  erro.hidden = true;
  try {
    await requisitar('POST', '/api/bebidas', dados, 'Erro ao gravar a bebida.');
    formBebida.reset();
    mostrarNotificacao(`${dados.Nome} adicionada · ${textoMg(mgDe(dados, dados.Ml))} por unidade`);
    await carregarDieta();
  } catch (e) {
    mostrarErro(e.message);
  }
});

function removerBebida(bebida) {
  erro.hidden = true;
  removerComDesfazer(`${bebida.Nome} removida`, {
    tirar: () => {
      bebidasRemovendo.add(bebida.id);
      bebidas = bebidas.filter((b) => b.id !== bebida.id);
      renderizarBebidas();
      renderizarCafeina();
    },
    devolver: () => {
      bebidasRemovendo.delete(bebida.id);
      bebidas = [...bebidas, bebida].sort((a, b) => a.Nome.localeCompare(b.Nome));
      renderizarBebidas();
      renderizarCafeina();
    },
    enviar: async () => {
      try {
        await requisitar('DELETE', `/api/bebidas/${bebida.id}`, null, 'Erro ao remover a bebida.');
        bebidasRemovendo.delete(bebida.id);
      } catch (e) {
        bebidasRemovendo.delete(bebida.id);
        mostrarErro(e.message);
        carregarDieta();
      }
    },
  });
}

// ---------- Comida: calculadora de calorias ----------

// Os alimentos (macros por 100 g) vêm do servidor e se editam na aba
// Alimentos. A lista da refeição fica no aparelho (localStorage): é uma
// conta, não um histórico. Cada item guarda o id do alimento, então
// renomear ou corrigir um alimento atualiza a conta.
const CHAVE_CALCULADORA = 'dieta-calculadora';

const calcKcal = document.getElementById('calc-kcal');
const calcSub = document.getElementById('calc-sub');
const calcDivisao = document.getElementById('calc-divisao');
const formCalc = document.getElementById('form-calc');
const calcAlimento = document.getElementById('calc-alimento');
const calcQtd = document.getElementById('calc-qtd');
const calcUnidade = document.getElementById('calc-unidade');
const calcPrevia = document.getElementById('calc-previa');
const calcLista = document.getElementById('calc-lista');
const calcVazio = document.getElementById('calc-vazio');
const botaoCalcLimpar = document.getElementById('botao-calc-limpar');

const MACROS = [
  { chave: 'p', id: 'proteina', kcalPorG: 4 },
  { chave: 'c', id: 'carbo', kcalPorG: 4 },
  { chave: 'g', id: 'gordura', kcalPorG: 9 },
];

let alimentos = [];
const alimentosRemovendo = new Set();
let itensCalc = lerItensCalc();

async function carregarAlimentos() {
  erro.hidden = true;
  try {
    const resposta = await requisitar('GET', '/api/alimentos', null, 'Erro ao carregar os alimentos.');
    alimentos = (await resposta.json()).alimentos.filter((a) => !alimentosRemovendo.has(a.id));
    aoMudarAlimentos();
  } catch (e) {
    mostrarErro(e.message);
  }
}

// Depois de qualquer mudança na lista: calculadora e tabela se redesenham
function aoMudarAlimentos() {
  preencherOpcoesAlimento();
  atualizarPreviaCalc();
  renderizarCalculadora();
  renderizarTabelaAlimentos();
}

function lerItensCalc() {
  try {
    const itens = JSON.parse(localStorage.getItem(CHAVE_CALCULADORA) || '[]');
    return Array.isArray(itens) ? itens : [];
  } catch {
    return [];
  }
}

function guardarItensCalc() {
  localStorage.setItem(CHAVE_CALCULADORA, JSON.stringify(itensCalc));
}

// Compara sem acento e sem maiúscula: "feijao" acha "Feijão"
// (semAcento é do script.js)
const normalizarBusca = (texto) => semAcento(texto).toLowerCase().trim();

// Nome exato; senão, o único alimento que contém o que foi digitado
function acharAlimento(texto) {
  const busca = normalizarBusca(texto);
  if (!busca) return null;
  const exato = alimentos.find((a) => normalizarBusca(a.Nome) === busca);
  if (exato) return exato;
  const parecidos = alimentos.filter((a) => normalizarBusca(a.Nome).includes(busca));
  return parecidos.length === 1 ? parecidos[0] : null;
}

// Item da calculadora → alimento; itens antigos só têm o nome
function alimentoDoItem(item) {
  return alimentos.find((a) => (item.id ? a.id === item.id : a.Nome === item.nome)) || null;
}

// Macros e kcal de uma quantidade em gramas
function macrosDe(alimento, gramas) {
  const f = gramas / 100;
  return { kcal: alimento.Kcal * f, p: alimento.Proteina * f, c: alimento.Carbo * f, g: alimento.Gordura * f };
}

const textoKcal = (kcal) => `${Math.round(kcal).toLocaleString('pt-BR')} kcal`;
const textoGramas = (g) => `${g.toLocaleString('pt-BR', { maximumFractionDigits: g < 10 ? 1 : 0 })} g`;

function textoQuantidade(item) {
  if (item.unidade === 'g') return textoGramas(item.gramas);
  const qtd = item.qtd.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return `${qtd} ${item.unidade} (${textoGramas(item.gramas)})`;
}

const textoMacros = (m) => `P ${textoGramas(m.p)} · C ${textoGramas(m.c)} · G ${textoGramas(m.g)}`;

function preencherOpcoesAlimento() {
  const lista = document.getElementById('opcoes-alimento');
  lista.innerHTML = '';
  alimentos.forEach((alimento) => {
    const opcao = document.createElement('option');
    opcao.value = alimento.Nome;
    lista.appendChild(opcao);
  });
}

// Unidades do alimento escolhido: gramas sempre, mais as medidas caseiras dele
function preencherUnidades(alimento) {
  const anterior = calcUnidade.value;
  calcUnidade.innerHTML = '';
  const opcoes = [['g', 'gramas'], ...((alimento && alimento.Unidades) || []).map(([rotulo, g]) => [rotulo, `${rotulo} (${g} g)`])];
  opcoes.forEach(([valor, texto]) => {
    const opcao = document.createElement('option');
    opcao.value = valor;
    opcao.textContent = texto;
    calcUnidade.appendChild(opcao);
  });
  if (opcoes.some(([valor]) => valor === anterior)) calcUnidade.value = anterior;
}

// O que está no formulário, já em gramas; null se falta algo
function itemDoFormulario() {
  const alimento = acharAlimento(calcAlimento.value);
  const qtd = lerValor(calcQtd.value);
  if (!alimento || !(qtd > 0)) return null;
  const unidade = calcUnidade.value || 'g';
  const medida = (alimento.Unidades || []).find(([rotulo]) => rotulo === unidade);
  const gramas = medida ? qtd * medida[1] : qtd;
  return { alimento, item: { id: alimento.id, nome: alimento.Nome, qtd, unidade: medida ? unidade : 'g', gramas } };
}

function atualizarPreviaCalc() {
  const texto = calcAlimento.value.trim();
  const alimento = acharAlimento(texto);
  preencherUnidades(alimento);
  const escolhido = itemDoFormulario();
  if (escolhido) {
    const m = macrosDe(escolhido.alimento, escolhido.item.gramas);
    calcPrevia.textContent = `${textoKcal(m.kcal)} · ${textoMacros(m)}`;
  } else if (texto && !alimento) {
    calcPrevia.textContent = 'Escolha um alimento da lista';
  } else if (alimento) {
    calcPrevia.textContent = `100 g: ${textoKcal(alimento.Kcal)} · ${textoMacros(macrosDe(alimento, 100))}`;
  } else {
    calcPrevia.textContent = '';
  }
}

calcAlimento.addEventListener('input', atualizarPreviaCalc);
calcQtd.addEventListener('input', atualizarPreviaCalc);
calcUnidade.addEventListener('change', atualizarPreviaCalc);

formCalc.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const escolhido = itemDoFormulario();
  if (!escolhido) {
    calcPrevia.textContent = acharAlimento(calcAlimento.value)
      ? 'Quantidade inválida. Use um número, como 150.'
      : 'Escolha um alimento da lista';
    return;
  }
  itensCalc.push(escolhido.item);
  guardarItensCalc();
  formCalc.reset();
  atualizarPreviaCalc();
  renderizarCalculadora();
  calcAlimento.focus();
});

botaoCalcLimpar.addEventListener('click', () => {
  const antes = itensCalc;
  itensCalc = [];
  guardarItensCalc();
  renderizarCalculadora();
  mostrarNotificacao('Calculadora limpa', 'Desfazer', () => {
    itensCalc = antes;
    guardarItensCalc();
    renderizarCalculadora();
  }, 5000);
});

function renderizarCalculadora() {
  const total = { kcal: 0, p: 0, c: 0, g: 0 };
  calcLista.innerHTML = '';

  itensCalc.forEach((item, indice) => {
    const alimento = alimentoDoItem(item);
    if (!alimento) return; // apagado, ou a lista ainda não chegou
    const m = macrosDe(alimento, item.gramas);
    Object.keys(total).forEach((k) => { total[k] += m[k]; });

    const linha = document.createElement('div');
    linha.className = 'mini-lista-item calc-item';
    const textos = document.createElement('span');
    textos.className = 'parcela-textos';
    const nome = document.createElement('span');
    nome.className = 'parcela-descricao';
    nome.textContent = alimento.Nome;
    const info = document.createElement('span');
    info.className = 'parcela-info';
    info.textContent = `${textoQuantidade(item)} · ${textoMacros(m)}`;
    textos.append(nome, info);
    const kcal = document.createElement('span');
    kcal.className = 'mini-lista-valor';
    kcal.textContent = textoKcal(m.kcal);
    const remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'botao-remover';
    remover.textContent = '×';
    remover.setAttribute('aria-label', `Remover ${alimento.Nome}`);
    remover.addEventListener('click', () => {
      itensCalc.splice(indice, 1);
      guardarItensCalc();
      renderizarCalculadora();
    });
    linha.append(textos, kcal, remover);
    calcLista.appendChild(linha);
  });

  const n = calcLista.children.length;
  calcVazio.hidden = n > 0;
  botaoCalcLimpar.hidden = n === 0;
  calcKcal.textContent = textoKcal(total.kcal);
  calcSub.textContent = n ? `${n} ${n === 1 ? 'alimento' : 'alimentos'}` : 'Adicione alimentos abaixo';

  // % de cada macro nas calorias que vêm dos macros (4/4/9 kcal por g)
  const kcalMacros = MACROS.reduce((soma, macro) => soma + total[macro.chave] * macro.kcalPorG, 0);
  calcDivisao.innerHTML = '';
  MACROS.forEach((macro) => {
    const fracao = kcalMacros > 0 ? (total[macro.chave] * macro.kcalPorG) / kcalMacros : 0;
    document.getElementById(`calc-${macro.id}`).textContent = textoGramas(total[macro.chave]);
    document.getElementById(`calc-${macro.id}-pct`).textContent = kcalMacros > 0 ? `${Math.round(fracao * 100)}% das kcal` : '';
    const faixa = document.createElement('span');
    faixa.className = `calc-divisao-${macro.id}`;
    faixa.style.width = `${fracao * 100}%`;
    calcDivisao.appendChild(faixa);
  });
  calcDivisao.hidden = kcalMacros === 0;
}

preencherUnidades(null);
renderizarCalculadora();

// ---------- Alimentos: tabela editável ----------

const abaDietaAlimentos = document.getElementById('aba-dieta-alimentos');
const secaoDietaAlimentos = document.getElementById('secao-dieta-alimentos');
const corpoAlimentos = document.getElementById('corpo-alimentos');
const buscaAlimentos = document.getElementById('busca-alimentos');
const alimentosVazio = document.getElementById('alimentos-vazio');
const formNovoAlimento = document.getElementById('form-novo-alimento');

// Colunas editáveis, na ordem da tabela
const CAMPOS_ALIMENTO = [
  { chave: 'Nome', rotulo: 'Nome', texto: true },
  { chave: 'Kcal', rotulo: 'kcal por 100 g' },
  { chave: 'Proteina', rotulo: 'Proteína (g por 100 g)' },
  { chave: 'Carbo', rotulo: 'Carboidrato (g por 100 g)' },
  { chave: 'Gordura', rotulo: 'Gordura (g por 100 g)' },
];

// Lê os campos de uma linha; null (com a mensagem) se algo não serve
function lerAlimento(campos) {
  const dados = {};
  for (const { chave, texto } of CAMPOS_ALIMENTO) {
    dados[chave] = texto ? campos[chave].value.trim() : lerValor(campos[chave].value);
  }
  if (!dados.Nome) return { erro: 'O alimento precisa de um nome.' };
  if (!(dados.Kcal >= 0)) return { erro: 'Kcal inválida. Use um número, como 128.' };
  for (const chave of ['Proteina', 'Carbo', 'Gordura']) {
    if (!(dados[chave] >= 0 && dados[chave] <= 100)) {
      return { erro: 'Macros em gramas por 100 g: um número de 0 a 100, como 2,5.' };
    }
  }
  return { dados };
}

function criarCampoAlimento({ chave, rotulo, texto }, valor) {
  const campo = document.createElement('input');
  campo.type = 'text';
  campo.autocomplete = 'off';
  campo.className = `alimentos-campo alimentos-campo-${chave.toLowerCase()}`;
  campo.value = valor;
  campo.setAttribute('aria-label', rotulo);
  if (!texto) campo.inputMode = 'decimal';
  return campo;
}

function renderizarTabelaAlimentos() {
  const busca = normalizarBusca(buscaAlimentos.value);
  const visiveis = alimentos.filter((a) => !busca || normalizarBusca(a.Nome).includes(busca));
  corpoAlimentos.innerHTML = '';
  alimentosVazio.hidden = visiveis.length > 0;
  alimentosVazio.textContent = alimentos.length ? 'Nenhum alimento com esse nome.' : 'Nenhum alimento cadastrado.';

  visiveis.forEach((alimento) => {
    const linha = document.createElement('tr');
    const campos = {};
    CAMPOS_ALIMENTO.forEach((def) => {
      const celula = document.createElement('td');
      const valor = def.texto ? alimento[def.chave] : numeroParaCampo(alimento[def.chave]);
      campos[def.chave] = criarCampoAlimento(def, valor);
      celula.appendChild(campos[def.chave]);
      linha.appendChild(celula);
    });

    const celulaAcoes = document.createElement('td');
    const remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'botao-remover';
    remover.textContent = '×';
    remover.setAttribute('aria-label', `Remover ${alimento.Nome}`);
    remover.addEventListener('click', () => removerAlimento(alimento));
    celulaAcoes.appendChild(remover);
    linha.appendChild(celulaAcoes);

    // Grava sozinho quando um campo da linha muda (ao sair dele ou apertar Enter)
    Object.values(campos).forEach((campo) => {
      campo.addEventListener('change', () => salvarAlimento(alimento, campos, linha));
      campo.addEventListener('keydown', (evento) => {
        if (evento.key === 'Enter') campo.blur();
      });
    });

    corpoAlimentos.appendChild(linha);
  });
}

async function salvarAlimento(alimento, campos, linha) {
  const { dados, erro: problema } = lerAlimento(campos);
  linha.classList.toggle('alimentos-linha-erro', Boolean(problema));
  if (problema) {
    mostrarErro(problema);
    return;
  }
  erro.hidden = true;
  try {
    await requisitar('PUT', `/api/alimentos/${alimento.id}`, dados, 'Erro ao salvar o alimento.');
    Object.assign(alimento, dados);
    mostrarNotificacao(`${dados.Nome} salvo`);
    // Não redesenha a tabela pra não tirar o foco do próximo campo
    preencherOpcoesAlimento();
    atualizarPreviaCalc();
    renderizarCalculadora();
  } catch (e) {
    linha.classList.add('alimentos-linha-erro');
    mostrarErro(e.message);
  }
}

function removerAlimento(alimento) {
  erro.hidden = true;
  removerComDesfazer(`${alimento.Nome} removido`, {
    tirar: () => {
      alimentosRemovendo.add(alimento.id);
      alimentos = alimentos.filter((a) => a.id !== alimento.id);
      aoMudarAlimentos();
    },
    devolver: () => {
      alimentosRemovendo.delete(alimento.id);
      alimentos = [...alimentos, alimento].sort((a, b) => a.Nome.localeCompare(b.Nome, 'pt-BR'));
      aoMudarAlimentos();
    },
    enviar: async () => {
      try {
        await requisitar('DELETE', `/api/alimentos/${alimento.id}`, null, 'Erro ao remover o alimento.');
        alimentosRemovendo.delete(alimento.id);
      } catch (e) {
        alimentosRemovendo.delete(alimento.id);
        mostrarErro(e.message);
        carregarAlimentos();
      }
    },
  });
}

formNovoAlimento.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const campos = {};
  CAMPOS_ALIMENTO.forEach(({ chave }) => { campos[chave] = formNovoAlimento.elements[`novo-${chave.toLowerCase()}`]; });
  const { dados, erro: problema } = lerAlimento(campos);
  if (problema) {
    mostrarErro(problema);
    return;
  }
  erro.hidden = true;
  try {
    await requisitar('POST', '/api/alimentos', dados, 'Erro ao gravar o alimento.');
    formNovoAlimento.reset();
    mostrarNotificacao(`${dados.Nome} adicionado`);
    await carregarAlimentos();
  } catch (e) {
    mostrarErro(e.message);
  }
});

buscaAlimentos.addEventListener('input', renderizarTabelaAlimentos);

// ---------- Cadastro no núcleo ----------

registrarAba(abaDietaComida, secaoDietaComida, carregarAlimentos);
registrarAba(abaDietaAlimentos, secaoDietaAlimentos, carregarAlimentos);
registrarAba(abaDietaCafeina, secaoDietaCafeina, carregarDieta);
quandoAbrir(abaConfiguracoes, carregarDieta);

registrarModulo({
  id: 'dieta',
  nome: 'Dieta',
  icone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7c-2.5-2-6-1.5-7 1.5-1.2 3.6 1 9.5 4 11 1.2.6 2 .2 3-.3 1 .5 1.8.9 3 .3 3-1.5 5.2-7.4 4-11-1-3-4.5-3.5-7-1.5z"/><path d="M12 7c0-2 1-3.5 3-4"/></svg>',
  abaInicial: abaDietaCafeina,
  // Na Comida, o "+" vai pro campo do alimento; em Alimentos, pro cadastro
  // de um novo; na Cafeína, sem bebida cadastrada, leva pro cadastro
  aoAdicionar: () => {
    if (!secaoDietaComida.hidden) {
      calcAlimento.focus();
      calcAlimento.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (!secaoDietaAlimentos.hidden) {
      formNovoAlimento.elements['novo-nome'].focus();
      formNovoAlimento.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (bebidas.length) abrirGavetaCafeina();
    else irParaBebidas();
  },
  aoAtualizar: () => {
    carregarDieta();
    carregarAlimentos();
  },
});
