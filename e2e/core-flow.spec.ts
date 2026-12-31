import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from 'playwright/test';

const PASSWORD = 'correct-horse';

/** 每次使用新帳號。資料依使用者隔離，所以測試不會互相影響，也看不到其他帳號的資料。 */
async function register(page: Page): Promise<string> {
  const email = `e2e-${randomUUID()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('使用者名稱').fill('小旅');
  await page.getByLabel('密碼').fill(PASSWORD);
  await page.getByRole('button', { name: '建立帳號' }).click();
  await expect(page.getByRole('heading', { name: '總覽' })).toBeVisible();
  return email;
}

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test('從建立清單到完成旅行，統計隨之更新', async ({ page }) => {
  // 不連到外部網站，由測試提供圖片
  await page.route('https://images.example.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="10" />',
    }),
  );
  await register(page);
  await expect(page.getByText('還沒有任何地點')).toBeVisible();

  await page.getByRole('link', { name: '清單分類' }).click();
  await page.getByRole('button', { name: '新增清單' }).click();
  await page.getByLabel('名稱').fill('2027 日本');
  await page.getByRole('button', { name: '建立' }).click();
  await expect(page.getByRole('link', { name: '2027 日本' })).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.getByRole('link', { name: '願望清單' }).click();
  await page.getByRole('link', { name: '新增第一個地點' }).click();
  await expect(page.getByRole('heading', { name: '新增地點' })).toBeVisible();
  await page.getByLabel('名稱').fill('清水寺');
  await page.getByRole('combobox', { name: '國家' }).fill('日本');
  await page.getByRole('option', { name: '日本' }).click();
  await page.getByLabel('城市').fill('京都');
  await page.getByRole('combobox', { name: '清單' }).click();
  await page.getByRole('option', { name: '2027 日本' }).click();
  await page.getByRole('combobox', { name: '優先順序' }).click();
  await page.getByRole('option', { name: '高' }).click();
  await page.getByLabel('照片網址').fill('https://images.example.com/kyoto.svg');
  await expectNoHorizontalScroll(page);
  await page.getByRole('button', { name: '新增地點' }).click();
  await expect(page.getByRole('heading', { name: '清水寺' })).toBeVisible();
  await expect(page.locator('article img')).toHaveAttribute('referrerpolicy', 'no-referrer');

  // 決定要去：填入日期與預算
  await page.getByRole('link', { name: '編輯' }).click();
  // 詳情頁也有狀態選單，先等換頁完成
  await expect(page.getByRole('heading', { name: '編輯「清水寺」' })).toBeVisible();
  await page.getByRole('combobox', { name: '狀態', exact: true }).click();
  await page.getByRole('option', { name: '已規劃' }).click();
  await page.getByLabel('預計日期').fill('2027-04-01');
  await page.getByLabel('預算').fill('30000');
  await page.getByRole('button', { name: '儲存' }).click();
  await expect(page.getByText('NT$ 30,000')).toBeVisible();
  await expect(page.getByText('2027年4月1日')).toBeVisible();

  // 找到它，並直接在列表標記完成
  await page.getByRole('link', { name: '願望清單', exact: true }).click();
  await page.getByLabel('搜尋').fill('京都');
  await expect(page).toHaveURL(/keyword=/);
  await page.reload();
  await expect(page.getByLabel('搜尋')).toHaveValue('京都');
  await expect(page.getByText('共 1 個地點')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole('combobox', { name: '清水寺的狀態' }).click();
  await page.getByRole('option', { name: '已完成' }).click();
  await expect(page.getByText('「清水寺」已改為已完成')).toBeVisible();

  await page.getByRole('link', { name: '總覽' }).click();
  await expect(page.getByText('收藏了 1 個地點，已經去過 1 個國家。')).toBeVisible();
  await expect(page.getByRole('link', { name: /1\s*已完成/ })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('刪除清單後地點保留並變成未分類，刪除地點後找不到', async ({ page }) => {
  await register(page);
  // 準備資料不是這個測試的重點，直接呼叫 API；登入 cookie 與頁面共用
  const collection = await page.request.post('/api/collections', { data: { name: '家人同行' } });
  const { id: collectionId } = (await collection.json()) as { id: number };
  const item = await page.request.post('/api/wishlist', {
    data: { type: 'COUNTRY', name: '冰島', countryCode: 'IS', collectionId },
  });
  const { id } = (await item.json()) as { id: number };

  await page.goto('/collections');
  await page.getByRole('button', { name: '刪除「家人同行」' }).click();
  await expect(page.getByText('清單內的 1 個地點會保留，並變成未分類。')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: '刪除' }).click();
  await expect(page.getByText('還沒有任何清單')).toBeVisible();

  await page.goto(`/wishlist/${id}`);
  await expect(page.getByText('未分類')).toBeVisible();
  await page.getByRole('button', { name: '刪除' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '刪除' }).click();
  await expect(page.getByText('還沒有任何地點')).toBeVisible();
  await page.goto(`/wishlist/${id}`);
  await expect(page.getByText('找不到這個頁面')).toBeVisible();
});

test('登出後無法進入內頁，重新登入後回到原本的頁面', async ({ page }) => {
  const email = await register(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: '總覽' })).toBeVisible();
  await page.getByRole('button', { name: '登出' }).click();
  await expect(page.getByRole('heading', { name: '登入' })).toBeVisible();

  await page.goto('/wishlist?status=PLANNED');
  await expect(page.getByRole('heading', { name: '登入' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('密碼').fill(PASSWORD);
  await page.getByRole('button', { name: '登入' }).click();
  await expect(page).toHaveURL(/\/wishlist\?status=PLANNED$/);
});
