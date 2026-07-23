(() => {
  'use strict';

  const COMMIT = '44acfd1b06f35f365f02f7bb2fc5da6beafcd6bc';
  const REPO = 'https://github.com/boundless-large-model/boundless-world-model/tree/44acfd1b06f35f365f02f7bb2fc5da6beafcd6bc';
  const BLOB = `${REPO}/blob/${COMMIT}`;
  const SOURCES = Object.freeze({
    repo: REPO,
    readme: `${BLOB}/README.md`,
    inference: `${BLOB}/scripts/infer.py`,
    inferenceConfig: `${BLOB}/configs/infer/infer.yaml`,
    operators: `${BLOB}/wan_video_action/data/operators.py`,
    encoder: `${BLOB}/wan_video_action/models/wan_video_action_encoder.py`,
    pipeline: `${BLOB}/wan_video_action/pipelines/wan_video_action.py`,
    parser: `${BLOB}/wan_video_action/parsers.py`,
    train: `${BLOB}/scripts/train.py`,
    trainConfig: `${BLOB}/configs/train/train_action_adaln.yaml`,
    modelCard: 'https://huggingface.co/BLM-Lab/Boundless-World-Model',
    worldArena: 'https://github.com/tsinghua-fib-lab/WorldArena',
    leaderboard: 'https://huggingface.co/spaces/WorldArena/WorldArena'
  });

  const tones = Object.freeze({
    cyan: 'var(--cyan)',
    violet: 'var(--violet)',
    mint: 'var(--mint)',
    amber: 'var(--amber)',
    coral: 'var(--coral)'
  });

  const node = (config) => Object.freeze({
    pending: false,
    evidenceLevel: 'CODE VERIFIED',
    status: '代码已核验',
    tone: 'cyan',
    ...config
  });

  const flows = Object.freeze({
    window: Object.freeze({
      label: 'Generate One Window',
      description: 'HISTORY + GIVEN ACTIONS → CONDITIONED VIDEO LATENT → FUTURE VIDEO',
      color: 'cyan',
      nodes: Object.freeze([
        node({
          id: 'episode-window', kicker: '01 · LOAD', glyph: '01', tone: 'cyan',
          title: 'Episode Window', meaning: '轨迹窗口',
          role: '读取同一时间区间内的视频帧、机器人状态与动作。',
          input: 'Episode metadata · video file · parquet data',
          output: 'Raw frames + raw action sequence',
          beginner: '数据加载器先截取一段连续 episode，使画面与动作来自同一时间窗口。',
          technical: '公开数据算子根据 episode 索引和帧范围读取视频、observation.state 与 action 列，为后续时间对齐建立共同索引。',
          tech: 'episode[t₀:t₁] → frames, states, actions',
          evidence: '固定提交的数据算子与推理脚本提供 episode 切片和视频读取链路。',
          source: SOURCES.operators
        }),
        node({
          id: 'action-representation', kicker: '02 · SELECT', glyph: 'aₜ', tone: 'violet',
          title: 'Robot Action Trajectory', meaning: '机器人动作轨迹',
          role: '按配置选择关节或末端、绝对或增量动作表示。',
          input: 'observation.state or action columns',
          output: 'joint_abs · eef_abs · joint_delta · eef_delta',
          beginner: '动作轨迹记录机器人在一段时间内怎样移动。页面当前推理配置使用 eef_abs。',
          technical: '数据管线支持 joint/eef 与 abs/delta 的组合。该表示决定 14 维向量各分量的语义，不能脱离配置解释。',
          tech: 'action_type = eef_abs · action_dim = 14',
          evidence: '动作表示选项可在数据算子、解析器和推理配置中定位。',
          source: SOURCES.inferenceConfig
        }),
        node({
          id: 'normalize-align', kicker: '03 · ALIGN', glyph: '±1', tone: 'violet',
          title: 'Normalization & Alignment', meaning: '归一化与时间对齐',
          role: '统一动作数值范围，并把动作位置对齐到视频时间。',
          input: 'Action array · statistics · frame range',
          output: 'B × T × 14 normalized actions',
          beginner: '不同机械臂量纲可能差异很大。归一化把各维动作压到统一范围，并确保第 t 个动作对应第 t 个视频位置。',
          technical: '代码优先使用 p01/p99，缺失时回退 min/max；归一化结果裁剪到 [-1, 1]，再按窗口索引装配。',
          tech: 'clip(scale(aₜ, p01, p99), −1, 1)',
          evidence: '固定提交中的动作数据处理代码显示统计量回退、缩放与裁剪逻辑。',
          source: SOURCES.operators
        }),
        node({
          id: 'history-frames', kicker: '04 · ANCHOR', glyph: 'H', tone: 'cyan',
          title: 'History Frame Condition', meaning: '历史帧条件',
          role: '提供已知画面，确定当前视频窗口的生成起点。',
          input: 'Observed video frames · num_history_frames',
          output: 'History frame tensor',
          beginner: '模型先接收已经发生的画面，再从这些画面延续未来。当前公开推理配置使用 9 帧历史。',
          technical: 'scripts/infer.py 组装 history indices；管线检查历史长度，并提取 input_video 的前 H 帧作为已知条件。',
          tech: 'H = 9 in configs/infer/infer.yaml',
          evidence: '历史帧数量和索引逻辑来自公开推理配置与脚本。',
          source: SOURCES.inference
        }),
        node({
          id: 'latent-condition', kicker: '05 · ENCODE', glyph: 'z', tone: 'cyan',
          title: 'History-Conditioned Video Latent', meaning: '历史条件视频潜变量',
          role: '把历史帧编码为 latent 锚点，其余时间位置从噪声开始。',
          input: 'History frames + random noise',
          output: 'Video latent with fixed history region',
          beginner: 'VAE 把画面压缩到视频 latent。已知历史占据前部位置，待生成区域由噪声初始化。',
          technical: '历史帧经 VAE 编码后写入生成 latent；每个去噪步骤都会恢复历史 latent，以约束已知区间。',
          tech: 'z = concat(z_history, ε_future)',
          evidence: '历史编码、latent 写入与逐步恢复逻辑可在动作视频管线中定位。',
          source: SOURCES.pipeline
        }),
        node({
          id: 'window-action-encoder', kicker: '06 · CONDITION', glyph: 'AE', tone: 'violet',
          title: 'Action Encoder', meaning: '动作编码器',
          role: '将 14 维动作映射为上下文嵌入与时序调制嵌入。',
          input: 'B × T × 14 normalized actions',
          output: 'action_emb + action_mod_emb',
          beginner: '动作编码器把低维控制序列翻译成 Video DiT 可以读取的两类条件。',
          technical: 'action_mlp1 逐动作生成 context；首动作复制三次后按四帧拼接为 56 维分组，action_mlp2 再生成 modulation。',
          tech: '14D → context · 4 × 14D → modulation',
          evidence: '两条动作嵌入支路来自 WanVideoActionEncoder 的 forward 实现。',
          source: SOURCES.encoder
        }),
        node({
          id: 'video-dit', kicker: '07 · DENOISE', glyph: 'DiT', tone: 'amber',
          title: 'Wan2.2 Video DiT Denoising', meaning: 'Wan2.2 视频 DiT 去噪',
          role: '联合读取历史 latent、动作条件和扩散时间步，迭代预测未来 latent。',
          input: 'Noisy latent · history anchor · action embeddings · timestep',
          output: 'Denoised future video latent',
          beginner: 'Video DiT 反复去除未来区域的噪声。动作条件会改变每一步的生成方向。',
          technical: '公开推理配置使用 50 个 denoising steps、CFG 1.0 与 bf16；模型同时接收 action context 和 AdaLN-style modulation。',
          tech: 'ε̂θ(zτ | zhistory, action_emb, action_mod_emb, τ)',
          evidence: '模型函数、管线循环和推理配置共同支持该条件去噪链。',
          source: SOURCES.pipeline
        }),
        node({
          id: 'future-video', kicker: '08 · OUTPUT', glyph: '▶', tone: 'mint',
          title: 'Predicted Future Video', meaning: '预测未来视频',
          role: '解码视频 latent，保留历史像素，并提取当前窗口的新生成帧。',
          input: 'Denoised video latent + original history frames',
          output: 'Future RGB video frames',
          beginner: 'VAE 把 latent 还原成视频。最终输出是动作执行后可能出现的未来画面。',
          technical: '管线解码完整窗口后复制已知历史像素；rollout 脚本丢弃历史切片，只追加未来帧。公开输出中没有 robot action。',
          tech: 'decode(z) → RGB · keep frames[H:]',
          evidence: '解码、历史像素覆盖和 future slice 追加逻辑均来自公开管线与 infer.py。',
          status: '公开管线输出视频 · 无 Action Head',
          source: SOURCES.inference
        })
      ])
    }),

    injection: Object.freeze({
      label: 'Inject Action',
      description: '14D ACTIONS → CONTEXT BRANCH + MODULATION BRANCH → CONDITIONED DiT',
      color: 'violet',
      nodes: Object.freeze([
        node({
          id: 'normalized-actions', kicker: '01 · INPUT', glyph: '14D', tone: 'violet',
          title: 'Normalized 14D Actions', meaning: '归一化十四维动作',
          role: '为整个视频窗口提供时间对齐的机器人控制条件。',
          input: 'B × T × 14 robot actions',
          output: 'Normalized action sequence',
          beginner: '每个时间位置都有一个 14 维动作向量。具体维度含义由 action_type 和机器人数据定义。',
          technical: '当前推理配置为 eef_abs / dim 14。动作序列长度需与视频时间结构兼容。',
          tech: 'a ∈ ℝᴮˣᵀˣ¹⁴',
          evidence: '维度、表示与 action_mode 来自 infer.yaml。',
          source: SOURCES.inferenceConfig
        }),
        node({
          id: 'action-encoder', kicker: '02A · CONTEXT', glyph: 'A', tone: 'violet',
          title: 'Action Encoder · Context Branch', meaning: '动作编码器 · 上下文支路',
          role: '逐位置编码动作，形成可被视频 token 读取的条件 context。',
          input: 'Each 14D action',
          output: 'action_context_emb',
          beginner: '上下文支路保留每个动作位置的信息，供 DiT 通过交叉注意力读取。',
          technical: 'action_mlp1 独立处理时间轴上的每个 14D action，并输出 context embedding。',
          tech: 'MLP₁(aₜ) → cₜ',
          evidence: 'action_mlp1 的结构与 forward 调用已在动作编码器源码核验。',
          source: SOURCES.encoder
        }),
        node({
          id: 'group-actions', kicker: '02B · GROUP', glyph: '4×', tone: 'violet',
          title: 'Four-Frame Grouping', meaning: '四帧动作分组',
          role: '把四个相邻动作拼接，使动作时间粒度匹配视频 VAE 压缩组。',
          input: 'B × T × 14 actions',
          output: 'B × ((T+3)/4) × 56 grouped actions',
          beginner: '调制支路先复制开头动作，再每四个动作合成一组，用于对齐压缩后的视频时间 token。',
          technical: '源码将首动作复制 3 次，随后 reshape 为 4 × 14 = 56 维分组。这一支路与逐动作 context 支路并行。',
          tech: 'pad₃(a₀) · group₄ → 56D',
          evidence: '复制、拼接与 reshape 逻辑来自 WanVideoActionEncoder.forward。',
          source: SOURCES.encoder
        }),
        node({
          id: 'cross-attention', kicker: '03A · READ', glyph: 'CA', tone: 'cyan',
          title: 'Cross-Attention Action Context', meaning: '交叉注意力动作上下文',
          role: '将动作 context 提供给 Video DiT，支持视频 token 按需读取动作。',
          input: 'action_context_emb + video tokens',
          output: 'Action-conditioned token interactions',
          beginner: '视频 token 在生成过程中查询动作信息，从而让画面变化与给定控制相关。',
          technical: 'model_fn 将 action_emb 作为额外 context 送入 DiT。它与 modulation 支路在 conditioned blocks 中汇合。',
          tech: 'Attention(Qvideo, Kaction, Vaction)',
          evidence: 'action_emb 的管线传递和模型函数调用来自公开代码。',
          source: SOURCES.pipeline
        }),
        node({
          id: 'modulation-mlp', kicker: '03B · MODULATE', glyph: 'M', tone: 'violet',
          title: 'Action Modulation MLP', meaning: '动作调制 MLP',
          role: '把每组 56 维动作映射到 DiT hidden dimension。',
          input: 'Grouped 56D actions',
          output: 'action_mod_emb',
          beginner: '调制支路生成另一组条件，用于直接改变 Transformer 内部计算参数。',
          technical: 'action_mlp2 处理按四帧分组的动作，并将结果映射到模型 hidden dimension。',
          tech: 'MLP₂(group₄(a)) → mₖ',
          evidence: 'action_mlp2 的结构与输出来自动作编码器源码。',
          source: SOURCES.encoder
        }),
        node({
          id: 'spatial-broadcast', kicker: '04 · BROADCAST', glyph: 'HW', tone: 'cyan',
          title: 'Spatial Broadcast', meaning: '空间广播',
          role: '把每个时间组的动作调制复制到对应组的全部空间 token。',
          input: 'action_mod_emb + spatial token count',
          output: 'Spatio-temporally aligned modulation',
          beginner: '同一时间组的动作会作用于该组画面的所有空间位置。',
          technical: '动作调制按 latent 的空间尺寸展开，使 modulation 与 DiT 的时空 token 布局对齐。',
          tech: 'mₖ → repeat over Hlatent × Wlatent',
          evidence: '空间展开与 token 对齐操作可在模型函数中定位。',
          source: SOURCES.pipeline
        }),
        node({
          id: 'timestep-modulation', kicker: '05 · ADALN', glyph: 'τ+', tone: 'amber',
          title: 'AdaLN Modulation', meaning: '自适应层归一化调制',
          role: '将动作调制与 diffusion timestep 融合，生成 DiT block 的调制参数。',
          input: 'Timestep embedding + broadcast action modulation',
          output: 'Action-aware AdaLN parameters',
          beginner: '动作条件会改变 DiT 每个时间位置的归一化和特征更新方式。',
          technical: 'action_mod_emb 加到 timestep embedding 后投影为六组调制参数。当前公开推理配置 action_mode=adaln。',
          tech: 't_mod = proj(timestep + action_mod) → 6 groups',
          evidence: 'AdaLN 链路由 infer.yaml 和 model_fn_wan_video_action 共同支持。',
          status: 'PUBLIC INFERENCE PATH · adaln',
          source: SOURCES.pipeline
        }),
        node({
          id: 'conditioned-dit', kicker: '06 · MERGE', glyph: 'DiT', tone: 'amber',
          title: 'Conditioned DiT Blocks', meaning: '动作条件化 DiT 模块',
          role: '汇合 context 与 modulation 两条支路，预测未来视频噪声。',
          input: 'Video tokens + action context + AdaLN modulation',
          output: 'Noise prediction for future latent',
          beginner: '两条动作支路在 Video DiT 中共同生效，使给定动作影响未来视频。',
          technical: '当前代码可见路径同时要求 action_emb 与 action_mod_emb。parser 还声明 noise/none；这两种模式缺少当前 Wan2.2 路径的独立运行闭环证据。',
          tech: 'DiT(zτ, context=action_emb, mod=t_mod)',
          evidence: 'adaln 路径有配置与代码对应；noise/none 仅保留声明或训练配置层证据。',
          status: 'adaln 已核验 · noise/none 待运行检查',
          source: SOURCES.parser
        })
      ])
    }),

    rollout: Object.freeze({
      label: 'Autoregressive Chunk Rollout',
      description: 'HISTORY 9 + FUTURE ≤48 → APPEND → REUSE GENERATED FRAMES → REPEAT',
      color: 'mint',
      nodes: Object.freeze([
        node({
          id: 'initial-buffer', kicker: '01 · INIT', glyph: 'f₀', tone: 'cyan',
          title: 'Initial Generated Buffer', meaning: '初始生成缓冲区',
          role: '使用输入视频首帧建立完整预测序列的初始锚点。',
          input: 'First input video frame',
          output: 'generated_frames = [frame₀]',
          beginner: '长视频生成从一个已知首帧开始。后续窗口持续把新画面追加到同一缓冲区。',
          technical: 'infer.py 初始化 generated_frames，并用当前长度决定每轮历史索引和未来范围。',
          tech: 'buffer₀ ← [frame₀]',
          evidence: '缓冲区初始化来自公开推理脚本。',
          source: SOURCES.inference
        }),
        node({
          id: 'history-indices', kicker: '02 · HISTORY', glyph: 'H=9', tone: 'cyan',
          title: 'History Index Selection', meaning: '历史索引选择',
          role: '为本窗口选择首帧锚点和最近生成帧。',
          input: 'Generated frame count + H',
          output: 'History indices for current window',
          beginner: '首轮历史不足时会复制首帧；后续轮次读取最近画面，同时保留开头锚点。',
          technical: '当前公开配置 H=9。脚本根据已有帧数构造 history indices，确保每个窗口都获得固定数量历史条件。',
          tech: 'history = anchor + recent(H−1)',
          evidence: '历史索引分支与边界处理来自 infer.py。',
          source: SOURCES.inference
        }),
        node({
          id: 'action-window', kicker: '03 · ACTIONS', glyph: 'a₁:T', tone: 'violet',
          title: 'Action Window Assembly', meaning: '动作窗口组装',
          role: '组合历史动作和接下来动作，末窗口不足时补齐。',
          input: 'Full action sequence + history indices + future range',
          output: 'Action condition for this window',
          beginner: '每一轮都取出与历史和未来画面对应的动作。episode 尾部不足时重复最后动作。',
          technical: 'action window 同时覆盖 H 个历史位置与最多 48 个新位置，并遵守模型窗口长度。',
          tech: 'Twindow = 57 · H = 9 · Fmax = 48',
          evidence: '动作切片、末尾 padding 和窗口参数来自 infer.py 与 infer.yaml。',
          source: SOURCES.inference
        }),
        node({
          id: 'window-generation', kicker: '04 · GENERATE', glyph: '57', tone: 'amber',
          title: 'Window Generation', meaning: '窗口生成',
          role: '调用动作条件视频管线，生成含历史区和未来区的完整窗口。',
          input: 'History video + action window',
          output: '57-frame conditioned video window',
          beginner: '当前公开配置每轮处理 57 帧，其中 9 帧是历史，最多产生 48 帧新未来。',
          technical: '管线以 50 个去噪步骤生成窗口；窗口的时间长度满足 VAE 对齐条件 4k+1。',
          tech: '57 = 9 history + ≤48 future',
          evidence: '窗口长度、历史长度和去噪参数来自公开推理配置。',
          source: SOURCES.inferenceConfig
        }),
        node({
          id: 'preserve-history', kicker: '05 · PRESERVE', glyph: '⟲H', tone: 'cyan',
          title: 'History Preservation', meaning: '历史条件保持',
          role: '每步恢复历史 latent，解码后再复制已知历史像素。',
          input: 'History latent + denoised latent + original history pixels',
          output: 'Stable known interval in current window',
          beginner: '历史区间已知，管线会反复固定它，减少生成过程改写过去画面。',
          technical: '去噪循环内恢复历史 latent；VAE decode 后还会覆盖前 H 帧像素，形成 latent 与 pixel 两层锚定。',
          tech: 'restore zhistory each denoise step + copy RGB history',
          evidence: '两层历史保持操作可在动作视频管线中定位。',
          source: SOURCES.pipeline
        }),
        node({
          id: 'append-future', kicker: '06 · APPEND', glyph: '+F', tone: 'mint',
          title: 'Future Slice Append', meaning: '未来片段追加',
          role: '移除窗口历史部分，将新未来帧写入全局缓冲区。',
          input: 'Generated window video',
          output: 'Extended generated_frames buffer',
          beginner: '同一窗口里的历史帧不会重复保存，缓冲区只追加这轮新生成的未来画面。',
          technical: 'infer.py 对窗口结果取 [H:] future slice，再按 episode 剩余长度截断并追加。',
          tech: 'buffer ← buffer ⊕ window[H:]',
          evidence: 'future slice 与 append 逻辑来自公开推理脚本。',
          source: SOURCES.inference
        }),
        node({
          id: 'repeat-rollout', kicker: '07 · REPEAT', glyph: '↻', tone: 'mint',
          title: 'Repeat Until Episode End', meaning: '循环至 episode 结束',
          role: '把生成帧作为下一窗口历史，持续展开预测序列。',
          input: 'Updated buffer + remaining actions',
          output: 'Complete predicted frame sequence',
          beginner: '上一轮的未来会成为下一轮的历史。这个循环可生成超过单窗口长度的视频。',
          technical: '自回归依赖会传播预测误差。代码实现历史锚定；技术报告和长时定量消融尚未公开。',
          tech: 'generated futureₖ → historyₖ₊₁',
          evidence: '循环机制有代码证据；长时稳定性结论缺少公开技术报告与本地复现。',
          evidenceLevel: 'OPEN QUESTION', pending: true,
          status: '代码链已核验 · 漂移幅度待评估',
          source: SOURCES.inference
        }),
        node({
          id: 'save-video', kicker: '08 · SAVE', glyph: 'MP4', tone: 'mint',
          title: 'Save Predicted Video', meaning: '保存预测视频',
          role: '按配置的保存帧率将完整预测序列写为 MP4。',
          input: 'Complete predicted frames',
          output: 'episode{index}.mp4',
          beginner: '公开脚本把预测帧保存为视频文件。24 FPS 表示视频播放和写出帧率。',
          technical: 'save_video 使用配置中的 output_fps=24。该参数不代表机器人控制频率。',
          tech: 'encode MP4 · output_fps = 24',
          evidence: '输出路径和保存参数来自 infer.py 与 infer.yaml。',
          source: SOURCES.inference
        })
      ])
    }),

    evidence: Object.freeze({
      label: 'Evidence & System Boundary',
      description: 'RELEASED EVIDENCE → VERIFIED CAPABILITY → OPEN BOUNDARIES',
      color: 'amber',
      nodes: Object.freeze([
        node({
          id: 'officialIdentity', kicker: '01 · IDENTITY', glyph: 'BWM', tone: 'cyan',
          title: 'Action-Conditioned Video World Model', meaning: '动作条件视频世界模型',
          role: '根据历史画面和给定动作轨迹预测视觉未来。',
          input: 'History frames + given robot actions',
          output: 'Predicted future video',
          beginner: 'BWM 用动作作为条件，模拟这些动作执行后可能出现的画面。',
          technical: '官方仓库将 BWM 定位为基于 Wan2.2-TI2V-5B 的机器人操作视频世界模型。',
          tech: '(o₁:ₕ, a₁:ₜ) → ôₕ₊₁:ₜ',
          evidence: '身份与用途来自官方 README；模型能力边界由公开推理代码交叉核验。',
          evidenceLevel: 'OFFICIAL CLAIM',
          status: '官方项目身份',
          source: SOURCES.readme
        }),
        node({
          id: 'modelCardProfile', kicker: '02 · MODEL CARD', glyph: 'HF', tone: 'violet',
          title: 'Released Model Profile', meaning: '公开模型资料',
          role: '记录公开权重、基座、目标分辨率与帧数。',
          input: 'Official Hugging Face model card',
          output: 'Base/model/checkpoint metadata',
          beginner: '模型卡列出 Wan2.2-TI2V-5B 基座、480×640、81 帧和约 10.1 GB 的 step-12000 权重。',
          technical: '模型卡摘要为 Trainable DiT + Action Encoder。模型卡参数与仓库当前 infer.yaml 的 672×896 / 57 帧属于不同来源配置。',
          tech: '480×640 · 81 frames · step-12000.safetensors',
          evidence: '字段来自官方 Hugging Face 模型卡与文件树。',
          evidenceLevel: 'MODEL CARD',
          status: '权重可下载 · 本项目未下载',
          source: SOURCES.modelCard
        }),
        node({
          id: 'releasedInference', kicker: '03 · RELEASED', glyph: 'CODE', tone: 'mint',
          title: 'Released Inference Pipeline', meaning: '已公开推理管线',
          role: '把历史视频和给定动作转换为未来视频。',
          input: 'Video + action file + base/checkpoint weights',
          output: 'Autoregressive predicted MP4',
          beginner: '仓库已公开模型定义、推理脚本、配置和权重入口。',
          technical: '本项目完成固定提交的静态代码审计；尚未下载 10.1 GB 权重，也未执行 GPU 推理。',
          tech: 'code inspected · weights not fetched · inference not rerun',
          evidence: '公开文件存在且主推理链可定位。运行结果仍需环境与权重验证。',
          status: 'CODE VERIFIED · NOT REPRODUCED',
          source: SOURCES.inference
        }),
        node({
          id: 'outputBoundary', kicker: '04 · OUTPUT', glyph: 'VIDEO', tone: 'coral',
          title: 'Released Output Boundary', meaning: '公开输出边界',
          role: '限定当前公开 BWM 的职责范围，防止把条件生成解释为动作决策。',
          input: 'Given candidate action trajectory',
          output: 'Future video only',
          beginner: '当前公开推理管线消费动作并生成视频。动作由外部系统提供。',
          technical: '公开模型路径没有 Policy、Planner、Reward、Cost 或 Action Head。规划系统可在外部提出多组动作，再调用 BWM 预测后果。',
          tech: 'No Policy · No Planner · No Reward · No Cost · No Action Head',
          evidence: '静态代码审计未发现上述模块进入公开推理输出链。',
          status: '系统边界已核验',
          source: SOURCES.pipeline
        }),
        node({
          id: 'worldArenaEvidence', kicker: '05 · BENCHMARK', glyph: 'WA', tone: 'amber',
          title: 'WorldArena Evidence', meaning: 'WorldArena 基准证据',
          role: '提供感知与功能维度的官方评测对象和指标记录。',
          input: 'WorldArena benchmark submissions',
          output: 'Named benchmark metrics and leaderboard claims',
          beginner: 'WorldArena 评价视频的视觉质量、动作交互和轨迹等维度。官方仓库展示 BLM 与 BWM-Fast 的排名主张。',
          technical: '公开结果 JSON 含 BLM 指标；公开 checkpoint 与 BLM/BWM-Fast 各赛道对象的精确对应关系尚未建立。',
          tech: 'perceptual metrics + functional metrics',
          evidence: '基准定义和结果来自 WorldArena 官方仓库；排名解释保留对象名称边界。',
          evidenceLevel: 'BENCHMARK SOURCE',
          status: '官方基准来源 · checkpoint 对应待确认',
          source: SOURCES.worldArena
        }),
        node({
          id: 'trainingFiles', kicker: '06 · TRAINING', glyph: 'FILES', tone: 'violet',
          title: 'Training Files Present', meaning: '训练入口文件已出现',
          role: '记录仓库中可见的训练脚本和训练配置。',
          input: 'scripts/train.py + train configs',
          output: 'Static training entrypoint evidence',
          beginner: '仓库目录中已经包含训练脚本和配置；README 仍将训练代码标为待发布。',
          technical: '配置给出 dit,action_encoder、bf16、lr 5e-5、batch 1、gradient accumulation 8 等示例。完整数据准备和端到端复现说明仍缺。',
          tech: 'files-present · documentation-incomplete',
          evidence: '文件存在属于代码事实；发布成熟度仍受 README TODO 与缺失复现说明约束。',
          evidenceLevel: 'OPEN QUESTION', pending: true,
          status: 'files-present / run-not-passed',
          source: SOURCES.trainConfig
        }),
        node({
          id: 'signatureGap', kicker: '07 · CODE GAP', glyph: '!', tone: 'coral',
          title: 'Training Entrypoint Signature Gap', meaning: '训练入口函数签名不一致',
          role: '标记当前公开训练入口中的静态调用风险。',
          input: 'scripts/train.py call + pipeline builder signature',
          output: 'Reproduction blocker candidate',
          beginner: '训练脚本向构建函数传入 args，但当前函数签名没有这个参数。直接运行可能在这里报错。',
          technical: 'scripts/train.py 调用 build_wan_video_action_pipeline(..., args=args)，固定提交中函数定义未声明 args。该差异尚未通过运行测试确认修复路径。',
          tech: 'caller passes args= · callee has no args parameter',
          evidence: '固定提交的调用点与函数定义可直接比对。',
          evidenceLevel: 'OPEN QUESTION', pending: true,
          status: 'STATIC MISMATCH · RUN NOT PASSED',
          source: SOURCES.train
        }),
        node({
          id: 'technicalReport', kicker: '08 · PENDING', glyph: 'PDF?', tone: 'amber',
          title: 'Technical Report Pending', meaning: '技术报告待发布',
          role: '限定架构细节、训练方法、消融和长时稳定性结论的证据强度。',
          input: 'Official README release status',
          output: 'Open research questions',
          beginner: '目前可以从代码理解工程链路；完整方法论和消融证据仍需等待技术报告。',
          technical: '缺失项包括完整训练协议、数据规模、action mode 消融、长时 rollout 稳定性和公开权重与榜单对象的精确对应。',
          tech: 'technical report TODO · no local benchmark reproduction',
          evidence: '官方 README 仍显示 technical report 和 training release TODO。',
          evidenceLevel: 'OPEN QUESTION', pending: true,
          status: 'TECHNICAL REPORT PENDING',
          source: SOURCES.readme
        })
      ])
    })
  });

  const byId = (id) => document.getElementById(id);
  const firstById = (...ids) => ids.map(byId).find(Boolean) || null;
  const canvas = byId('flowCanvas');
  if (!canvas) return;

  const stage = byId('flowStage');
  const tabs = [...document.querySelectorAll('.flow-tab[data-flow]')];
  const termCards = [...document.querySelectorAll('.term-card[data-term-flow][data-term-node]')];
  const layerButtons = [...document.querySelectorAll('[data-layer]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentFlow = flows.window ? 'window' : Object.keys(flows)[0];
  let currentStep = 0;
  let currentLayer = 'beginner';
  let timer = null;

  function currentNode() {
    return flows[currentFlow].nodes[currentStep];
  }

  function stop() {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
    const play = byId('playPause');
    if (play) {
      play.textContent = '播放流程';
      play.setAttribute('aria-pressed', 'false');
    }
  }

  function renderFlows() {
    canvas.replaceChildren();
    Object.entries(flows).forEach(([key, flow]) => {
      const panel = document.createElement('section');
      panel.className = `flow-panel${key === currentFlow ? ' is-active' : ''}`;
      panel.id = `panel-${key}`;
      panel.dataset.flow = key;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `tab-${key}`);
      panel.setAttribute('aria-label', `${flow.label} 技术流程`);
      panel.style.setProperty('--panel-color', tones[flow.color]);

      const lane = document.createElement('div');
      lane.className = 'lane-kicker';
      const laneTitle = document.createElement('strong');
      laneTitle.textContent = flow.label;
      const laneDescription = document.createElement('span');
      laneDescription.textContent = flow.description;
      lane.append(laneTitle, laneDescription);

      const track = document.createElement('div');
      track.className = 'flow-track';
      flow.nodes.forEach((item, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `flow-node${item.pending ? ' is-pending' : ''}`;
        button.dataset.node = item.id;
        button.dataset.step = String(index);
        button.style.setProperty('--node', tones[item.tone]);
        button.setAttribute('aria-label', `${item.title}，${item.meaning}`);

        const glyph = document.createElement('span');
        glyph.className = 'node-glyph';
        glyph.textContent = item.glyph;
        const kicker = document.createElement('small');
        kicker.textContent = item.kicker;
        const title = document.createElement('strong');
        title.textContent = item.title;
        const meaning = document.createElement('span');
        meaning.textContent = item.meaning;
        const role = document.createElement('em');
        role.textContent = item.role;
        const technical = document.createElement('code');
        technical.textContent = item.tech;
        button.append(glyph, kicker, title, meaning, role, technical);
        button.addEventListener('click', () => setStep(index));
        track.append(button);

        if (index < flow.nodes.length - 1) {
          const arrow = document.createElement('span');
          arrow.className = 'flow-arrow';
          arrow.dataset.edge = String(index + 1);
          arrow.style.setProperty('--arrow', tones[flow.color]);
          arrow.setAttribute('aria-hidden', 'true');
          track.append(arrow);
        }
      });

      panel.append(lane, track);
      canvas.append(panel);
    });
  }

  function updateDetails(item) {
    const detail = byId('detailPanel');
    if (detail) detail.style.setProperty('--detail', tones[item.tone]);
    const values = [
      [['detailFlow'], flows[currentFlow].label],
      [['detailEvidenceLevel', 'evidenceLevel'], item.evidenceLevel],
      [['detailLabel'], `${item.kicker} · ${currentLayer === 'technical' ? 'TECHNICAL VIEW' : 'BEGINNER VIEW'}`],
      [['detailTitle'], item.title],
      [['detailMeaning'], item.meaning],
      [['detailSummary'], currentLayer === 'technical' ? item.technical : item.beginner],
      [['detailInput'], item.input],
      [['detailOutput'], item.output],
      [['detailRole'], item.role],
      [['detailEvidence'], item.evidence],
      [['detailStatus'], item.status]
    ];
    values.forEach(([ids, value]) => {
      const target = firstById(...ids);
      if (target) target.textContent = value;
    });

    const evidenceLevel = firstById('detailEvidenceLevel', 'evidenceLevel');
    if (evidenceLevel) evidenceLevel.classList.toggle('pending', item.pending || item.evidenceLevel === 'OPEN QUESTION');
    const statusDot = document.querySelector('#detailPanel .status-dot');
    if (statusDot) statusDot.classList.toggle('pending', item.pending || item.evidenceLevel === 'OPEN QUESTION');
    const source = firstById('detailSource', 'detailLink');
    if (source) {
      source.href = item.source;
      source.setAttribute('aria-label', `查看 ${item.title} 的来源证据`);
    }
  }

  function update() {
    const flow = flows[currentFlow];
    const item = currentNode();
    document.querySelectorAll('.flow-panel').forEach((panel) => {
      const activePanel = panel.dataset.flow === currentFlow;
      panel.classList.toggle('is-active', activePanel);
      panel.hidden = !activePanel;
      if (!activePanel) return;
      panel.querySelectorAll('.flow-node').forEach((element, index) => {
        element.classList.toggle('is-past', index < currentStep);
        element.classList.toggle('is-active', index === currentStep);
        element.setAttribute('aria-current', index === currentStep ? 'step' : 'false');
      });
      panel.querySelectorAll('.flow-arrow').forEach((element, index) => {
        element.classList.toggle('is-past', index < currentStep);
        element.classList.toggle('is-active', index === currentStep - 1);
      });
    });

    tabs.forEach((tab) => {
      const active = tab.dataset.flow === currentFlow;
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    termCards.forEach((card) => {
      const active = card.dataset.termFlow === currentFlow && card.dataset.termNode === item.id;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', String(active));
    });
    const counter = byId('stepCounter');
    if (counter) counter.textContent = `${String(currentStep + 1).padStart(2, '0')} / ${String(flow.nodes.length).padStart(2, '0')}`;
    if (stage) {
      stage.dataset.currentFlow = currentFlow;
      stage.dataset.currentNode = item.id;
      stage.dataset.layer = currentLayer;
    }
    updateDetails(item);
    window.dispatchEvent(new CustomEvent('boundlessflowchange', { detail: { flow: currentFlow, step: currentStep, node: item.id, layer: currentLayer } }));
  }

  function setStep(index) {
    const maximum = flows[currentFlow].nodes.length - 1;
    currentStep = Math.max(0, Math.min(index, maximum));
    update();
    if (timer !== null && currentStep === maximum) stop();
  }

  function switchFlow(name, preserveStep = false) {
    if (!flows[name]) return;
    stop();
    currentFlow = name;
    if (!preserveStep) currentStep = 0;
    currentStep = Math.min(currentStep, flows[currentFlow].nodes.length - 1);
    update();
  }

  function play() {
    if (timer !== null) {
      stop();
      return;
    }
    const finalStep = flows[currentFlow].nodes.length - 1;
    if (currentStep === finalStep) currentStep = 0;
    update();
    const playButton = byId('playPause');
    if (playButton) {
      playButton.textContent = '暂停流程';
      playButton.setAttribute('aria-pressed', 'true');
    }
    const interval = reducedMotion.matches ? 2300 : 1500;
    timer = window.setInterval(() => {
      if (currentStep >= flows[currentFlow].nodes.length - 1) {
        stop();
        return;
      }
      currentStep += 1;
      update();
    }, interval);
  }

  function setLayer(layer) {
    if (layer !== 'beginner' && layer !== 'technical') return;
    currentLayer = layer;
    document.body.classList.toggle('technical-mode', layer === 'technical');
    layerButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.layer === layer)));
    update();
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => switchFlow(tab.dataset.flow)));
  termCards.forEach((card) => card.addEventListener('click', () => {
    const flowName = card.dataset.termFlow;
    const itemIndex = flows[flowName]?.nodes.findIndex((item) => item.id === card.dataset.termNode) ?? -1;
    if (itemIndex < 0) return;
    switchFlow(flowName);
    setStep(itemIndex);
    stage?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }));
  layerButtons.forEach((button) => button.addEventListener('click', () => setLayer(button.dataset.layer)));
  byId('prevStep')?.addEventListener('click', () => setStep(currentStep - 1));
  byId('nextStep')?.addEventListener('click', () => setStep(currentStep + 1));
  byId('playPause')?.addEventListener('click', play);

  const boundaryButtons = [...document.querySelectorAll('[data-boundary-mode]')];
  const planningExtension = document.querySelector('[data-boundary-view="planning"]');
  boundaryButtons.forEach((button) => button.addEventListener('click', () => {
    const showPlanning = button.dataset.boundaryMode === 'planning';
    boundaryButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    if (planningExtension) planningExtension.hidden = !showPlanning;
  }));

  const parameterButtons = [...document.querySelectorAll('[data-parameter-source]')];
  const parameterTable = parameterButtons[0]?.closest('.learning-section')?.querySelector('table');
  const parameterColumns = Object.freeze({ 'model-card': 1, inference: 2, training: 3, environment: 4 });
  parameterButtons.forEach((button) => button.addEventListener('click', () => {
    const selected = button.dataset.parameterSource;
    parameterButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    if (!parameterTable) return;
    [...parameterTable.rows].forEach((row) => {
      [...row.cells].forEach((cell, index) => {
        cell.hidden = selected !== 'all' && index !== 0 && index !== parameterColumns[selected];
      });
    });
  }));

  const evidenceButtons = [...document.querySelectorAll('[data-evidence-filter]')];
  const evidenceSection = evidenceButtons[0]?.closest('.learning-section');
  const evidenceCards = [...(evidenceSection?.querySelectorAll('[data-evidence-kind]') || [])];
  evidenceButtons.forEach((button) => button.addEventListener('click', () => {
    const selected = button.dataset.evidenceFilter;
    evidenceButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    evidenceCards.forEach((card) => card.classList.toggle('is-filtered-out', selected !== 'all' && card.dataset.evidenceKind !== selected));
  }));

  const actionModeButtons = [...document.querySelectorAll('[data-action-mode]')];
  const actionModeRows = [...document.querySelectorAll('[data-action-mode-row]')];
  const actionModeNote = byId('actionModeNote');
  const actionModeNotes = Object.freeze({
    all: '默认展示三种声明模式；当前公开推理链仅完成 adaln 的代码闭环核验。',
    adaln: 'adaln 同时使用动作上下文与时序调制，属于当前公开推理配置的代码可见路径。',
    noise: 'noise 在解析器与训练配置中出现；当前 Wan2.2 推理函数缺少独立 noise 分支的运行闭环证据。',
    none: 'none 在解析器中可选；当前模型函数仍要求两类动作 embedding，action-free 链路尚未闭合。'
  });
  actionModeButtons.forEach((button) => button.addEventListener('click', () => {
    const selected = button.dataset.actionMode;
    actionModeButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    actionModeRows.forEach((row) => {
      const active = selected === 'all' || row.dataset.actionModeRow === selected;
      row.classList.toggle('is-filtered-out', !active);
      row.classList.toggle('is-selected', selected !== 'all' && row.dataset.actionModeRow === selected);
    });
    if (actionModeNote) actionModeNote.textContent = actionModeNotes[selected] || actionModeNotes.all;
  }));

  const rolloutWindow = byId('rolloutWindow');
  const rolloutWindowLabel = byId('rolloutWindowLabel');
  const rolloutBufferCount = byId('rolloutBufferCount');
  const rolloutRisk = byId('rolloutRisk');
  const rolloutSource = byId('rolloutSource');
  const rolloutRiskLabels = Object.freeze([
    '起始窗口 · 风险开始传播',
    '一次反馈依赖 · 误差可进入下一轮',
    '多窗口依赖 · 需要监测漂移',
    '长时 rollout · 缺少公开量化消融',
    '持续累积区间 · 仅示意风险增长'
  ]);
  function updateRolloutInspector() {
    if (!rolloutWindow) return;
    const windowIndex = Number(rolloutWindow.value);
    if (rolloutWindowLabel) rolloutWindowLabel.textContent = String(windowIndex).padStart(2, '0');
    if (rolloutBufferCount) rolloutBufferCount.textContent = `最多 ${1 + windowIndex * 48} 帧`;
    if (rolloutRisk) rolloutRisk.textContent = rolloutRiskLabels[windowIndex - 1];
    if (rolloutSource) rolloutSource.textContent = windowIndex === 1 ? 'Observed Frames' : `Generated Frames · Window ${String(windowIndex - 1).padStart(2, '0')}`;
  }
  rolloutWindow?.addEventListener('input', updateRolloutInspector);
  updateRolloutInspector();

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target?.isContentEditable) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setStep(currentStep + 1);
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setStep(currentStep - 1);
    }
    if (event.key === 'Escape') stop();
  });

  reducedMotion.addEventListener?.('change', () => {
    if (timer !== null) {
      stop();
      play();
    }
  });

  window.boundlessFlow = Object.freeze({
    flows,
    sources: SOURCES,
    switchFlow,
    setStep,
    setLayer,
    stop,
    getState: () => Object.freeze({ flow: currentFlow, step: currentStep, node: currentNode().id, layer: currentLayer, playing: timer !== null })
  });

  renderFlows();
  setLayer('beginner');
})();
