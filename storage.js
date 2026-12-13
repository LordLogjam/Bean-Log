// ==========================================
// storage.js — Data Persistence, Prefs & Shared Utilities
// ==========================================

const STORAGE_KEY = 'bean_log_v1';
const SLIDE_COUNT = 6;
let currentFilter = 'all';
let wrappedRange = 'year';
let wrappedSlide = 0;
let wrappedAnimDir = 'next';
let wrappedGridMode = false;
let deferredPrompt = null;
let draftPhotoData = '';
let latestShareCardDataUrl = '';

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('installBtn').style.display = 'inline-flex';
});

document.getElementById('installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('installBtn').style.display = 'none';
});

function toggleDataMenu(e) {
  e.stopPropagation();
  document.getElementById('dataDropdown').classList.toggle('open');
}
function closeDataMenu() {
  document.getElementById('dataDropdown').classList.remove('open');
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.data-menu-wrap')) closeDataMenu();
});

const DEMO_BEANS = [
  { id: 'b1', roaster: 'Curve Roasters', name: 'Bumba Hill', origin: 'Burundi, Kayanza', variety: 'Red Bourbon', process: 'Natural', roastDate: '2026-11-29', weight: 250, price: 14.5, restDays: 14, brewMethod: 'V60 · K-Ultra 6.8', tastingNotes: 'Blood orange, dark honey, hibiscus', comment: 'Still resting — smells wildly fruity through the valve.', photo: '', status: 'active', finishedDate: '', rating: null, favourite: false },
  { id: 'b2', roaster: 'Square Mile', name: 'Worka Sakaro', origin: 'Ethiopia, Gedeb', variety: '74110 & 74112', process: 'Washed', roastDate: '2026-11-18', weight: 350, price: 16.0, restDays: 14, brewMethod: 'V60 · K-Ultra 6.4', tastingNotes: 'Jasmine, white peach, lemon verbena', comment: 'Super clean floral clarity at 95°C.', photo: '', status: 'active', finishedDate: '', rating: null, favourite: true },
  { id: 'b3', roaster: 'DAK Coffee Roasters', name: 'Milky Cake', origin: 'Colombia, Huila', variety: 'Castillo', process: 'Thermal Shock Washed', roastDate: '2026-11-12', weight: 250, price: 18.5, restDays: 14, brewMethod: 'V60 · K-Ultra 7.0', tastingNotes: 'Cardamom, pistachio, vanilla sponge', comment: 'Unmistakable spiced bakery aroma. Incredible cup.', photo: '', status: 'active', finishedDate: '', rating: null, favourite: true },
  { id: 'b4', roaster: 'Curve Roasters', name: 'Nafuna', origin: 'Uganda, Sipi Falls', variety: 'SL14 & SL28', process: 'Washed', roastDate: '2026-10-28', weight: 250, price: 13.5, restDays: 14, brewMethod: 'V60 · K-Ultra 6.5', tastingNotes: 'Redcurrant, brown sugar, mandarin', comment: 'Juicy Kenyan-style acidity with great sweetness.', photo: '', status: 'finished', finishedDate: '2026-11-24', rating: 4.5, favourite: true },
  { id: 'b5', roaster: 'Tim Wendelboe', name: 'Finca Tamana', origin: 'Colombia, Huila', variety: 'Pink Bourbon', process: 'Washed', roastDate: '2026-10-14', weight: 250, price: 17.5, restDays: 14, brewMethod: 'V60 · K-Ultra 6.2', tastingNotes: 'Pink grapefruit, cane sugar, floral', comment: 'Textbook Pink Bourbon vibrancy.', photo: '', status: 'finished', finishedDate: '2026-11-10', rating: 5.0, favourite: true },
  { id: 'b6', roaster: 'Round Hill Roastery', name: 'La Palma y El Tucán', origin: 'Colombia, Zipacón', variety: 'Gesha', process: 'Anoxic Natural', roastDate: '2026-09-25', weight: 150, price: 24.0, restDays: 18, brewMethod: 'V60 · K-Ultra 6.8', tastingNotes: 'Passionfruit, bergamot, cacao nib', comment: 'Intense tropical aromatics without tasting boozy.', photo: '', status: 'finished', finishedDate: '2026-10-22', rating: 5.0, favourite: true },
  { id: 'b7', roaster: 'La Cabra', name: 'Potrero Grande', origin: 'Guatemala, Huehuetenango', variety: 'Caturra', process: 'Washed', roastDate: '2026-09-08', weight: 250, price: 15.0, restDays: 14, brewMethod: 'V60 · K-Ultra 6.5', tastingNotes: 'Green apple, caramel, almond', comment: 'Crisp and effortless morning pour-over.', photo: '', status: 'finished', finishedDate: '2026-10-05', rating: 4.0, favourite: false },
  { id: 'b8', roaster: 'Sey Coffee', name: 'Astrid Medina', origin: 'Colombia, Tolima', variety: 'Pink Bourbon', process: 'Washed', roastDate: '2026-08-20', weight: 250, price: 21.0, restDays: 21, brewMethod: 'V60 · K-Ultra 6.0', tastingNotes: 'Nectarine, honeysuckle, lime', comment: 'Needed 3 full weeks of rest, then exploded with sweetness.', photo: '', status: 'finished', finishedDate: '2026-09-24', rating: 5.0, favourite: true },
  { id: 'b9', roaster: 'Manhattan Coffee Roasters', name: 'Letty Bermudez', origin: 'Colombia, Cauca', variety: 'Pink Bourbon', process: 'Thermal Shock', roastDate: '2026-08-03', weight: 250, price: 22.0, restDays: 14, brewMethod: 'V60 · K-Ultra 7.0', tastingNotes: 'Peach rings, white florals, mango', comment: 'Pure peach candy in the cup.', photo: '', status: 'finished', finishedDate: '2026-09-02', rating: 4.5, favourite: true },
  { id: 'b10', roaster: 'Colonna Coffee', name: 'Kieni AA', origin: 'Kenya, Nyeri', variety: 'SL28 & SL34', process: 'Washed', roastDate: '2026-07-16', weight: 250, price: 16.5, restDays: 14, brewMethod: 'V60 · K-Ultra 6.3', tastingNotes: 'Blackcurrant, rhubarb, blood orange', comment: 'Classic punchy Nyeri blackcurrant.', photo: '', status: 'finished', finishedDate: '2026-08-14', rating: 4.5, favourite: true },
  { id: 'b11', roaster: 'Friedhats', name: 'Ethiopia Bochesa', origin: 'Ethiopia, Sidama', variety: '74158', process: 'Natural', roastDate: '2026-06-28', weight: 250, price: 16.0, restDays: 14, brewMethod: 'V60 · K-Ultra 6.7', tastingNotes: 'Blueberry compote, lavender, milk chocolate', comment: 'Silky body, great iced as Japanese flash brew too.', photo: '', status: 'finished', finishedDate: '2026-07-26', rating: 4.0, favourite: false },
  { id: 'b12', roaster: 'Origin Coffee', name: 'Los Altos', origin: 'Nicaragua, Nueva Segovia', variety: 'Java', process: 'Honey', roastDate: '2026-06-05', weight: 250, price: 14.0, restDays: 12, brewMethod: 'Vivamoca Espresso', tastingNotes: 'Apricot jam, hazelnut, nougat', comment: 'Pulled syrupy shots on the Vivamoca.', photo: '', status: 'finished', finishedDate: '2026-07-04', rating: 4.0, favourite: false },
  { id: 'b13', roaster: 'Assembly Coffee', name: 'Finca Soledad', origin: 'Ecuador, Intag Valley', variety: 'Sidra', process: 'Washed', roastDate: '2026-05-15', weight: 200, price: 23.0, restDays: 14, brewMethod: 'V60 · K-Ultra 6.3', tastingNotes: 'Raspberry, rosewater, mandarin', comment: 'Sidra elegance is unmatched. Worth every penny.', photo: '', status: 'finished', finishedDate: '2026-06-12', rating: 5.0, favourite: true },
  { id: 'b14', roaster: 'Ozone Coffee', name: 'Las Lajas', origin: 'Costa Rica, Alajuela', variety: 'Caturra & Catuai', process: 'Black Honey', roastDate: '2026-04-24', weight: 250, price: 14.5, restDays: 12, brewMethod: 'V60 · K-Ultra 6.6', tastingNotes: 'Red grape, fig, toasted pecan', comment: 'Rich, rounded sweetness.', photo: '', status: 'finished', finishedDate: '2026-05-20', rating: 3.5, favourite: false },
  { id: 'b15', roaster: 'Hasbean', name: 'Finca El Puente', origin: 'Honduras, Marcala', variety: 'Pacamara', process: 'Washed', roastDate: '2026-04-02', weight: 250, price: 13.5, restDays: 12, brewMethod: 'V60 · K-Ultra 6.5', tastingNotes: 'Sweet lime, plum, cocoa', comment: 'Huge beans, lovely balanced acidity.', photo: '', status: 'finished', finishedDate: '2026-04-29', rating: 4.0, favourite: false },
  { id: 'b16', roaster: 'Curve Roasters', name: 'Gitesi', origin: 'Rwanda, Karongi', variety: 'Red Bourbon', process: 'Washed', roastDate: '2026-03-14', weight: 250, price: 13.5, restDays: 14, brewMethod: 'V60 · K-Ultra 6.4', tastingNotes: 'Cranberry, orange blossom, treacle', comment: 'Bright and floral Rwandan.', photo: '', status: 'finished', finishedDate: '2026-04-10', rating: 4.0, favourite: false },
  { id: 'b17', roaster: 'Square Mile', name: 'Red Brick', origin: 'Blend (Brazil & Colombia)', variety: 'Catuai & Castillo', process: 'Natural & Washed', roastDate: '2026-02-22', weight: 350, price: 14.5, restDays: 10, brewMethod: 'Vivamoca Espresso', tastingNotes: 'Cherry, dark chocolate, marzipan', comment: 'Reliable espresso staple.', photo: '', status: 'finished', finishedDate: '2026-03-21', rating: 4.0, favourite: false },
  { id: 'b18', roaster: 'DAK Coffee Roasters', name: 'Coco Bongo', origin: 'Colombia, Quindío', variety: 'Castillo', process: 'Co-fermented Natural', roastDate: '2026-02-01', weight: 250, price: 19.0, restDays: 14, brewMethod: 'V60 · K-Ultra 7.0', tastingNotes: 'Pineapple, coconut cream, mango', comment: 'Like drinking a piña colada filter.', photo: '', status: 'finished', finishedDate: '2026-02-28', rating: 4.5, favourite: true },
  { id: 'b19', roaster: 'Tim Wendelboe', name: 'Kapsokisio', origin: 'Kenya, Mount Elgon', variety: 'SL28 & SL34', process: 'Washed', roastDate: '2026-01-10', weight: 250, price: 17.5, restDays: 14, brewMethod: 'V60 · K-Ultra 6.2', tastingNotes: 'Redcurrant, gooseberry, hibiscus', comment: 'Laser-focused Nordic roast.', photo: '', status: 'finished', finishedDate: '2026-02-06', rating: 4.5, favourite: true },
  { id: 'b20', roaster: 'Round Hill Roastery', name: 'Hambela Wamena', origin: 'Ethiopia, Guji', variety: 'Heirloom', process: 'Natural', roastDate: '2025-12-12', weight: 250, price: 14.0, restDays: 14, brewMethod: 'V60 · K-Ultra 6.6', tastingNotes: 'Strawberry jam, milk chocolate, bergamot', comment: 'Festive crowd-pleaser over Christmas.', photo: '', status: 'finished', finishedDate: '2026-01-14', rating: 4.5, favourite: true }
];

