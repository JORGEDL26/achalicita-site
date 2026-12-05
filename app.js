// Endereço que recebe o cadastro (FormSubmit, modo AJAX). Vazio = prévia: nada é enviado.
// Sem JS, o formulário usa o action do HTML (sem /ajax) e volta para obrigado.html.
const FORM_ACTION = 'https://formsubmit.co/ajax/88d5c5b5b82f1d5fa8402a5f7d88c1df';
const TEMPO_LIMITE = 120000; // o FormSubmit pode levar mais de um minuto
const AVISO_DEMORA = 8000;

document.documentElement.classList.add('js');

/* Cartões do e-mail aparecem quando a amostra entra na tela */
(() => {
  const listas = document.querySelectorAll('.licitacoes');
  const secao = document.getElementById('amostra');
  if (!listas.length || !secao) return;
  const mostrar = () => listas.forEach((l) => l.classList.add('visivel'));
  if (!('IntersectionObserver' in window)) { mostrar(); return; }
  const obs = new IntersectionObserver((itens) => {
    if (itens.some((i) => i.isIntersecting)) { mostrar(); obs.disconnect(); }
  }, { rootMargin: '0px 0px -15% 0px' });
  obs.observe(secao);
})();

/* Abas da amostra por área. Sem JS, todas as áreas aparecem uma embaixo da outra. */
(() => {
  const lista = document.querySelector('.abas');
  if (!lista) return;
  const abas = [...lista.querySelectorAll('[role="tab"]')];
  const painel = (aba) => document.getElementById(aba.getAttribute('aria-controls'));
  function selecionar(alvo, focar) {
    abas.forEach((aba) => {
      const ativa = aba === alvo;
      aba.setAttribute('aria-selected', String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
      const p = painel(aba);
      p.hidden = !ativa;
      if (ativa) { p.classList.remove('trocou'); void p.offsetWidth; p.classList.add('trocou'); }
    });
    if (focar) alvo.focus();
  }
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => selecionar(aba, false));
    aba.addEventListener('keydown', (ev) => {
      const ir = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[ev.key];
      if (ir === undefined) return;
      ev.preventDefault();
      selecionar(abas[(ir + abas.length) % abas.length], true);
    });
  });
  abas.forEach((aba) => {
    const p = painel(aba);
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', aba.id);
    p.tabIndex = 0;
  });
  lista.hidden = false;
  selecionar(abas.find((a) => a.getAttribute('aria-selected') === 'true') || abas[0], false);
})();

