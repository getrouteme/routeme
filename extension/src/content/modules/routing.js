// ══════════════════════════════════════════
// MODEL PICKING (with file awareness)
// ══════════════════════════════════════════

const FILE_TASK_RANKINGS = {
  code:     ['claude', 'gpt4o', 'deepseek', 'gemini-pro', 'gpt4o-mini'],
  analysis: ['claude', 'gpt4o', 'deepseek', 'gemini-pro'],
  image:    ['gpt4o', 'gemini-pro', 'claude', 'gemini-flash'],
  video:    ['gemini-pro'],
  document: ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash'],
  audio:    ['gemini-pro', 'gpt4o'],
  general:  ['claude', 'gpt4o', 'gemini-pro', 'deepseek'],
};

async function pickModel(classification, configuredModels, currentModel) {
  const { taskType, complexity, confidence } = classification;
  const UNCERTAIN_THRESHOLD = 0.60;
  const attachmentInfo = detectAttachments();
  const fileContext = analyzeFileContext(attachmentInfo);

  if (confidence < UNCERTAIN_THRESHOLD && !fileContext) {
    return { model: currentModel, reason: 'Uncertain — staying on current model', shouldSwitch: false };
  }

  // ── File-based routing (takes priority when files are present) ──
  if (fileContext) {
    let eligible = configuredModels;

    if (fileContext.requireVision) {
      eligible = eligible.filter(m => MODEL_INFO[m]?.vision);
    }
    if (fileContext.requireFiles) {
      eligible = eligible.filter(m => MODEL_INFO[m]?.files || MODEL_INFO[m]?.vision);
    }

    if (eligible.length === 0) {
      return { model: currentModel, reason: 'No model supports this file type', shouldSwitch: false };
    }

    if (fileContext.sizeTier === 'large') {
      eligible = eligible.filter(m => MODEL_INFO[m]?.tier === 'premium' || MODEL_INFO[m]?.tier === 'budget');
      if (eligible.length === 0) eligible = configuredModels;
    }

    if (fileContext.fileTaskType === 'image' && fileContext.sizeTier === 'small') {
      const freeVision = eligible.find(m => MODEL_INFO[m]?.tier === 'free' && MODEL_INFO[m]?.vision);
      if (freeVision && freeVision !== currentModel) {
        return { model: freeVision, reason: `Small image → ${MODEL_INFO[freeVision]?.name} (free vision)`, shouldSwitch: true };
      }
    }

    const fileRanking = FILE_TASK_RANKINGS[fileContext.fileTaskType] || FILE_TASK_RANKINGS.general;
    const bestForFile = fileRanking.find(m => eligible.includes(m));

    if (bestForFile && bestForFile !== currentModel) {
      const fileNames = fileContext.files.map(f => f.ext || '?').join(', ');
      return { model: bestForFile, reason: `${fileContext.fileTaskType} file (${fileNames}) → ${MODEL_INFO[bestForFile]?.name}`, shouldSwitch: true };
    }

    return { model: currentModel, reason: 'Already on best model for this file type', shouldSwitch: false };
  }

  // ── Text-only routing (original logic) ──
  // Filter out models that resolve to the same site (e.g. gemini-flash when on gemini)
  const currentUrl = currentModel && MODEL_INFO[currentModel]?.url;
  let eligible = configuredModels.filter(m => {
    if (m === currentModel) return false;
    if (currentUrl && MODEL_INFO[m]?.url === currentUrl) return false;
    return true;
  });

  if (complexity === 'simple') {
    // No-login models first for frictionless first experience, then login-required
    const cheapOrder = ['gpt4o-mini', 'copilot', 'duckai', 'meta-ai', 'grok', 'huggingchat', 'perplexity', 'gemini-flash', 'groq', 'deepseek', 'mistral'];
    for (const m of cheapOrder) {
      if (!eligible.includes(m) || m === currentModel) continue;
      if (!(await isModelAvailable(m))) {
        log(` ${m} still rate-limited, skipping`);
        continue;
      }
      const info = MODEL_INFO[m];
      if (info?.dailyLimit) {
        const used = await getUsageToday(m);
        if (used >= info.dailyLimit * 0.9) {
          log(` ${m} near daily limit (${used}/${info.dailyLimit}), skipping`);
          continue;
        }
      }
      return { model: m, reason: `Simple ${taskType} → save premium tokens`, shouldSwitch: true };
    }
    return { model: currentModel, reason: 'No cheaper model available', shouldSwitch: false };
  }

  const ranking = TASK_RANKINGS[taskType] || TASK_RANKINGS.general;
  let bestAvailable = null;
  for (const m of ranking) {
    if (!eligible.includes(m)) continue;
    if (!(await isModelAvailable(m))) continue;
    bestAvailable = m;
    break;
  }

  if (bestAvailable && bestAvailable !== currentModel) {
    return { model: bestAvailable, reason: `Best for ${taskType}: ${MODEL_INFO[bestAvailable]?.name}`, shouldSwitch: true };
  }

  return { model: currentModel, reason: 'Already on the best model', shouldSwitch: false };
}