function getBeans() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_BEANS));
    return [...DEMO_BEANS];
  }
  try { return JSON.parse(raw); } catch { return []; }
}

function saveBeans(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    applyThemePref();
render();
  } catch (err) {
    alert('Storage limit reached! Try removing or compressing a photo, or export a JSON backup first.');
  }
}

// Bag Label Photo Compression & Draft State


const ROASTER_META_KEY = 'bean_log_roasters_v1';
const ROASTER_TAGS = [
  'Light / Nordic',
  'Omni-roast',
  'Filter Focus',
  'Espresso / Moka',
  'Experimental',
  'Subscription Friendly',
  'Local / UK'
];

function getRoasterMeta(roasterName) {
  try {
    const all = JSON.parse(localStorage.getItem(ROASTER_META_KEY) || '{}') || {};
    const entry = all[roasterName];
    if (!entry) return { website: '', notes: '', tags: [] };
    if (typeof entry === 'string') return { website: entry, notes: '', tags: [] };
    return {
      website: entry.website || '',
      notes: entry.notes || '',
      tags: Array.isArray(entry.tags) ? entry.tags : []
    };
  } catch {
    return { website: '', notes: '', tags: [] };
  }
}

function setRoasterMeta(roasterName, patch) {
  if (!roasterName) return;
  try {
    const all = JSON.parse(localStorage.getItem(ROASTER_META_KEY) || '{}') || {};
    const cur = getRoasterMeta(roasterName);
    all[roasterName] = { ...cur, ...patch };
    localStorage.setItem(ROASTER_META_KEY, JSON.stringify(all));
  } catch {}
}

