/**
 * BYOK Config — manages keys, stack, and preferences.
 * Reads from ~/.byok/config.json
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const CONFIG_DIR = join(homedir(), '.byok');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

const DEFAULT_CONFIG = {
  keys: {},
  stack: [],
  preferences: {
    default_strategy: 'cost-optimize',
    fallback_on_error: true,
    conservative_routing: true,
  },
};

let _config = null;

export function getConfigPath() {
  return CONFIG_FILE;
}

export function loadConfig() {
  if (_config) return _config;

  if (!existsSync(CONFIG_FILE)) {
    _config = { ...DEFAULT_CONFIG };
    return _config;
  }

  try {
    const raw = readFileSync(CONFIG_FILE, 'utf-8');
    _config = JSON.parse(raw);
    return _config;
  } catch (e) {
    console.error(`[BYOK] Failed to read config: ${e.message}`);
    _config = { ...DEFAULT_CONFIG };
    return _config;
  }
}

export function saveConfig(config) {
  mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
  _config = config;
}

export function getKey(provider) {
  const config = loadConfig();
  return config.keys?.[provider] || null;
}

export function getStack() {
  const config = loadConfig();
  return config.stack || [];
}

export function getPreferences() {
  const config = loadConfig();
  return config.preferences || DEFAULT_CONFIG.preferences;
}

/**
 * Add or update a provider key and optionally add models to stack.
 */
export function setKey(provider, apiKey, models = []) {
  const config = loadConfig();
  config.keys = config.keys || {};
  config.keys[provider] = apiKey;

  if (models.length > 0) {
    config.stack = config.stack || [];
    for (const model of models) {
      const existing = config.stack.findIndex(m => m.provider === model.provider && m.model === model.model);
      if (existing >= 0) {
        config.stack[existing] = model;
      } else {
        config.stack.push(model);
      }
    }
  }

  saveConfig(config);
}
