// ==========================================
// stats.js — Cellar Stats, Insights & Leveled Badges
// ==========================================

function toggleStatsView() {
  switchMainView(activeMainView === 'stats' ? 'cellar' : 'stats');
}

function renderStatsPage() {
  const beans = getBeans();
  const allBadges = computeAchievements(beans);
  const unlockedBadges = allBadges.filter(b => b.unlocked);
  const visibleBadges = allBadges.filter(b => {
    if (activeBadgeFilter === 'unlocked') return b.unlocked;
    if (activeBadgeFilter === 'locked') return !b.unlocked;
    return true;
  });
  const el = document.getElementById('statsView');

  if (!beans.length) {
    el.innerHTML = `
      <div class="stats-page-header">
        <h2>Cellar Stats &amp; Insights</h2>
        <button type="button" onclick="switchMainView('cellar')">← Back to Beans</button>
      </div>
      <div class="empty">Add some coffee bags first to unlock your cellar stats and records!</div>
    `;
    return;
  }

  const finished = beans.filter(b => b.status === 'finished');
  const active = beans.filter(b => b.status === 'active');
  const favs = beans.filter(b => b.favourite);
  const rated = finished.filter(b => b.rating != null && b.rating !== '');

  const totalGrams = beans.reduce((s, b) => s + (Number(b.weight) || 0), 0);
  const doseG = Math.max(5, Number(getPrefs().brewDoseGrams) || 15);
  const estCups = Math.round(totalGrams / doseG);
  const pricedBeans = beans.filter(b => Number(b.price) > 0);
  const totalSpend = pricedBeans.reduce((s, b) => s + Number(b.price), 0);
  const avgBagPrice = pricedBeans.length ? (totalSpend / pricedBeans.length) : 0;
  const pricedGrams = pricedBeans.reduce((s, b) => s + (Number(b.weight) || 250), 0);
  const pricePer100g = pricedGrams > 0 ? (totalSpend / (pricedGrams / 100)) : 0;
  const costPerCup = pricedGrams > 0 ? (totalSpend / (pricedGrams / doseG)) : 0;
  const avgBagWeight = Math.round(totalGrams / beans.length);

  const avgRating = rated.length
    ? (rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length).toFixed(2)
    : '—';
  const fiveStarCount = rated.filter(b => Number(b.rating) === 5).length;
  const rebuyRate = finished.length ? Math.round((finished.filter(b => b.favourite).length / finished.length) * 100) : 0;

  // Bag lifespan (days from roastDate to finishedDate)
  const lifespans = finished
    .filter(b => b.roastDate && b.finishedDate)
    .map(b => {
      const d1 = new Date(b.roastDate + 'T00:00:00');
      const d2 = new Date(b.finishedDate + 'T00:00:00');
      return { bean: b, days: Math.max(1, Math.round((d2 - d1) / 86400000)) };
    })
    .filter(x => x.days >= 1 && x.days <= 365);

  const avgLifespan = lifespans.length
    ? Math.round(lifespans.reduce((s, x) => s + x.days, 0) / lifespans.length)
    : null;

  // Fun Records
  const mostExpensive = [...pricedBeans].sort((a, b) => Number(b.price) - Number(a.price))[0];
  const bestValue = [...pricedBeans].sort((a, b) => (Number(a.price) / (Number(a.weight) || 250)) - (Number(b.price) / (Number(b.weight) || 250)))[0];
  const fastestBag = [...lifespans].sort((a, b) => a.days - b.days)[0];
  const longestResting = [...active, ...finished]
    .filter(b => b.roastDate)
    .map(b => ({ bean: b, days: daysSince(b.roastDate) }))
    .sort((a, b) => b.days - a.days)[0];

  // Roaster highest average rating (min 1 rated bag, sorted by avg rating then count)
  const roasterMap = {};
  beans.forEach(b => {
    if (!b.roaster) return;
    if (!roasterMap[b.roaster]) roasterMap[b.roaster] = { name: b.roaster, count: 0, ratings: [], spend: 0 };
    roasterMap[b.roaster].count++;
    if (b.rating) roasterMap[b.roaster].ratings.push(Number(b.rating));
    if (b.price) roasterMap[b.roaster].spend += Number(b.price);
  });
  const topRatedRoaster = Object.values(roasterMap)
    .filter(r => r.ratings.length > 0)
    .map(r => ({
      ...r,
      avg: r.ratings.reduce((a, c) => a + c, 0) / r.ratings.length
    }))
    .sort((a, b) => b.avg - a.avg || b.ratings.length - a.ratings.length)[0];

  // Leaderboards
  const topRoasters = rankList(beans.map(b => b.roaster), 5);
  const topOrigins = rankList(beans.map(b => b.origin?.split(',')[0].trim()), 5);
  const topProcesses = rankList(beans.map(b => b.process), 5);
  const topVarieties = rankList(beans.map(b => b.variety), 5);
  const allNotes = beans.flatMap(b => (b.tastingNotes || '').split(',').map(n => n.trim()).filter(Boolean));
  const topNotes = rankList(allNotes, 10);

  // Rating Breakdown (5.0 down to <=3.0)
  const ratingBuckets = [
    { label: '5.0 ★ Classic', count: rated.filter(b => Number(b.rating) >= 5).length },
    { label: '4.5 ★ Exceptional', count: rated.filter(b => Number(b.rating) === 4.5).length },
    { label: '4.0 ★ Great', count: rated.filter(b => Number(b.rating) === 4).length },
    { label: '3.5 ★ Solid', count: rated.filter(b => Number(b.rating) === 3.5).length },
    { label: '≤ 3.0 ★ Average/Low', count: rated.filter(b => Number(b.rating) <= 3).length }
  ];
  const maxBucket = Math.max(1, ...ratingBuckets.map(x => x.count));

  // Rolling 12-Month Activity Chart
  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const lbl = d.toLocaleString('en-GB', { month: 'short' });
    const count = beans.filter(b => (b.roastDate || '').startsWith(ym)).length;
    months.push({ ym, lbl, count });
  }
  const maxMonth = Math.max(1, ...months.map(m => m.count));

  const renderBars = (list, colorClass = '') => {
    if (!list.length) return `<div style="color:var(--muted);font-size:0.84rem;">No data yet.</div>`;
    return list.map(item => `
      <div class="bar-row">
        <div class="bar-meta">
          <span><strong>#${item.rank}</strong> ${esc(item.name)}</span>
          <span style="color:var(--muted)">${item.count} ${item.count === 1 ? 'bag' : 'bags'}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill ${colorClass}" style="width:${item.pct}%"></div>
        </div>
      </div>
    `).join('');
  };

  el.innerHTML = `
    <div class="stats-page-header">
      <div>
        <h2>Cellar Stats &amp; Insights</h2>
        <small style="color:var(--muted)">Build v24 · All-time averages, spending, badges, leaderboards &amp; records across ${beans.length} bags</small>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" onclick="openWrapped()"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3z"/></svg> Extracted Story</button>
        <button type="button" class="primary" onclick="openShareCardModal()"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 15l-5-5L5 20"/></svg> Extracted Summary Card</button>
        <button type="button" onclick="switchMainView('cellar')">← Back to Cellar</button>
      </div>
    </div>

    <div class="stats-section-title">Totals &amp; Averages</div>
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="k-label">Total Coffee Logged</div>
        <div class="k-val">${(totalGrams / 1000).toFixed(2)} kg</div>
        <div class="k-sub">${beans.length} bags · avg ${avgBagWeight}g/bag</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Estimated Pour-Overs</div>
        <div class="k-val">~${estCups} cups</div>
        <div class="k-sub">At ${doseG}g dose · ${active.length} bags open</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Total Spend &amp; Avg Bag</div>
        <div class="k-val">£${totalSpend.toFixed(2)}</div>
        <div class="k-sub">Avg £${avgBagPrice.toFixed(2)}/bag · £${costPerCup.toFixed(2)}/cup</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Average Rating</div>
        <div class="k-val">${avgRating} ★</div>
        <div class="k-sub">${fiveStarCount} five-star · ${rebuyRate}% Buy Again</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Price per 100g</div>
        <div class="k-val">£${pricePer100g.toFixed(2)}</div>
        <div class="k-sub">Across ${pricedBeans.length} priced bags</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Avg Roast-to-Finish</div>
        <div class="k-val">${avgLifespan ? avgLifespan + ' days' : '—'}</div>
        <div class="k-sub">From roast date to empty bag</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Roasters Explored</div>
        <div class="k-val">${Object.keys(roasterMap).length}</div>
        <div class="k-sub">${topOrigins.length ? topOrigins.length + '+ countries' : '—'}</div>
      </div>
      <div class="kpi-card">
        <div class="k-label">Buy Again Wishlist</div>
        <div class="k-val">${favs.length} ♥</div>
        <div class="k-sub">${finished.length} finished bags archived</div>
      </div>
    </div>


    <div class="stats-section-title">Cellar Badges &amp; Levels</div>
    <div class="badge-summary-strip">
      <div>
        <strong>Total Badge Levels Earned: ${allBadges.reduce((s, b) => s + b.earnedLevel, 0)}</strong>
        <div style="font-size:0.78rem;color:var(--muted)">${unlockedBadges.length} of ${allBadges.length} categories active · Each badge levels up automatically as your cellar grows</div>
      </div>
      <div class="badge-filter-row">
        <button type="button" class="pill ${activeBadgeFilter === 'all' ? 'active' : ''}" onclick="setBadgeFilter('all', this)">All (${allBadges.length})</button>
        <button type="button" class="pill ${activeBadgeFilter === 'unlocked' ? 'active' : ''}" onclick="setBadgeFilter('unlocked', this)">Lvl 1+ (${unlockedBadges.length})</button>
        <button type="button" class="pill ${activeBadgeFilter === 'locked' ? 'active' : ''}" onclick="setBadgeFilter('locked', this)">Lvl 0 (${allBadges.length - unlockedBadges.length})</button>
      </div>
    </div>
    <div class="badges-grid">
      ${visibleBadges.map(b => `
        <article class="achievement-card ${b.unlocked ? 'unlocked' : 'locked'}">
          <div>
            <div class="achievement-top">
              <div>
                <div class="achievement-cat">${esc(b.cat)}</div>
                <div class="achievement-title-row">
                  <h4 class="achievement-title">${esc(b.title)}</h4>
                  <span class="level-pill">Lvl ${b.earnedLevel}</span>
                </div>
              </div>
              <div class="achievement-emblem">${iconSvg(b.icon, 'ico')}</div>
            </div>
            <div class="level-dots" title="Level ${b.earnedLevel} earned">
              ${Array.from({ length: b.tiersShown }, (_, idx) => `<span class="level-dot ${idx < b.earnedLevel ? 'earned' : ''}"></span>`).join('')}
            </div>
            <div class="achievement-desc">Next (Lvl ${b.nextLevel}): ${esc(b.desc)}</div>
          </div>
          <div class="achievement-progress-wrap">
            <div class="achievement-prog-meta">
              <span>${esc(b.curLabel)} / ${esc(b.nextLabel)}</span>
              <span>${b.pct}% to Lvl ${b.nextLevel}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill ${b.unlocked ? 'green' : ''}" style="width:${b.pct}%"></div>
            </div>
          </div>
          <div class="achievement-footer">
            <button type="button" onclick="shareAchievementBadge('${b.id}')">${iconSvg('share', 'ico ico-sm')} Share Lvl ${b.earnedLevel}</button>
          </div>
        </article>
      `).join('')}
    </div>

    <div class="stats-section-title">Hall of Fame &amp; Fun Records</div>
    <div class="records-grid">
      <div class="record-card">
        <div class="record-tag"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 18 4 22 9 12 20 2 9"/><line x1="2" y1="9" x2="22" y2="9"/></svg> Splurge Bag</div>
        <div class="record-title">${mostExpensive ? esc(mostExpensive.name) : '—'}</div>
        <div class="record-detail">${mostExpensive ? `${esc(mostExpensive.roaster)} · £${Number(mostExpensive.price).toFixed(2)} (${mostExpensive.weight || 250}g)` : 'Add prices to track'}</div>
      </div>
      <div class="record-card">
        <div class="record-tag"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg> Best Value / 100g</div>
        <div class="record-title">${bestValue ? esc(bestValue.name) : '—'}</div>
        <div class="record-detail">${bestValue ? `${esc(bestValue.roaster)} · £${((Number(bestValue.price) / (Number(bestValue.weight) || 250)) * 100).toFixed(2)} / 100g` : 'Add prices to track'}</div>
      </div>
      <div class="record-card">
        <div class="record-tag"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M12 15v4"/><path d="M8 19h8"/></svg> Highest-Rated Roaster</div>
        <div class="record-title">${topRatedRoaster ? esc(topRatedRoaster.name) : '—'}</div>
        <div class="record-detail">${topRatedRoaster ? `Avg ${topRatedRoaster.avg.toFixed(2)} ★ across ${topRatedRoaster.ratings.length} rated bags` : 'Rate finished bags to unlock'}</div>
      </div>
      <div class="record-card">
        <div class="record-tag"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11 14 10 22 20 10 13 10"/></svg> Fastest Bag Finished</div>
        <div class="record-title">${fastestBag ? esc(fastestBag.bean.name) : '—'}</div>
        <div class="record-detail">${fastestBag ? `${esc(fastestBag.bean.roaster)} · ${fastestBag.days} days roast-to-empty` : 'Finish a bag to track'}</div>
      </div>
    </div>

    <div class="stats-section-title">12-Month Roast Activity &amp; Ratings</div>
    <div class="stats-two-col">
      <div class="panel-box">
        <h3>Bags by Roast Month <small>Last 12 months</small></h3>
        <div class="month-chart">
          ${months.map(m => {
            const h = m.count ? Math.max(14, Math.round((m.count / maxMonth) * 105)) : 4;
            return `
              <div class="month-col" title="${m.lbl}: ${m.count} bags">
                <span class="month-count">${m.count || ''}</span>
                <div class="month-bar ${m.count ? '' : 'zero'}" style="height:${h}px"></div>
                <span class="month-lbl">${m.lbl}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="panel-box">
        <h3>Rating Distribution <small>${rated.length} rated bags</small></h3>
        ${ratingBuckets.map(b => `
          <div class="bar-row">
            <div class="bar-meta">
              <span>${b.label}</span>
              <span style="color:var(--muted)">${b.count}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill green" style="width:${Math.round((b.count / maxBucket) * 100)}%"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="stats-section-title">All-Time Leaderboards</div>
    <div class="stats-two-col">
      <div class="panel-box">
        <h3>Top Roasters</h3>
        ${renderBars(topRoasters, '')}
      </div>
      <div class="panel-box">
        <h3>Top Origins</h3>
        ${renderBars(topOrigins, 'berry')}
      </div>
      <div class="panel-box">
        <h3>Top Processing Methods</h3>
        ${renderBars(topProcesses, 'violet')}
      </div>
      <div class="panel-box">
        <h3>Top Varieties</h3>
        ${renderBars(topVarieties, 'green')}
      </div>
    </div>

    <div class="stats-section-title">Most Frequent Tasting Notes</div>
    <div class="panel-box">
      ${topNotes.length
        ? `<div class="notes-wrap" style="margin-top:0">${topNotes.map(n =>
            `<span class="note-chip ${classifyFlavour(n.name)}">${esc(n.name)} · ${n.count}</span>`
          ).join('')}</div>`
        : `<div style="color:var(--muted);font-size:0.85rem;">No tasting notes logged yet.</div>`}
    </div>
  `;
}


let activeBadgeFilter = 'all';

function setBadgeFilter(filter, btn) {
  activeBadgeFilter = filter;
  document.querySelectorAll('.badge-filter-row .pill').forEach(p => p.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderStatsPage();
}

function computeAchievements(beans) {
  const uniqueProcesses = new Set(beans.map(b => (b.process || '').trim().toLowerCase()).filter(Boolean));
  const uniqueVarieties = new Set(beans.map(b => (b.variety || '').trim().toLowerCase()).filter(Boolean));
  const uniqueOrigins = new Set(beans.map(b => (b.origin || '').split(',')[0].trim().toLowerCase()).filter(Boolean));
  const uniqueNotes = new Set(
    beans.flatMap(b => (b.tastingNotes || '').split(',').map(n => n.trim().toLowerCase()).filter(Boolean))
  );
  const uniqueRoasters = new Set(beans.map(b => (b.roaster || '').trim().toLowerCase()).filter(Boolean));
  const totalKg = Number((beans.reduce((s, b) => s + (Number(b.weight) || 0), 0) / 1000).toFixed(2));
  const totalSpend = Number(beans.reduce((s, b) => s + (Number(b.price) || 0), 0).toFixed(2));
  const finishedCount = beans.filter(b => b.status === 'finished').length;
  const favCount = beans.filter(b => b.favourite).length;

  const tracks = [
    {
      id: 'processes',
      cat: 'Coffee Types',
      icon: 'flask',
      title: 'Process Alchemist',
      unit: 'processes',
      current: uniqueProcesses.size,
      tiers: [2, 4, 6, 8, 10, 12],
      descFn: t => `Log coffees across ${t} different processing methods.`
    },
    {
      id: 'varieties',
      cat: 'Varieties',
      icon: 'sprout',
      title: 'Botanical Archivist',
      unit: 'varieties',
      current: uniqueVarieties.size,
      tiers: [3, 6, 10, 15, 20, 30],
      descFn: t => `Log ${t} distinct coffee varieties in your cellar.`
    },
    {
      id: 'origins',
      cat: 'Origins',
      icon: 'globe',
      title: 'Global Roamer',
      unit: 'origins',
      current: uniqueOrigins.size,
      tiers: [3, 6, 10, 15, 20, 25],
      descFn: t => `Brew beans from ${t} different coffee-producing origins.`
    },
    {
      id: 'notes',
      cat: 'Flavour Notes',
      icon: 'spark',
      title: 'Cupping Savant',
      unit: 'notes',
      current: uniqueNotes.size,
      tiers: [10, 20, 35, 50, 75, 100],
      descFn: t => `Record ${t} unique tasting note descriptors.`
    },
    {
      id: 'volume',
      cat: 'Volume (kg)',
      icon: 'cup',
      title: 'Cellar Weight',
      unit: 'kg',
      current: totalKg,
      tiers: [1, 2.5, 5, 10, 15, 25],
      fmtCur: v => v.toFixed(2) + ' kg',
      fmtTgt: t => Number(t).toFixed(2) + ' kg',
      descFn: t => `Log at least ${Number(t).toFixed(2)} kg of specialty coffee beans.`
    },
    {
      id: 'spend',
      cat: 'Spend (£)',
      icon: 'gem',
      title: 'Specialty Patron',
      unit: '£',
      current: Math.round(totalSpend),
      tiers: [50, 100, 200, 350, 500, 750, 1000],
      fmtCur: () => '£' + totalSpend.toFixed(0),
      fmtTgt: t => '£' + t,
      descFn: t => `Invest £${t}+ across your specialty coffee log.`
    },
    {
      id: 'roasters',
      cat: 'Roasters',
      icon: 'trophy',
      title: 'Roaster Explorer',
      unit: 'roasters',
      current: uniqueRoasters.size,
      tiers: [3, 6, 10, 15, 20, 30],
      descFn: t => `Sample coffees from ${t} different roasters.`
    },
    {
      id: 'finished',
      cat: 'Empty Bags',
      icon: 'check',
      title: 'Daily Ritual',
      unit: 'bags',
      current: finishedCount,
      tiers: [5, 12, 20, 35, 50, 75, 100],
      descFn: t => `Finish and rate ${t} bags of specialty coffee.`
    },
    {
      id: 'favourites',
      cat: 'Buy Again',
      icon: 'bolt',
      title: 'Repeat Offender',
      unit: 'favourites',
      current: favCount,
      tiers: [3, 6, 10, 15, 20, 30],
      descFn: t => `Mark ${t} coffees as Buy Again favourites.`
    }
  ];

  return tracks.map(tr => {
    const tiers = [...tr.tiers];
    const step = tiers[tiers.length - 1] - tiers[tiers.length - 2];
    while (tr.current >= tiers[tiers.length - 1]) {
      tiers.push(tiers[tiers.length - 1] + step);
    }

    let earnedLevel = 0;
    for (let i = 0; i < tiers.length; i++) {
      if (tr.current >= tiers[i]) earnedLevel = i + 1;
      else break;
    }

    const nextTarget = tiers[earnedLevel];
    const prevTarget = earnedLevel > 0 ? tiers[earnedLevel - 1] : 0;
    const unlocked = earnedLevel > 0;
    const span = Math.max(0.0001, nextTarget - prevTarget);
    const pct = Math.min(100, Math.max(0, Math.round(((tr.current - prevTarget) / span) * 100)));

    const curLabel = tr.fmtCur ? tr.fmtCur(tr.current) : `${tr.current}`;
    const nextLabel = tr.fmtTgt ? tr.fmtTgt(nextTarget) : `${nextTarget} ${tr.unit}`;
    const earnedTarget = earnedLevel > 0 ? tiers[earnedLevel - 1] : nextTarget;
    const earnedLabel = tr.fmtTgt ? tr.fmtTgt(earnedTarget) : `${earnedTarget} ${tr.unit}`;

    return {
      id: tr.id,
      cat: tr.cat,
      icon: tr.icon,
      title: tr.title,
      desc: tr.descFn(nextTarget),
      current: tr.current,
      earnedLevel,
      nextLevel: earnedLevel + 1,
      tiersShown: Math.max(5, earnedLevel + 2),
      unlocked,
      pct,
      curLabel,
      nextLabel,
      earnedLabel
    };
  });
}

async function buildBadgeShareImage(badge) {
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#2c1b10');
  bgGrad.addColorStop(0.55, '#17110d');
  bgGrad.addColorStop(1, '#100c09');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, H * 0.34, 24, W * 0.5, H * 0.34, 520);
  glow.addColorStop(0, badge.unlocked ? 'rgba(217, 130, 59, 0.38)' : 'rgba(166, 150, 136, 0.16)');
  glow.addColorStop(1, 'rgba(217, 130, 59, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  roundRectPath(ctx, 40, 40, W - 80, H - 80, 36);
  ctx.strokeStyle = badge.unlocked ? 'rgba(217, 130, 59, 0.55)' : 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#d9823b';
  ctx.font = '700 25px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('BEAN LOG  ·  CELLAR BADGE', 88, 122);

  const mcX = W / 2, mcY = 365, mcR = 132;
  ctx.beginPath();
  ctx.arc(mcX, mcY, mcR, 0, Math.PI * 2);
  ctx.fillStyle = badge.unlocked ? 'rgba(217, 130, 59, 0.22)' : 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = badge.unlocked ? '#f0b429' : 'rgba(255, 255, 255, 0.2)';
  ctx.stroke();

  ctx.fillStyle = badge.unlocked ? '#ffd466' : '#a69688';
  ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge.unlocked ? `LEVEL ${badge.earnedLevel}` : 'LEVEL 0', mcX, mcY - 12);
  ctx.fillStyle = '#f5efe8';
  ctx.font = '800 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(badge.cat.toUpperCase(), mcX, mcY + 38);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#f5efe8';
  ctx.font = '800 56px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  wrapCanvasText(ctx, `${badge.title} · Lvl ${badge.earnedLevel}`, W / 2, 575, W - 160, 68, 2);

  ctx.fillStyle = '#d8cabd';
  ctx.font = '500 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const statusText = badge.unlocked
    ? `Unlocked Level ${badge.earnedLevel} (${badge.earnedLabel}) · Building toward Level ${badge.nextLevel}`
    : badge.desc;
  wrapCanvasText(ctx, statusText, W / 2, 705, W - 180, 42, 2);

  roundRectPath(ctx, 110, 830, W - 220, 170, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#a69688';
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`NEXT MILESTONE: LEVEL ${badge.nextLevel}`, W / 2, 882);

  ctx.fillStyle = badge.unlocked ? '#8ce0b5' : '#f5efe8';
  ctx.font = '800 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`${badge.curLabel}  /  ${badge.nextLabel}  (${badge.pct}%)`, W / 2, 948);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#a69688';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Tracked offline with Bean Log PWA', 88, H - 82);

  return canvas.toDataURL('image/png');
}

async function shareAchievementBadge(badgeId) {
  try {
    const badges = computeAchievements(getBeans());
    const badge = badges.find(b => b.id === badgeId);
    if (!badge) return;
    latestShareCardDataUrl = await buildBadgeShareImage(badge);
    document.getElementById('shareCardImg').src = latestShareCardDataUrl;
    const shareBtn = document.getElementById('nativeShareBtn');
    shareBtn.style.display = typeof navigator.share === 'function' ? 'inline-flex' : 'none';
    openModal('shareCardModal');
  } catch (err) {
    alert('Could not generate badge card: ' + (err && err.message ? err.message : err));
  }
}
