// Keyboard and mouse input, translated into plain actions for main.js.
// Mouse: hover a card to lift it, click to play, click END TURN / buttons.
// Keys: ←/→ or A/D choose a card, Enter/Space play it, E end turn,
//       1–7 play that card directly, R restart, M mute, Enter starts.

export function attachInput(canvas, view, handlers) {
  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (view.width / rect.width),
      y: (event.clientY - rect.top) * (view.height / rect.height),
    };
  }
  canvas.addEventListener('pointermove', (event) => handlers.hover(toView(event)));
  canvas.addEventListener('pointerdown', (event) => handlers.click(toView(event)));
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    handlers.key(key);
  });
}
