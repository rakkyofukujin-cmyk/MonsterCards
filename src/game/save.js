import { STARTER_DECK_COUNTS } from './balance.js';
import { isKnownCard } from './cards.js';
import { STARTER_DECK } from './deck.js';

export const SAVE_KEY = 'monstercards.save';
export const BACKUP_KEY = 'monstercards.save.backup';
export const SAVE_VERSION = 2;

export const createSave = () => ({
  version: SAVE_VERSION,
  record: { win: 0, lose: 0, draw: 0 },
  collection: { ...STARTER_DECK_COUNTS },
  deck: [...STARTER_DECK],
  pendingPacks: [], // もらったあと、まだ1枚選んでいないパック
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
    deck: Array.isArray(data.deck) ? data.deck : base.deck,
    pendingPacks: Array.isArray(data.pendingPacks) ? data.pendingPacks.filter(Array.isArray) : [],
  };
  for (const key of Object.keys(base.record)) {
    normalized.record[key] = toCount(record[key], 0);
  }
  for (const [id, count] of Object.entries(collection)) {
    // カードは減らないので、初期デッキの分は必ず持っている（初期デッキが変わった古いデータも補う）
    const owned = base.collection[id] ?? 0;
    normalized.collection[id] = Math.max(toCount(count, owned), owned);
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

/** 対戦結果を記録する。pack があれば、選んでいないパックとして加える。 */
export function recordResult(save, result, pack = null) {
  return {
    ...save,
    record: { ...save.record, [result]: save.record[result] + 1 },
    pendingPacks: pack ? [...save.pendingPacks, pack] : save.pendingPacks,
  };
}

/** 次に選ぶパック。知らないカード（新しい版のもの）が入ったパックは、消さずに飛ばす。 */
export const nextPack = (save) =>
  save.pendingPacks.find((pack) => pack.length > 0 && pack.every(isKnownCard)) ?? null;

/** パックから1枚選んでコレクションに加え、パックをなくす（残りは手に入らない）。 */
export function pickFromPack(save, pack, cardId) {
  const key = JSON.stringify(pack);
  const index = save.pendingPacks.findIndex((other) => JSON.stringify(other) === key);
  if (index === -1 || !pack.includes(cardId)) return save;
  return {
    ...save,
    collection: { ...save.collection, [cardId]: (save.collection[cardId] ?? 0) + 1 },
    pendingPacks: save.pendingPacks.toSpliced(index, 1),
  };
}
