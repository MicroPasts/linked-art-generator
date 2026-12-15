(() => {
  const input = document.getElementById('doc-search');
  const results = document.getElementById('doc-search-results');
  if (!input || !results) return;
  let index = [];
  fetch('./search-index.json').then(r => r.json()).then(d => { index = d; }).catch(() => {});
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    results.innerHTML = '';
    if (q.length < 2) return;
    const hits = index.filter(p => (p.title + ' ' + p.searchText).toLowerCase().includes(q)).slice(0, 6);
    for (const h of hits) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = './' + h.filename;
      a.textContent = h.title;
      li.appendChild(a);
      results.appendChild(li);
    }
  });
})();
