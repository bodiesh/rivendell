(function () {
  const cap = (g) => g.toLowerCase().replace(/(^|[\s-])\w/g, (m) => m.toUpperCase());
  const songs = window.SONGS.map((s) => ({ ...s, genres: s.genres.map(cap) }));
  const freq = (c) => songs.filter((s) => s.allChords.includes(c)).length;
  const allChords = [...new Set(songs.flatMap((s) => s.allChords))].sort((a, b) => freq(b) - freq(a));
  const allGenres = [...new Set(songs.flatMap((s) => s.genres))].sort();
  const allTags = [...new Set(songs.flatMap((s) => s.tags))].sort();

  const state = { known: ["G", "C", "D", "Em"], maxNew: 1, maxChords: 99, genre: "", tag: "", query: "", hideExplicit: false };
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function search() {
    const q = state.query.trim().toLowerCase();
    return songs
      .map((song) => ({ song, toLearn: song.chords.filter((c) => !state.known.includes(c)) }))
      .filter(({ song, toLearn }) =>
        (state.maxNew >= 99 || song.allChords.length > 0) &&
        toLearn.length <= state.maxNew &&
        song.allChords.length <= state.maxChords &&
        (!state.genre || song.genres.includes(state.genre)) &&
        (!state.tag || song.tags.includes(state.tag)) &&
        (!state.hideExplicit || !song.explicit) &&
        (!q || (song.title + " " + song.artist).toLowerCase().includes(q)))
      .sort((a, b) => a.toLearn.length - b.toLearn.length || a.song.allChords.length - b.song.allChords.length || a.song.title.localeCompare(b.song.title));
  }

  function card({ song, toLearn }) {
    const none = song.allChords.length === 0;
    const badge = none ? '<span class="badge none">Chords not listed</span>'
      : toLearn.length === 0 ? '<span class="badge ready">Ready to play</span>'
      : `<span class="badge">Learn ${toLearn.length}</span>`;
    const chordRow = (label, list) => list.length
      ? `<div class="chord-row"><span class="chord-label">${label}</span><div class="cs">${list.map((c) => `<span class="c${toLearn.includes(c) ? " new" : ""}">${esc(c)}</span>`).join("")}</div></div>`
      : "";
    const pills = song.genres.slice(0, 3).map((g) => `<span class="pill">${esc(g)}</span>`).join("") +
      song.tags.map((t) => `<span class="pill tag">${esc(t)}</span>`).join("") +
      (song.explicit ? '<span class="pill x">Explicit</span>' : "");
    return `<li class="card">
      <div class="top"><div style="min-width:0"><h3>${esc(song.title)}</h3><p class="artist">${esc(song.artist)}</p></div>${badge}</div>
      ${chordRow("Main chords", song.chords)}
      ${chordRow("Second section", song.chords2)}
      ${song.roman ? `<p class="roman">${esc(song.roman)}${song.roman2 ? " · " + esc(song.roman2) : ""}</p>` : ""}
      ${pills ? `<div class="pills">${pills}</div>` : ""}
      ${tabsLink(song)}
    </li>`;
  }

  function tabsLink(song) {
    const url = song.link || `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(`${song.artist} ${song.title}`)}`;
    return `<a class="tabs" href="${esc(url)}" target="_blank" rel="noreferrer">Find tabs →</a>`;
  }

  function render() {
    document.querySelectorAll("#chords .chip").forEach((b) => b.setAttribute("aria-pressed", state.known.includes(b.dataset.c)));
    document.querySelectorAll("#maxnew button").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.n) === state.maxNew));
    const r = search();
    $("count").textContent = `${r.length} ${r.length === 1 ? "song" : "songs"} found`;
    $("empty").hidden = r.length > 0;
    $("results").innerHTML = r.map(card).join("");
  }

  $("total").textContent = songs.length;
  $("chords").innerHTML = allChords.map((c) => `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  $("chords").addEventListener("click", (e) => {
    const c = e.target.closest(".chip")?.dataset.c; if (!c) return;
    state.known = state.known.includes(c) ? state.known.filter((x) => x !== c) : [...state.known, c]; render();
  });
  $("maxnew").innerHTML = [0, 1, 2, 3, 99].map((n) => `<button data-n="${n}">${n === 99 ? "Any" : n === 0 ? "0" : "≤" + n}</button>`).join("");
  $("maxnew").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { state.maxNew = Number(b.dataset.n); render(); } });
  allGenres.forEach((g) => $("genre").add(new Option(g, g)));
  allTags.forEach((t) => $("tag").add(new Option(t, t)));
  $("clear").onclick = () => { state.known = []; render(); };
  $("q").oninput = (e) => { state.query = e.target.value; render(); };
  $("genre").onchange = (e) => { state.genre = e.target.value; render(); };
  $("tag").onchange = (e) => { state.tag = e.target.value; render(); };
  $("size").onchange = (e) => { state.maxChords = Number(e.target.value); render(); };
  $("explicit").onchange = (e) => { state.hideExplicit = e.target.checked; render(); };
  render();
})();
