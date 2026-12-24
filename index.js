(() => {
  'use strict';

  const { search } = window.WorldModelAtlas;
  const count = document.getElementById('searchCount');
  const dialog = document.getElementById('searchDialog');
  const trigger = document.getElementById('searchTrigger');
  const closeButton = document.getElementById('searchClose');
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  let activeResult = 0;
  let currentMatches = [];

  const setActiveResult = index => {
    if (!currentMatches.length) return;
    activeResult = (index + currentMatches.length) % currentMatches.length;
    const nodes = [...results.querySelectorAll('.search-result')];
    nodes.forEach((node, nodeIndex) => {
      const isActive = nodeIndex === activeResult;
      node.classList.toggle('is-active', isActive);
      node.setAttribute('aria-selected', String(isActive));
    });
    const activeNode = nodes[activeResult];
    if (activeNode) {
      input?.setAttribute('aria-activedescendant', activeNode.id);
      activeNode.scrollIntoView({ block: 'nearest' });
    }
  };

  const renderResults = query => {
    currentMatches = search(query);
    count.textContent = currentMatches.length + ' 项结果';
    results.scrollTop = 0;
    activeResult = 0;
    results.replaceChildren();

    if (!currentMatches.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-results';
      empty.textContent = '未找到匹配内容。可尝试 latent、闭环、视频或动作。';
      results.append(empty);
      input?.removeAttribute('aria-activedescendant');
      return;
    }

    currentMatches.forEach((item, index) => {
      const link = document.createElement('a');
      link.className = `search-result${index === 0 ? ' is-active' : ''}`;
      link.id = `atlas-search-result-${index}`;
      link.href = item.href;
      link.setAttribute('role', 'option');
      link.tabIndex = -1;
      link.setAttribute('aria-selected', String(index === 0));

      const kind = document.createElement('span');
      kind.className = 'result-kind';
      kind.textContent = item.kind;

      const copy = document.createElement('span');
      copy.className = 'result-copy';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const subtitle = document.createElement('span');
      subtitle.textContent = item.subtitle;
      copy.append(title, subtitle);

      const arrow = document.createElement('span');
      arrow.className = 'result-arrow';
      arrow.textContent = '→';

      link.append(kind, copy, arrow);
      link.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse' && index !== activeResult && (event.movementX || event.movementY)) {
          setActiveResult(index);
        }
      });
      link.addEventListener('click', () => {
        closeSearch();
        if (item.href.startsWith('#')) {
          document.querySelector(item.href)?.focus({ preventScroll: true });
        }
      });
      results.append(link);
    });

    input?.setAttribute('aria-activedescendant', 'atlas-search-result-0');
  };

  const openSearch = () => {
    if (!dialog) return;
    if (dialog.open) return input.focus();
    input.value = '';
    input.setAttribute('aria-expanded', 'true');
    renderResults('');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    window.setTimeout(() => input?.focus(), 0);
  };

  const closeSearch = () => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    input.setAttribute('aria-expanded', 'false');
    trigger?.focus({ preventScroll: true });
  };

  if (/Mac|iPhone|iPad/.test(navigator.platform)) trigger.querySelector('kbd').textContent = '⌘ K';
  trigger?.addEventListener('click', openSearch);
  closeButton?.addEventListener('click', closeSearch);
  input?.addEventListener('input', event => renderResults(event.currentTarget.value));
  input?.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveResult(activeResult + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveResult(activeResult - 1);
    } else if (event.key === 'Enter' && currentMatches.length) {
      event.preventDefault();
      results.querySelectorAll('.search-result')[activeResult]?.click();
    }
  });

  dialog?.addEventListener('click', event => {
    if (event.target === dialog) closeSearch();
  });

  document.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    } else if (event.key === 'Escape' && dialog?.open) {
      event.preventDefault();
      closeSearch();
    }
  });
})();