function saveRoasterDetails(roasterName) {
  if (!roasterName) return;
  const urlInput = document.getElementById('roasterUrlInput');
  const notesInput = document.getElementById('roasterNotesInput');
  let rawUrl = urlInput ? urlInput.value.trim() : '';
  if (rawUrl && !/^https?:\/\//i.test(rawUrl)) {
    rawUrl = 'https://' + rawUrl;
  }
  const notes = notesInput ? notesInput.value.trim() : '';
  setRoasterMeta(roasterName, { website: rawUrl, notes: notes });
  renderRoasterdex();
}

function toggleRoasterTag(roasterName, tag) {
  const cur = getRoasterMeta(roasterName);
  const nextTags = cur.tags.includes(tag)
    ? cur.tags.filter(t => t !== tag)
    : [...cur.tags, tag];
  setRoasterMeta(roasterName, { tags: nextTags });
  renderRoasterdex();
}


const PREFS_KEY = 'bean_log_prefs_v1';
const DEFAULT_PREFS = {
  theme: 'system',       // 'dark' | 'light' | 'system'
  brewDoseGrams: 15,     // Typical dose in grams per cup
  defaultRestDays: 14,   // Default target rest days for new bags
  currency: '£',         // '£' | '$' | '€'
  showRestBars: true,    // Show rest-window timeline on active cards
  showFlavourChips: true // Show colour-coded flavour chips on cards
};

