// Track the whole two-finger gesture, including the last finger's release.
// A pinch must never turn into a tap-to-walk, even if neither finger moved.
export class MapGestures {
  constructor() {
    this.reset();
  }

  reset() {
    this.pointers = new Map();
    this.tap = null;
    this.multitouch = false;
    this.pinch = null;
  }

  down(pointer, overMap, zoom) {
    if (this.pointers.size) {
      this.tap = null;
      this.multitouch = true;
    }
    this.pointers.set(pointer.id, { pointer, overMap });
    if (!overMap) return;
    if (this.pointers.size === 1) this.tap = { id: pointer.id, x: pointer.x, y: pointer.y };
    if (this.pointers.size === 2 && [...this.pointers.values()].every((p) => p.overMap)) {
      this.pinch = { distance: this.distance(), zoom };
    }
  }

  distance() {
    const [a, b] = [...this.pointers.values()].map((p) => p.pointer);
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  pinchZoom() {
    if (!this.pinch || this.pointers.size !== 2) return null;
    const distance = this.distance();
    // Coincident touches can separate later; establish a non-zero baseline.
    if (this.pinch.distance === 0) {
      this.pinch.distance = distance;
      return null;
    }
    return (this.pinch.zoom * distance) / this.pinch.distance;
  }

  up(pointer, overMap) {
    const tap = this.tap;
    const shouldMove = overMap && !this.multitouch && tap?.id === pointer.id && Math.hypot(pointer.x - tap.x, pointer.y - tap.y) <= 14;
    this.pointers.delete(pointer.id);
    this.tap = null;
    this.pinch = null;
    if (this.pointers.size === 0) this.multitouch = false;
    return shouldMove;
  }
}
