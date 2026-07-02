/* ═══════════════════════════════════════════════
   CineMatch AI — script.js
   Enhanced frontend logic
═══════════════════════════════════════════════ */

// ── Particle Background ──────────────────────────────────────────────
(function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    const count = 18;
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.classList.add('particle');
        const size = Math.random() * 80 + 20;
        p.style.cssText = `
            width:  ${size}px;
            height: ${size}px;
            left:   ${Math.random() * 100}%;
            animation-duration:  ${Math.random() * 14 + 8}s;
            animation-delay:     ${Math.random() * 10}s;
            opacity: ${Math.random() * 0.4 + 0.05};
        `;
        container.appendChild(p);
    }
})();

// ── Autocomplete ─────────────────────────────────────────────────────
let acTimer = null;
const input     = document.getElementById('movie');
const acBox     = document.getElementById('autocomplete');

input.addEventListener('input', () => {
    clearTimeout(acTimer);
    const q = input.value.trim();
    if (q.length < 2) { acBox.style.display = 'none'; return; }
    acTimer = setTimeout(() => fetchSuggestions(q), 280);
});

input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { acBox.style.display = 'none'; recommendMovie(); }
    if (e.key === 'Escape') { acBox.style.display = 'none'; }
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) acBox.style.display = 'none';
});

async function fetchSuggestions(q) {
    try {
        const res  = await fetch(`/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        showSuggestions(data.titles || []);
    } catch (_) {
        acBox.style.display = 'none';
    }
}

function showSuggestions(titles) {
    if (!titles.length) { acBox.style.display = 'none'; return; }
    acBox.innerHTML = titles.map(t => `
        <div class="ac-item" onclick="pickSuggestion('${t.replace(/'/g, "\\'")}')">
            <span class="ac-icon">🎬</span>
            <span>${t}</span>
        </div>
    `).join('');
    acBox.style.display = 'block';
}

function pickSuggestion(title) {
    input.value = title;
    acBox.style.display = 'none';
    recommendMovie();
}

// ── Quick Picks ───────────────────────────────────────────────────────
function quickPick(title) {
    input.value = title;
    input.focus();
    recommendMovie();
}

// ── Main Recommendation Function ──────────────────────────────────────
async function recommendMovie() {
    const movie = input.value.trim();

    if (!movie) {
        showToast('⚠️  Please enter a movie name', 'error');
        input.focus();
        return;
    }

    // UI — loading state
    setLoading(true);
    showSection('loading');
    hideSection('results-section');
    acBox.style.display = 'none';

    try {
        const response = await fetch('/recommend', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ movie }),
        });

        if (!response.ok) throw new Error(`Server error: ${response.status}`);

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            showToast('😕  No results found. Try a different movie.', 'error');
            hideSection('loading');
            setLoading(false);
            return;
        }

        // Update DB count if returned
        if (data.total) {
            const el = document.getElementById('stat-movies');
            if (el) el.textContent = data.total + '+';
        }

        renderResults(data, movie);
        hideSection('loading');
        showSection('results-section');
        showToast(`✅  Found ${data.length} recommendations!`, 'success');

        // Smooth scroll to results
        setTimeout(() => {
            document.getElementById('results-section')
                    .scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);

    } catch (err) {
        hideSection('loading');
        showToast('❌  Something went wrong. Is the server running?', 'error');
        console.error('[CineMatch]', err);
    }

    setLoading(false);
}

// ── Render Results ────────────────────────────────────────────────────
function renderResults(movies, query) {
    const grid    = document.getElementById('results');
    const meta    = document.getElementById('results-meta');

    meta.textContent = `${movies.length} picks based on "${query}"`;
    grid.innerHTML   = '';

    movies.forEach((movie, index) => {
        const score     = parseFloat(movie.score) || 0;
        const scoreClass = score >= 80 ? 'high' : score >= 55 ? 'medium' : '';
        const genres     = Array.isArray(movie.genres) ? movie.genres : [];
        const genreHTML  = genres.slice(0, 3)
            .map(g => `<span class="genre-pill">${g}</span>`)
            .join('');
        const ratingHTML = movie.rating
            ? `<span class="rating-badge">⭐ ${movie.rating}</span>` : '';

        const card = document.createElement('div');
        card.classList.add('movie-card');
        card.style.animationDelay = `${index * 0.06}s`;

        card.innerHTML = `
            <div class="card-header">
                <span class="card-number">#${index + 1}</span>
                <span class="card-emoji">🎬</span>
            </div>
            <div class="card-body">
                <div class="card-title">${escHtml(movie.title)}${ratingHTML}</div>
                ${movie.year ? `<div class="card-year">${movie.year}</div>` : ''}
                ${genreHTML ? `<div class="card-genres">${genreHTML}</div>` : ''}
                <div class="score-section">
                    <div class="score-top">
                        <span>Content Match</span>
                        <span class="score-pct">${score}%</span>
                    </div>
                    <div class="score-bar-track">
                        <div
                            class="score-bar-fill ${scoreClass}"
                            style="width: 0%"
                            data-target="${score}"
                        ></div>
                    </div>
                </div>
            </div>
        `;

        grid.appendChild(card);
    });

    // Animate score bars after DOM paint
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            document.querySelectorAll('.score-bar-fill').forEach(bar => {
                bar.style.width = bar.dataset.target + '%';
            });
        });
    });
}

// ── UI Helpers ────────────────────────────────────────────────────────
function setLoading(on) {
    const btn  = document.getElementById('rec-btn');
    const text = document.getElementById('btn-text');
    const icon = document.getElementById('btn-icon');
    btn.disabled = on;
    text.textContent = on ? 'Searching…' : 'Recommend';
    icon.textContent = on ? '⏳' : '→';
}

function showSection(id) { document.getElementById(id).classList.remove('hidden'); }
function hideSection(id) { document.getElementById(id).classList.add('hidden');    }

// ── Toast Notifications ───────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type = '') {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.className   = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = 'toast'; }, 3200);
}

// ── Escape HTML ───────────────────────────────────────────────────────
function escHtml(str) {
    return String(str)
        .replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Navbar active link on scroll ──────────────────────────────────────
const sections = ['how','about'];
window.addEventListener('scroll', () => {
    const y = window.scrollY + 120;
    document.querySelectorAll('.nav-link').forEach(a => a.classList.remove('active'));
    let active = document.querySelector('.nav-link[href="#"]');
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) {
            active = document.querySelector(`.nav-link[href="#${id}"]`);
        }
    });
    if (active) active.classList.add('active');
}, { passive: true });