/* Formulário de cadastro */
(() => {
  const form = document.getElementById('cadastro');
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const campos = {
    nome: $('nome'), empresa: $('empresa'), cnpj: $('cnpj'),
    whatsapp: $('whatsapp'), email: $('email'),
  };
  const nichos = form.querySelector('.nichos');
  const aceite = form.elements.aceite;
  const status = $('cadastro-status');
  const botao = form.querySelector('.btn-enviar');
  const textoBotao = botao.textContent;
  form.noValidate = true; // com JS, a validação é a nossa; sem JS, vale a do navegador

  // CNPJ: aceita o formato numérico e o alfanumérico (letras nas 12 primeiras posições).
  function limparCnpj(v) { return v.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14); }
  function mascaraCnpj(v) {
    const c = limparCnpj(v);
    let s = c.slice(0, 2);
    if (c.length > 2) s += '.' + c.slice(2, 5);
    if (c.length > 5) s += '.' + c.slice(5, 8);
    if (c.length > 8) s += '/' + c.slice(8, 12);
    if (c.length > 12) s += '-' + c.slice(12, 14);
    return s;
  }
  function cnpjValido(v) {
    const c = limparCnpj(v);
    if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return false;
    if (/^(\d)\1{13}$/.test(c)) return false;
    const digito = (n) => {
      let soma = 0, peso = n - 7;
      for (let i = 0; i < n; i++) {
        soma += (c.charCodeAt(i) - 48) * peso;
        peso = peso === 2 ? 9 : peso - 1;
      }
      const r = soma % 11;
      return r < 2 ? 0 : 11 - r;
    };
    return digito(12) === Number(c[12]) && digito(13) === Number(c[13]);
  }

  function limparFone(v) { return v.replace(/\D/g, '').slice(0, 11); }
  function mascaraFone(v) {
    const d = limparFone(v);
    if (!d) return '';
    if (d.length <= 2) return '(' + d;
    const meio = d.length > 10 ? 5 : 4;
    let s = '(' + d.slice(0, 2) + ') ' + d.slice(2, 2 + meio);
    if (d.length > 2 + meio) s += '-' + d.slice(2 + meio);
    return s;
  }

  function aplicarMascara(el, fn) {
    el.addEventListener('input', () => {
      const antes = el.value;
      const fimAntes = el.selectionStart === antes.length;
      el.value = fn(antes);
      if (fimAntes) el.setSelectionRange(el.value.length, el.value.length);
    });
  }
  aplicarMascara(campos.cnpj, mascaraCnpj);
  aplicarMascara(campos.whatsapp, mascaraFone);

  const regras = {
    nome: (v) => v.trim() ? '' : 'Informe seu nome.',
    empresa: (v) => v.trim() ? '' : 'Informe o nome da empresa.',
    cnpj: (v) => {
      if (!v.trim()) return 'Informe o CNPJ da empresa.';
      if (limparCnpj(v).length < 14) return 'O CNPJ tem 14 caracteres. Confira o número.';
      return cnpjValido(v) ? '' : 'Este CNPJ não é válido. Confira os números.';
    },
    whatsapp: (v) => {
      const d = limparFone(v);
      if (!d) return 'Informe um WhatsApp com DDD.';
      if (d.length < 10 || Number(d.slice(0, 2)) < 11) return 'Informe o número com DDD, ex.: (11) 90000-0000.';
      return '';
    },
    email: (v) => {
      if (!v.trim()) return 'Informe o e-mail que vai receber o alerta.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Este e-mail parece incompleto. Ex.: nome@empresa.com.br';
    },
  };

  function marcar(el, msgEl, msg) {
    msgEl.textContent = msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  }
  function validarCampo(nome) {
    const el = campos[nome];
    return marcar(el, $(nome + '-erro'), regras[nome](el.value));
  }
  function validarNichos() {
    const ok = form.querySelectorAll('input[name="nichos"]:checked').length > 0;
    return marcar(nichos, $('nichos-erro'), ok ? '' : 'Marque pelo menos uma opção, em qualquer área.');
  }
  function validarAceite() {
    return marcar(aceite, $('aceite-erro'), aceite.checked ? '' : 'Marque a concordância para receber o alerta.');
  }

  // Valida ao sair do campo; depois do primeiro erro, corrige enquanto digita.
  Object.keys(campos).forEach((nome) => {
    const el = campos[nome];
    el.addEventListener('blur', () => { if (el.value) validarCampo(nome); });
    el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) validarCampo(nome); });
  });
  form.querySelectorAll('input[name="nichos"]').forEach((c) =>
    c.addEventListener('change', () => { if (nichos.hasAttribute('aria-invalid')) validarNichos(); }));
  aceite.addEventListener('change', () => { if (aceite.hasAttribute('aria-invalid')) validarAceite(); });

  function mostrar(tipo, texto) {
    status.className = 'status' + (tipo ? ' ' + tipo : '');
    status.textContent = texto;
    status.hidden = false;
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    status.hidden = true;
    const resultados = [
      ...Object.keys(campos).map((n) => [campos[n], validarCampo(n)]),
      [form.querySelector('input[name="nichos"]'), validarNichos()],
      [aceite, validarAceite()],
    ];
    const primeiro = resultados.find(([, ok]) => !ok);
    if (primeiro) { primeiro[0].focus(); return; }

    if (!FORM_ACTION) {
      mostrar('', 'Prévia: o cadastro ainda não está ligado.');
      return;
    }

    const dados = new FormData(form);
    const escolhidos = dados.getAll('nichos');
    dados.delete('nichos');
    dados.set('nichos', escolhidos.join(', '));
    dados.delete('_next');

    botao.disabled = true;
    botao.textContent = 'Enviando…';
    form.setAttribute('aria-busy', 'true');
    const controle = new AbortController();
    const limite = setTimeout(() => controle.abort(), TEMPO_LIMITE);
    const demora = setTimeout(() => mostrar('', 'Pode levar um ou dois minutos, não feche a página.'), AVISO_DEMORA);
    try {
      const resp = await fetch(FORM_ACTION, {
        method: 'POST', body: dados, headers: { Accept: 'application/json' }, signal: controle.signal,
      });
      const corpo = await resp.json().catch(() => null);
      if (!resp.ok || !corpo || corpo.success !== 'true') throw new Error('resposta ' + resp.status);
      form.reset();
      Object.keys(campos).forEach((n) => campos[n].removeAttribute('aria-invalid'));
      mostrar('ok', 'Cadastro feito! Em alguns minutos você recebe um e-mail de confirmação. Quando o teste for liberado, chega outro e-mail avisando, e o alerta começa na manhã seguinte.');
    } catch (e) {
      mostrar('falha', e.name === 'AbortError'
        ? 'O envio demorou demais e não foi concluído. Seus dados continuam no formulário: tente de novo.'
        : 'Não foi possível enviar agora. Seus dados continuam no formulário: tente de novo em alguns minutos.');
    } finally {
      clearTimeout(limite);
      clearTimeout(demora);
      form.removeAttribute('aria-busy');
      botao.disabled = false;
      botao.textContent = textoBotao;
    }
  });
})();
