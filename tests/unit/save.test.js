import { describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  SAVE_KEY,
  SAVE_VERSION,
  createSave,
  loadSave,
  nextPack,
  pickFromPack,
  recordResult,
  writeSave,
} from '../../src/game/save.js';
import { STARTER_DECK } from '../../src/game/deck.js';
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
    const pack = ['flameDragon', 'boltWolf', 'boltWolf', 'dropSlime', 'rockGolem'];
    let save = pickFromPack(recordResult(createSave(), 'win', pack), pack, 'flameDragon');
    save = recordResult(save, 'lose');
    expect(writeSave(storage, save)).toBe(true);
    const loaded = loadSave(storage);
    expect(loaded).toEqual(save);
    expect(loaded.record).toEqual({ win: 1, lose: 1, draw: 0 });
    expect(loaded.collection.flameDragon).toBe(2);
  });

  it('パックは選ぶまで保存され、選んだ1枚だけが増える', () => {
    const pack = ['seaKing', 'boltWolf', 'boltWolf', 'dropSlime', 'rockGolem'];
    const storage = memoryStorage();
    writeSave(storage, recordResult(createSave(), 'win', pack));
    const save = loadSave(storage);
    expect(nextPack(save)).toEqual(pack);
    expect(save.collection).toEqual(createSave().collection);

    const picked = pickFromPack(save, pack, 'boltWolf');
    expect(picked.collection).toEqual({ ...save.collection, boltWolf: 3 });
    expect(nextPack(picked)).toBeNull();
    // 同じパックから2枚目は選べない。パックにないカードも選べない
    expect(pickFromPack(picked, pack, 'seaKing')).toBe(picked);
    expect(pickFromPack(save, pack, 'flameDragon')).toBe(save);
  });

  it('版1のデータは、初期デッキと足りないカードを補って開ける', () => {
    const v1 = {
      version: 1,
      record: { win: 1, lose: 0, draw: 0 },
      collection: { flameLizard: 3, whirlTurtle: 1 },
    };
    const save = loadSave(stored(v1));
    expect(save).toMatchObject({ version: SAVE_VERSION, deck: STARTER_DECK, pendingPacks: [] });
    expect(save.record.win).toBe(1);
    expect(save.collection).toMatchObject({ flameLizard: 3, whirlTurtle: 2, emberBat: 1 });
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
