/* Offline teaching panel. A clipboard response is scoped to this browser only. */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const config = JSON.parse(get('guide-data').textContent);
  const cards = config.chapters.flatMap(c => c.blocks.filter(b => b.kind === 'command' && b.command).map(b => ({...b, chapter: c.title})));
  const select = get('manual-select'), output = get('manual-command'), status = get('manual-status');
  const spaces = get('manual-spaces'), legend = get('manual-space-legend');
  if (!cards.length) return;
  let index = 0, visibleSpaces = false, sequence = 0;
  for (const [i, card] of cards.entries()) {
    const option = document.createElement('option');
    option.value = String(i);
    option.textContent = (i+1) + ' / ' + cards.length + ' · ' + card.title;
    select.append(option);
  }
  function render(i) {
    index = Math.max(0, Math.min(i, cards.length - 1));
    const card = cards[index];
    ++sequence;
    select.value = String(index);
    // Keep the raw command always selectable, even while the helper line is shown.
    output.textContent = card.command;
    if (visibleSpaces) {
      legend.lastElementChild && legend.lastElementChild.classList.contains('space-example') && legend.lastElementChild.remove();
      const example = document.createElement('code');
      example.className = 'space-example';
      example.textContent = card.command.replaceAll(' ', '·').replaceAll('\t', '⇥');
      legend.append(example);
    }
    spaces.setAttribute('aria-pressed', String(visibleSpaces));
    legend.hidden = !visibleSpaces;
    get('manual-platform').textContent = '入力場所：' + (card.platform || '指定の環境');
    get('manual-purpose').textContent = card.text;
    get('manual-expected').textContent = card.expected || '章の説明を参照。';
    get('manual-stop').textContent = card.stop || '表示が説明と違えば、次へ進まず照合。';
    get('manual-prev').disabled = index === 0;
    get('manual-next').disabled = index === cards.length-1;
    status.textContent = '未確認：このコマンドのコピーはまだ試していません。';
  }
  get('manual-copy').addEventListener('click', async () => {
    const token = ++sequence;
    const api = navigator.clipboard;
    if (!api || typeof api.writeText !== 'function') {
      status.textContent = '手動コピーが必要：この表示方法ではコピー機能を利用できません。コマンドを長押しして選択するか、そのまま手入力してください。';
      return;
    }
    status.textContent = '未確認：コピーの結果を待っています。';
    try {
      await api.writeText(cards[index].command);
      if (token === sequence) status.textContent = 'コピー成功：このブラウザーが書き込み完了を返しました。別のPCへの転送や、貼り付け先での確認はしていません。';
    } catch {
      if (token === sequence) status.textContent = 'コピー失敗：ブラウザーが書き込みを許可しませんでした。長押しで選択するか、手入力してください。';
    }
  });
  select.addEventListener('change', () => render(+select.value));
  spaces.addEventListener('click', () => { visibleSpaces = !visibleSpaces; render(index); });
  get('manual-prev').addEventListener('click', () => render(index-1));
  get('manual-next').addEventListener('click', () => render(index+1));
  document.querySelectorAll('.command-open').forEach(b => {
    const i = cards.findIndex(c => c.id === b.dataset.target);
    if (i < 0) return;
    b.hidden = false;
    b.addEventListener('click', () => { render(i); select.focus({preventScroll:true}); get('manual').scrollIntoView(); });
  });
  get('manual-ui').hidden = false;
  render(0);
})();
