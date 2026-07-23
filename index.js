(() => {
  'use strict';

  const STORAGE_KEY = 'world-model-atlas.progress.v1';
  const pageRoutes = Object.freeze({
    'jepa-route': 'jepa',
    'i-jepa': 'jepa',
    'v-jepa': 'jepa',
    'v-jepa2': 'jepa',
    'dreamer-route': 'dreamer',
    dreamerv3: 'dreamer',
    dreamer4: 'dreamer',
    'kairos-route': 'kairos',
    'kairos-flow': 'kairos',
    boundless: 'boundless',
    comparison: 'synthesis'
  });

  const routeTotals = Object.freeze({ jepa: 4, dreamer: 3, kairos: 2, boundless: 1 });
  const progressButtons = [...document.querySelectorAll('[data-progress-toggle]')];
  const progressEntries = [...document.querySelectorAll('[data-page-id]')];
  const overallRing = document.getElementById('overallRing');
  const overallPercent = document.getElementById('overallPercent');
  const overallCount = document.getElementById('overallCount');
  const statusProgress = document.getElementById('statusProgress');
  const resetProgress = document.getElementById('resetProgress');

  const loadProgress = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return new Set(Array.isArray(stored) ? stored.filter(id => id in pageRoutes) : []);
    } catch {
      return new Set();
    }
  };

  const completed = loadProgress();

  const saveProgress = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...completed]));
    } catch {
      // The interface remains usable when browser storage is unavailable.
    }
  };

  const updateProgress = () => {
    const total = Object.keys(pageRoutes).length;
    const count = completed.size;
    const percent = Math.round((count / total) * 100);

    overallRing?.style.setProperty('--progress', String(percent));
    if (overallPercent) overallPercent.textContent = `${percent}%`;
    if (overallCount) overallCount.textContent = `已学 ${count} / ${total}`;
    if (statusProgress) statusProgress.textContent = `${count} / ${total}`;

    progressButtons.forEach(button => {
      const id = button.dataset.progressToggle;
      const isComplete = completed.has(id);
      button.setAttribute('aria-pressed', String(isComplete));
      button.textContent = isComplete ? '已学 ✓' : '标记已学';
      button.setAttribute('aria-label', isComplete ? '取消已学标记' : '标记当前页面已学');
    });

    progressEntries.forEach(entry => {
      entry.classList.toggle('is-complete', completed.has(entry.dataset.pageId));
    });

    Object.entries(routeTotals).forEach(([route, routeTotal]) => {
      const routeNode = document.querySelector(`[data-route-progress="${route}"]`);
      if (!routeNode) return;
      const routeCount = [...completed].filter(id => pageRoutes[id] === route).length;
      const countNode = routeNode.querySelector('[data-route-count]');
      const bar = routeNode.querySelector('[data-route-bar]');
      if (countNode) countNode.textContent = `${routeCount} / ${routeTotal}`;
      if (bar) bar.style.width = `${Math.round((routeCount / routeTotal) * 100)}%`;
    });

    if (resetProgress) resetProgress.disabled = count === 0;
  };

  progressButtons.forEach(button => {
    button.addEventListener('click', () => {
      const id = button.dataset.progressToggle;
      if (completed.has(id)) completed.delete(id);
      else completed.add(id);
      saveProgress();
      updateProgress();
    });
  });

  resetProgress?.addEventListener('click', () => {
    completed.clear();
    saveProgress();
    updateProgress();
  });

  updateProgress();

  const searchItems = Object.freeze([
    { kind: '路线', title: 'JEPA 路线', subtitle: 'I-JEPA · V-JEPA · V-JEPA 2 · 表征预测', href: 'jepa-route.html', keywords: 'jepa representation embedding 表征 自监督' },
    { kind: '路线', title: 'Dreamer 路线', subtitle: 'RSSM · imagination · actor critic · 策略学习', href: 'dreamer-route.html', keywords: 'dreamer rssm policy reinforcement learning 想象 策略 强化学习' },
    { kind: '路线', title: 'Kairos／开悟路线', subtitle: 'control-sufficient state · world-action model', href: 'kairos-route.html', keywords: 'kairos 开悟 physical ai wam 世界动作' },
    { kind: '路线', title: 'Boundless 路线', subtitle: 'action-conditioned video · future generation', href: 'boundless-flow.html', keywords: 'boundless action video future 动作条件 视频未来' },

    { kind: '页面', title: 'JEPA 路线总览', subtitle: '路线定义、版本演进与证据边界', href: 'jepa-route.html', keywords: 'jepa overview family map 总览' },
    { kind: '页面', title: 'I-JEPA 交互流程', subtitle: '图像上下文与目标区域的表征预测', href: 'i-jepa-flow.html', keywords: 'ijepa image context target encoder predictor 图像' },
    { kind: '页面', title: 'V-JEPA 交互流程', subtitle: '视频时空掩码与特征空间预测', href: 'v-jepa-flow.html', keywords: 'vjepa video tube token mask 视频 时空' },
    { kind: '页面', title: 'V-JEPA 2 交互流程', subtitle: '视频预训练、动作条件模型与 MPC', href: 'v-jepa2-flow.html', keywords: 'vjepa2 action conditioned ac mpc robot 机器人 规划' },
    { kind: '页面', title: 'Dreamer 系列总览', subtitle: '从 PlaNet 到 DreamerV3 与 Dreamer 4', href: 'dreamer-route.html', keywords: 'dreamer overview family map 系列 总览' },
    { kind: '页面', title: 'DreamerV3 交互流程', subtitle: 'RSSM、想象轨迹、Actor 与 Critic', href: 'dreamerv3-flow.html', keywords: 'dreamerv3 rssm posterior prior actor critic imagination' },
    { kind: '页面', title: 'Dreamer 4 交互流程', subtitle: '离线视频预训练与动作条件想象', href: 'dreamer4-flow.html', keywords: 'dreamer4 offline video pretraining imagination 离线视频' },
    { kind: '页面', title: 'Kairos／开悟总览', subtitle: '品牌版本、模型权重与能力边界', href: 'kairos-route.html', keywords: 'kairos 开悟 overview family map' },
    { kind: '页面', title: 'Kairos v3 技术流程', subtitle: '控制充分状态、时序注意力与 WAM', href: 'kairos-flow.html', keywords: 'kairos v3 control sufficient state attention wam' },
    { kind: '页面', title: 'Boundless 交互流程', subtitle: '十四维动作、Video DiT 与分块推演', href: 'boundless-flow.html', keywords: 'boundless 14d action encoder video dit chunk rollout' },
    { kind: '页面', title: '四路线统一比较', subtitle: '同任务比较表征、预测、动作与决策', href: 'model-comparison.html', keywords: 'compare comparison 四路线 比较 decision action' },

    { kind: '术语', title: 'World Model · 世界模型', subtitle: '学习环境状态与变化规律的内部模拟器', href: '#term-world-model', keywords: 'world model 世界模型 internal simulator' },
    { kind: '术语', title: 'Observation · 观测', subtitle: '图像、视频、状态、传感器与语言输入', href: '#term-observation', keywords: 'observation input 观测 输入' },
    { kind: '术语', title: 'Encoder · 编码器', subtitle: '把高维观测转换成特征或潜在状态', href: '#term-encoder', keywords: 'encoder encode 编码器 特征' },
    { kind: '术语', title: 'Latent State · 潜在状态', subtitle: '模型内部压缩后的世界状态表示', href: '#term-latent', keywords: 'latent state embedding 潜在状态 表征' },
    { kind: '术语', title: 'Dynamics Model · 动力学模型', subtitle: '预测状态随时间和可选动作怎样变化', href: '#term-dynamics', keywords: 'dynamics predictor transition 动力学 预测器' },
    { kind: '术语', title: 'Rollout · 多步推演', subtitle: '递归预测未来状态或视频轨迹', href: '#term-rollout', keywords: 'rollout imagination trajectory 推演 想象 轨迹' },
    { kind: '术语', title: 'Action Conditioning · 动作条件', subtitle: '给预测模型加入候选或给定动作', href: '#term-action-conditioning', keywords: 'action conditioning 动作条件' },
    { kind: '术语', title: 'Policy · 策略', subtitle: '根据当前状态生成动作或动作分布', href: '#term-policy', keywords: 'policy actor action 策略 动作' },
    { kind: '术语', title: 'Planner / MPC · 规划器', subtitle: '评估候选未来并滚动选择动作', href: '#term-planner', keywords: 'planner mpc cem planning 规划 模型预测控制' },
    { kind: '术语', title: 'Closed-loop Control · 闭环控制', subtitle: '执行动作后读取新观测并持续修正', href: '#term-closed-loop', keywords: 'closed loop control feedback 闭环 控制 反馈' },
    { kind: '术语', title: 'Probe / Prober · 探针', subtitle: '冻结主模型后检验 latent 包含哪些可读信息', href: '#term-probe', keywords: 'probe prober linear probe 探针 latent 诊断' }
  ]);

  const dialog = document.getElementById('searchDialog');
  const trigger = document.getElementById('searchTrigger');
  const closeButton = document.getElementById('searchClose');
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  let activeResult = 0;
  let currentMatches = [];

  const normalize = value => value.toLocaleLowerCase().replace(/[／·—–_\-/]+/g, ' ').trim();

  const getMatches = query => {
    const normalized = normalize(query);
    if (!normalized) return searchItems.slice(0, 10);
    const tokens = normalized.split(/\s+/).filter(Boolean);
    return searchItems.filter(item => {
      const haystack = normalize(`${item.title} ${item.subtitle} ${item.keywords}`);
      return tokens.every(token => haystack.includes(token));
    }).slice(0, 12);
  };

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
    currentMatches = getMatches(query);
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
      link.addEventListener('mouseenter', () => setActiveResult(index));
      link.addEventListener('click', () => dialog?.close());
      results.append(link);
    });

    input?.setAttribute('aria-activedescendant', 'atlas-search-result-0');
  };

  const openSearch = () => {
    if (!dialog) return;
    renderResults('');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    window.setTimeout(() => input?.focus(), 0);
  };

  const closeSearch = () => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    trigger?.focus();
  };

  trigger?.addEventListener('click', openSearch);
  closeButton?.addEventListener('click', closeSearch);
  input?.addEventListener('input', event => renderResults(event.currentTarget.value));
  input?.addEventListener('keydown', event => {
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
    if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    } else if (event.key === 'Escape' && dialog?.open) {
      event.preventDefault();
      closeSearch();
    }
  });
})();
