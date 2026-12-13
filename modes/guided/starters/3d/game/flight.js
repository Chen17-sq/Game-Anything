// One visible turn cost applies to every move. Damage previews remain on the
// individual controls, where their consequences can differ.
(() => {
  const pad = document.querySelector('.pad');
  const cost = document.createElement('span');
  cost.id = 'flight-cost';
  cost.dataset.gaLimit = '1/1';
  cost.dataset.gaPreview = '';
  const tick = document.createElement('span');
  tick.dataset.gaDelta = 'turn';
  tick.dataset.gaValue = '1';
  tick.textContent = document.documentElement.lang === 'zh-CN' ? '每回合 1 步' : '1 per turn';
  cost.append(tick);
  pad.append(cost);
  for (const button of pad.querySelectorAll('[data-ga-action]')) {
    button.setAttribute('aria-describedby', cost.id);
  }

  // Keep the kernel's focus management. Reveal focus rings on keyboard use,
  // including for the first control when focus is assigned programmatically.
  addEventListener('keydown', () => document.body.classList.add('flight-keyboard'), true);
  addEventListener('pointerdown', () => document.body.classList.remove('flight-keyboard'), true);
})();
