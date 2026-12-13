// ==========================================
// extracted.js — Extracted Story & Shareable Summary Card
// ==========================================

function openWrapped() {
  wrappedSlide = 0;
  wrappedAnimDir = 'next';
  const now = new Date();
  document.getElementById('wrapEnd').value = now.toISOString().slice(0, 10);
  document.getElementById('wrapStart').value = `${now.getFullYear()}-01-01`;
  renderWrapped();
  openModal('wrappedModal');
}

function setWrappedRange(range, btn) {
  wrappedRange = range;
  wrappedSlide = 0;
  wrappedAnimDir = 'next';
  document.querySelectorAll('.range-bar .pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('customDates').classList.toggle('open', range === 'custom');
  renderWrapped();
}

function toggleWrappedMode() {
  wrappedGridMode = !wrappedGridMode;
  document.getElementById('viewModeBtn').textContent = wrappedGridMode ? 'Story Slides' : 'View Full Grid';
  renderWrapped();
}


function computePersona(items, topProcess, topOrigin) {
  const proc = (topProcess || '').toLowerCase();
  const notes = items.map(b => b.tastingNotes || '').join(' ').toLowerCase();
  const varieties = items.map(b => b.variety || '').join(' ').toLowerCase();

  if (/(thermal|anoxic|co-ferment|infused)/.test(proc)) {
    return {
      title: 'The Fermentation Explorer',
      desc: 'You gravitate toward experimental thermal shocks, anoxic naturals, and boundary-pushing cup profiles.'
    };
  }
  if (/(gesha|sidra|pink bourbon)/.test(varieties)) {
    return {
      title: 'The Terroir Purist',
      desc: 'High-elevation florals, delicate Pink Bourbons, and competition-grade varietals define your daily rotation.'
    };
  }
  if (/(natural|honey)/.test(proc)) {
    return {
      title: 'The Fruit-Forward Hedonist',
      desc: 'Syrupy body, jammy berry aromatics, and sun-dried sweetness lead your pour-over ritual.'
    };
  }
  if (/(jasmine|bergamot|peach|floral)/.test(notes)) {
    return {
      title: 'The Clarity Chaser',
      desc: `Clean washed lots from ${topOrigin} with tea-like florals and bright citrus precision are your sweet spot.`
    };
  }
  return {
    title: 'The Dialled-In Connoisseur',
    desc: 'Balanced, curious, and methodical—exploring standout lots across origins and roasters.'
  };
}

function getWrappedStats() {
  const beans = getBeans();
  const now = new Date();
  let start = '0000-01-01';
  let end = '9999-12-31';
  let label = 'All Time';

  if (wrappedRange === 'month') {
    const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, '0');
    start = `${y}-${m}-01`;
    end = `${y}-${m}-31`;
    label = now.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
  } else if (wrappedRange === 'lastMonth') {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0');
    start = `${y}-${m}-01`;
    end = `${y}-${m}-31`;
    label = d.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
  } else if (wrappedRange === 'year') {
    start = `${now.getFullYear()}-01-01`;
    end = `${now.getFullYear()}-12-31`;
    label = `${now.getFullYear()} Year in Coffee`;
  } else if (wrappedRange === 'custom') {
    start = document.getElementById('wrapStart').value || '0000-01-01';
    end = document.getElementById('wrapEnd').value || '9999-12-31';
    label = `${start} to ${end}`;
  }

  const items = beans.filter(b => {
    const refDate = b.finishedDate || b.roastDate || '';
    return refDate >= start && refDate <= end;
  });

  const roasterRanks = rankList(items.map(b => b.roaster), 3);
  const originRanks = rankList(items.map(b => b.origin?.split(',')[0].trim()), 3);
  const processRanks = rankList(items.map(b => b.process), 3);
  const varietyRanks = rankList(items.map(b => b.variety), 3);

  const allNotes = items.flatMap(b => (b.tastingNotes || '').split(',').map(n => n.trim()).filter(Boolean));
  const noteRanks = rankList(allNotes, 4);

  const totalGrams = items.reduce((s, b) => s + (Number(b.weight) || 0), 0);
  const totalSpend = items.reduce((s, b) => s + (Number(b.price) || 0), 0);
  const wDose = Math.max(5, Number(getPrefs().brewDoseGrams) || 15);
  const cups = Math.round(totalGrams / wDose);
  const costPerCup = cups > 0 && totalSpend > 0 ? (totalSpend / cups).toFixed(2) : '—';

  const rated = items.filter(b => b.rating);
  const avgRating = rated.length ? (rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length).toFixed(2) : '—';
  const podium = [...rated].sort((a, b) => b.rating - a.rating || (b.favourite ? 1 : 0) - (a.favourite ? 1 : 0)).slice(0, 3);
  const photoBags = items.filter(b => b.photo);

  const topOriginName = originRanks[0]?.name || '—';
  const topProcessName = processRanks[0]?.name || '—';
  const persona = computePersona(items, topProcessName, topOriginName);

  return {
    label,
    count: items.length,
    cups,
    totalGrams,
    totalSpend: totalSpend.toFixed(2),
    costPerCup,
    uniqueRoasters: new Set(items.map(b => b.roaster).filter(Boolean)).size,
    uniqueOrigins: new Set(items.map(b => b.origin?.split(',')[0].trim()).filter(Boolean)).size,
    roasterRanks,
    originRanks,
    processRanks,
    varietyRanks,
    noteRanks,
    photoBags,
    topRoaster: roasterRanks[0] ? `${roasterRanks[0].name} (${roasterRanks[0].count})` : '—',
    topOrigin: originRanks[0] ? `${originRanks[0].name} (${originRanks[0].count})` : '—',
    topProcess: processRanks[0] ? `${processRanks[0].name} (${processRanks[0].count})` : '—',
    topVariety: varietyRanks[0] ? `${varietyRanks[0].name} (${varietyRanks[0].count})` : '—',
    avgRating,
    podium,
    topBean: podium[0] ? `${podium[0].roaster} — ${podium[0].name} (${podium[0].rating}★)` : '—',
    favCount: items.filter(b => b.favourite).length,
    persona
  };
}