function getPrefs() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return { ...DEFAULT_PREFS, ...(parsed || {}) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(nextPrefs) {
  const merged = { ...DEFAULT_PREFS, ...nextPrefs };
  localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  applyThemePref();
  render();
  if (activeMainView === 'prefs') renderPreferences();
}

function applyThemePref() {
  const p = getPrefs();
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  const useLight = p.theme === 'light' || (p.theme === 'system' && prefersLight);
  document.body.classList.toggle('theme-light', !!useLight);
}

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (getPrefs().theme === 'system') applyThemePref();
  });
}


function iconSvg(name, cls = 'ico') {
  const paths = {
    cup: '<path d="M4 9h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2"/><path d="M7 4c0 1.2-1 1.6-1 2.8"/><path d="M11 4c0 1.2-1 1.6-1 2.8"/><path d="M14 4c0 1.2-1 1.6-1 2.8"/>',
    spark: '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3z"/><path d="M18.5 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    chart: '<line x1="5" y1="19" x2="5" y2="11"/><line x1="12" y1="19" x2="12" y2="6"/><line x1="19" y1="19" x2="19" y2="14"/><line x1="3" y1="19" x2="21" y2="19"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11l4.5 4.5L16.5 11"/><path d="M4 19h16"/>',
    upload: '<path d="M12 15V4"/><path d="M7.5 8.5L12 4l4.5 4.5"/><path d="M4 19h16"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/>',
    globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3" y1="12" x2="21" y2="12"/>',
    sprout: '<path d="M12 20v-7"/><path d="M12 13c0-4-3.5-6.5-7-6.5 0 4 3 6.5 7 6.5z"/><path d="M12 13c0-4 3.5-6.5 7-6.5 0 4-3 6.5-7 6.5z"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v5.5L5.5 16.5A2 2 0 0 0 7.3 19.5h9.4a2 2 0 0 0 1.8-3L14 8.5V3"/><line x1="7.5" y1="14.5" x2="16.5" y2="14.5"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    hourglass: '<path d="M6 4h12"/><path d="M6 20h12"/><path d="M7 4c0 4 5 5.5 5 8s-5 4-5 8"/><path d="M17 4c0 4-5 5.5-5 8s5 4 5 8"/>',
    leaf: '<path d="M19 5c-8 0-14 5-14 14 9 0 14-6 14-14z"/><path d="M5 19l8-8"/>',
    camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><circle cx="12" cy="14" r="3.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 15l-5-5L5 20"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><line x1="8.2" y1="10.8" x2="15.8" y2="6.2"/><line x1="8.2" y1="13.2" x2="15.8" y2="17.8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    trophy: '<path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M6 6H4a2 2 0 0 0 0 4h2"/><path d="M18 6h2a2 2 0 0 1 0 4h-2"/><line x1="12" y1="15" x2="12" y2="19"/><line x1="8" y1="19" x2="16" y2="19"/>',
    gem: '<polygon points="6 4 18 4 22 9 12 20 2 9"/><line x1="2" y1="9" x2="22" y2="9"/><line x1="12" y1="4" x2="8" y2="9"/><line x1="12" y1="4" x2="16" y2="9"/>',
    bolt: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    install: '<path d="M12 3v11"/><path d="M8 10l4 4 4-4"/><rect x="4" y="17" width="16" height="3" rx="1.5"/>'
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
}


function esc(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]));
}

