<template>
  <div id="aos-app">
    <router-view />
  </div>
</template>

<script setup>
</script>

<style>
/* ── AoS Design Tokens ── */
:root {
  --bg:        #0d0d0d;
  --bg-2:      #1a1a1a;
  --surface:   #1e1a14;
  --surface-2: #26211a;
  --gold:      #c8a84b;
  --gold-dim:  #8a7030;
  --gold-glow: #c8a84b33;
  --crimson:   #8b0000;
  --crimson-2: #b00000;
  --text:      #e8dcc8;
  --text-muted:#7a6e5a;
  --border:    #3a3020;
  --success:   #4a8c4a;
  --danger:    #c0392b;
  --font-title:'Cinzel', serif;
  --font-body: 'Crimson Text', Georgia, serif;
  --radius:    6px;
  --radius-lg: 12px;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  height: 100%;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-body);
  font-size: 16px;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

#app, #aos-app {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

/* ── Typography ── */
h1, h2, h3, h4 { font-family: var(--font-title); letter-spacing: 0.04em; color: var(--gold); }
h1 { font-size: 1.6rem; font-weight: 700; }
h2 { font-size: 1.25rem; font-weight: 600; }
h3 { font-size: 1rem; font-weight: 600; }

.ornament { text-align: center; color: var(--gold-dim); font-family: var(--font-title); font-size: 0.85rem; letter-spacing: 0.2em; padding: 4px 0; }

/* ── Buttons ── */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 10px 20px; border-radius: var(--radius);
  font-family: var(--font-title); font-size: 0.82rem; letter-spacing: 0.08em;
  border: 1px solid var(--gold); color: var(--gold);
  background: transparent; cursor: pointer;
  transition: background 0.15s, color 0.15s;
  white-space: nowrap;
}
.btn:hover, .btn:active { background: var(--gold); color: var(--bg); }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
.btn.btn-primary { background: var(--gold); color: var(--bg); }
.btn.btn-primary:hover { background: #e0bc5a; }
.btn.btn-danger { border-color: var(--crimson); color: var(--crimson-2); }
.btn.btn-danger:hover { background: var(--crimson); color: var(--text); }
.btn.btn-ghost { border-color: var(--border); color: var(--text-muted); }
.btn.btn-ghost:hover { border-color: var(--gold-dim); color: var(--text); background: transparent; }
.btn.btn-sm { padding: 6px 14px; font-size: 0.75rem; }
.btn.btn-lg { padding: 14px 28px; font-size: 0.95rem; }

/* ── Cards / Panels ── */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 2px solid var(--gold-dim);
  border-radius: var(--radius-lg);
  padding: 16px;
}
.card-title { font-family: var(--font-title); color: var(--gold); font-size: 0.9rem; letter-spacing: 0.06em; margin-bottom: 12px; }

/* ── Form elements ── */
input, select, textarea {
  width: 100%; padding: 10px 12px;
  background: var(--bg-2); color: var(--text);
  border: 1px solid var(--border); border-radius: var(--radius);
  font-family: var(--font-body); font-size: 1rem;
  outline: none; transition: border-color 0.15s;
}
input:focus, select:focus, textarea:focus { border-color: var(--gold); }
label { display: block; font-family: var(--font-title); font-size: 0.75rem; letter-spacing: 0.07em; color: var(--text-muted); margin-bottom: 5px; }
select option { background: var(--bg-2); }

/* ── Layout helpers ── */
.page { padding: 16px; max-width: 600px; margin: 0 auto; width: 100%; }
.stack { display: flex; flex-direction: column; gap: 12px; }
.row { display: flex; gap: 10px; align-items: center; }
.row.gap-sm { gap: 6px; }
.grow { flex: 1; }
.text-center { text-align: center; }
.text-muted { color: var(--text-muted); }
.text-gold { color: var(--gold); }
.text-crimson { color: var(--crimson-2); }
.text-danger { color: var(--danger); }
.text-success { color: var(--success); }
.mt-sm { margin-top: 8px; }
.mt { margin-top: 16px; }
.mt-lg { margin-top: 24px; }

/* ── Badge / chip ── */
.badge {
  display: inline-flex; align-items: center; padding: 3px 10px;
  border-radius: 20px; font-size: 0.78rem; font-family: var(--font-title);
  letter-spacing: 0.05em; border: 1px solid var(--gold-dim); color: var(--gold);
  background: var(--gold-glow);
}
.badge.crimson { border-color: var(--crimson); color: var(--crimson-2); background: #8b000022; }
.badge.success { border-color: var(--success); color: var(--success); background: #4a8c4a22; }
.badge.danger  { border-color: var(--danger); color: var(--danger); background: #c0392b22; }

/* ── Divider ── */
.divider { border: none; border-top: 1px solid var(--border); margin: 16px 0; }
.divider-gold { border-top-color: var(--gold-dim); }

/* ── Page header ── */
.page-header { padding: 12px 16px; background: var(--surface); border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 10px; }
.page-header h2 { margin: 0; font-size: 1.0rem; }

/* ── Spinner ── */
.spinner {
  width: 24px; height: 24px; border-radius: 50%;
  border: 2px solid var(--border);
  border-top-color: var(--gold);
  animation: spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Fade transition ── */
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* ── Slide-up transition ── */
.slide-up-enter-active, .slide-up-leave-active { transition: transform 0.25s ease, opacity 0.25s; }
.slide-up-enter-from, .slide-up-leave-to { transform: translateY(40px); opacity: 0; }

/* ── Scrollable areas ── */
.scroll-y { overflow-y: auto; -webkit-overflow-scrolling: touch; }

/* ── Die chip ── */
.die-chip {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px;
  background: var(--surface-2); border: 1px solid var(--gold-dim);
  border-radius: 8px; font-family: var(--font-title); font-size: 1.1rem;
  color: var(--gold); font-weight: 700;
}
.die-chip.face-1 { border-color: var(--danger); color: var(--danger); }
.die-chip.face-6 { border-color: var(--success); color: var(--success); }
</style>
