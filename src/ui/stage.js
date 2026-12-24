/* Mỗi lúc chỉ một hộp trên trang: mở hộp này thì đóng các hộp kia; đang khóa thì không mở gì */

/** @typedef {{ isOpen: boolean, close(): void }} Panel */

export function createStage() {
  /** @type {Set<Panel>} */
  const panels = new Set();
  return {
    locked: false,
    add(panel) { panels.add(panel); return panel; },
    clear() { for (const p of panels) p.close(); },
    /** Dọn chỗ để mở hộp mới. false = đang khóa, đừng mở */
    claim() { this.clear(); return !this.locked; },
    get busy() { return this.locked || [...panels].some((p) => p.isOpen); }
  };
}
