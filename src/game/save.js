import { STARTER_DECK_COUNTS } from './balance.js';

export const SAVE_KEY = 'monstercards.save';
export const BACKUP_KEY = 'monstercards.save.backup';
export const SAVE_VERSION = 1;

export const createSave = () => ({
  version: SAVE_VERSION,
  record: { win: 0, lose: 0, draw: 0 },
  collection: { ...STARTER_DECK_COUNTS },
});

const isObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const toCount = (value, fallback) =>
  Number.isSafeInteger(value) && value >= 0 ? value : fallback;

/**
 * 古い版・項目の欠けたデータを今の形にそろえる。
 * 知らない項目やカードは消さずに残す（新しい版のデータを壊さないため）。
 */
export function normalizeSave(data) {
  if (!isObject(data)) return createSave();
  const base = createSave();
  const record = isObject(data.record) ? data.record : {};
  const collection = isObject(data.collection) ? data.collection : {};
  const normalized = {
    ...data,
    version: Math.max(SAVE_VERSION, toCount(data.version, 0)),
    record: { ...record },
    collection: { ...base.collection },
  };
  for (const key of Object.keys(base.record)) {
    normalized.record[key] = toCount(record[key], 0);
  }
  for (const [id, count] of Object.entries(collection)) {
    normalized.collection[id] = toCount(count, base.collection[id] ?? 0);
  }
  return normalized;
}

export function loadSave(storage) {
  let raw = null;
  try {
    raw = storage.getItem(SAVE_KEY);
    if (raw === null) return createSave();
    const data = JSON.parse(raw);
    if (!isObject(data)) throw new Error('セーブデータの形が違います');
    return normalizeSave(data);
  } catch {
    // 読めないデータは上書きされる前に退避しておく
    if (raw !== null) {
      try {
        storage.setItem(BACKUP_KEY, raw);
      } catch {
        // 退避できなくてもゲームは続ける
      }
    }
    return createSave();
  }
}

/** 保存できたら true。容量不足やプライベートモードでは false。 */
export function writeSave(storage, save) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

/** 対戦結果を記録する。rewardCardId があればコレクションに加える。 */
export function recordResult(save, result, rewardCardId = null) {
  const next = {
    ...save,
    record: { ...save.record, [result]: save.record[result] + 1 },
  };
  if (rewardCardId) {
    next.collection = {
      ...save.collection,
      [rewardCardId]: (save.collection[rewardCardId] ?? 0) + 1,
    };
  }
  return next;
}
