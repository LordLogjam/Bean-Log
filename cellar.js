// ==========================================
// cellar.js — Cellar Grid, Filters & Bean Modals
// ==========================================

function updatePhotoDraftUI(dataUrl) {
  draftPhotoData = dataUrl || '';
  const wrap = document.getElementById('photoPreviewWrap');
  const img = document.getElementById('photoPreviewImg');
  const meta = document.getElementById('photoMetaText');
  const remBtn = document.getElementById('removePhotoBtn');

  if (!draftPhotoData) {
    wrap.style.display = 'none';
    remBtn.style.display = 'none';
    img.src = '';
    meta.textContent = '';
    return;
  }

  const approxKB = Math.round((draftPhotoData.length * 3) / 4 / 1024);
  img.src = draftPhotoData;
  meta.textContent = `Attached label photo (~${approxKB} KB compressed JPEG)`;
  wrap.style.display = 'flex';
  remBtn.style.display = 'inline-flex';
}

function clearDraftPhoto() {
  document.getElementById('cameraInput').value = '';
  document.getElementById('galleryInput').value = '';
  updatePhotoDraftUI('');
}

function compressImageFile(file, maxWidth = 640, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        const scale = im.width > maxWidth ? maxWidth / im.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(im.width * scale));
        canvas.height = Math.max(1, Math.round(im.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      im.onerror = reject;
      im.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handlePhotoFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const compressed = await compressImageFile(file, 640, 0.72);
    updatePhotoDraftUI(compressed);
  } catch {
    alert('Could not process that image. Please try another photo.');
  }
}

function openLightbox(id) {
  const b = getBeans().find(x => x.id === id);
  if (!b || !b.photo) return;
  document.getElementById('lightboxTitle').textContent = `${b.roaster} — ${b.name}`;
  document.getElementById('lightboxImg').src = b.photo;
  document.getElementById('lightboxSub').textContent = `${b.origin}${b.variety ? ` · ${b.variety}` : ''} · ${b.process}`;
  openModal('lightboxModal');
}

function toggleDemoData() {
  const current = getBeans();
  if (current.length > 0 && confirm('Replace current list with the 20-bag demo year dataset? (Cancel to clear all beans instead)')) {
    saveBeans([...DEMO_BEANS]);
  } else if (confirm('Clear all beans so you can start your own cellar from scratch?')) {
    saveBeans([]);
  }
}

function daysSince(dateStr) {
  if (!dateStr) return 0;
  const d = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  return Math.max(0, Math.floor((now - d) / 86400000));
}

function classifyFlavour(note) {
  const n = note.toLowerCase();
  if (/(orange|lemon|lime|grapefruit|bergamot|mandarin|citrus|yuzu|pomelo)/.test(n)) return 'flavour-citrus';
  if (/(berry|strawberry|raspberry|blueberry|currant|cherry|grape|rhubarb|plum|fig|hibiscus|cranberry)/.test(n)) return 'flavour-berry';
  if (/(peach|apricot|nectarine|mango|passionfruit|pineapple|apple|tropical|melon|coconut)/.test(n)) return 'flavour-stone';
  if (/(jasmine|floral|rose|honeysuckle|lavender|blossom|verbena|violet)/.test(n)) return 'flavour-floral';
  if (/(chocolate|cacao|caramel|sugar|honey|toffee|nougat|almond|hazelnut|pecan|marzipan|vanilla|sponge|treacle|cream)/.test(n)) return 'flavour-sweet';
  if (/(cardamom|pistachio|cinnamon|spice|clove|ginger|herbal|tea)/.test(n)) return 'flavour-spice';
  return 'flavour-default';
}

function renderNoteChips(notesStr) {
  if (!notesStr) return '';
  const parts = notesStr.split(',').map(s => s.trim()).filter(Boolean);
  if (!parts.length) return '';
  return `<div class="notes-wrap">${parts.map(p =>
    `<span class="note-chip ${classifyFlavour(p)}">${esc(p)}</span>`
  ).join('')}</div>`;
}

