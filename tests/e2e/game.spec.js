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
}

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
  await expect(page.getByTestId('turn')).toHaveText('ターン 2 / 10');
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
    await expect(page.getByTestId('reward')).toHaveCount(result === 'win' ? 1 : 0);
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
  await expect(page.getByTestId('deck-totals')).toContainText('攻撃 58・回復 16・防御 26');
  await expect(page.getByTestId('deck-card')).toHaveCount(10);
  await expectNoOverflow(page);

  await button(page, '対戦にもどる').click();
  await expect(page.getByTestId('turn')).toHaveText('ターン 2 / 10');
  await expect(page.getByTestId('player-hp')).toHaveText(hp);

  await button(page, 'タイトル').click();
  await button(page, '対戦のつづき').click();
  await expect(page.getByTestId('turn')).toHaveText('ターン 2 / 10');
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
