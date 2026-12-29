/** Keyboard and mouse play exist only in the browser; on a phone this does nothing. */
export type WebInputHandlers = {
  keys(mx: number, my: number, fire: boolean, bomb?: boolean): void;
  pointer(type: "down" | "move" | "up", x: number, y: number): void;
  pause(): void;
};

export function attachWebInput(_handlers: WebInputHandlers): () => void {
  return () => {};
}
