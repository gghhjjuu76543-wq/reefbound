export type WebInputHandlers = {
  keys(mx: number, my: number, fire: boolean, bomb?: boolean): void;
  pointer(type: "down" | "move" | "up", x: number, y: number): void;
  pause(): void;
};

/** Arrow keys or WASD swim, Space or J fires, B or K drops a bomb, P or Escape pauses; a mouse stands in for one finger. */
export function attachWebInput(handlers: WebInputHandlers): () => void {
  const held = new Set<string>();
  const send = () => {
    const mx = (held.has("ArrowRight") || held.has("KeyD") ? 1 : 0) - (held.has("ArrowLeft") || held.has("KeyA") ? 1 : 0);
    const my = (held.has("ArrowDown") || held.has("KeyS") ? 1 : 0) - (held.has("ArrowUp") || held.has("KeyW") ? 1 : 0);
    handlers.keys(mx, my, held.has("Space") || held.has("KeyJ"), held.has("KeyB") || held.has("KeyK"));
  };
  const down = (e: KeyboardEvent) => {
    if (e.code === "KeyP" || e.code === "Escape") {
      if (!e.repeat) handlers.pause();
      return;
    }
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    held.add(e.code);
    send();
  };
  const up = (e: KeyboardEvent) => {
    held.delete(e.code);
    send();
  };
  let lastTouch = 0;
  let mouseHeld = false;
  const touched = () => {
    lastTouch = Date.now();
  };
  const mouse = (type: "down" | "move" | "up") => (e: MouseEvent) => {
    // A finger also fires mouse events a moment later; those are not a second press.
    if (Date.now() - lastTouch < 900) return;
    if (type === "down") mouseHeld = true;
    else if (!mouseHeld) return;
    if (type === "up") mouseHeld = false;
    handlers.pointer(type, e.clientX, e.clientY);
  };
  const md = mouse("down");
  const mm = mouse("move");
  const mu = mouse("up");
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("touchstart", touched, { passive: true });
  window.addEventListener("touchend", touched, { passive: true });
  window.addEventListener("mousedown", md);
  window.addEventListener("mousemove", mm);
  window.addEventListener("mouseup", mu);
  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("touchstart", touched);
    window.removeEventListener("touchend", touched);
    window.removeEventListener("mousedown", md);
    window.removeEventListener("mousemove", mm);
    window.removeEventListener("mouseup", mu);
  };
}
