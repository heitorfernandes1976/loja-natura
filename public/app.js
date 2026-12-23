(() => {
  'use strict';

  const cfg = Object.assign({ nome: 'Sabonetes Tododia', whatsapp: '', contatos: [] }, window.LOJA_CONFIG);
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const CHAVE = 'loja-natura-sacola-v1';

  const $ = (seletor) => document.querySelector(seletor);

  function el(tag, props = {}, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    for (const f of filhos.flat()) if (f != null) e.append(f);
    return e;
  }

  let produtos = [];
  let categoriaAtiva = 'Todos';
  let sacola = {}; // id -> quantidade
  const cartoes = new Map(); // id -> { botao, estoque }
  let focoAnterior = null;

  const porId = (id) => produtos.find((p) => p.id === id);
  const qtd = (id) => sacola[id] || 0;
  const totalItens = () => Object.values(sacola).reduce((a, b) => a + b, 0);
  const totalValor = () =>
    Object.entries(sacola).reduce((soma, [id, q]) => soma + q * porId(id).preco, 0);

  /* ---------- Persistência ---------- */
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(sacola)); } catch (_) { /* modo privado */ }
  }

  function carregar() {
    let bruto = {};
    try { bruto = JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch (_) { bruto = {}; }
    const limpa = {};
    for (const p of produtos) {
      const q = Math.min(parseInt(bruto[p.id], 10) || 0, p.estoque);
      if (q > 0) limpa[p.id] = q;
    }
    sacola = limpa;
  }

  /* ---------- Vitrine ---------- */
  function unidade(p) {
    return p.unidade || 'unidade';
  }

  function unidadePlural(p) {
    return p.unidadePlural || `${unidade(p)}s`;
  }

  function textoEstoque(p) {
    if (p.estoque <= 0) return 'Esgotado';
    if (p.estoque === 1) return `Última ${unidade(p)}!`;
    return `Restam ${p.estoque} ${unidadePlural(p)}`;
  }

  function criarCartao(p) {
    const foto = p.imagem
      ? el('img', { src: p.imagem, alt: `${p.linha} ${p.nome}`, loading: 'lazy' })
      : el('div', { class: 'sem-foto', style: `--cor:${p.cor || '#d9cbb8'}` },
          el('span', { text: `${p.nome} · foto em breve` }));

    const estoque = el('p', {
      class: 'estoque' + (p.estoque <= 0 ? ' esgotado' : p.estoque <= 2 ? ' pouco' : ''),
      text: textoEstoque(p),
    });
    const botao = el('button', { class: 'adicionar', type: 'button', onclick: () => alterar(p.id, 1) });

    cartoes.set(p.id, { botao });

    return el('article', { class: 'cartao' },
      el('div', { class: 'foto' }, foto),
      el('div', { class: 'cartao-corpo' },
        el('p', { class: 'linha-produto', text: p.linha }),
        el('h3', { text: p.nome }),
        el('p', { class: 'descricao', text: p.descricao }),
        el('p', { class: 'preco' }, brl.format(p.preco), el('small', { text: ` / ${unidade(p)}` })),
        estoque,
        botao
      )
    );
  }

  function desenharFiltros() {
    const barra = $('#filtros');
    if (!barra) return;
    const categorias = ['Todos', ...new Set(produtos.map((p) => p.categoria).filter(Boolean))];
    if (categorias.length <= 2) {
      barra.replaceChildren();
      return;
    }
    barra.replaceChildren(
      ...categorias.map((cat) =>
        el('button', {
          type: 'button',
          role: 'tab',
          class: 'filtro',
          'aria-selected': String(categoriaAtiva === cat),
          text: cat,
          onclick: () => {
            categoriaAtiva = cat;
            desenharFiltros();
            desenharVitrine();
            atualizarBotoes();
          },
        })
      )
    );
  }

  function desenharVitrine() {
    const grade = $('#grade');
    const visiveis = categoriaAtiva === 'Todos'
      ? produtos
      : produtos.filter((p) => p.categoria === categoriaAtiva);
    cartoes.clear();
    grade.replaceChildren(...visiveis.map(criarCartao));
  }

  function atualizarBotoes() {
    for (const p of produtos) {
      const ref = cartoes.get(p.id);
      if (!ref) continue;
      const { botao } = ref;
      const noLimite = qtd(p.id) >= p.estoque;
      botao.disabled = noLimite;
      botao.textContent = p.estoque <= 0
        ? 'Esgotado'
        : noLimite ? 'Todo o estoque na sacola' : 'Adicionar à sacola';
    }
  }

  /* ---------- Sacola ---------- */
  function alterar(id, delta) {
    const p = porId(id);
    if (!p) return;
    const nova = Math.max(0, Math.min(p.estoque, qtd(id) + delta));
    if (nova === 0) delete sacola[id]; else sacola[id] = nova;
    salvar();
    atualizar();
  }

  function remover(id) {
    delete sacola[id];
    salvar();
    atualizar();
  }

  function desenharSacola() {
    const lista = $('#itens');
    const ids = Object.keys(sacola);

    $('#vazia').hidden = ids.length > 0;
    $('#pedido').hidden = ids.length === 0;

    lista.replaceChildren(...ids.map((id) => {
      const p = porId(id);
      const q = sacola[id];
      return el('li', { class: 'item' },
        el('div', { class: 'item-info' },
          el('strong', { text: p.nome }),
          el('span', { class: 'suave', text: `${brl.format(p.preco)} cada` })
        ),
        el('span', { class: 'subtotal', text: brl.format(q * p.preco) }),
        el('div', { class: 'qtd' },
          el('button', { type: 'button', 'aria-label': `Diminuir ${p.nome}`, text: '−', onclick: () => alterar(id, -1) }),
          el('output', { text: String(q), 'aria-label': `Quantidade de ${p.nome}` }),
          el('button', { type: 'button', 'aria-label': `Aumentar ${p.nome}`, text: '+', disabled: q >= p.estoque, onclick: () => alterar(id, 1) })
        ),
        el('button', { class: 'remover', type: 'button', text: 'Remover', 'aria-label': `Remover ${p.nome}`, onclick: () => remover(id) })
      );
    }));

    $('#total').textContent = brl.format(totalValor());
  }

  function atualizar() {
    $('#contador').textContent = String(totalItens());
    atualizarBotoes();
    desenharSacola();
    $('#erro').textContent = '';
  }

  function abrirSacola() {
    focoAnterior = document.activeElement;
    $('#fundo').hidden = false;
    const painel = $('#sacola');
    painel.classList.add('aberta');
    painel.setAttribute('aria-hidden', 'false');
    $('#fechar-sacola').focus();
  }

  function fecharSacola() {
    $('#fundo').hidden = true;
    const painel = $('#sacola');
    painel.classList.remove('aberta');
    painel.setAttribute('aria-hidden', 'true');
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  /* ---------- Pedido por WhatsApp ---------- */
  function montarMensagem(nome, obs) {
    const linhas = Object.entries(sacola).map(([id, q]) => {
      const p = porId(id);
      return `• ${q}x ${p.nome} — ${brl.format(q * p.preco)}`;
    });
    return [
      'Olá! Gostaria de fazer um pedido:',
      '',
      ...linhas,
      '',
      `Total: ${brl.format(totalValor())}`,
      '',
      `Nome: ${nome}`,
      obs ? `Observações: ${obs}` : null,
    ].filter((linha) => linha !== null).join('\n');
  }

  function obterContatos() {
    if (Array.isArray(cfg.contatos) && cfg.contatos.length > 0) {
      return cfg.contatos.filter((c) => c && c.whatsapp);
    }
    const numero = String(cfg.whatsapp || '').replace(/\D/g, '');
    return numero ? [{ nome: '', whatsapp: numero }] : [];
  }

  function montarBotoesWhatsApp() {
    const grupo = $('#enviar-grupo');
    const contatos = obterContatos();

    if (contatos.length === 0) {
      grupo.replaceChildren(
        el('button', { type: 'submit', class: 'botao botao-whats', text: 'Enviar pedido pelo WhatsApp' })
      );
      return;
    }

    if (contatos.length === 1) {
      const c = contatos[0];
      const rotulo = c.nome ? `Enviar pelo WhatsApp (${c.nome})` : 'Enviar pedido pelo WhatsApp';
      grupo.replaceChildren(
        el('button', {
          type: 'submit',
          class: 'botao botao-whats',
          'data-whatsapp': c.whatsapp,
          'data-atendente': c.nome || '',
          text: rotulo,
        })
      );
      return;
    }

    grupo.replaceChildren(
      el('p', { class: 'enviar-titulo', text: 'Enviar pedido pelo WhatsApp para:' }),
      ...contatos.map((c) =>
        el('button', {
          type: 'submit',
          class: 'botao botao-whats',
          'data-whatsapp': c.whatsapp,
          'data-atendente': c.nome || '',
          text: `WhatsApp · ${c.nome}`,
        })
      )
    );
  }

  function enviarPedido(evento) {
    evento.preventDefault();
    if (totalItens() === 0) return;

    const nome = $('#nome').value.trim();
    if (!nome) {
      $('#erro').textContent = 'Informe seu nome para enviar o pedido.';
      $('#nome').focus();
      return;
    }

    const botaoClicado = evento.submitter;
    const obs = $('#obs').value.trim();
    const brutoNumero = (botaoClicado && botaoClicado.dataset && botaoClicado.dataset.whatsapp) || cfg.whatsapp || '';
    const atendente = (botaoClicado && botaoClicado.dataset && botaoClicado.dataset.atendente) || '';
    const numero = String(brutoNumero).replace(/\D/g, '');
    const texto = encodeURIComponent(montarMensagem(nome, obs));
    const url = numero ? `https://wa.me/${numero}?text=${texto}` : `https://wa.me/?text=${texto}`;

    window.open(url, '_blank', 'noopener');
    $('#aviso').textContent = atendente
      ? `O WhatsApp foi aberto para ${atendente} com o seu pedido. Confirme o envio por lá.`
      : 'O WhatsApp foi aberto com o seu pedido. Confirme o envio por lá.';
  }

  /* ---------- Inicialização ---------- */
  async function iniciar() {
    document.title = `${cfg.nome} · Sabonetes Natura Tododia`;
    $('#marca').textContent = cfg.nome;
    montarBotoesWhatsApp();

    $('#abrir-sacola').addEventListener('click', abrirSacola);
    $('#fechar-sacola').addEventListener('click', fecharSacola);
    $('#fundo').addEventListener('click', fecharSacola);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#sacola').classList.contains('aberta')) fecharSacola();
    });
    $('#pedido').addEventListener('submit', enviarPedido);
    $('#limpar').addEventListener('click', () => {
      sacola = {};
      salvar();
      $('#aviso').textContent = '';
      atualizar();
    });

    try {
      const resposta = await fetch('data/products.json', { cache: 'no-cache' });
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      produtos = await resposta.json();
    } catch (erro) {
      $('#grade').replaceChildren(el('p', { class: 'carregando', text: 'Não foi possível carregar os produtos. Tente recarregar a página.' }));
      console.error(erro);
      return;
    }

    carregar();
    desenharFiltros();
    desenharVitrine();
    atualizar();
  }

  iniciar();
})();