function openModal(id) {
  const el = document.getElementById(id);
  if (id === 'shareCardModal') el.style.zIndex = '110';
  else if (id === 'lightboxModal') el.style.zIndex = '100';
  el.classList.add('open');
  if (id === 'wrappedModal') document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'wrappedModal') document.body.style.overflow = '';
}


function exportData() {
  const blob = new Blob([JSON.stringify(getBeans(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bean-log-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (Array.isArray(parsed)) {
        saveBeans(parsed);
        alert(`Imported ${parsed.length} coffee bags!`);
      }
    } catch { alert('Invalid JSON backup file.'); }
  };
  reader.readAsText(file);
}

// Extracted Upgraded Analytics + Smooth Swipe + Share Card


function rankList(arr, limit = 3) {
  const map = {};
  arr.filter(Boolean).forEach(v => { map[v] = (map[v] || 0) + 1; });
  const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const max = sorted[0] ? sorted[0][1] : 1;
  return sorted.map(([name, count], idx) => ({
    rank: idx + 1,
    name,
    count,
    pct: Math.max(18, Math.round((count / max) * 100))
  }));
}


function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      line = words[i];
      if (lines >= maxLines - 1) {
        let trimmed = line;
        while (ctx.measureText(trimmed + '…').width > maxWidth && trimmed.length > 1) {
          trimmed = trimmed.slice(0, -1);
        }
        ctx.fillText(i < words.length - 1 ? trimmed + '…' : trimmed, x, y + lines * lineHeight);
        return lines + 1;
      }
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines++;
  }
  return lines;
}
