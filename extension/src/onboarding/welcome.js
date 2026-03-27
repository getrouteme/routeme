document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  });
});

document.getElementById('open-popup-btn').addEventListener('click', (e) => {
  e.preventDefault();
  // Can't programmatically open the popup, so guide the user
  const btn = e.target;
  btn.textContent = '☝️ Click the RouteMe icon in your toolbar';
  btn.style.pointerEvents = 'none';
  btn.style.opacity = '0.7';
});
