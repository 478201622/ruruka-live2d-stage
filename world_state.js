// One manor per page. Room geometry can be disposed without losing the lights.
export class WorldState {
  lanternOn = true;
  timePhase = 'night';
  #listeners = new Set();

  getSnapshot() {
    return {lanternOn:this.lanternOn, timePhase:this.timePhase};
  }
  onChange(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }
  setLanternOn(value) {
    const next = Boolean(value);
    if (next !== this.lanternOn) {
      this.lanternOn = next;
      for (const fn of this.#listeners) fn(this.getSnapshot());
    }
    return next;
  }
  toggleLantern() {
    return this.setLanternOn(!this.lanternOn);
  }
}

export const worldState = new WorldState();
