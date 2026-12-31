/* Thẻ "Dịch & học cùng AI": phong cách, mẫu dịch, cách gọi và ô thử dịch */

import { DEFAULT_TRANSLATE_TEMPLATE, TRANSLATE_STYLES, TRANSLATE_TRIGGERS } from '../../core/settings/defaults.js';
import { clean, cleanText } from '../../core/util/text.js';
import { $ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { bindFields, check, choice, longText } from './fields.js';
import { setupSelect } from './parts.js';
import { previewNodes } from './translate-preview.js';

const MAX_INSTRUCTIONS = 1000, MAX_TEMPLATE = 4000;
const NEEDS_AI = ['#tStyle', '#tTrigger', '#tInstr', '#tTemplate', '#tTry', '#tUseDefault', '#tResetDefault', '#tQuick', '#tQuickAi', '#tApplyFill', '#tTryBtn', '#tStyle-dd', '#tTrigger-dd'];

const asItems = (all) => Object.entries(all).map(([value, { label, desc }]) => ({ value, label, desc }));

export function createTranslate({ state, send }) {
  setupSelect('#tStyle', asItems(TRANSLATE_STYLES));
  setupSelect('#tTrigger', asItems(TRANSLATE_TRIGGERS));
  $('#tTemplate').placeholder = DEFAULT_TRANSLATE_TEMPLATE;
  const fields = bindFields(state, {
    translateStyle: choice('#tStyle'), translateTrigger: choice('#tTrigger'),
    translateInstructions: longText('#tInstr', MAX_INSTRUCTIONS), translateTemplate: longText('#tTemplate', MAX_TEMPLATE),
    quickTranslate: check('#tQuick'), translateApplyToFill: check('#tApplyFill'),
    quickSource: { sel: '#tQuickAi', read: (el) => (el.checked ? 'ai' : 'mt'), show: (el, v) => { el.checked = v === 'ai'; } }
  });

  function useTemplate(text) {
    $('#tTemplate').value = text;
    state.save({ translateTemplate: cleanText(text, MAX_TEMPLATE) });
  }
  $('#tUseDefault').addEventListener('click', () => useTemplate(DEFAULT_TRANSLATE_TEMPLATE));
  $('#tResetDefault').addEventListener('click', () => useTemplate(''));

  async function tryTranslate() {
    const say = (...args) => setMsg($('#tMsg'), ...args);
    const text = clean($('#tTry').value, 1000), box = $('#tPreview');
    if (!text) { say('error', 'Nhập chữ cần dịch trước đã.'); return; }
    $('#tTryBtn').disabled = true;
    say('ai', `${state.caps.llmName || 'AI'} đang dịch…`, { loading: true });
    box.hidden = true;
    // Gửi kèm những gì đang nhập trong form, có thể chưa kịp lưu
    const r = await send({
      type: 'aiTranslate', text, context: '', style: $('#tStyle').value,
      instructions: cleanText($('#tInstr').value, MAX_INSTRUCTIONS), template: $('#tTemplate').value.trim() || DEFAULT_TRANSLATE_TEMPLATE
    });
    $('#tTryBtn').disabled = !state.caps.llm;
    if (!r || !r.ok) { say('error', (r && r.error) || 'Không gọi được AI.'); return; }
    say('', '');
    box.replaceChildren(...previewNodes(r));
    box.hidden = false;
  }
  $('#tTryBtn').addEventListener('click', tryTranslate);

  return {
    onSettings: fields.fill,
    onData() {
      const ready = !!state.caps.llm;
      $('#tStatus').textContent = ready ? `Sẵn sàng · ${state.caps.llmName}` : 'Chưa cấu hình';
      $('#tStatus').className = `lz ${ready ? 'success' : ''}`;
      $('#tNeed').hidden = ready;
      for (const sel of NEEDS_AI) $(sel).disabled = !ready;
    }
  };
}
