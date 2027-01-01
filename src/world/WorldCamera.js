export const MIN_ZOOM = 0.6;
export const MAX_ZOOM = 2.2;
export const HUD_H = 64;
export const DPAD_RESERVE = 200;

// Only the world camera changes scale. UI stays on its own camera at zoom 1.
export class WorldCamera {
  constructor(camera, player, mapW, mapH, width, height, reserveX = DPAD_RESERVE) {
    Object.assign(this, { camera, player, mapW, mapH, width, height, reserveX });
    this.updateFit();
  }

  updateFit() {
    const { width, height, mapW, mapH } = this;
    this.fitZoom = Math.min((width - this.reserveX) / mapW, (height - HUD_H) / mapH, MAX_ZOOM);
    this.defaultZoom = mapW <= width && mapH <= height ? this.fitZoom : 1;
    this.minZoom = Math.min(MIN_ZOOM, this.defaultZoom);
  }

  resize(width, height) {
    const relative = this.camera.zoom / this.defaultZoom;
    Object.assign(this, { width, height });
    this.updateFit();
    this.setZoom(relative * this.defaultZoom);
  }

  setZoom(value) {
    if (!Number.isFinite(value)) return this.camera.zoom;
    const zoom = Math.max(this.minZoom, Math.min(MAX_ZOOM, value));
    const cam = this.camera;
    cam.setZoom(zoom);
    if (zoom <= this.fitZoom + 0.000001) {
      cam.stopFollow();
      cam.removeBounds();
      cam.centerOn(this.mapW / 2 - this.reserveX / (2 * zoom), this.mapH / 2 - HUD_H / (2 * zoom));
    } else {
      // Padding keeps edge tiles clear of the HUD and D-pad at every zoom.
      // If one axis fits, center it instead of pinning it to the left/top.
      const axis = (mapSize, screenSize, reserve) => {
        const visible = screenSize / zoom;
        const padding = reserve / zoom;
        return mapSize <= visible - padding
          ? { start: (mapSize - visible - padding) / 2, size: visible }
          : { start: -padding, size: mapSize + padding };
      };
      const x = axis(this.mapW, this.width, this.reserveX);
      const y = axis(this.mapH, this.height, HUD_H);
      cam.setBounds(x.start, y.start, x.size, y.size);
      cam.startFollow(this.player, true, 0.15, 0.15, this.reserveX / (2 * zoom), HUD_H / (2 * zoom));
    }
    return zoom;
  }
}
