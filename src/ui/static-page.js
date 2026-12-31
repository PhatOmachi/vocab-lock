/* Dùng cho trang có sẵn HTML (popup, trang Quản lý) */

import { icon } from './icon.js';

export const $ = (sel) => document.querySelector(sel);
export const $$ = (sel) => [...document.querySelectorAll(sel)];

/** Thay các ô <span data-icon="…"> bằng icon SVG */
export function drawIcons() {
  for (const el of $$('[data-icon]')) {
    const svg = icon(el.dataset.icon, 16);
    svg.classList.add(...el.classList);
    el.replaceWith(svg);
  }
}
