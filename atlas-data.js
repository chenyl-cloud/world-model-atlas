// Shared by static pages and the offline checks. Keep IDs stable for saved progress.
(() => {
  'use strict';

  const storageKey = 'world-model-atlas.progress.v1';
  const paper = (label, id) => ({ label, url: 'https://arxiv.org/abs/' + id });
  const code = (repo, commit) => ({
    label: repo.split('/')[1] + ' · ' + commit.slice(0, 7),
    url: `https://github.com/${repo}/tree/${commit}`
  });

  // Checked on the UTC date given below. A code link identifies a snapshot, not a reproduction.
  const sources = {
    ijepa: paper('I-JEPA 论文', '2301.08243'),
    ijepaCode: code('facebookresearch/ijepa', '52c1ae95d05f743e000e8f10a1f3a79b10cff048'),
    vjepa: paper('V-JEPA 论文', '2404.08471'),
    vjepaCode: code('facebookresearch/jepa', '51c59d518fc63c08464af6de585f78ac0c7ed4d5'),
    vjepa2: paper('V-JEPA 2 论文', '2506.09985'),
    vjepa2Code: code('facebookresearch/vjepa2', '204698b45b3712590f06245fbfba32d3be539812'),
    dreamer: paper('Dreamer 论文', '1912.01603'),
    dreamerv2: paper('DreamerV2 论文', '2010.02193'),
    dreamerv3: { label: 'DreamerV3 · Nature', url: 'https://www.nature.com/articles/s41586-025-08744-2' },
    dreamerv3Project: { label: '作者项目页', url: 'https://danijar.com/dreamer3' },
    dreamerv3Code: code('danijar/dreamerv3', 'e3f02248693a79dc8b0ebd62c93683888ddaccfe'),
    dreamer4: paper('Dreamer 4 · v1', '2509.24527v1'),
    dreamer4Project: { label: '作者项目页', url: 'https://danijar.com/dreamer4' },
    kairos: paper('Kairos 技术报告 · v3', '2606.16533v3'),
    kairosCode: code('kairos-agi/kairos', '661f93337e85e9a30470b109ca645744a1947a65'),
    boundlessCode: code('boundless-large-model/boundless-world-model', '44acfd1b06f35f365f02f7bb2fc5da6beafcd6bc')
  };

  // Reading order, search aliases, checkpoint questions and their primary references.
  const pages = [
    {
      id: 'jepa-route', route: 'jepa', href: 'jepa-route.html', kind: '路线',
      title: 'JEPA 路线总览', aliases: ['JEPA', 'JEPA 路线'],
      subtitle: '从 I-JEPA 的图像预测到 V-JEPA 2-AC 的动作条件预测',
      keywords: 'V-JEPA representation embedding 表征 自监督 overview family map',
      question: '会预测被遮挡的内容，就能指挥机械臂吗？',
      claim: 'I-JEPA 从图像上下文预测目标区域的特征。V-JEPA 2-AC 在视频预训练的基础上引入了动作条件。',
      takeaway: '先找输入中有没有动作，再找哪一步比较候选动作。单看表征预测，无法判断系统怎样决策。',
      refs: ['ijepa', 'vjepa', 'vjepa2']
    },
    {
      id: 'i-jepa', route: 'jepa', href: 'i-jepa-flow.html', kind: '流程',
      title: 'I-JEPA 交互流程', aliases: ['I-JEPA', '图像 JEPA'],
      subtitle: '从可见图像块预测目标区域的表征',
      keywords: 'image context target encoder predictor 图像 掩码 自监督',
      question: '如果遮住杯柄，训练时拿什么来判断预测好坏？',
      claim: '目标编码器从完整图像中提取目标区域的表征，预测器根据可见上下文估计这些表征。',
      takeaway: '比较的是两组特征。能学到物体结构，并不意味着能逐像素画回杯柄。',
      refs: ['ijepa', 'ijepaCode']
    },
    {
      id: 'v-jepa', route: 'jepa', href: 'v-jepa-flow.html', kind: '流程',
      title: 'V-JEPA 交互流程', aliases: ['V-JEPA', '视频 JEPA'],
      subtitle: '理解视频里的时空掩码和特征预测',
      keywords: 'video tube token mask 视频 自监督 表征',
      question: '沿时间轴遮住一块视频，模型要交出一段新视频吗？',
      claim: 'V-JEPA 通过预测视频中被遮挡区域的特征来学习表征，训练目标位于特征空间。',
      takeaway: '用杯子运动的片段来理解时间信息时，应分别检查模型读到哪些帧、输出哪一类特征。',
      refs: ['vjepa', 'vjepaCode']
    },
    {
      id: 'v-jepa2', route: 'jepa', href: 'v-jepa2-flow.html', kind: '流程',
      title: 'V-JEPA 2 交互流程', aliases: ['V-JEPA 2', 'V-JEPA 2-AC', 'JEPA 2'],
      subtitle: '区分视频预训练、动作条件模型与 MPC 规划',
      keywords: 'action conditioned robot 机器人 控制 表征',
      question: '同一个杯子，向左推和向右推会得到不同的预测吗？',
      claim: 'V-JEPA 2-AC 在视频表征之上用机器人轨迹做动作条件后训练，论文将其用于目标引导的规划。',
      takeaway: '预测器可以分别推演两种动作。接下来仍需规划器比较哪个结果更接近目标。',
      refs: ['vjepa2', 'vjepa2Code']
    },
    {
      id: 'dreamer-route', route: 'dreamer', href: 'dreamer-route.html', kind: '路线',
      title: 'Dreamer 系列总览', aliases: ['Dreamer', 'Dreamer 路线', 'DreamerV2', 'PlaNet'],
      subtitle: '从 PlaNet 到 DreamerV3 和 Dreamer 4，读懂想象与策略学习',
      keywords: 'rssm policy reinforcement learning actor critic 强化学习 overview family map',
      question: '为什么要在模型里想象多步，而不只预测下一步？',
      claim: 'Dreamer 在学习到的潜在动力学中想象多步轨迹，用未来的回报信号训练行为。',
      takeaway: '夹起杯子时还没有到达托盘。多步推演让较晚出现的收益也能影响眼前的动作。',
      refs: ['dreamer', 'dreamerv2', 'dreamerv3', 'dreamer4']
    },
    {
      id: 'dreamerv3', route: 'dreamer', href: 'dreamerv3-flow.html', kind: '流程',
      title: 'DreamerV3 交互流程', aliases: ['DreamerV3', 'Dreamer 3'],
      subtitle: '从 RSSM 的潜在状态追到 Actor 和 Critic',
      keywords: 'posterior prior imagination 想象 策略 价值 强化学习',
      question: '模型推演完未来，最后是谁给出动作？',
      claim: 'DreamerV3 从经验中学习环境模型，并利用模型想象的未来改进行为。策略给出动作，价值函数估计后续回报。',
      takeaway: '沿图分别追踪动作和价值两个输出，就能区别“怎样移动夹爪”和“这样移动有多好”。',
      refs: ['dreamerv3', 'dreamerv3Project', 'dreamerv3Code']
    },
    {
      id: 'dreamer4', route: 'dreamer', href: 'dreamer4-flow.html', kind: '流程',
      title: 'Dreamer 4 交互流程', aliases: ['Dreamer 4', 'DreamerV4'],
      subtitle: '从离线视频建模到动作条件想象与策略训练',
      keywords: 'offline video pretraining imagination Minecraft 强化学习',
      question: '能从视频中学到环境变化，为什么还要专门训练策略？',
      claim: 'Dreamer 4 的论文描述了用离线数据学习世界模型，再在模型内部通过强化学习训练智能体的过程。',
      takeaway: '视频预测提供可供试验的环境。任务目标和策略训练决定智能体怎样利用它。此处只解读论文方法。',
      refs: ['dreamer4', 'dreamer4Project']
    },
    {
      id: 'kairos-route', route: 'kairos', href: 'kairos-route.html', kind: '路线',
      title: 'Kairos／开悟总览', aliases: ['Kairos', '开悟', '开悟路线', 'Kairos 路线', '开悟 3.0', '开悟世界模型 3.0', 'Kairos 3.0', 'Kairos 3.1'],
      subtitle: '区分品牌、报告版本、模型权重与能力边界',
      keywords: 'physical ai world action model wam 世界动作 overview family map',
      question: '同属 Kairos 系列的模型都能直接输出机器人动作吗？',
      claim: '项目把面向不同任务的模型分开说明，其中 WAM 版本用视觉观测和任务上下文预测动作轨迹。',
      takeaway: '先对照具体权重的输入输出。看到视频生成示例，还需要另查这份权重是否提供动作接口。',
      refs: ['kairos', 'kairosCode']
    },
    {
      id: 'kairos-flow', route: 'kairos', href: 'kairos-flow.html', kind: '流程',
      title: 'Kairos v3 技术流程', aliases: ['Kairos v3', 'Kairos 3', '开悟 v3', '开悟 3', 'Kairos WAM'],
      subtitle: '阅读第 3 版技术报告中的共享状态、时序注意力与 WAM',
      keywords: 'control sufficient state attention 控制充分 世界动作 共享表征',
      question: '“保留控制所需的信息”在移杯任务里意味着什么？',
      claim: 'Kairos 技术报告把保留控制所需信息作为状态表示的目标，并讨论了混合线性时序注意力。',
      takeaway: '可以先问状态里能否区分夹爪与杯子的相对位置。这个举例说明如何读图，实际抓取效果还需实验。',
      refs: ['kairos', 'kairosCode']
    },
    {
      id: 'boundless', route: 'boundless', href: 'boundless-flow.html', kind: '流程',
      title: 'Boundless 交互流程', aliases: ['Boundless', 'Boundless World Model', 'BWM', 'Boundless 路线'],
      subtitle: '沿着十四维动作、视频 DiT 和分块推演查看未来视频',
      keywords: '14d action conditioned video future encoder chunk rollout 动作条件 视频生成',
      question: '给出一串机械臂动作，模型会替我们挑选最佳动作吗？',
      claim: 'Boundless 项目将模型用于机器人操作中的动作条件视频生成，动作序列作为生成条件。',
      takeaway: '它可以展示一种动作可能带来的画面。若要比较两种动作，还需额外的评价目标和选择机制。',
      refs: ['boundlessCode']
    },
    {
      id: 'comparison', route: 'synthesis', href: 'model-comparison.html', kind: '比较',
      title: '四路线统一比较', aliases: ['比较', '对比', '四条路线', '四路线', '比较实验台'],
      subtitle: '固定移杯任务，比较表征、预测、动作与决策',
      keywords: 'compare comparison robot decision action 机器人 托盘 杯子',
      question: '如果把杯子改放到另一个托盘，应该先改什么？',
      claim: '四组材料分别展示了特征预测、想象中的策略学习、专项动作预测和动作条件视频生成等不同用途。',
      takeaway: '先找目标在哪里表达，再查哪个环节选择动作。这里的移杯任务是共同的教学示例，本站没有实测四种模型的表现。',
      refs: ['vjepa2', 'dreamerv3', 'kairos', 'boundlessCode']
    }
  ];

  const terms = [
    { kind: '术语', title: 'World Model · 世界模型', subtitle: '学习环境状态与变化规律的内部模拟器', href: '#term-world-model', keywords: 'world model 世界模型 internal simulator' },
    { kind: '术语', title: 'Observation · 观测', subtitle: '图像、视频、状态、传感器与语言输入', href: '#term-observation', keywords: 'observation input 观测 输入' },
    { kind: '术语', title: 'Encoder · 编码器', subtitle: '把高维观测转换成特征或潜在状态', href: '#term-encoder', keywords: 'encoder encode 编码器 特征' },
    { kind: '术语', title: 'Latent State · 潜在状态', subtitle: '模型内部压缩后的世界状态表示', href: '#term-latent', keywords: 'latent state embedding 潜在状态 表征' },
    { kind: '术语', title: 'Dynamics Model · 动力学模型', subtitle: '预测状态随时间和可选动作怎样变化', href: '#term-dynamics', keywords: 'dynamics predictor transition 动力学 预测器' },
    { kind: '术语', title: 'Rollout · 多步推演', subtitle: '递归预测未来状态或视频轨迹', href: '#term-rollout', keywords: 'rollout imagination trajectory 推演 想象 轨迹' },
    { kind: '术语', title: 'Action Conditioning · 动作条件', subtitle: '给预测模型加入候选或给定动作', href: '#term-action-conditioning', keywords: 'action conditioning 动作条件' },
    { kind: '术语', title: 'Policy · 策略', subtitle: '根据当前状态生成动作或动作分布', href: '#term-policy', keywords: 'policy actor action 策略 动作' },
    { kind: '术语', title: 'Planner / MPC · 规划器', subtitle: '评估候选未来并滚动选择动作', href: '#term-planner', aliases: ['Planner', 'MPC', '规划器', '模型预测控制'], keywords: 'planner mpc cem planning 规划 模型预测控制' },
    { kind: '术语', title: 'Closed-loop Control · 闭环控制', subtitle: '执行动作后读取新观测并持续修正', href: '#term-closed-loop', keywords: 'closed loop control feedback 闭环 控制 反馈' },
    { kind: '术语', title: 'Probe / Prober · 探针', subtitle: '冻结主模型后检验 latent 包含哪些可读信息', href: '#term-probe', keywords: 'probe prober linear probe 探针 latent 诊断' }
  ];

  const normalize = text => text.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const compact = text => normalize(text).replaceAll(' ', '');
  const entries = [...pages, ...terms].map(item => {
    const names = item.aliases || item.title.split(/[·/]/);
    const title = compact(item.title);
    const aliases = names.map(compact);
    const fields = [item.title, ...names, item.subtitle, item.keywords].map(normalize);
    return { item, aliases, title, fields };
  });

  function rank(entry, query, tokens) {
    const { aliases, title, fields } = entry;
    if (aliases.includes(query) || title === query) return 0;
    if (title.startsWith(query)) return 1;
    if (title.includes(query) || aliases.some(name => name.includes(query))) return 2;
    if (fields.some(field => field.replaceAll(' ', '').includes(query))) return 3;
    // A split token like "i" in "I JEPA" must not match "video" or "family".
    return tokens.every(token => fields.some(field =>
      /^[a-z0-9]$/.test(token) ? field.split(' ').includes(token) : field.includes(token)
    )) ? 4 : Infinity;
  }

  function search(text) {
    const normalized = normalize(text);
    if (!normalized) return pages;
    const tokens = normalized.split(' ');
    const query = tokens.join('');
    const results = new Map();
    entries.map(entry => ({ item: entry.item, score: rank(entry, query, tokens) }))
      .filter(match => Number.isFinite(match.score))
      .sort((a, b) => a.score - b.score)
      .forEach(({ item }) => {
        if (!results.has(item.href)) results.set(item.href, item);
      });
    return [...results.values()];
  }

  function parseProgress(raw) {
    let saved;
    try {
      saved = JSON.parse(raw);
    } catch {
      return new Set();
    }
    const known = new Set(pages.map(page => page.id));
    return new Set(Array.isArray(saved) ? saved.filter(id => known.has(id)) : []);
  }

  const atlas = { storageKey, pages, terms, sources, checked: '2026-12-24', search, parseProgress };
  if (typeof module !== 'undefined' && module.exports) module.exports = atlas;
  else window.WorldModelAtlas = atlas;
})();
