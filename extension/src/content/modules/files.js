// ══════════════════════════════════════════
// FILE / ATTACHMENT DETECTION
// ══════════════════════════════════════════

const FILE_CATEGORIES = {
  code: [
    '.py','.js','.ts','.jsx','.tsx','.java','.cpp','.c','.h','.hpp','.rs','.go',
    '.rb','.php','.swift','.kt','.kts','.cs','.scala','.zig','.lua','.r','.sql',
    '.sh','.bash','.zsh','.ps1','.bat','.cmd',
    '.json','.yaml','.yml','.toml','.xml','.env','.ini','.cfg',
    '.dockerfile','.makefile','.cmake','.gradle','.cargo',
    '.xcodeproj','.xcworkspace','.sln','.csproj','.pom',
    '.gitignore','.eslintrc','.prettierrc','.babelrc',
    '.proto','.graphql','.gql','.wasm','.wat',
  ],
  data: [
    '.csv','.tsv','.xlsx','.xls','.parquet','.sqlite','.db','.ndjson','.jsonl',
  ],
  document: [
    '.pdf','.doc','.docx','.txt','.md','.rtf','.tex','.epub','.odt','.pages',
    '.ppt','.pptx','.key',
  ],
  image: [
    '.jpg','.jpeg','.png','.gif','.webp','.svg','.bmp','.tiff','.tif','.heic','.heif','.ico',
  ],
  video: [
    '.mp4','.mov','.avi','.mkv','.webm','.flv','.wmv','.m4v',
  ],
  audio: [
    '.mp3','.wav','.ogg','.flac','.aac','.m4a','.wma',
  ],
  archive: [
    '.zip','.tar','.gz','.rar','.7z','.bz2','.xz','.tgz',
  ],
};

function categorizeFile(filename) {
  if (!filename) return { category: 'unknown', ext: null };
  const lower = filename.toLowerCase();
  const extMatch = lower.match(/(\.[a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : null;
  for (const [category, extensions] of Object.entries(FILE_CATEGORIES)) {
    if (ext && extensions.includes(ext)) return { category, ext };
  }
  return { category: 'unknown', ext };
}

function parseSizeStr(str) {
  if (!str) return null;
  const match = str.match(/([\d.]+)\s*(bytes?|kb|mb|gb)/i);
  if (!match) return null;
  const num = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  if (unit.startsWith('byte')) return num;
  if (unit === 'kb') return num * 1024;
  if (unit === 'mb') return num * 1024 * 1024;
  if (unit === 'gb') return num * 1024 * 1024 * 1024;
  return null;
}

function detectAttachments() {
  const files = [];

  if (currentSite === 'claude') {
    document.querySelectorAll('[data-testid="file-thumbnail"], .file-pill, [class*="uploaded-file"], [class*="file-preview"], [class*="attachment"]').forEach(el => {
      const text = el.textContent || el.getAttribute('aria-label') || '';
      const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
      const name = nameMatch ? nameMatch[1].trim() : null;
      const sizeMatch = text.match(/([\d.]+\s*(?:bytes?|KB|MB|GB))/i);
      const sizeBytes = sizeMatch ? parseSizeStr(sizeMatch[1]) : null;
      const { category, ext } = categorizeFile(name);
      files.push({ name, category, ext, sizeBytes });
    });
  }

  if (currentSite === 'chatgpt') {
    document.querySelectorAll('[class*="attachment"], [data-testid*="attachment"], [class*="uploaded"]').forEach(el => {
      const text = el.textContent || el.getAttribute('aria-label') || '';
      const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
      const name = nameMatch ? nameMatch[1].trim() : null;
      const sizeMatch = text.match(/([\d.]+\s*(?:bytes?|KB|MB|GB))/i);
      const sizeBytes = sizeMatch ? parseSizeStr(sizeMatch[1]) : null;
      const { category, ext } = categorizeFile(name);
      files.push({ name, category, ext, sizeBytes });
    });
  }

  if (currentSite === 'gemini') {
    document.querySelectorAll('[class*="attachment"], [class*="uploaded"], [class*="chip"]').forEach(el => {
      const text = el.textContent || el.getAttribute('aria-label') || '';
      const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
      const name = nameMatch ? nameMatch[1].trim() : null;
      const { category, ext } = categorizeFile(name);
      files.push({ name, category, ext, sizeBytes: null });
    });
  }

  // Generic fallback for other sites
  if (files.length === 0 && ['deepseek', 'grok', 'mistral', 'groq'].includes(currentSite)) {
    document.querySelectorAll('[class*="file"], [class*="attachment"], [class*="upload"]').forEach(el => {
      const text = el.textContent || '';
      const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
      const name = nameMatch ? nameMatch[1].trim() : null;
      if (name) {
        const { category, ext } = categorizeFile(name);
        files.push({ name, category, ext, sizeBytes: null });
      }
    });
  }

  return { hasFiles: files.length > 0, files };
}

function analyzeFileContext(attachmentInfo) {
  if (!attachmentInfo.hasFiles) return null;

  const { files } = attachmentInfo;
  const categories = files.map(f => f.category);
  const totalSize = files.reduce((sum, f) => sum + (f.sizeBytes || 0), 0);
  const hasKnownSize = files.some(f => f.sizeBytes !== null);

  let sizeTier = 'unknown';
  if (hasKnownSize) {
    if (totalSize < 500 * 1024) sizeTier = 'small';
    else if (totalSize < 5 * 1024 * 1024) sizeTier = 'medium';
    else sizeTier = 'large';
  }

  let fileTaskType = 'general';
  let requireVision = false;
  let requireFiles = true;

  if (categories.includes('code')) {
    fileTaskType = 'code';
  } else if (categories.includes('data')) {
    fileTaskType = 'analysis';
  } else if (categories.includes('image')) {
    fileTaskType = 'image';
    requireVision = true;
  } else if (categories.includes('video')) {
    fileTaskType = 'video';
    requireVision = true;
  } else if (categories.includes('document')) {
    fileTaskType = 'document';
  } else if (categories.includes('audio')) {
    fileTaskType = 'audio';
  }

  log(` Files detected: ${files.map(f => f.name || '?').join(', ')} | category=${fileTaskType} | sizeTier=${sizeTier}`);
  return { fileTaskType, requireVision, requireFiles, sizeTier, files };
}
