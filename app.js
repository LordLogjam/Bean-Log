// ==========================================
// app.js — Navigation, Preferences & Boot
// ==========================================

let activeMainView = 'cellar';


function renderPreferences() {
  const p = getPrefs();
  const el = document.getElementById('prefsView');
  el.innerHTML = `
    <div class="dex-header">
      <div>
        <h2>Preferences</h2>
        <small style="color:var(--muted)">Build v24 · Brew dose, appearance &amp; cellar defaults</small>
      </div>
      <button type="button" onclick="switchMainView('cellar')">← Back to Cellar</button>
    </div>

    <div class="prefs-card">
      <h3>Appearance Theme</h3>
      <p class="prefs-desc">Choose espresso dark mode, warm parchment light mode, or follow your device setting.</p>
      <div class="theme-choice-row">
        <button type="button" class="theme-choice-btn ${p.theme === 'dark' ? 'active' : ''}" onclick="savePrefs({ ...getPrefs(), theme: 'dark' })">Dark</button>
        <button type="button" class="theme-choice-btn ${p.theme === 'light' ? 'active' : ''}" onclick="savePrefs({ ...getPrefs(), theme: 'light' })">Light</button>
        <button type="button" class="theme-choice-btn ${p.theme === 'system' ? 'active' : ''}" onclick="savePrefs({ ...getPrefs(), theme: 'system' })">System</button>
      </div>
    </div>

    <div class="prefs-card">
      <h3>Brewing &amp; Cellar Defaults</h3>
      <p class="prefs-desc">Used to estimate cup counts, cost per cup, and default values when logging new bags.</p>
      <div class="form-grid">
        <div>
          <label>Typical Brew Dose (grams / cup)</label>
          <input id="prefDose" type="number" min="5" max="60" step="0.5" value="${p.brewDoseGrams}" onchange="savePrefs({ ...getPrefs(), brewDoseGrams: Math.max(5, Number(this.value) || 15) })" />
        </div>
        <div>
          <label>Default Target Rest (days)</label>
          <input id="prefRest" type="number" min="0" max="90" value="${p.defaultRestDays}" onchange="savePrefs({ ...getPrefs(), defaultRestDays: Math.max(0, Number(this.value) || 14) })" />
        </div>
        <div>
          <label>Display Currency Symbol</label>
          <select id="prefCurr" onchange="savePrefs({ ...getPrefs(), currency: this.value })">
            <option value="£" ${p.currency === '£' ? 'selected' : ''}>£ (GBP)</option>
            <option value="$" ${p.currency === '$' ? 'selected' : ''}>$ (USD)</option>
            <option value="€" ${p.currency === '€' ? 'selected' : ''}>€ (EUR)</option>
          </select>
        </div>
      </div>
    </div>

    <div class="prefs-card">
      <h3>Card Display</h3>
      <p class="prefs-desc">Toggle optional visual indicators on your coffee cards.</p>
      <label class="toggle-row">
        <span>Show rest-window progress bar on active bags</span>
        <input type="checkbox" ${p.showRestBars ? 'checked' : ''} onchange="savePrefs({ ...getPrefs(), showRestBars: this.checked })" />
      </label>
      <label class="toggle-row">
        <span>Show colour-coded tasting note chips</span>
        <input type="checkbox" ${p.showFlavourChips ? 'checked' : ''} onchange="savePrefs({ ...getPrefs(), showFlavourChips: this.checked })" />
      </label>
    </div>
  `;
}

function switchMainView(view) {
  activeMainView = view;
  const cellar = document.getElementById('cellarView');
  const stats = document.getElementById('statsView');
  const dex = document.getElementById('dexView');
  const prefs = document.getElementById('prefsView');

  const dStats = document.getElementById('desktopStatsBtn');
  const mStats = document.getElementById('mobileStatsBtn');
  const dDex = document.getElementById('desktopDexBtn');
  const mDex = document.getElementById('mobileDexBtn');

  cellar.classList.toggle('view-hidden', view !== 'cellar');
  stats.classList.toggle('view-hidden', view !== 'stats');
  dex.classList.toggle('view-hidden', view !== 'dex');
  if (prefs) prefs.classList.toggle('view-hidden', view !== 'prefs');

  if (dStats) dStats.classList.toggle('primary', view === 'stats');
  if (mStats) mStats.classList.toggle('primary', view === 'stats');
  if (dDex) dDex.classList.toggle('primary', view === 'dex');
  if (mDex) mDex.classList.toggle('primary', view === 'dex');

  if (view === 'stats') renderStatsPage();
  if (view === 'dex') renderRoasterdex();
  if (view === 'prefs') renderPreferences();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleStatsView() {
  switchMainView(activeMainView === 'stats' ? 'cellar' : 'stats');
}


applyThemePref();
render();