function renderRestBar(b) {
  if (b.status !== 'active') return '';
  const age = daysSince(b.roastDate);
  const target = Math.max(1, Number(b.restDays || 14));
  const peakEnd = Math.max(target + 28, Math.round(target * 2.8));

  let stageClass = 'wait';
  let stageLabel = `${iconSvg('hourglass', 'ico ico-sm')} Resting · ${target - age}d to peak`;
  let pct = Math.min(100, Math.round((age / peakEnd) * 100));

  if (age >= target && age <= peakEnd) {
    stageClass = 'peak';
    stageLabel = `${iconSvg('check', 'ico ico-sm')} Peak Window`;
  } else if (age > peakEnd) {
    stageClass = 'past';
    stageLabel = `${iconSvg('leaf', 'ico ico-sm')} Mature / Past Peak`;
    pct = 100;
  }

  return `
    <div class="rest-box">
      <div class="rest-header">
        <span class="rest-stage-${stageClass}">${stageLabel}</span>
        <span style="color:var(--muted)">Day ${age} (Target ${target}d+)</span>
      </div>
      <div class="rest-track">
        <div class="rest-fill ${stageClass}" style="width:${pct}%"></div>
      </div>
    </div>
  `;
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filter-pills .pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  render();
}

function render() {
  const beans = getBeans();
  const q = document.getElementById('searchInput').value.trim().toLowerCase();

  const activeCount = beans.filter(b => b.status === 'active').length;



  const finished = beans.filter(b => b.status === 'finished');
  const favCount = beans.filter(b => b.favourite).length;
  const rated = finished.filter(b => b.rating);
  const avgRating = rated.length ? (rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length).toFixed(1) : '—';

  document.getElementById('statsBar').innerHTML = `
    <div class="stat-card"><div class="label">Total Bags</div><div class="val">${beans.length}</div></div>
    <div class="stat-card"><div class="label">In Rotation</div><div class="val">${activeCount}</div></div>
    <div class="stat-card"><div class="label">Buy Again ♥</div><div class="val">${favCount}</div></div>
    <div class="stat-card"><div class="label">Avg Rating</div><div class="val">${avgRating} ★</div></div>
  `;

  const filtered = beans.filter(b => {
    if (currentFilter === 'active' && b.status !== 'active') return false;
    if (currentFilter === 'finished' && b.status !== 'finished') return false;
    if (currentFilter === 'fav' && !b.favourite) return false;
    if (!q) return true;
    const hay = [b.roaster, b.name, b.origin, b.variety, b.process, b.tastingNotes, b.comment, b.brewMethod].join(' ').toLowerCase();
    return hay.includes(q);
  }).sort((a, b) => (b.roastDate || '').localeCompare(a.roastDate || ''));

  const grid = document.getElementById('beanGrid');
  if (!filtered.length) {
    grid.innerHTML = `<div class="empty full">No coffee beans match this filter. Click <strong>+ Add Beans</strong> to log a bag.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(b => {
    const finishedBadge = b.status === 'finished'
      ? `<span class="badge">${iconSvg('check', 'ico ico-sm')} Finished ${b.finishedDate || ''}</span>`
      : '';

    const photoStrip = b.photo
      ? `<div class="photo-strip" onclick="openLightbox('${b.id}')">
           <img class="photo-thumb" src="${b.photo}" alt="Bag label for ${esc(b.name)}" />
           <div class="photo-caption">
             <strong>Bag Label Photo</strong>
             Tap to view full size
           </div>
         </div>`
      : '';

    return `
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
            ${finishedBadge}
          </div>
          <div class="meta-line">
            Roasted ${b.roastDate || '—'}${b.weight ? ` · ${b.weight}g` : ''}${b.price ? ` · £${Number(b.price).toFixed(2)}` : ''}${b.brewMethod ? ` · ${esc(b.brewMethod)}` : ''}
          </div>
          ${photoStrip}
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
          <button class="danger" onclick="deleteBean('${b.id}')">Delete</button>
        </div>
      </article>
    `;
  }).join('');
  if (activeMainView === 'stats') renderStatsPage();
  if (activeMainView === 'dex') renderRoasterdex();
}


function openAddModal() {
  document.getElementById('beanModalTitle').textContent = 'Add Coffee Beans';
  document.getElementById('beanForm').reset();
  document.getElementById('beanId').value = '';
  document.getElementById('roastDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('restDays').value = getPrefs().defaultRestDays ?? 14;
  updatePhotoDraftUI('');
  openModal('beanModal');
}

function openEditModal(id) {
  const b = getBeans().find(x => x.id === id);
  if (!b) return;
  document.getElementById('beanModalTitle').textContent = 'Edit Coffee Beans';
  document.getElementById('beanId').value = b.id;
  document.getElementById('roaster').value = b.roaster || '';
  document.getElementById('name').value = b.name || '';
  document.getElementById('origin').value = b.origin || '';
  document.getElementById('variety').value = b.variety || '';
  document.getElementById('process').value = b.process || '';
  document.getElementById('roastDate').value = b.roastDate || '';
  document.getElementById('weight').value = b.weight || 250;
  document.getElementById('price').value = b.price || '';
  document.getElementById('restDays').value = b.restDays ?? 14;
  document.getElementById('brewMethod').value = b.brewMethod || '';
  document.getElementById('tastingNotes').value = b.tastingNotes || '';
  document.getElementById('comment').value = b.comment || '';
  updatePhotoDraftUI(b.photo || '');
  openModal('beanModal');
}

function saveBean(e) {
  e.preventDefault();
  const beans = getBeans();
  const id = document.getElementById('beanId').value;
  const payload = {
    roaster: document.getElementById('roaster').value.trim(),
    name: document.getElementById('name').value.trim(),
    origin: document.getElementById('origin').value.trim(),
    variety: document.getElementById('variety').value.trim(),
    process: document.getElementById('process').value.trim(),
    roastDate: document.getElementById('roastDate').value,
    weight: Number(document.getElementById('weight').value) || 250,
    price: document.getElementById('price').value ? Number(document.getElementById('price').value) : null,
    restDays: Number(document.getElementById('restDays').value) || 14,
    brewMethod: document.getElementById('brewMethod').value.trim(),
    tastingNotes: document.getElementById('tastingNotes').value.trim(),
    comment: document.getElementById('comment').value.trim(),
    photo: draftPhotoData || ''
  };

  if (id) {
    const idx = beans.findIndex(x => x.id === id);
    if (idx > -1) beans[idx] = { ...beans[idx], ...payload };
  } else {
    beans.unshift({
      id: 'bean_' + Date.now(),
      ...payload,
      status: 'active',
      finishedDate: '',
      rating: null,
      favourite: false
    });
  }
  saveBeans(beans);
  closeModal('beanModal');
}

function openFinishModal(id) {
  const b = getBeans().find(x => x.id === id);
  if (!b) return;
  document.getElementById('finishId').value = b.id;
  document.getElementById('finishLabel').textContent = `${b.roaster} — ${b.name}`;
  document.getElementById('finishedDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('rating').value = b.rating || '4.5';
  document.getElementById('finishFav').checked = !!b.favourite;
  document.getElementById('finishComment').value = b.comment || '';
  openModal('finishModal');
}

function submitFinish(e) {
  e.preventDefault();
  const id = document.getElementById('finishId').value;
  const beans = getBeans();
  const idx = beans.findIndex(x => x.id === id);
  if (idx > -1) {
    beans[idx].status = 'finished';
    beans[idx].finishedDate = document.getElementById('finishedDate').value;
    beans[idx].rating = Number(document.getElementById('rating').value);
    beans[idx].favourite = document.getElementById('finishFav').checked;
    beans[idx].comment = document.getElementById('finishComment').value.trim();
    saveBeans(beans);
  }
  closeModal('finishModal');
}

function reopenBean(id) {
  const beans = getBeans();
  const b = beans.find(x => x.id === id);
  if (b) { b.status = 'active'; saveBeans(beans); }
}

function toggleFav(id) {
  const beans = getBeans();
  const b = beans.find(x => x.id === id);
  if (b) { b.favourite = !b.favourite; saveBeans(beans); }
}

function deleteBean(id) {
  if (!confirm('Delete this bag from your log?')) return;
  saveBeans(getBeans().filter(x => x.id !== id));
}
