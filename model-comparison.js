(() => {
  'use strict';

  const sources = Object.freeze({
    jepa: 'https://arxiv.org/abs/2506.09985',
    dreamer: 'https://www.nature.com/articles/s41586-025-08744-2',
    kairos: 'https://arxiv.org/abs/2606.16533',
    boundless: 'https://github.com/boundless-large-model/boundless-world-model'
  });

  const routes = Object.freeze({
    jepa: {
      label: 'JEPA · V-JEPA 2-AC PLANNING PATH',
      short: 'JEPA',
      color: '#58d7ff',
      status: 'VERSION-BOUND',
      page: 'v-jepa2-flow.html',
      nodes: [
        {
          symbol: 'OBS', stage: '01 · OBSERVE', title: 'Video Observation', meaning: '视频观测',
          role: '提供机器人当前所见和一段历史变化。', input: 'History video frames', output: 'Raw visual context',
          tech: 'action-free pretraining input',
          summary: '视频观测为 context encoder 提供当前环境、物体和运动线索。V-JEPA 2 的大规模自监督预训练使用视频与图像数据。',
          evidence: 'V-JEPA 2 论文与官方仓库支持视频自监督预训练链。', boundary: '预训练阶段没有机器人动作输入。'
        },
        {
          symbol: 'ENC', stage: '02 · REPRESENT', title: 'Context Encoder', meaning: '上下文编码器',
          role: '把可见视频压缩为高层 embedding。', input: 'Visible video tokens', output: 'Context representation',
          tech: 'ViT encoder → latent features',
          summary: '编码器保留对预测目标有用的外观、运动和时序信息，弱化像素级随机细节。',
          evidence: 'JEPA 系列以 representation prediction 作为共同原则。', boundary: 'Embedding 的每一维通常没有人工定义的物理含义。'
        },
        {
          symbol: 'ACT', stage: '03 · CONDITION', title: 'Action-Conditioned Predictor', meaning: '动作条件预测器',
          role: '在动作条件实现中接收候选动作。', input: 'Past representation + candidate action', output: 'Predicted future representation',
          tech: 'V-JEPA 2-AC dynamics model', limited: true,
          summary: 'V-JEPA 2-AC 把候选动作、历史视频表示和末端状态送入 predictor，计算动作对应的未来 latent。',
          evidence: '机器人规划证据来自 V-JEPA 2-AC。', boundary: '该能力不能迁移给 I-JEPA、V-JEPA 或 action-free V-JEPA 2 预训练模型。'
        },
        {
          symbol: 'z+', stage: '04 · IMAGINE', title: 'Latent Rollout', meaning: '潜在推演',
          role: '连续预测候选动作序列对应的未来表征。', input: 'Current latent + action sequence', output: 'Future latent trajectory',
          tech: 'zₜ, aₜ → zₜ₊₁ → …', limited: true,
          summary: '模型在表征空间展开未来，无需先生成每一帧 RGB 画面。多步递归仍会累积模型误差。',
          evidence: 'V-JEPA 2-AC 论文报告 latent rollout 与机器人规划实验。', boundary: 'Latent 距离需要经过目标或代价定义才能用于决策。'
        },
        {
          symbol: 'J', stage: '05 · SCORE', title: 'Goal Cost', meaning: '目标代价',
          role: '衡量预测未来与目标状态的差距。', input: 'Predicted latent + goal latent', output: 'Trajectory cost',
          tech: 'distance / task cost', limited: true,
          summary: '规划器根据目标表征或任务代价评价每条候选轨迹。代价定义决定模型偏好的未来。',
          evidence: 'V-JEPA 2-AC 规划设置提供目标条件与候选动作评价。', boundary: '代价函数和模型表征共同决定规划质量。'
        },
        {
          symbol: 'MPC', stage: '06 · CHOOSE', title: 'MPC / CEM Action', meaning: '模型预测控制／交叉熵搜索动作',
          role: '搜索候选动作并执行当前最优动作。', input: 'Candidate action costs', output: 'Selected action',
          tech: 'sample → rollout → rank → execute one step', limited: true,
          summary: 'MPC／CEM 反复采样、推演和筛选动作序列，执行第一步后重新观察并规划。',
          evidence: '论文机器人实验使用 CEM 规划。', boundary: 'Planner 属于动作条件规划系统；共同 JEPA 预训练本身不输出动作。'
        }
      ]
    },
    dreamer: {
      label: 'DREAMERV3 · LATENT IMAGINATION + POLICY LEARNING',
      short: 'DreamerV3',
      color: '#a887ff',
      status: 'PUBLISHED + CODE',
      page: 'dreamerv3-flow.html',
      nodes: [
        {
          symbol: 'EXP', stage: '01 · EXPERIENCE', title: 'Replay Experience', meaning: '回放经验',
          role: '保存真实环境中的观测、动作、奖励与轨迹结束信息。', input: 'Observation + previous action + reward + continuation', output: 'Training sequence',
          tech: 'environment transitions → replay buffer',
          summary: '真实交互先进入 replay。世界模型学习、想象起点和行为学习都从这些经验抽样。',
          evidence: 'DreamerV3 论文与作者代码提供 replay 训练链。', boundary: '真实数据量仍决定模型能接触到哪些状态和失败模式。'
        },
        {
          symbol: 'POST', stage: '02 · INFER', title: 'Encoder + RSSM Posterior', meaning: '编码器与 RSSM 后验状态',
          role: '用当前观测校正内部潜在状态。', input: 'Observation + recurrent state + previous action', output: 'Posterior model state',
          tech: 'sₜ = (hₜ, zₜ)',
          summary: 'Encoder 提取观测特征，RSSM posterior 将特征与历史状态结合，形成当前 model state。',
          evidence: '论文方法与固定代码提交均支持 posterior state 路径。', boundary: 'Posterior 依赖真实观测，只在经验编码阶段可用。'
        },
        {
          symbol: 'PRIOR', stage: '03 · PREDICT', title: 'RSSM Prior Dynamics', meaning: 'RSSM 先验动力学',
          role: '在缺少新观测时根据状态与动作预测下一状态。', input: 'Current model state + action', output: 'Next prior state',
          tech: 'p(zₜ | hₜ), hₜ₊₁ = f(hₜ, zₜ, aₜ)',
          summary: 'Prior dynamics 驱动想象 rollout。模型在 latent 中预测未来，避免每次向真实环境试错。',
          evidence: 'RSSM 是 DreamerV3 世界模型的主状态转移机制。', boundary: '长时想象会继承并放大 learned dynamics 的偏差。'
        },
        {
          symbol: 'R/C', stage: '04 · EVALUATE', title: 'Reward / Continue Heads', meaning: '奖励／继续预测头',
          role: '给想象状态提供任务收益与终止概率。', input: 'Imagined model state', output: 'Reward + continuation predictions',
          tech: 'reward head + continue head',
          summary: 'Reward head 预测任务收益，Continue head 预测轨迹是否继续，二者为行为学习提供训练信号。',
          evidence: '论文与代码均展示 reward、continue、decoder 等 heads。', boundary: '预测奖励与真实奖励可能存在偏差。'
        },
        {
          symbol: 'A/V', stage: '05 · LEARN', title: 'Actor + Critic', meaning: '策略与价值模型',
          role: '在想象轨迹上学习动作分布与状态价值。', input: 'Imagined states + rewards + continuation', output: 'Policy and value updates',
          tech: 'lambda return + REINFORCE objective',
          summary: 'Actor 提出想象动作，Critic 估计回报；Lambda Return 连接即时奖励、continuation 与后续价值。',
          evidence: 'DreamerV3 方法和消融提供想象行为学习证据。', boundary: 'Actor 学到的策略质量受世界模型和奖励预测共同影响。'
        },
        {
          symbol: 'π(a)', stage: '06 · ACT', title: 'Policy Action', meaning: '策略动作',
          role: '部署时根据当前 model state 直接输出动作分布。', input: 'Current posterior model state', output: 'Environment action',
          tech: 'aₜ ~ π(a | sₜ)',
          summary: '真实交互时 Actor 从当前潜在状态采样动作，环境返回新观测，闭环经验再次进入 replay。',
          evidence: '论文明确区分 imagination training 与环境交互。', boundary: '部署路径不使用逐动作 lookahead 搜索。'
        }
      ]
    },
    kairos: {
      label: 'KAIROS · SHARED WORLD–ACTION MODEL STACK',
      short: 'Kairos',
      color: '#5ce0b8',
      status: 'CHECKPOINT-SPECIFIC',
      page: 'kairos-flow.html',
      nodes: [
        {
          symbol: 'MM', stage: '01 · INPUT', title: 'Multimodal History + Task', meaning: '多模态历史与任务',
          role: '组合视觉、任务指令与可选本体状态。', input: 'Video / image + instruction + optional proprioception', output: 'Multimodal tokens',
          tech: 'history video tokens + task context',
          summary: 'Kairos 的输入随视频世界模型或专项 WAM 检查点变化。共同目标是从历史观测建立可供未来生成与动作预测使用的上下文。',
          evidence: '论文与官方代码列出视频、语言、状态和动作相关接口。', boundary: '具体模态组合必须绑定模型卡和专项配置。'
        },
        {
          symbol: 'S*', stage: '02 · REPRESENT', title: 'Control-Sufficient Shared State', meaning: '控制充分共享状态',
          role: '保存物体关系、接触、任务进度、动作后果与失败边界。', input: 'Multimodal history', output: 'Shared world–action representation',
          tech: 'understanding ↔ generation ↔ prediction',
          summary: '论文把理解、未来生成与动作预测组织在共享状态周围，强调对控制有用的信息和高代价失误。',
          evidence: 'Kairos v3 论文提出 control-sufficient state 与 regret alignment。', boundary: '共享状态的可解释物理变量仍需专门 probe 或闭环实验验证。'
        },
        {
          symbol: 'T', stage: '03 · MAINTAIN', title: 'Hybrid Temporal Attention', meaning: '混合时序注意力',
          role: '同时维护局部、中程和长期时间依赖。', input: 'Spatio-temporal tokens', output: 'Temporally maintained features',
          tech: 'local + dilated + gated linear attention',
          summary: '局部窗口捕捉细节，膨胀窗口覆盖中程变化，门控线性注意力维护更长上下文。',
          evidence: '论文和代码提供混合时序模块与配置。', boundary: '长期一致性仍需任务长度分层和真实闭环指标验证。'
        },
        {
          symbol: 'V/A', stage: '04 · DENOISE', title: 'Video DiT / Action DiT', meaning: '视频／动作扩散 Transformer',
          role: '根据检查点运行视频生成、动作预测或联合去噪。', input: 'Shared history + noisy future video/action tokens', output: 'Denoised future video/action tokens',
          tech: 'Mixture-of-Transformers + region masks', limited: true,
          summary: '视频分支生成未来视觉，动作分支预测 action chunk；联合模式依赖模型与配置。',
          evidence: '官方代码提供 video_only、action_only、mixed 与 cache 等区域。', boundary: '基础视频权重不能自动获得专项 WAM 的动作能力。'
        },
        {
          symbol: 'OUT', stage: '05 · OUTPUT', title: 'Future Video or Action Chunk', meaning: '未来视频或动作块',
          role: '输出由检查点能力决定的视觉未来或机器人动作。', input: 'Denoised video/action latents', output: 'Future video and/or action chunk',
          tech: 'checkpoint-dependent output', limited: true,
          summary: 'Kairos3.1 生成基础模型输出未来视觉；RoboTwin 2.0、LIBERO-Plus 等专项 WAM 检查点可输出动作 chunk。',
          evidence: '官方模型页和配置明确区分基础生成与专项机器人权重。', boundary: '动作维度、视角与 horizon 不能作为全家族统一参数。'
        },
        {
          symbol: '↻', stage: '06 · FEEDBACK', title: 'Observation–Action Feedback', meaning: '观察—动作反馈',
          role: '执行动作、接收新观测并更新历史缓存。', input: 'Action + real/simulated environment', output: 'Next observation',
          tech: 'cache → predict → execute → observe', limited: true,
          summary: '部署系统可缓存历史视频特征，减少重复计算；动作执行后的新观测进入下一轮。',
          evidence: '官方模拟 benchmark 和部署代码支持该系统方向。', boundary: '真实机器人闭环 regret 降低目前缺少直接公开结果。'
        }
      ]
    },
    boundless: {
      label: 'BOUNDLESS · GIVEN ACTION → FUTURE VIDEO',
      short: 'Boundless',
      color: '#ffc864',
      status: 'CODE + MODEL CARD',
      page: 'boundless-flow.html',
      nodes: [
        {
          symbol: 'H+A', stage: '01 · INPUT', title: 'History Frames + Given Action', meaning: '历史帧与给定动作',
          role: '固定当前视觉历史，并指定需要预演的机器人动作。', input: 'History frames + 14D action sequence', output: 'Aligned episode window',
          tech: 'eef_abs · 14D in public inference config',
          summary: '数据加载器从同一 episode 读取历史画面与动作序列，完成时间对齐和动作选择。',
          evidence: '固定官方提交的数据算子、推理脚本与配置支持该输入链。', boundary: '动作由外部给定，模型公开入口没有负责提出候选动作。'
        },
        {
          symbol: 'VAE', stage: '02 · ENCODE', title: 'History-Conditioned Video Latent', meaning: '历史条件视频潜变量',
          role: '把已知画面压缩成视频生成的 latent 锚点。', input: 'History RGB frames', output: 'Conditioned video latent',
          tech: 'Wan VAE encode + condition mask',
          summary: 'VAE 将历史帧写入视频 latent；未来时间位置从噪声开始，历史位置在去噪中保持条件约束。',
          evidence: '公开 pipeline 展示 condition video、mask 与 VAE encode 路径。', boundary: 'Video latent 服务扩散生成，没有公开的奖励或任务价值语义。'
        },
        {
          symbol: 'AE', stage: '03 · CONDITION', title: 'Action Encoder', meaning: '动作编码器',
          role: '将低维动作映射为 DiT 可读取的条件表示。', input: 'Normalized 14D actions', output: 'Action context + modulation embeddings',
          tech: 'context branch + AdaLN branch',
          summary: '公开 adaln 推理路径同时产生逐帧动作上下文和按四帧分组的时序调制。',
          evidence: 'Action Encoder 与 model function 代码可见两条条件路径。', boundary: 'noise 和 none 模式仍缺完整公开推理闭环验证。'
        },
        {
          symbol: 'DiT', stage: '04 · GENERATE', title: 'Wan2.2 Video DiT', meaning: 'Wan2.2 视频扩散 Transformer',
          role: '联合读取历史 latent、动作条件与扩散时间步。', input: 'Noisy video latent + history condition + action embeddings', output: 'Denoised future video latent',
          tech: '50 denoising steps in public config',
          summary: 'Video DiT 迭代更新未来 latent，动作条件改变生成分布，历史条件在每步后恢复。',
          evidence: '公开推理配置与 pipeline 支持该去噪计算链。', boundary: '视觉上合理的预测不能直接证明严格动力学正确。'
        },
        {
          symbol: 'RGB', stage: '05 · OUTPUT', title: 'Predicted Future Video', meaning: '预测未来视频',
          role: '把动作条件未来 latent 解码成 RGB 帧。', input: 'Denoised video latent', output: 'Future RGB video',
          tech: 'VAE decode → save MP4',
          summary: '单窗口输出动作条件未来帧；写出帧率属于视频保存参数。',
          evidence: '模型卡、README 演示与 WorldArena 结果支持未来视频输出。', boundary: '公开入口没有返回动作建议、reward、cost、task success 或 controller command。'
        },
        {
          symbol: 'AR', stage: '06 · EXTEND', title: 'Autoregressive Chunk Rollout', meaning: '自回归分块推演',
          role: '把新生成片段送入下一窗口历史，持续扩展 episode。', input: 'First-frame anchor + recent generated/observed frames + next action chunk', output: 'Long predicted episode video',
          tech: '57-frame window · 9 history · ≤48 new future',
          summary: '每个窗口保留首帧锚点和最近历史，生成的新帧进入缓冲区并参与下一窗口。',
          evidence: '公开 autoregressive inference script 提供窗口拼接逻辑。', boundary: '误差会经生成帧反馈传播；公开资料缺少长度分层漂移消融。'
        }
      ]
    }
  });

  const dimensionData = Object.freeze({
    representation: {
      label: 'REPRESENTATION · 内部表示',
      jepa: ['Embedding / latent feature', '压缩可预测的外观、语义和运动结构。', '每一维通常没有人工物理标签。'],
      dreamer: ['RSSM model state', '确定性循环状态与随机潜变量共同表示当前世界。', 'Posterior 用观测校正；Prior 用于想象。'],
      kairos: ['Control-sufficient shared state', '连接理解、未来生成与专项动作预测。', '具体能力随论文版本和检查点变化。'],
      boundless: ['Video latent + action embeddings', 'VAE latent 承载视频生成状态，动作嵌入提供条件。', '公开系统没有奖励或策略 latent。']
    },
    prediction: {
      label: 'PREDICTION TARGET · 预测对象',
      jepa: ['Target / future representation', '预测被遮挡区域或未来的 embedding。', '动作条件未来预测只归入具体 AC 模型。'],
      dreamer: ['Future latent + task heads', '预测下一潜在状态、观测、奖励和 continuation。', '想象行为依赖 learned dynamics。'],
      kairos: ['Future video and/or action tokens', '视频与动作分支按模型配置运行。', '输出类型需要绑定检查点。'],
      boundless: ['Action-conditioned future video', '在给定动作条件下预测未来视频 latent 与 RGB 帧。', '公开推理输出视频。']
    },
    action: {
      label: 'ACTION INTERFACE · 动作接口',
      jepa: ['Optional action condition', '共同预训练链无动作；V-JEPA 2-AC predictor 接收候选动作。', '严禁把 AC 能力迁移给所有 JEPA 模型。'],
      dreamer: ['Dynamics input + policy output', '动作驱动 RSSM prior，Actor 同时生成想象与部署动作。', '上一动作也参与当前后验状态建立。'],
      kairos: ['Action DiT in specific WAM', '专项 WAM 去噪动作 chunk；联合模式可连接视频分支。', '基础生成权重不自动输出动作。'],
      boundless: ['Given action input', 'Action Encoder 将动作写入 context 与 AdaLN 两条条件支路。', '模型不负责提出动作。']
    },
    decision: {
      label: 'DECISION MECHANISM · 决策机制',
      jepa: ['MPC / CEM in V-JEPA 2-AC', '采样候选动作，latent rollout 后按目标代价筛选。', 'Planner 位于具体动作条件系统。'],
      dreamer: ['Actor / Critic', '策略和价值模型在想象轨迹中学习；Actor 部署输出动作。', '部署阶段不做逐动作 lookahead。'],
      kairos: ['Checkpoint-dependent', '专项 WAM 可生成动作；视频检查点需要外部策略或规划。', '家族级宣传不能替代检查点说明。'],
      boundless: ['External policy / planner', '公开模型只模拟给定动作后果，动作搜索与执行在外部。', '无 Policy、Planner、Reward、Cost、Action Head。']
    },
    horizon: {
      label: 'LONG HORIZON · 长时机制',
      jepa: ['Multi-step latent rollout', '在 embedding 空间递归预测未来。', '误差会随 rollout 累积。'],
      dreamer: ['RSSM prior imagination', 'Actor 动作与 prior dynamics 递归形成想象轨迹。', '训练 horizon 与真实闭环长度需要分开。'],
      kairos: ['Hybrid temporal attention', '局部、膨胀和门控线性注意力维护多时间尺度。', '真实长时闭环证据仍需补充。'],
      boundless: ['Autoregressive video chunks', '生成片段回流到下一窗口历史，持续扩展 episode。', '视觉与动力学误差会经反馈传播。']
    },
    evidence: {
      label: 'EVIDENCE LEVEL · 证据等级',
      jepa: ['Strong representation evidence', 'I-JEPA、V-JEPA、V-JEPA 2 提供丰富表征结果。', '机器人规划证据集中在 V-JEPA 2-AC。'],
      dreamer: ['Published + official code', 'Nature 论文、作者代码与跨领域任务结果形成成熟链。', '真实世界泛化仍受任务与数据限制。'],
      kairos: ['Paper + code + model family', '论文、官方代码和多类检查点已公开。', '真实机器人闭环 regret 降低缺直接结果。'],
      boundless: ['Code + model card + public benchmark', '公开代码、模型卡、演示和 WorldArena 文件可查。', '技术报告与完整训练闭环仍待公开。']
    }
  });

  const goals = Object.freeze({
    representation: {
      kicker: 'RECOMMENDED START · 推荐起点', title: '先学 JEPA',
      text: '从 context、target、encoder、predictor 与 embedding loss 建立表征学习基础，再进入 V-JEPA 的时空遮挡与 V-JEPA 2 的大规模视频预训练。需要机器人规划时，单独学习 V-JEPA 2-AC。',
      links: [['JEPA 路线总览', 'jepa-route.html'], ['V-JEPA 2 专题', 'v-jepa2-flow.html']]
    },
    policy: {
      kicker: 'RECOMMENDED START · 推荐起点', title: '先学 DreamerV3',
      text: 'DreamerV3 把真实经验、RSSM、latent imagination、reward／continue heads、Actor 与 Critic 连成完整策略学习闭环。之后可用 JEPA 动作规划路径对比“搜索动作”和“学习策略”。',
      links: [['Dreamer 系列总览', 'dreamer-route.html'], ['DreamerV3 专题', 'dreamerv3-flow.html']]
    },
    foundation: {
      kicker: 'RECOMMENDED START · 推荐起点', title: '先学 Kairos',
      text: 'Kairos 适合研究控制充分共享状态、跨本体数据课程、长时记忆与专项 World-Action Model。阅读时持续绑定具体论文版本与检查点，区分未来视频和动作 chunk。',
      links: [['Kairos 家族总览', 'kairos-route.html'], ['Kairos 技术流程', 'kairos-flow.html']]
    },
    simulation: {
      kicker: 'RECOMMENDED START · 推荐起点', title: '先学 Boundless',
      text: 'Boundless 的输入输出边界最直接：历史画面和给定动作进入 Action Encoder 与 Video DiT，输出未来视频。学完后再补外部 planner、cost 和 controller，形成候选动作评价系统。',
      links: [['Boundless 技术页', 'boundless-flow.html'], ['回看四路线边界', '#boundary-title']]
    }
  });

  const byId = (id) => document.getElementById(id);
  const canvas = byId('routeCanvas');
  const inspector = byId('comparisonInspector');
  const stepCounter = byId('stepCounter');
  const playButton = byId('playPause');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeRoute = 'jepa';
  let activeStep = 0;
  let technical = false;
  let timer = null;

  function stopPlayback() {
    if (timer) window.clearInterval(timer);
    timer = null;
    if (playButton) {
      playButton.textContent = '播放流程';
      playButton.setAttribute('aria-label', '播放流程');
    }
  }

  function renderInspector() {
    const route = routes[activeRoute];
    const node = route.nodes[activeStep];
    inspector.style.setProperty('--route-color', route.color);
    inspector.innerHTML = `
      <div class="inspector-route"><span>${route.label}</span><span class="status-pill">${route.status}</span></div>
      <h3>${node.title}</h3>
      <p class="term-cn">${node.meaning}</p>
      <p class="term-summary">${node.summary}</p>
      <div class="inspector-grid">
        <div class="inspector-field"><span>ROLE · 本环职责</span><strong>${node.role}</strong></div>
        <div class="inspector-field"><span>INPUT · 输入</span><strong>${node.input}</strong></div>
        <div class="inspector-field"><span>OUTPUT · 输出</span><strong>${node.output}</strong></div>
        <div class="inspector-field"><span>TECHNICAL FORM · 技术形式</span><strong>${node.tech}</strong></div>
      </div>
      <div class="inspector-evidence"><b>EVIDENCE & BOUNDARY · 证据与边界</b>${node.evidence}<br>${node.boundary}</div>
      <a class="inspector-link" href="${route.page}">打开 ${route.short} 独立页面 →</a>`;
  }

  function updateStep() {
    const route = routes[activeRoute];
    [...canvas.querySelectorAll('.compare-node')].forEach((node, index) => {
      node.classList.toggle('is-past', index < activeStep);
      node.classList.toggle('is-active', index === activeStep);
      node.setAttribute('aria-current', index === activeStep ? 'step' : 'false');
    });
    [...canvas.querySelectorAll('.compare-arrow')].forEach((arrow, index) => {
      arrow.classList.toggle('is-past', index < activeStep);
      arrow.classList.toggle('is-active', index === activeStep - 1);
    });
    if (stepCounter) stepCounter.textContent = `${String(activeStep + 1).padStart(2, '0')} / ${String(route.nodes.length).padStart(2, '0')}`;
    renderInspector();
  }

  function setStep(index) {
    const count = routes[activeRoute].nodes.length;
    activeStep = Math.max(0, Math.min(count - 1, index));
    updateStep();
  }

  function renderRoute() {
    stopPlayback();
    const route = routes[activeRoute];
    document.documentElement.style.setProperty('--route-color', route.color);
    canvas.style.setProperty('--route-color', route.color);
    canvas.dataset.routeLabel = route.label;
    canvas.setAttribute('aria-label', `${route.short} 路线流程`);
    canvas.innerHTML = '';
    const flow = document.createElement('div');
    flow.className = 'route-flow';
    route.nodes.forEach((node, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `compare-node${node.limited ? ' is-limited' : ''}`;
      button.style.setProperty('--node', route.color);
      button.setAttribute('aria-label', `${node.title}，${node.meaning}`);
      button.innerHTML = `
        <small class="node-index">${node.stage}</small>
        <b class="node-symbol" aria-hidden="true">${node.symbol}</b>
        <strong>${node.title}</strong>
        <span>${node.meaning}</span>
        <em>${node.role}</em>
        <code>${node.tech}</code>`;
      button.addEventListener('click', () => {
        stopPlayback();
        setStep(index);
      });
      flow.append(button);
      if (index < route.nodes.length - 1) {
        const arrow = document.createElement('span');
        arrow.className = 'compare-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        flow.append(arrow);
      }
    });
    canvas.append(flow);
    activeStep = 0;
    updateStep();
  }

  function setRoute(routeKey, shouldScroll = false) {
    if (!routes[routeKey]) return;
    activeRoute = routeKey;
    document.querySelectorAll('[data-route-tab]').forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab.dataset.routeTab === routeKey));
    });
    renderRoute();
    if (shouldScroll) byId('comparisonLab')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function togglePlayback() {
    if (reduceMotion) {
      setStep(routes[activeRoute].nodes.length - 1);
      return;
    }
    if (timer) {
      stopPlayback();
      return;
    }
    playButton.textContent = '暂停流程';
    playButton.setAttribute('aria-label', '暂停流程');
    timer = window.setInterval(() => {
      const last = routes[activeRoute].nodes.length - 1;
      if (activeStep >= last) {
        stopPlayback();
        return;
      }
      setStep(activeStep + 1);
    }, 1100);
  }

  document.querySelectorAll('[data-route-tab]').forEach((tab) => tab.addEventListener('click', () => setRoute(tab.dataset.routeTab)));
  document.querySelectorAll('[data-route-jump]').forEach((button) => button.addEventListener('click', () => setRoute(button.dataset.routeJump, true)));
  byId('prevStep')?.addEventListener('click', () => { stopPlayback(); setStep(activeStep - 1); });
  byId('nextStep')?.addEventListener('click', () => { stopPlayback(); setStep(activeStep + 1); });
  playButton?.addEventListener('click', togglePlayback);

  document.querySelectorAll('[data-layer]').forEach((button) => button.addEventListener('click', () => {
    technical = button.dataset.layer === 'technical';
    document.body.classList.toggle('technical-mode', technical);
    document.querySelectorAll('[data-layer]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  }));

  const dimensionGrid = byId('dimensionGrid');
  function renderDimension(key) {
    const dimension = dimensionData[key];
    if (!dimensionGrid || !dimension) return;
    dimensionGrid.innerHTML = Object.keys(routes).map((routeKey) => {
      const route = routes[routeKey];
      const [headline, text, boundary] = dimension[routeKey];
      return `<article class="dimension-card" data-route="${routeKey}">
        <small>${dimension.label}</small><h3>${route.short}</h3><strong>${headline}</strong><p>${text}</p><em>${boundary}</em>
      </article>`;
    }).join('');
    document.querySelectorAll('[data-dimension]').forEach((button) => button.setAttribute('aria-selected', String(button.dataset.dimension === key)));
  }
  document.querySelectorAll('[data-dimension]').forEach((button) => button.addEventListener('click', () => renderDimension(button.dataset.dimension)));

  const goalResult = byId('goalResult');
  function renderGoal(key) {
    const goal = goals[key];
    if (!goalResult || !goal) return;
    goalResult.innerHTML = `<small>${goal.kicker}</small><h3>${goal.title}</h3><p>${goal.text}</p><div class="goal-next">${goal.links.map(([label, href]) => `<a href="${href}">${label} →</a>`).join('')}</div>`;
    document.querySelectorAll('[data-goal]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.goal === key)));
  }
  document.querySelectorAll('[data-goal]').forEach((button) => button.addEventListener('click', () => renderGoal(button.dataset.goal)));

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target?.isContentEditable) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stopPlayback();
      setStep(activeStep - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stopPlayback();
      setStep(activeStep + 1);
    }
    if (event.key === ' ' && target === document.body) {
      event.preventDefault();
      togglePlayback();
    }
  });

  renderRoute();
  renderDimension('representation');
  renderGoal('representation');
})();