function renderRankBars(list, unit = 'bags') {
  if (!list.length) return '';
  return `<div class="rank-list">${list.map(item => `
    <div class="rank-item">
      <div class="rank-top">
        <span><span class="rank-badge">#${item.rank}</span>${esc(item.name)}</span>
        <span style="color:var(--muted)">${item.count} ${item.count === 1 ? unit.replace(/s$/, '') : unit}</span>
      </div>
      <div class="rank-bar-bg">
        <div class="rank-bar-fill" style="width:${item.pct}%"></div>
      </div>
    </div>
  `).join('')}</div>`;
}

function renderWrapped() {
  const s = getWrappedStats();
  const body = document.getElementById('wrappedBody');
  const prog = document.getElementById('wrappedProgress');

  prog.style.visibility = (!s.count || wrappedGridMode) ? 'hidden' : 'visible';
  prog.innerHTML = Array.from({ length: SLIDE_COUNT }, (_, i) =>
    `<div class="progress-seg ${i <= wrappedSlide ? 'filled' : ''}" onclick="goToSlide(${i})"></div>`
  ).join('');

  if (!s.count) {
    body.innerHTML = `<div class="empty" style="margin:auto 0;">No beans logged or finished during <strong>${esc(s.label)}</strong>.</div>`;
    return;
  }

  if (wrappedGridMode) {
    body.innerHTML = `
      <div class="story-kicker" style="margin-bottom:8px;">${esc(s.label)} · ${esc(s.persona.title)}</div>
      <div class="summary-grid">
        <div class="sum-box"><h4>Bags Brewed</h4><p>${s.count} bags (~${s.cups} cups)</p></div>
        <div class="sum-box"><h4>Volume &amp; Spend</h4><p>${(s.totalGrams/1000).toFixed(2)} kg · £${s.totalSpend} (£${s.costPerCup}/cup)</p></div>
        <div class="sum-box"><h4>Top Roaster</h4><p>${esc(s.topRoaster)}</p></div>
        <div class="sum-box"><h4>Top Origin</h4><p>${esc(s.topOrigin)}</p></div>
        <div class="sum-box"><h4>Signature Process</h4><p>${esc(s.topProcess)}</p></div>
        <div class="sum-box"><h4>Favourite Variety</h4><p>${esc(s.topVariety)}</p></div>
        <div class="sum-box"><h4>Average Rating</h4><p>${s.avgRating} / 5.0 ★ (${s.favCount} ♥)</p></div>
        <div class="sum-box"><h4>Crown Jewel Bag</h4><p>${esc(s.topBean)}</p></div>
      </div>
    `;
    return;
  }

  const photoReelHtml = s.photoBags.length
    ? `<div class="wrapped-photo-reel">${s.photoBags.slice(0, 8).map(b => `
        <div class="wrapped-reel-card">
          <img src="${b.photo}" alt="${esc(b.name)}" />
          <span>${esc(b.name)}</span>
        </div>
      `).join('')}</div>`
    : '';

  const slides = [
    {
      theme: 'theme-amber',
      kicker: s.label,
      big: `${s.count} Bags Brewed`,
      sub: `${(s.totalGrams / 1000).toFixed(2)} kg of specialty beans — roughly ${s.cups} pour-overs across ${s.uniqueRoasters} roasters and ${s.uniqueOrigins} origins.`,
      extra: `
        <div class="persona-pill-row">
          <div class="persona-stat">£${s.totalSpend} total</div>
          <div class="persona-stat">£${s.costPerCup} / cup</div>
          <div class="persona-stat">♥ ${s.favCount} Buy Again</div>
        </div>
        ${photoReelHtml}`
    },
    {
      theme: 'theme-emerald',
      kicker: 'Roaster Leaderboard',
      big: s.roasterRanks[0]?.name || '—',
      sub: `Your most-brewed roaster during this period, leading your top 3 lineup:`,
      extra: renderRankBars(s.roasterRanks, 'bags')
    },
    {
      theme: 'theme-berry',
      kicker: 'Origin Passport',
      big: s.originRanks[0]?.name || '—',
      sub: `You explored ${s.uniqueOrigins} coffee-producing origins, led by these heavy hitters:`,
      extra: renderRankBars(s.originRanks, 'bags')
    },
    {
      theme: 'theme-violet',
      kicker: 'Palate & Tasting Notes',
      big: s.processRanks[0]?.name || '—',
      sub: `Paired most frequently with ${s.topVariety}. Your recurring tasting notes:`,
      extra: renderNoteChips(s.noteRanks.map(n => n.name).join(', ')) + renderRankBars(s.processRanks, 'bags')
    },
    {
      theme: 'theme-gold',
      kicker: 'Crown Jewel Podium',
      big: s.podium[0] ? s.podium[0].name : 'Unrated Rotation',
      sub: s.podium.length
        ? `Average rating across finished bags: ${s.avgRating} ★. Your highest-scoring lots:`
        : `Finish and rate bags to unlock your top-rated podium.`,
      extra: s.podium.length ? `<div class="podium-list">${s.podium.map((b, i) => `
        <div class="podium-row ${i === 0 ? 'first' : ''}">
          <div class="podium-left">
            ${b.photo ? `<img class="podium-thumb" src="${b.photo}" alt="${esc(b.name)}" />` : ''}
            <div>
              <strong>#${i + 1} ${esc(b.name)}</strong>
              <div style="font-size:0.78rem;color:var(--muted)">${esc(b.roaster)} · ${esc(b.origin)}</div>
            </div>
          </div>
          <div class="stars">${Number(b.rating).toFixed(1)} ★</div>
        </div>
      `).join('')}</div>` : ''
    },
    {
      theme: 'theme-persona',
      kicker: 'Your Brewer Archetype',
      big: s.persona.title,
      sub: s.persona.desc,
      extra: `
        <div class="persona-pill-row">
          <div class="persona-stat">#1 Roaster: ${esc(s.roasterRanks[0]?.name || '—')}</div>
          <div class="persona-stat">Origin: ${esc(s.originRanks[0]?.name || '—')}</div>
          <div class="persona-stat">Process: ${esc(s.processRanks[0]?.name || '—')}</div>
        </div>`
    }
  ];

  const cur = slides[wrappedSlide % SLIDE_COUNT];
  body.innerHTML = `
    <div class="story-viewport ${cur.theme}" id="storyCard">
      <div class="story-content anim-${wrappedAnimDir}">
        <div class="story-kicker">${esc(cur.kicker)}</div>
        <div class="story-big">${esc(cur.big)}</div>
        <p class="story-sub">${esc(cur.sub)}</p>
        ${cur.extra || ''}
      </div>
      <div>
        <div class="swipe-hint">← Swipe or tap sides (${wrappedSlide + 1} / ${SLIDE_COUNT}) →</div>
        <div class="story-nav">
          <button type="button" onclick="stepSlide(-1)">← Prev</button>
          <div class="dots">
            ${slides.map((_, i) => `<span class="dot ${i === wrappedSlide ? 'active' : ''}" onclick="goToSlide(${i})"></span>`).join('')}
          </div>
          <button type="button" onclick="stepSlide(1)">Next →</button>
        </div>
      </div>
    </div>
  `;

  attachSwipeHandlers();
}

