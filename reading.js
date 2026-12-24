(() => {
  'use strict';

  const { pages, sources, checked, parseProgress, storageKey } = window.WorldModelAtlas;
  const lesson = document.querySelector('[data-atlas-lesson]');
  const byId = new Map(pages.map(page => [page.id, page]));
  const reset = document.getElementById('resetProgress');
  const undo = document.getElementById('undoProgress');
  const resume = document.getElementById('resumeLearning');
  let completed = new Set();
  let beforeReset = null;
  let temporary = false;

  if (lesson) {
    const page = byId.get(lesson.dataset.atlasLesson);
    const index = pages.indexOf(page);
    const next = pages[index + 1];
    // Only locally authored constants from atlas-data.js are used in this template.
    lesson.innerHTML = `
      <div class="lesson-review">
        <div class="lesson-label">回顾 · ${String(index + 1).padStart(2, '0')} / ${pages.length}</div>
        <h2 id="review-question">${page.question}</h2>
        <details>
          <summary>展开参考答案</summary>
          <p><b>原作要点</b>${page.claim}</p>
          <p><b>读图提示</b>${page.takeaway}</p>
        </details>
        <div class="lesson-refs">
          ${page.refs.map(key => `<a href="${sources[key].url}" target="_blank" rel="noopener noreferrer">${sources[key].label} ↗</a>`).join('')}
        </div>
        <small>上列来源核对于 <time datetime="${checked}">${checked}</time> · 本页为教学示意，未运行研究模型。</small>
      </div>
      <div class="lesson-actions">
        <a class="lesson-home" href="index.html#progress">全部专题 <span data-lesson-count aria-live="polite"></span></a>
        <button type="button" data-progress-toggle="${page.id}" aria-pressed="false">标记已学</button>
        <a class="lesson-next" href="${next ? next.href : 'index.html#progress'}">${next ? '下一篇 · ' + next.title : '回到学习进度'} →</a>
        <small data-storage-note></small>
      </div>`;
  }

  const buttons = document.querySelectorAll('[data-progress-toggle]');
  const groups = [...document.querySelectorAll('[data-route-progress]')].map(node => ({
    pages: pages.filter(page => page.route === node.dataset.routeProgress),
    count: node.querySelector('[data-route-count]'),
    bar: node.querySelector('[data-route-bar]')
  }));

  function read() {
    if (temporary) return;
    try {
      completed = parseProgress(localStorage.getItem(storageKey));
    } catch {
      temporary = true;
    }
  }

  function save() {
    if (!temporary) {
      try {
        localStorage.setItem(storageKey, JSON.stringify([...completed]));
      } catch {
        temporary = true;
      }
    }
    render();
  }

  function render() {
    const count = completed.size;
    const total = pages.length;
    const percent = Math.round(count * 100 / total);
    const storageNote = temporary ? '浏览器无法保存进度，本页刷新后标记会丢失。'
      : location.protocol === 'file:' ? '直接打开文件时各页进度可能独立。用本地预览可跨页记录。'
        : '进度仅保存在当前浏览器和站点。';
    document.querySelectorAll('[data-storage-note]').forEach(node => { node.textContent = storageNote; });
    document.querySelectorAll('[data-lesson-count]').forEach(node => { node.textContent = `已学 ${count} / ${total}`; });

    buttons.forEach(button => {
      const id = button.dataset.progressToggle;
      const done = completed.has(id);
      button.setAttribute('aria-pressed', String(done));
      button.textContent = done ? '已学 ✓' : '标记已学';
      button.setAttribute('aria-label', (done ? '取消已学标记，' : '标记已学，') + byId.get(id).title);
    });

    if (lesson) return;
    document.getElementById('overallRing').style.setProperty('--progress', percent);
    document.getElementById('overallPercent').textContent = percent + '%';
    document.getElementById('overallCount').textContent = `已学 ${count} / ${total}`;
    document.getElementById('statusProgress').textContent = `${count} / ${total}`;
    document.querySelectorAll('[data-page-id]').forEach(node => {
      node.classList.toggle('is-complete', completed.has(node.dataset.pageId));
    });
    groups.forEach(group => {
      const done = group.pages.filter(page => completed.has(page.id)).length;
      group.count.textContent = `${done} / ${group.pages.length}`;
      group.bar.style.width = Math.round(done * 100 / group.pages.length) + '%';
    });
    const next = pages.find(page => !completed.has(page.id));
    resume.hidden = count === 0;
    resume.href = next ? next.href : '#progress';
    resume.textContent = next ? `继续学习 · ${next.title} →` : '全部学完 · 回顾学习路径 →';
    reset.disabled = !count;
    reset.hidden = !!beforeReset;
    undo.hidden = !beforeReset;
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    read();
    beforeReset = null;
    const id = button.dataset.progressToggle;
    if (completed.has(id)) completed.delete(id);
    else completed.add(id);
    save();
  }));

  reset?.addEventListener('click', () => {
    read();
    if (!completed.size) return render();
    beforeReset = completed;
    completed = new Set();
    save();
    undo.focus({ preventScroll: true });
  });
  undo?.addEventListener('click', () => {
    read();
    if (beforeReset) beforeReset.forEach(id => completed.add(id));
    beforeReset = null;
    save();
    reset.focus({ preventScroll: true });
  });

  function refresh() {
    read();
    if (completed.size) beforeReset = null;
    render();
  }
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) refresh();
  });
  refresh();
})();
