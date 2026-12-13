// ==========================================
// roasterdex.js — Rolodex Directory & Roaster Pages
// ==========================================

let selectedRoasterName = '';
let dexSearchQuery = '';
let dexLetterFilter = 'ALL';
let dexBeanFilter = 'all';
let dexBeanSearch = '';


function toggleDexView() {
  if (activeMainView === 'dex') {
    switchMainView('cellar');
  } else {
    selectedRoasterName = '';
    switchMainView('dex');
  }
}

function openRoasterPage(roasterName) {
  selectedRoasterName = roasterName;
  dexBeanFilter = 'all';
  dexBeanSearch = '';
  switchMainView('dex');
}

function buildRoasterDirectory(beans) {
  const map = {};

  beans.forEach(b => {
    const name = (b.roaster || '').trim();
    if (!name) return;
    if (!map[name]) {
      const meta = getRoasterMeta(name);
      map[name] = {
        name,
        beans: [],
        ratings: [],
        totalGrams: 0,
        totalSpend: 0,
        website: meta.website,
        notes: meta.notes,
        tags: meta.tags
      };
    }
    map[name].beans.push(b);
    map[name].totalGrams += Number(b.weight) || 0;
    if (Number(b.price) > 0) map[name].totalSpend += Number(b.price);
    if (b.rating != null && b.rating !== '') map[name].ratings.push(Number(b.rating));
  });

  return Object.values(map).map(r => {
    const avgRating = r.ratings.length
      ? (r.ratings.reduce((a, c) => a + c, 0) / r.ratings.length).toFixed(1)
      : null;

    // Highlight bean: highest rated bean, else favourite, else most recently roasted
    const sortedHighlight = [...r.beans].sort((a, b) => {
      const ra = Number(a.rating) || 0;
      const rb = Number(b.rating) || 0;
      if (rb !== ra) return rb - ra;
      if ((b.favourite ? 1 : 0) !== (a.favourite ? 1 : 0)) return (b.favourite ? 1 : 0) - (a.favourite ? 1 : 0);
      return (b.roastDate || '').localeCompare(a.roastDate || '');
    });
    const highlightBean = sortedHighlight[0] || null;

    return {
      ...r,
      avgRating,
      highlightBean
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function renderRoasterdex() {
  const beans = getBeans();
  const el = document.getElementById('dexView');
  const directory = buildRoasterDirectory(beans);

  if (selectedRoasterName) {
    const fallbackMeta = getRoasterMeta(selectedRoasterName);
    const roaster = directory.find(r => r.name === selectedRoasterName) || {
      name: selectedRoasterName,
      beans: [],
      ratings: [],
      totalGrams: 0,
      totalSpend: 0,
      website: fallbackMeta.website,
      notes: fallbackMeta.notes,
      tags: fallbackMeta.tags,
      avgRating: null,
      highlightBean: null
    };

    const filteredBeans = roaster.beans.filter(b => {
      if (dexBeanFilter === 'active' && b.status !== 'active') return false;
      if (dexBeanFilter === 'finished' && b.status !== 'finished') return false;
      if (dexBeanFilter === 'fav' && !b.favourite) return false;
      if (!dexBeanSearch.trim()) return true;
      const q = dexBeanSearch.trim().toLowerCase();
      return [b.name, b.origin, b.variety, b.process, b.tastingNotes, b.comment, b.brewMethod]
        .join(' ')
        .toLowerCase()
        .includes(q);
    }).sort((a, b) => (b.roastDate || '').localeCompare(a.roastDate || ''));

    el.innerHTML = `
      <div class="dex-header">
        <button type="button" onclick="selectedRoasterName = ''; renderRoasterdex();">← All Roasters</button>
        <button type="button" onclick="switchMainView('cellar')">Back to Cellar</button>
      </div>

      <div class="dex-detail-banner">
        <div class="dex-detail-top">
          <div>
            <div class="roaster">Roaster Profile</div>
            <h2 style="margin:2px 0 6px;font-size:1.45rem;">${esc(roaster.name)}</h2>
            <div style="font-size:0.84rem;color:var(--muted);">
              ${roaster.beans.length} ${roaster.beans.length === 1 ? 'bag' : 'bags'} · ${(roaster.totalGrams / 1000).toFixed(2)} kg${roaster.totalSpend > 0 ? ` · £${roaster.totalSpend.toFixed(2)} spent` : ''}
            </div>
          </div>
          <div class="dex-count">${roaster.avgRating ? roaster.avgRating + ' ★ avg' : 'Unrated'}</div>
        </div>

        ${roaster.highlightBean ? `
          <div class="dex-summary" style="margin-top:12px;">
            <strong>Highlight Bag:</strong> ${esc(roaster.highlightBean.name)} (${esc(roaster.highlightBean.origin)})${roaster.highlightBean.rating ? ` · ${Number(roaster.highlightBean.rating).toFixed(1)} ★` : ''}
          </div>
        ` : ''}

        <div style="margin-top:12px;">
          <label>Roast Style &amp; Shipping Tags</label>
          <div class="dex-tag-row">
            ${ROASTER_TAGS.map(tag => {
              const isSel = (roaster.tags || []).includes(tag);
              return `<button type="button" class="dex-tag-btn ${isSel ? 'selected' : ''}" onclick="toggleRoasterTag('${esc(roaster.name)}', '${esc(tag)}')">${isSel ? '✓ ' : '+ '}${esc(tag)}</button>`;
            }).join('')}
          </div>
        </div>

        <div style="margin-top:12px;">
          <label>Index Notes &amp; First Impressions</label>
          <textarea id="roasterNotesInput" placeholder="e.g. Great for washed East African filter, ships quickly in UK, needs 2.5 weeks rest...">${esc(roaster.notes || '')}</textarea>
        </div>

        <div class="dex-url-row">
          <input id="roasterUrlInput" type="url" value="${esc(roaster.website)}" placeholder="https://roaster-website.com" />
          <button type="button" class="primary" onclick="saveRoasterDetails('${esc(roaster.name)}')">Save Card</button>
          ${roaster.website ? `<a class="dex-link-pill" href="${esc(roaster.website)}" target="_blank" rel="noopener noreferrer">Visit Website ↗</a>` : ''}
        </div>
      </div>

      <section class="controls">
        <div class="search-wrap">
          <input id="dexBeanSearchInput" type="search" value="${esc(dexBeanSearch)}" placeholder="Filter ${esc(roaster.name)} beans by lot, origin, variety, notes..." oninput="dexBeanSearch = this.value; renderRoasterdex();" />
        </div>
        <div class="filter-pills">
          <button class="pill ${dexBeanFilter === 'all' ? 'active' : ''}" type="button" onclick="dexBeanFilter = 'all'; renderRoasterdex();">All (${roaster.beans.length})</button>
          <button class="pill ${dexBeanFilter === 'active' ? 'active' : ''}" type="button" onclick="dexBeanFilter = 'active'; renderRoasterdex();">In Rotation</button>
          <button class="pill ${dexBeanFilter === 'finished' ? 'active' : ''}" type="button" onclick="dexBeanFilter = 'finished'; renderRoasterdex();">Finished</button>
          <button class="pill ${dexBeanFilter === 'fav' ? 'active' : ''}" type="button" onclick="dexBeanFilter = 'fav'; renderRoasterdex();">♥ Buy Again</button>
        </div>
      </section>

      <section class="grid">
        ${filteredBeans.length ? filteredBeans.map(b => `
          <article class="card ${b.status === 'finished' ? 'finished' : ''}">
            <div>
              <div class="card-top">
                <div>
                  <div class="roaster">${esc(b.roaster)}</div>
                  <h3 class="bean-title">${esc(b.name)}</h3>
                </div>
                <button class="fav-btn ${b.favourite ? 'active' : ''}" title="Buy again favourite" onclick="toggleFav('${b.id}')">
                  ${b.favourite ? '♥' : '♡'}
                </button>
              </div>
              <div class="badges">
                <span class="badge">${iconSvg('globe', 'ico ico-sm')} ${esc(b.origin)}</span>
                ${b.variety ? `<span class="badge">${iconSvg('sprout', 'ico ico-sm')} ${esc(b.variety)}</span>` : ''}
                <span class="badge">${iconSvg('flask', 'ico ico-sm')} ${esc(b.process)}</span>
                ${b.status === 'finished' ? `<span class="badge">${iconSvg('check', 'ico ico-sm')} Finished ${b.finishedDate || ''}</span>` : ''}
              </div>
              <div class="meta-line">
                Roasted ${b.roastDate || '—'}${b.weight ? ` · ${b.weight}g` : ''}${b.price ? ` · £${Number(b.price).toFixed(2)}` : ''}${b.brewMethod ? ` · ${esc(b.brewMethod)}` : ''}
              </div>
              ${getPrefs().showRestBars !== false ? renderRestBar(b) : ''}
              ${getPrefs().showFlavourChips !== false ? renderNoteChips(b.tastingNotes) : ''}
              ${b.comment ? `<div class="notes">${iconSvg('comment', 'ico ico-sm')} ${esc(b.comment)}</div>` : ''}
              ${b.status === 'finished' && b.rating ? `
                <div class="rating-row">
                  <span style="color:var(--muted)">Rating</span>
                  <span class="stars">${Number(b.rating).toFixed(1)} / 5.0 ★</span>
                </div>` : ''}
            </div>
            <div class="card-actions">
              ${b.status === 'active'
                ? `<button class="primary" onclick="openFinishModal('${b.id}')">Finish &amp; Rate</button>`
                : `<button onclick="reopenBean('${b.id}')">Reopen</button>`}
              <button onclick="openEditModal('${b.id}')">Edit</button>
            </div>
          </article>
        `).join('') : `<div class="empty full">No beans from ${esc(roaster.name)} match this filter.</div>`}
      </section>
    `;
    return;
  }

  const filteredDex = directory.filter(r => {
    if (dexLetterFilter && dexLetterFilter !== 'ALL') {
      const firstChar = (r.name || '').charAt(0).toUpperCase();
      if (dexLetterFilter === '#') {
        if (/[A-Z]/.test(firstChar)) return false;
      } else if (firstChar !== dexLetterFilter) {
        return false;
      }
    }
    if (!dexSearchQuery.trim()) return true;
    const q = dexSearchQuery.trim().toLowerCase();
    const beanHay = r.beans.map(b => [b.name, b.origin, b.variety, b.tastingNotes].join(' ')).join(' ').toLowerCase();
    const metaHay = [r.notes || '', ...(r.tags || [])].join(' ').toLowerCase();
    return r.name.toLowerCase().includes(q) || beanHay.includes(q) || metaHay.includes(q);
  });

  const activeLetters = new Set(
    directory.map(r => {
      const ch = (r.name || '').charAt(0).toUpperCase();
      return /[A-Z]/.test(ch) ? ch : '#';
    })
  );
  const alphabet = ['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];

  el.innerHTML = `
    <div class="dex-header">
      <div>
        <h2>Roasterdex</h2>
        <small style="color:var(--muted)">${directory.length} index cards · Tap a card for website &amp; filtered beans</small>
      </div>
      <button type="button" onclick="switchMainView('cellar')">← Back to Cellar</button>
    </div>

    <div class="dex-tab-strip" role="navigation" aria-label="Rolodex index tabs">
      ${alphabet.map(L => {
        const hasItems = L === 'ALL' || activeLetters.has(L);
        const isAct = dexLetterFilter === L;
        return `<button type="button" class="dex-tab ${isAct ? 'active' : ''}" style="${hasItems ? '' : 'opacity:0.35'}" onclick="dexLetterFilter = '${L}'; renderRoasterdex();">${L}</button>`;
      }).join('')}
    </div>

    <section class="controls">
      <div class="search-wrap">
        <input id="dexSearchInput" type="search" value="${esc(dexSearchQuery)}" placeholder="Search index cards by roaster, coffee, origin, or notes..." oninput="dexSearchQuery = this.value; renderRoasterdex();" />
      </div>
    </section>

    <section class="dex-grid">
      ${filteredDex.length ? filteredDex.map((r, idx) => {
        const cardLetter = /[A-Z]/.test((r.name || '').charAt(0).toUpperCase()) ? r.name.charAt(0).toUpperCase() : '#';
        return `
        <article class="dex-card" onclick="openRoasterPage('${esc(r.name)}')">
          <div>
            <div class="dex-card-top">
              <div>
                <div class="dex-index-tag">Tab ${cardLetter} · Card #${String(idx + 1).padStart(2, '0')}</div>
                <h3 class="dex-name">${esc(r.name)}</h3>
              </div>
              <span class="dex-count">${r.beans.length} ${r.beans.length === 1 ? 'bag' : 'bags'}</span>
            </div>
            ${(r.tags && r.tags.length) ? `<div class="dex-tag-row">${r.tags.slice(0, 3).map(t => `<span class="dex-tag-pill">${esc(t)}</span>`).join('')}</div>` : ''}
            <div class="dex-summary" style="margin-top:10px;">
              <div><strong>Avg Rating:</strong> ${r.avgRating ? r.avgRating + ' ★' : 'Not rated yet'}</div>
              <div style="margin-top:3px;"><strong>Highlight:</strong> ${r.highlightBean ? `${esc(r.highlightBean.name)}${r.highlightBean.rating ? ` (${Number(r.highlightBean.rating).toFixed(1)}★)` : ''}` : '—'}</div>
            </div>
            ${r.notes ? `<div class="dex-notes-preview">“${esc(r.notes)}”</div>` : ''}
          </div>
          <div class="dex-foot">
            <span>${r.website ? 'Website on file' : 'No website yet'}</span>
            <span>Flip Card →</span>
          </div>
        </article>
      `;
      }).join('') : `<div class="empty full">No roaster cards match this filter.</div>`}
    </section>
  `;
}