function attachSwipeHandlers() {
  const card = document.getElementById('storyCard');
  if (!card) return;
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let dragging = false;
  let isTouch = false;
  let settling = false;

  const onStart = (x, y) => {
    if (settling) return;
    startX = x;
    startY = y;
    deltaX = 0;
    dragging = true;
    card.style.transition = 'none';
  };

  const onMove = (x, y) => {
    if (!dragging) return;
    deltaX = x - startX;
    const deltaY = y - startY;
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      const width = card.offsetWidth || 360;
      const progress = Math.min(1, Math.abs(deltaX) / (width * 0.85));
      card.style.transform = `translateX(${deltaX * 0.55}px) rotate(${deltaX * 0.01}deg)`;
      card.style.opacity = String(1 - progress * 0.35);
    }
  };

  const commitSlide = (dir) => {
    settling = true;
    card.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease';
    card.style.transform = `translateX(${dir > 0 ? '-65px' : '65px'})`;
    card.style.opacity = '0';
    setTimeout(() => {
      stepSlide(dir);
    }, 185);
  };

  const onEnd = (e) => {
    if (!dragging) return;
    dragging = false;

    if (Math.abs(deltaX) > 48) {
      commitSlide(deltaX < 0 ? 1 : -1);
      return;
    }

    card.style.transition = 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
    card.style.transform = '';
    card.style.opacity = '1';

    if (Math.abs(deltaX) < 8 && !e.target.closest('button, .dot')) {
      const rect = card.getBoundingClientRect();
      const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
      const tapX = clientX - rect.left;
      commitSlide(tapX < rect.width * 0.32 ? -1 : 1);
    }
  };

  card.addEventListener('touchstart', (e) => {
    isTouch = true;
    onStart(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  card.addEventListener('touchmove', (e) => {
    if (!isTouch) return;
    onMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  card.addEventListener('touchend', (e) => {
    if (!isTouch) return;
    onEnd(e);
    setTimeout(() => { isTouch = false; }, 400);
  });

  card.addEventListener('mousedown', (e) => {
    if (isTouch || e.target.closest('button, .dot')) return;
    onStart(e.clientX, e.clientY);
  });
  card.addEventListener('mousemove', (e) => {
    if (isTouch) return;
    onMove(e.clientX, e.clientY);
  });
  card.addEventListener('mouseup', (e) => {
    if (isTouch) return;
    onEnd(e);
  });
  card.addEventListener('mouseleave', () => {
    if (dragging && !isTouch) {
      dragging = false;
      card.style.transition = 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
      card.style.transform = '';
      card.style.opacity = '1';
    }
  });
}

function goToSlide(idx) {
  const target = (idx + SLIDE_COUNT) % SLIDE_COUNT;
  wrappedAnimDir = target >= wrappedSlide ? 'next' : 'prev';
  wrappedSlide = target;
  renderWrapped();
}

function stepSlide(dir) {
  wrappedAnimDir = dir >= 0 ? 'next' : 'prev';
  wrappedSlide = (wrappedSlide + dir + SLIDE_COUNT) % SLIDE_COUNT;
  renderWrapped();
}

document.addEventListener('keydown', (e) => {
  if (!document.getElementById('wrappedModal').classList.contains('open')) return;
  if (e.key === 'ArrowRight') stepSlide(1);
  if (e.key === 'ArrowLeft') stepSlide(-1);
  if (e.key === 'Escape') closeModal('wrappedModal');
});

function copyWrappedSummary() {
  const s = getWrappedStats();
  const text = [
    `Bean Extracted (${s.label}) — ${s.persona.title}`,
    `• Bags: ${s.count} (${(s.totalGrams/1000).toFixed(2)} kg / ~${s.cups} cups · £${s.costPerCup}/cup)`,
    `• Top Roaster: ${s.topRoaster}`,
    `• Top Origin: ${s.topOrigin}`,
    `• Top Process: ${s.topProcess} | Variety: ${s.topVariety}`,
    `• Avg Rating: ${s.avgRating} ★ | Top Bag: ${s.topBean}`
  ].join('\n');
  navigator.clipboard.writeText(text).then(() => alert('Extracted summary copied to clipboard!'));
}

// Generate Shareable 1080x1440 PNG Card via Off-screen Canvas


async function buildWrappedShareImage(s) {
  const W = 1080, H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Rich Espresso Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#2a1a10');
  bgGrad.addColorStop(0.5, '#17110d');
  bgGrad.addColorStop(1, '#100c09');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle Ambient Glow
  const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 20, W * 0.85, H * 0.12, 520);
  glow.addColorStop(0, 'rgba(217, 130, 59, 0.34)');
  glow.addColorStop(1, 'rgba(217, 130, 59, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer Frame Border
  roundRectPath(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.strokeStyle = 'rgba(217, 130, 59, 0.42)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Header Brand & Period
  ctx.fillStyle = '#d9823b';
  ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('BEAN LOG  ·  EXTRACTED', 84, 118);

  ctx.fillStyle = '#f5efe8';
  ctx.font = '800 56px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  wrapCanvasText(ctx, s.label, 84, 186, W - 168, 64, 1);

  ctx.fillStyle = '#ffb380';
  ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(s.persona.title, 84, 244);

  // 3 Hero Stat Tiles
  const tileW = (W - 168 - 32) / 3;
  const statsRow = [
    { k: 'BAGS BREWED', v: `${s.count}`, sub: `~${s.cups} cups` },
    { k: 'COFFEE VOLUME', v: `${(s.totalGrams / 1000).toFixed(2)} kg`, sub: `£${s.totalSpend} (£${s.costPerCup}/cup)` },
    { k: 'AVG RATING', v: `${s.avgRating} ★`, sub: `${s.favCount} Buy Again ♥` }
  ];
  statsRow.forEach((st, idx) => {
    const tx = 84 + idx * (tileW + 16);
    const ty = 286;
    roundRectPath(ctx, tx, ty, tileW, 174, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#a69688';
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(st.k, tx + 22, ty + 44);

    ctx.fillStyle = '#f5efe8';
    ctx.font = '800 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(st.v, tx + 22, ty + 104);

    ctx.fillStyle = '#d9823b';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(st.sub, tx + 22, ty + 144);
  });

  // Crown Jewel Showcase Card (with Bag Photo if available)
  const jewel = s.podium[0] || s.photoBags[0] || null;
  const jewelY = 492;
  roundRectPath(ctx, 84, jewelY, W - 168, 256, 26);
  ctx.fillStyle = 'rgba(240, 180, 41, 0.11)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 180, 41, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const jewelImg = jewel && jewel.photo ? await loadImageSafe(jewel.photo) : null;
  let textX = 116;
  let textMaxW = W - 232;

  if (jewelImg) {
    const px = 112, py = jewelY + 26, pSize = 204;
    ctx.save();
    roundRectPath(ctx, px, py, pSize, pSize, 18);
    ctx.clip();
    const ratio = Math.max(pSize / jewelImg.width, pSize / jewelImg.height);
    const dw = jewelImg.width * ratio;
    const dh = jewelImg.height * ratio;
    ctx.drawImage(jewelImg, px + (pSize - dw) / 2, py + (pSize - dh) / 2, dw, dh);
    ctx.restore();
    textX = px + pSize + 28;
    textMaxW = W - 84 - textX - 28;
  }

  ctx.fillStyle = '#ffd466';
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('#1 CROWN JEWEL OF THE PERIOD', textX, jewelY + 54);

  if (jewel) {
    ctx.fillStyle = '#f5efe8';
    ctx.font = '800 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    wrapCanvasText(ctx, jewel.name, textX, jewelY + 108, textMaxW, 46, 1);

    ctx.fillStyle = '#e4d6c9';
    ctx.font = '600 27px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    wrapCanvasText(ctx, `${jewel.roaster} · ${jewel.origin}`, textX, jewelY + 154, textMaxW, 34, 1);

    ctx.fillStyle = '#f0b429';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const scoreStr = jewel.rating ? `${Number(jewel.rating).toFixed(1)} / 5.0 ★  ·  ${jewel.process}` : jewel.process;
    wrapCanvasText(ctx, scoreStr, textX, jewelY + 204, textMaxW, 32, 1);
  } else {
    ctx.fillStyle = '#a69688';
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Rate a finished bag to crown your top lot', textX, jewelY + 125);
  }

  // 2x2 Breakdown Grid: Top Roaster, Top Origin, Top Process, Top Variety
  const gridY = 780;
  const boxW = (W - 168 - 20) / 2;
  const boxH = 166;
  const highlights = [
    { title: 'TOP ROASTER', val: s.topRoaster, accent: '#7ee0ae' },
    { title: 'TOP ORIGIN', val: s.topOrigin, accent: '#ff94b4' },
    { title: 'SIGNATURE PROCESS', val: s.topProcess, accent: '#cfaeff' },
    { title: 'FAVOURITE VARIETY', val: s.topVariety, accent: '#ffb88c' }
  ];
  highlights.forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = 84 + col * (boxW + 20);
    const by = gridY + row * (boxH + 20);
    roundRectPath(ctx, bx, by, boxW, boxH, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = item.accent;
    ctx.font = '700 21px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(item.title, bx + 26, by + 48);

    ctx.fillStyle = '#f5efe8';
    ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    wrapCanvasText(ctx, item.val, bx + 26, by + 102, boxW - 52, 38, 2);
  });

  // Top Tasting Notes Strip
  const notesY = 1152;
  roundRectPath(ctx, 84, notesY, W - 168, 134, 22);
  ctx.fillStyle = 'rgba(217, 130, 59, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 130, 59, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#d9823b';
  ctx.font = '700 21px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('RECURRING TASTING NOTES', 112, notesY + 46);

  const topNotesStr = s.noteRanks.length
    ? s.noteRanks.map(n => n.name).join('   ·   ')
    : 'Log tasting notes to reveal your flavour wheel';
  ctx.fillStyle = '#f5efe8';
  ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  wrapCanvasText(ctx, topNotesStr, 112, notesY + 96, W - 224, 34, 1);

  // Footer Signature
  ctx.fillStyle = '#a69688';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Tracked offline with Bean Log PWA', 84, H - 76);

  return canvas.toDataURL('image/png');
}

async function openShareCardModal() {
  try {
    const s = getWrappedStats();
    if (!s.count) {
      alert('No beans logged in this extraction window yet.');
      return;
    }
    latestShareCardDataUrl = await buildWrappedShareImage(s);
    document.getElementById('shareCardImg').src = latestShareCardDataUrl;
    const shareBtn = document.getElementById('nativeShareBtn');
    shareBtn.style.display = typeof navigator.share === 'function' ? 'inline-flex' : 'none';
    openModal('shareCardModal');
  } catch (err) {
    alert('Could not generate the summary card: ' + (err && err.message ? err.message : err));
  }
}

function downloadWrappedCard() {
  if (!latestShareCardDataUrl) return;
  const a = document.createElement('a');
  a.href = latestShareCardDataUrl;
  a.download = `bean-extracted-${new Date().toISOString().slice(0, 10)}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function nativeShareWrappedCard() {
  if (!latestShareCardDataUrl || typeof navigator.share !== 'function') {
    downloadWrappedCard();
    return;
  }
  try {
    const res = await fetch(latestShareCardDataUrl);
    const blob = await res.blob();
    const file = new File([blob], 'bean-extracted.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'My Extracted',
        text: 'My specialty coffee summary from Bean Log ☕',
        files: [file]
      });
    } else {
      downloadWrappedCard();
    }
  } catch (err) {
    if (!err || err.name !== 'AbortError') {
      downloadWrappedCard();
    }
  }
}
