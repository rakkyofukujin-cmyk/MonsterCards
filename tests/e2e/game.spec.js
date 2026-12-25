import { expect, test } from '@playwright/test';

const SAVE_KEY = 'monstercards.save';

// 画面のエラーと、横にはみ出すレイアウトは全テストで見つける
const pageErrors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const errors = [];
  pageErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
});
test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page)).toEqual([]);
  await expectNoOverflow(page);
});

async function expectNoOverflow(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

const button = (page, name) => page.getByRole('button', { name });
const hand = (page) => page.getByTestId('hand').getByRole('button');
const readNumber = async (page, testId) =>
  Number((await page.getByTestId(testId).innerText()).match(/\d+/)[0]);

async function playCard(page, index = 0) {
  await hand(page).nth(index).click();
  await button(page, 'このカードを出す').click();
  await button(page, /次のターンへ|結果を見る/).click();
}

/** パックから1枚選び、選んだカードの名前を返す */
async function pickCard(page, index = 0) {
  await expect(page.getByTestId('pack').locator('.card')).toHaveCount(5);
  await expect(button(page, 'このカードをもらう')).toBeDisabled();
  const card = page.getByTestId('pack').locator('.card').nth(index);
  const name = await card.locator('.card-name').innerText();
  await card.click();
  await button(page, 'このカードをもらう').click();
  await expect(page.getByTestId('picked')).toContainText(name);
  await expect(page.getByTestId('pack')).toHaveCount(0);
  return name;
}

const saveWith = (page, data) =>
  page.addInitScript(
    ([key, value]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    [SAVE_KEY, JSON.stringify(data)],
  );

/** 決着まで遊ぶ。何ターンかかったかと、最後のHPを返す。 */
async function playUntilEnd(page) {
  let turns = 0;
  while ((await page.getByTestId('result').count()) === 0) {
    expect(turns).toBeLessThan(10);
    await expect(page.getByTestId('turn')).toHaveText(`ターン ${turns + 1} / 10`);
    const draw = button(page, /^ドロー/);
    if (await draw.isEnabled()) await draw.click();
    await playCard(page);
    turns += 1;
  }
  return {
    turns,
    player: await readNumber(page, 'player-hp'),
    ai: await readNumber(page, 'ai-hp'),
    text: await page.getByTestId('result').innerText(),
  };
}

test('対戦画面に必要な情報が表示される', async ({ page }) => {
  await page.goto('./');
  await button(page, '対戦する').click();
  await expect(page.getByTestId('player-hp')).toHaveText('HP 20 / 20');
  await expect(page.getByTestId('ai-hp')).toHaveText('HP 20 / 20');
  await expect(page.getByTestId('turn')).toHaveText('ターン 1 / 10');
  await expect(page.getByTestId('player-deck')).toHaveText('15');
  await expect(hand(page)).toHaveCount(5);
  await expect(button(page, 'このカードを出す')).toBeDisabled();

  await hand(page).first().click();
  await expect(page.getByTestId('card-detail')).toContainText('に有利');
  await expect(page.getByTestId('card-detail')).toContainText('に不利');
  await button(page, 'このカードを出す').click();

  for (const side of ['player-played', 'ai-played']) {
    await expect(page.getByTestId(side).locator('.card')).toBeVisible();
    await expect(page.getByTestId(side).locator('.affinity')).toHaveText(/有利|不利|互角/);
  }
  // 両者の手札の枚数は、場にカードがある間も見える
  await expect(page.getByTestId('player-hand-count')).toHaveText('4');
  await expect(page.getByTestId('ai-hand-count')).toHaveText('4');
  const names = {};
  for (const side of ['player', 'ai']) {
    names[side] = await page.getByTestId(`${side}-played`).locator('.card-name').innerText();
    await expect(page.getByTestId(`${side}-used`).locator('li')).toHaveCount(0);
  }

  // ターンが終わると場は空になり、出したカードは捨て札に移る
  await button(page, '次のターンへ').click();
  await expect(page.getByTestId('field')).toHaveCount(0);
  await expect(page.getByTestId('turn')).toHaveText('ターン 2 / 10');
  for (const side of ['player', 'ai']) {
    await expect(page.getByTestId(`${side}-used`).locator('li')).toHaveCount(1);
    await expect(page.getByTestId(`${side}-used`)).toContainText(names[side]);
    await expect(page.getByTestId(`${side}-effects`)).toContainText('1連続');
  }
});

test('出すターンによる変化が表示される', async ({ page }) => {
  await page.goto('./');
  await button(page, '対戦する').click();
  await expect(page.getByTestId('stage-info')).toContainText('第1形態');
  await hand(page).first().click();
  const stages = page.getByTestId('stages').locator('li');
  await expect(stages).toHaveCount(3);
  await expect(page.getByTestId('stages').locator('.current')).toContainText('1〜3ターン');
  for (let i = 0; i < 3; i += 1) await playCard(page);
  await expect(page.getByTestId('stage-info')).toContainText('第2形態');
  await hand(page).first().click();
  await expect(page.getByTestId('stages').locator('.current')).toContainText('4〜7ターン');
});

test('ドローは1ターンに1回だけ', async ({ page }) => {
  await page.goto('./');
  await button(page, '対戦する').click();
  const draw = button(page, /^ドロー/);
  await expect(draw).toBeDisabled(); // 手札が5枚ある
  await playCard(page);
  await playCard(page);
  await expect(hand(page)).toHaveCount(3);
  await draw.click();
  await expect(hand(page)).toHaveCount(4);
  await expect(page.getByTestId('player-deck')).toHaveText('14');
  await expect(draw).toBeDisabled();
  await expect(draw).toContainText('このターンは引きました');
  await playCard(page);
  await expect(draw).toBeEnabled();
});

test('決着・再戦・記録の引き継ぎ（HP0と10ターンの両方が出るまで）', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./');
  await button(page, '対戦する').click();

  const record = { win: 0, lose: 0, draw: 0 };
  const seen = { ko: false, turnLimit: false };
  for (let i = 0; i < 40; i += 1) {
    const end = await playUntilEnd(page);
    const result = end.player > end.ai ? 'win' : end.player < end.ai ? 'lose' : 'draw';
    record[result] += 1;
    expect(end.text).toContain({ win: '勝ち', lose: '負け', draw: '引き分け' }[result]);
    await expect(page.getByTestId('pack')).toHaveCount(result === 'win' ? 1 : 0);
    if (result === 'win') await pickCard(page);
    if (Math.min(end.player, end.ai) === 0) {
      seen.ko = true;
    } else {
      expect(end.turns).toBe(10);
      seen.turnLimit = true;
    }
    await expectNoOverflow(page);
    if (seen.ko && seen.turnLimit && record.win > 0 && record.lose > 0) break;

    await button(page, 'もう一度遊ぶ').click();
    await expect(page.getByTestId('turn')).toHaveText('ターン 1 / 10');
    await expect(page.getByTestId('player-hp')).toHaveText('HP 20 / 20');
  }
  expect(seen).toEqual({ ko: true, turnLimit: true });
  expect(record.win).toBeGreaterThan(0);
  expect(record.lose).toBeGreaterThan(0);

  const recordText = `${record.win}勝 ${record.lose}敗 ${record.draw}引き分け`;
  await button(page, 'タイトルへ').click();
  await expect(page.getByTestId('record')).toHaveText(recordText);
  await page.reload();
  await expect(page.getByTestId('record')).toHaveText(recordText);
  await expect(page.getByTestId('collection')).toContainText(`${20 + record.win}枚`);
});

test('デッキの合計とモンスターの数値を確認でき、対戦に戻れる', async ({ page }) => {
  await page.goto('./');
  await button(page, '対戦する').click();
  await playCard(page);
  const hp = await page.getByTestId('player-hp').innerText();

  await button(page, 'デッキ').click();
  await expect(page.getByTestId('deck-totals')).toContainText('合計 100 / 100');
  await expect(page.getByTestId('deck-totals')).toContainText('攻撃 54・回復 16・防御 30');
  await expect(page.getByTestId(/^deck-card-/)).toHaveCount(12);
  await expectNoOverflow(page);

  await button(page, '対戦にもどる').click();
  await expect(page.getByTestId('turn')).toHaveText('ターン 2 / 10');
  await expect(page.getByTestId('player-hp')).toHaveText(hp);

  await button(page, 'タイトル').click();
  await button(page, '対戦のつづき').click();
  await expect(page.getByTestId('turn')).toHaveText('ターン 2 / 10');
});

test('タイプが3枚未満のデッキでは対戦を始められず、直すと始められる', async ({ page }) => {
  await saveWith(page, { version: 2, collection: { rockGolem: 5 } });
  await page.goto('./');
  await button(page, 'デッキを編集する').click();
  const thunder = page.getByTestId('type-thunder');
  await expect(thunder).toContainText('4枚');
  await expect(thunder).toContainText('OK');

  for (let i = 0; i < 2; i += 1) {
    await button(page, 'いなずまオオカミを減らす').click();
    await button(page, 'いわゴーレムを増やす').click();
  }
  await expect(thunder).toContainText('あと1枚');
  await expect(page.getByTestId('deck-errors')).toContainText('雷のカードを3枚以上');
  await expectNoOverflow(page);
  await button(page, 'タイトルにもどる').click();
  await expect(button(page, '対戦する')).toBeDisabled();
  await page.reload(); // 編集したデッキは保存されている
  await expect(button(page, '対戦する')).toBeDisabled();

  await button(page, 'デッキを編集する').click();
  await button(page, 'いわゴーレムを減らす').click();
  await button(page, 'いなずまオオカミを増やす').click();
  await expect(page.getByTestId('deck-errors')).toHaveCount(0);
  await button(page, 'タイトルにもどる').click();
  await button(page, '対戦する').click();
  await expect(hand(page)).toHaveCount(5);
});

test('選んでいないパックは開き直しても残り、1枚だけ手に入る', async ({ page }) => {
  const pack = ['seaKing', 'flameDragon', 'crystalGiant', 'shockSpider', 'boltWolf'];
  await saveWith(page, { version: 2, pendingPacks: [pack] });
  await page.goto('./');
  await page.reload();
  const cards = page.getByTestId('pack').locator('.card');
  await expect(cards.first().getByRole('img', { name: 'レア度6' })).toHaveText('★★★★★★');
  await expect(page.getByTestId('collection')).toContainText('20枚');
  await expectNoOverflow(page);
  expect(await pickCard(page)).toBe('大海の王');
  await expect(page.getByTestId('collection')).toContainText('12種類・21枚');
  await page.reload();
  await expect(page.getByTestId('pack')).toHaveCount(0);
  await expect(page.getByTestId('collection')).toContainText('12種類・21枚');
});

test('古い形のセーブデータで開ける', async ({ page }) => {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [SAVE_KEY, JSON.stringify({ record: { win: 3, lose: 2 } })],
  );
  await page.goto('./');
  await expect(page.getByTestId('record')).toHaveText('3勝 2敗 0引き分け');
  await button(page, '対戦する').click();
  await expect(hand(page)).toHaveCount(5);
});

test('壊れたセーブデータでも開ける', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, '{こわれた'), SAVE_KEY);
  await page.goto('./');
  await expect(page.getByTestId('record')).toHaveText('0勝 0敗 0引き分け');
});
