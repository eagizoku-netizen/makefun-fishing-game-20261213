// input.js — keyboard and mouse, normalised to the game's 1280x720 stage.
// Press-and-hold matters (reeling), so press and release are separate events.
import { W, H } from './state.js';

export function attachInput(canvas, handlers) {
  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture?.(event.pointerId);
    const { x, y } = toStage(event);
    handlers.onPress(x, y);
  });
  canvas.addEventListener('pointerup', () => handlers.onRelease());
  canvas.addEventListener('pointercancel', () => handlers.onRelease());

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) handlers.onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => handlers.onKey(event.code, false));
}
