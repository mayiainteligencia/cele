/* ============================================================
   CEREBRO ELECTORAL — MOTOR REUTILIZABLE DE SALAS Y HUB
   ============================================================
   Renderiza:
   - El Hub de 12 Salas (en ecosistema.html).
   - Cualquier Sala individual (en sala.html?sala=<id>).
   Sin colores literales ni duplicación de plantillas.
   ============================================================ */

(function initSalasEngine() {
  const SALAS = Array.isArray(window.CE_SALAS) ? window.CE_SALAS : [];
  const STATE_KEY = 'ce:salas:acciones:v1';

  const esc = (str) => String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  const norm = (str) => String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  function readSwitchState() {
    try {
      return JSON.parse(sessionStorage.getItem(STATE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveSwitchState(state) {
    try {
      sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      /* almacenamiento deshabilitado */
    }
  }

  /* Iconos SVG lineales mínimos (heredan currentColor) */
  const SVG = {
    back: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    arrow: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 9.5 17 19 7.5"/></svg>'
  };

  /* Barras verticales decorativas sutiles (fieles al mockup) */
  function barsOrnament() {
    const heights = [10, 14, 19, 24, 30, 36, 42];
    return `<div class="sala-card__bars" aria-hidden="true">${heights.map((h) => `<i style="height:${h}px"></i>`).join('')}</div>`;
  }

  /* ════════════════════════════════════════════════════════
     1. HUB DE LAS 12 SALAS (para ecosistema.html)
     ════════════════════════════════════════════════════════ */
  function renderHub(container) {
    if (!container || !SALAS.length) return;
    const liveCount = SALAS.filter((s) => s.disponible).length;

    container.innerHTML = `
      <div class="hub-section__head">
        <h2 class="hub-section__title">Centro de Comando · 12 Salas de Coordinación</h2>
        <p class="hub-section__hint">${liveCount} de ${SALAS.length} salas configuradas · Selecciona una sala para ver sus soluciones</p>
      </div>
      <div class="hub-grid">
        ${SALAS.map((sala) => {
          const isLive = Boolean(sala.disponible && sala.modulos.length);
          const href = `sala.html?sala=${encodeURIComponent(sala.id)}`;
          const countLabel = isLive
            ? `${sala.modulos.length} módulos disponibles`
            : 'En configuración';
          return `
            <a class="hub-card ${isLive ? 'hub-card--live' : ''}" href="${href}" data-sala-tema="${esc(sala.tema)}">
              <div class="hub-card__top">
                <span class="hub-card__num">${esc(sala.numero)}</span>
                <span class="hub-card__badge">
                  ${isLive ? '<span class="sala-card__dot" aria-hidden="true"></span>' : ''}
                  ${esc(sala.estado)}
                </span>
              </div>
              <div>
                <span class="hub-card__eyebrow">${esc(sala.coordinacion)}</span>
                <h3 class="hub-card__title">${esc(sala.titulo)}</h3>
              </div>
              <p class="hub-card__summary">${esc(sala.resumen)}</p>
              <div class="hub-card__foot">
                <span>${esc(countLabel)}</span>
                ${SVG.arrow}
              </div>
            </a>
          `;
        }).join('')}
      </div>
    `;
  }

  /* ════════════════════════════════════════════════════════
     2. VISTA DE SALA INDIVIDUAL (para sala.html?sala=<id>)
     ════════════════════════════════════════════════════════ */
  function renderSala(container) {
    if (!container || !SALAS.length) return;
    const params = new URLSearchParams(window.location.search);
    const reqId = params.get('sala') || SALAS[0].id;
    const sala = SALAS.find((s) => s.id === reqId) || SALAS[0];

    document.body.dataset.salaTema = sala.tema || 'ambar';
    document.title = `${sala.coordinacion} / ${sala.titulo} — Cerebro Electoral`;

    const saved = readSwitchState();

    container.innerHTML = `
      <div class="sala-shell">
      <header class="sala-topbar">
        <div class="sala-topbar__left">
          <a href="index.html" class="sala-back">
            ${SVG.back}
            <span>Inicio</span>
          </a>
          <label class="sr-only" for="sala-switcher">Cambiar de sala</label>
          <select id="sala-switcher" class="sala-switcher" aria-label="Cambiar de sala de coordinación">
            ${SALAS.map((s) => `<option value="${esc(s.id)}"${s.id === sala.id ? ' selected' : ''}>${esc(s.numero)} · ${esc(s.titulo)}${s.disponible ? '' : ' (Próximamente)'}</option>`).join('')}
          </select>
        </div>

        <div class="sala-topbar__right">
          <div class="sala-search">
            <span class="sala-search__icon">${SVG.search}</span>
            <input id="sala-filter" class="sala-search__input" type="search" placeholder="Filtrar módulos, preguntas o acciones..." aria-label="Filtrar módulos de la sala">
          </div>
          <div class="sala-view-toggle" role="group" aria-label="Densidad de tarjetas">
            <button type="button" class="sala-view-btn" data-density="full" aria-pressed="true">Detallada</button>
            <button type="button" class="sala-view-btn" data-density="compact" aria-pressed="false">Compacta</button>
          </div>
        </div>
      </header>

      <section class="sala-header">
        <div>
          <p class="sala-header__eyebrow">${esc(sala.eyebrow || `${sala.coordinacion} · Sala ${sala.numero} de ${SALAS.length}`)}</p>
          <h1 class="sala-header__title">${esc(sala.coordinacion)} / ${esc(sala.titulo)}</h1>
          <p class="sala-header__desc">${esc(sala.resumen)}</p>
        </div>
        <div class="sala-header__stats" id="sala-stats"></div>
      </section>

      <section id="sala-grid" class="sala-grid" aria-label="Módulos de la sala"></section>
      </div>
    `;

    const switcher = container.querySelector('#sala-switcher');
    const filterInput = container.querySelector('#sala-filter');
    const grid = container.querySelector('#sala-grid');
    const statsEl = container.querySelector('#sala-stats');
    const densityBtns = container.querySelectorAll('[data-density]');

    switcher.addEventListener('change', () => {
      window.location.href = `sala.html?sala=${encodeURIComponent(switcher.value)}`;
    });

    densityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const isCompact = btn.dataset.density === 'compact';
        grid.classList.toggle('sala-grid--compact', isCompact);
        densityBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });

    function countActiveActions(modulos) {
      let active = 0;
      let total = 0;
      modulos.forEach((mod) => {
        (mod.acciones || []).forEach((a, idx) => {
          total += 1;
          const key = `${sala.id}:${mod.numero}:${idx}`;
          const isOn = key in saved ? Boolean(saved[key]) : Boolean(a.activa);
          if (isOn) active += 1;
        });
      });
      return { active, total };
    }

    function paintStats(visibleCount) {
      if (!sala.modulos.length) {
        statsEl.innerHTML = `<span class="sala-stat-pill"><strong>${esc(sala.estado)}</strong></span>`;
        return;
      }
      const { active, total } = countActiveActions(sala.modulos);
      const totalEstrategias = sala.modulos.reduce(
        (acc, m) => acc + (Array.isArray(m.estrategias) ? m.estrategias.length : 0),
        0
      );
      const secondPill = total > 0
        ? `<span class="sala-stat-pill">Acciones activas <strong>${active}/${total}</strong></span>`
        : (totalEstrategias > 0
          ? `<span class="sala-stat-pill">Estrategias activas <strong>${totalEstrategias}</strong></span>`
          : '');
      statsEl.innerHTML = `
        <span class="sala-stat-pill">Módulos <strong>${visibleCount}/${sala.modulos.length}</strong></span>
        ${secondPill}
      `;
    }

    function renderCard(mod) {
      const methods = Array.isArray(mod.metodologias) && mod.metodologias.length
        ? mod.metodologias
        : (mod.metodologia ? [mod.metodologia] : []);
      const rawUrl = mod.url || '#';
      const href = mod.anchor ? `${rawUrl}#${mod.anchor}` : rawUrl;
      const isStandaloneApp = /^ce(Network|Discuss|Field|Mobile-app)\//.test(href);
      const externalAttrs = (mod.external || isStandaloneApp || /^https?:\/\//.test(href)) ? ' target="_blank" rel="noopener"' : '';

      const kpisHtml = Array.isArray(mod.metricas) && mod.metricas.length
        ? `<div class="sala-kpis" aria-label="Indicadores clave">
            ${mod.metricas.map((k) => {
              const isDelta = /^[+-]/.test(String(k.valor).trim());
              return `<div class="sala-kpi">
                <span class="sala-kpi__label" title="${esc(k.label)}">${esc(k.label)}</span>
                <strong class="sala-kpi__val${isDelta ? ' sala-kpi__val--delta' : ''}">${esc(k.valor)}</strong>
              </div>`;
            }).join('')}
          </div>`
        : '';

      const flujoHtml = Array.isArray(mod.flujo) && mod.flujo.length
        ? `<div class="sala-flow" aria-label="Etapas del flujo">
            ${mod.flujo.map((step, i) => `<div class="sala-flow__step"><span class="sala-flow__idx">0${i + 1}</span><span>${esc(step)}</span></div>`).join('')}
          </div>`
        : '';

      const certsHtml = Array.isArray(mod.certificaciones) && mod.certificaciones.length
        ? `<div class="sala-certs" aria-label="Estándares y normas">
            ${mod.certificaciones.map((c) => `<div class="sala-cert"><strong class="sala-cert__code">${esc(c.codigo)}</strong><span class="sala-cert__name">${esc(c.nombre)}</span></div>`).join('')}
          </div>`
        : '';

      const barrasHtml = Array.isArray(mod.barras) && mod.barras.length
        ? `<ul class="sala-bars" aria-label="Indicadores de desempeño">
            ${mod.barras.map((b) => `<li class="sala-bar-item"><span class="sala-bar-item__label">${esc(b.label)}</span><span class="sala-bar-item__val">${esc(b.valor)}</span><span class="sala-bar-item__track" aria-hidden="true"><i style="width:${Math.max(6, Math.min(100, Number(b.pct) || 50))}%"></i></span></li>`).join('')}
          </ul>`
        : '';

      const filasHtml = Array.isArray(mod.filas) && mod.filas.length
        ? `<ul class="sala-kv" aria-label="Resumen de indicadores">
            ${mod.filas.map((row) => `<li class="sala-kv__row"><span class="sala-kv__label">${esc(row.label)}</span><span class="sala-kv__right"><strong class="sala-kv__val">${esc(row.valor)}</strong>${row.sub ? `<span class="sala-kv__sub">${esc(row.sub)}</span>` : ''}</span></li>`).join('')}
          </ul>`
        : '';

      const semaforoHtml = mod.semaforo
        ? `<div class="sala-semaforo"><span>${esc(mod.semaforo.label)}</span><span class="sala-semaforo__lights" aria-hidden="true"><i class="sala-semaforo__dot sala-semaforo__dot--ok"></i><i class="sala-semaforo__dot sala-semaforo__dot--warn"></i><i class="sala-semaforo__dot sala-semaforo__dot--risk"></i></span><span class="sala-semaforo__tag">${esc(mod.semaforo.estado)}</span></div>`
        : '';

      const calHtml = mod.calendario && Array.isArray(mod.calendario.dias)
        ? `<div class="sala-cal" aria-label="Agenda semanal"><div class="sala-cal__head">${esc(mod.calendario.titulo || 'Hoy')}</div><div class="sala-cal__days">${mod.calendario.dias.map((d) => `<div class="sala-cal__day${d.activo ? ' sala-cal__day--active' : ''}"><span>${esc(d.dow)}</span><strong>${esc(d.num)}</strong></div>`).join('')}</div></div>`
        : '';

      const methodNoteHtml = mod.metodologiaTexto
        ? `<div class="sala-field sala-field--method"><span class="sala-field__label">Metodología</span><div class="sala-method-note">${esc(mod.metodologiaTexto)}</div></div>`
        : '';

      const estrategiasHtml = Array.isArray(mod.estrategias) && mod.estrategias.length
        ? `<div class="sala-field sala-field--actions"><span class="sala-field__label">${esc(mod.estrategiasTitulo || 'Estrategias / Acciones')}</span><ul class="sala-checklist">${mod.estrategias.map((it) => `<li>${SVG.check}<span>${esc(it)}</span></li>`).join('')}</ul></div>`
        : '';

      const pasosHtml = Array.isArray(mod.pasos) && mod.pasos.length
        ? `<ol class="sala-steps">${mod.pasos.map((p, i) => `<li class="sala-step"><span class="sala-step__n">${i + 1}</span><span><strong>${esc(p.titulo)}</strong> — ${esc(p.desc)}</span></li>`).join('')}</ol>`
        : '';

      const preguntaHtml = mod.pregunta
        ? `<div class="sala-field">
            <span class="sala-field__label">Pregunta</span>
            <div class="sala-question">
              ${SVG.search}
              <span>${esc(mod.pregunta)}</span>
            </div>
          </div>`
        : '';

      const methodHtml = methods.length
        ? `<div class="sala-field sala-field--method">
            <label class="sala-field__label" for="m-${esc(mod.numero)}">Metodología</label>
            <select class="sala-card__select" id="m-${esc(mod.numero)}" title="${esc(mod.metodologia || methods[0])}">
              ${methods.map((mt) => `<option value="${esc(mt)}"${mt === mod.metodologia ? ' selected' : ''}>${esc(mt)}</option>`).join('')}
            </select>
          </div>`
        : '';

      const accionesList = Array.isArray(mod.acciones) ? mod.acciones : [];
      const accionesHtml = accionesList.length
        ? `<div class="sala-field sala-field--actions">
            <span class="sala-field__label">Acciones</span>
            <ul class="sala-actions">
              ${accionesList.map((acc, idx) => {
                const key = `${sala.id}:${mod.numero}:${idx}`;
                const checked = key in saved ? Boolean(saved[key]) : Boolean(acc.activa);
                return `
                  <li class="sala-action">
                    <span class="sala-action__text">${esc(acc.texto)}</span>
                    <span class="sala-action__right">
                      ${acc.valor ? `<span class="sala-action__val">${esc(acc.valor)}</span>` : ''}
                      <button type="button" class="sala-switch" role="switch" aria-checked="${checked}" aria-label="${esc(acc.texto)}" data-switch-key="${esc(key)}"></button>
                    </span>
                  </li>
                `;
              }).join('')}
            </ul>
          </div>`
        : '';

      return `
        <article class="sala-card">
          ${barsOrnament()}
          <header class="sala-card__top">
            <span class="sala-card__num">${esc(mod.numero)}</span>
            <span class="sala-card__status">
              <span class="sala-card__dot" aria-hidden="true"></span>
              ${esc(mod.estado || 'EN VIVO')}
            </span>
          </header>

          <h2 class="sala-card__title">
            <a href="${esc(href)}"${externalAttrs}>${esc(mod.titulo)}</a>
          </h2>
          ${mod.subtitulo ? `<p class="sala-card__sub">${esc(mod.subtitulo)}</p>` : ''}

          ${preguntaHtml}
          ${kpisHtml}
          ${filasHtml}
          ${semaforoHtml}
          ${calHtml}
          ${flujoHtml}
          ${certsHtml}
          ${barrasHtml}
          ${pasosHtml}
          ${methodHtml}
          ${methodNoteHtml}
          ${accionesHtml}
          ${estrategiasHtml}

          <footer class="sala-card__foot">
            <span class="sala-card__dest">${esc(mod.destinoLabel || 'Solución')}</span>
            <a class="sala-card__cta" href="${esc(href)}"${externalAttrs}>
              <span>Abrir</span>
              ${SVG.arrow}
            </a>
          </footer>
        </article>
      `;
    }

    function paintGrid() {
      if (!sala.modulos.length) {
        paintStats(0);
        grid.innerHTML = `
          <div class="sala-empty">
            <h2>Sala en preparación</h2>
            <p>Esta sala ya está integrada en la arquitectura reutilizable del Centro de Comando. En cuanto definamos sus módulos y soluciones aparecerán aquí con el mismo diseño limpio.</p>
            ${sala.accesoRapido ? `<a class="sala-card__cta" href="${esc(sala.accesoRapido)}"><span>Ir al módulo relacionado actual</span>${SVG.arrow}</a>` : ''}
          </div>
        `;
        return;
      }

      const q = norm(filterInput.value.trim());
      const filtered = !q ? sala.modulos : sala.modulos.filter((m) => {
        const hay = norm([
          m.numero,
          m.titulo,
          m.subtitulo || '',
          m.pregunta || '',
          m.metodologia || '',
          m.destinoLabel || '',
          ...(m.metricas || []).map((k) => `${k.label} ${k.valor}`),
          ...(m.flujo || []),
          ...(m.certificaciones || []).map((c) => `${c.codigo} ${c.nombre}`),
          ...(m.barras || []).map((b) => `${b.label} ${b.valor}`),
          ...(m.filas || []).map((r) => `${r.label} ${r.valor} ${r.sub || ''}`),
          ...(m.estrategias || []),
          ...(m.pasos || []).map((p) => `${p.titulo} ${p.desc}`),
          m.metodologiaTexto || '',
          ...(m.acciones || []).map((a) => a.texto)
        ].join(' '));
        return hay.includes(q);
      });

      paintStats(filtered.length);

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="sala-empty">
            <h2>Sin coincidencias para "${esc(filterInput.value.trim())}"</h2>
            <p>Prueba con otra palabra clave (por ejemplo: casillas, padrón, cartografía, predictiva o mando).</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(renderCard).join('');

      grid.querySelectorAll('.sala-switch').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('aria-checked') !== 'true';
          btn.setAttribute('aria-checked', String(next));
          saved[btn.dataset.switchKey] = next;
          saveSwitchState(saved);
          paintStats(filtered.length);
        });
      });
    }

    filterInput.addEventListener('input', paintGrid);
    paintGrid();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const hubRoot = document.getElementById('salas-hub-root');
    if (hubRoot) renderHub(hubRoot);

    const salaRoot = document.getElementById('sala-app');
    if (salaRoot) renderSala(salaRoot);
  });
})();
