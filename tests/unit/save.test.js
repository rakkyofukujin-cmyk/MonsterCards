import { describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  SAVE_KEY,
  SAVE_VERSION,
  createSave,
  loadSave,
  recordResult,
  writeSave,
} from '../../src/game/save.js';
import { memoryStorage } from './helpers.js';

const stored = (value) => memoryStorage({ [SAVE_KEY]: JSON.stringify(value) });

describe('セーブデータ', () => {
  it('データがなければ、0勝0敗と初期デッキ分のコレクションで始まる', () => {
    const save = loadSave(memoryStorage());
    expect(save.record).toEqual({ win: 0, lose: 0, draw: 0 });
    expect(Object.values(save.collection).reduce((a, b) => a + b)).toBe(20);
  });

  it('保存した記録とコレクションが引き継がれる', () => {
    const storage = memoryStorage();
    let save = recordResult(createSave(), 'win', 'flameDragon');
    save = recordResult(save, 'lose');
    expect(writeSave(storage, save)).toBe(true);
    const loaded = loadSave(storage);
    expect(loaded).toEqual(save);
    expect(loaded.record).toEqual({ win: 1, lose: 1, draw: 0 });
    expect(loaded.collection.flameDragon).toBe(2);
  });

  it('版番号がなく項目の欠けた古いデータでも、残っている記録を使って開ける', () => {
    const save = loadSave(stored({ record: { win: 3, lose: 2 }, collection: { boltWolf: 5 } }));
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.record).toEqual({ win: 3, lose: 2, draw: 0 });
    expect(save.collection).toEqual({ ...createSave().collection, boltWolf: 5 });
  });

  it('おかしな値は初期値に直す', () => {
    const save = loadSave(stored({ record: { win: -1, lose: 'x', draw: 1.5 }, collection: [] }));
    expect(save).toEqual(createSave());
  });

  it('新しい版の知らない項目やカードを消さない', () => {
    const newer = { ...createSave(), version: 9, decks: ['a'] };
    newer.collection.futureCard = 1;
    expect(loadSave(stored(newer))).toEqual(newer);
  });

  it.each(['{こわれた', '[]', 'null', '1'])('読めないデータ %s は退避して始める', (raw) => {
    const storage = memoryStorage({ [SAVE_KEY]: raw });
    expect(loadSave(storage)).toEqual(createSave());
    expect(storage.getItem(BACKUP_KEY)).toBe(raw);
  });

  it('保存が使えないブラウザでも止まらない', () => {
    expect(loadSave(null)).toEqual(createSave());
    expect(writeSave(null, createSave())).toBe(false);
  });
});
