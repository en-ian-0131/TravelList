# 里程碑 2 教學：清單、地點、搜尋與統計 API

讀完後，你應該能說明：怎麼確保使用者永遠讀不到別人的資料、列表查詢怎麼組成 SQL，以及為什麼 PATCH 比看起來難。

這份教學接續[里程碑 1](./01-backend-foundation.md)，不再重複 Guard、Pipe、Service 等基本概念。

## 1. 這個階段做了什麼

| 任務 | 成果 | 主要位置 |
| --- | --- | --- |
| 006 | 清單新增、修改、刪除、地點數量 | `backend/src/collections/` |
| 007 | 地點新增、詳情、修改、刪除 | `backend/src/wishlist/` |
| 008 | 搜尋、篩選、排序、分頁 | `wishlist.service.ts` 的 `list` |
| 009 | Dashboard 統計 | `backend/src/dashboard/` |

欄位規則都在 `shared/src/`，里程碑 3 的前端表單會直接使用同一份。

資料表在里程碑 1 已經建好，所以這次沒有新的 migration。

## 2. 最重要的觀念：資料隔離

登入只回答「你是誰」（authentication），不回答「這筆資料是不是你的」（authorization）。只做前者時，任何登入的人把網址的 `/wishlist/12` 改成 `/wishlist/13`，就能看到別人的資料。這種漏洞叫 **IDOR**，非常常見，因為功能測試都會通過。

### 兩種寫法

```ts
// 寫法 A：先查再比對
const item = await this.items.findOneBy({ id });
if (item.userId !== userId) throw ...;

// 寫法 B：擁有者是查詢條件（本專案採用）
const item = await this.items.findOneBy({ id, userId });
if (!item) throw AppException.notFound();
```

兩者都正確，但 A 要記得多寫一行檢查，忘記時沒有任何提示。B 的資料根本不會從資料庫出來。修改與刪除也一樣，條件都是 `{ id, userId }`。

`userId` 來自 `@CurrentUserId()`，也就是驗證過的 token，不是來自前端傳的內容。

### 為什麼回應 404，不是 403

403 等於告訴對方「這筆資料存在，只是你不能看」。逐一嘗試 id 就能推測有多少資料。所以「不存在」與「屬於別人」的回應完全相同。

### 容易漏掉的第二條路

把地點放進清單時，前端會傳 `collectionId`。如果只檢查地點是自己的，就可以把地點放進**別人的**清單，再從回應看到對方的清單名稱。

資料庫的外鍵只能保證清單存在，不知道是誰的。所以 `assertCollectionOwned` 會另外檢查。原則是：**請求中的每一個 id 都要確認擁有者，不只網址上的那一個。**

### 怎麼證明有效

`wishlist.test.ts` 會註冊兩個帳號，讓第二個人嘗試讀取、修改、刪除第一個人的資料，再確認資料沒有變動。

測試通過不代表測試有用。我另外故意拿掉四處擁有者相關的保護（讀取地點、刪除地點、修改清單、放進清單），每次都有測試失敗，才確認它們真的抓得到問題。

## 3. 一個列表請求怎麼變成 SQL

```http
GET /api/wishlist?keyword=京都&status=PLANNED&sortBy=plannedDate&order=ASC&page=2
```

1. **Guard** 從 cookie 得到 `userId`。
2. **Pipe** 驗證參數。網址參數都是字串，`"2"` 在這裡變成數字 `2`，沒有傳的 `limit` 補上 12。
3. **Service** 用 QueryBuilder 逐步加上條件。
4. **MySQL** 執行，大致如下：

```sql
SELECT ...
FROM wishlist_items item
LEFT JOIN collections collection ON collection.id = item.collection_id
WHERE item.user_id = 1                       -- 一定存在
  AND item.status = 'PLANNED'                -- 有傳才加
  AND (item.name LIKE '%京都%' OR item.city LIKE '%京都%' OR ...)
ORDER BY item.planned_date IS NULL ASC, item.planned_date ASC, item.id ASC
LIMIT 12 OFFSET 12;
```

同時再執行一次 `COUNT`，算出總筆數與頁數。

這段 SQL 有五個值得注意的地方。

### `LEFT JOIN`，不是 `INNER JOIN`

`INNER JOIN` 只留下兩邊都有的資料，未分類的地點會消失。`LEFT JOIN` 保留左邊全部，沒有清單時填 `NULL`。

### `OR` 外面的括號

`AND` 的優先順序高於 `OR`。少了括號會變成：

```sql
WHERE (user_id = 1 AND name LIKE '%京都%') OR city LIKE '%京都%'
```

後半段沒有 `user_id` 條件，搜尋就會看到**所有人**的資料。一對括號就是資料外洩與否的差別，所以有專門的測試。

### `%` 和 `_` 需要跳脫

`LIKE` 把 `%` 當成任意文字、`_` 當成任意一個字。使用者搜尋「100%」時，應該找到「100% 果汁」，而不是「100 元」。

這和 SQL injection 不同：TypeORM 會處理值的安全，但不知道你想把 `%` 當成一般文字。

### 排序欄位使用白名單

欄位名稱不能像值一樣用參數傳入，若直接把使用者輸入接進 SQL，就有 injection 風險。所以 `sortBy` 只能是四個固定值，再用 `SORT_COLUMNS` 查表得到欄位名稱。

### 最後一定以 `id` 排序

假設 20 個地點的優先順序都是「中」，只依優先順序排序時，MySQL 不保證它們之間的順序。同一筆可能在第 1 頁和第 2 頁都出現，另一筆則從未出現。加上唯一的 `id`，順序才會固定。

## 4. PATCH 為什麼比較難

PATCH 要分辨三種情況：

| 前端傳的內容 | 意思 |
| --- | --- |
| `{}`（沒有 `note`） | 不要動 |
| `{ "note": null }` | 清空 |
| `{ "note": "櫻花季" }` | 改成這個值 |

所以程式不能用 `if (changes.note)` 判斷，否則永遠無法清空。

### 預設值的陷阱

新增時 `priority` 預設為 2。如果 PATCH 的 schema 也帶著預設值，只傳 `{ "status": "VISITED" }` 也會把優先順序改回 2，而且沒有任何錯誤。因此 `shared/src/wishlist.ts` 只在新增用的 schema 加上預設值。

### 有些規則需要看完整資料

「類型不是國家時，城市必填」無法只看 PATCH 的內容判斷。只傳 `{ "type": "CITY" }` 時，合不合法取決於資料庫裡有沒有城市。所以 `update` 會先讀出現有資料，與變更合併後再檢查。

這也說明驗證為何分兩層：

- **Schema**：只看輸入就能判斷的規則，前後端共用。
- **Service**：需要對照資料庫的規則，只能在後端。

## 5. N+1 問題

清單列表要顯示每個清單的地點數量。直覺寫法是：

```ts
const collections = await getCollections();                    // 1 次查詢
for (const c of collections) c.itemCount = await countItems(c); // N 次查詢
```

20 個清單就要查 21 次。資料少時感覺不到，資料變多才突然變慢。

`collections.service.ts` 用 `LEFT JOIN` 加 `GROUP BY` 一次完成：先把清單與地點接在一起，再依清單分組計數。

判斷方法：看到**迴圈裡有 `await` 查詢**，就要懷疑是 N+1。

## 6. Dashboard：讓資料庫計算

```sql
SELECT status, COUNT(*) FROM wishlist_items WHERE user_id = 1 GROUP BY status;
SELECT COUNT(DISTINCT country_code) FROM wishlist_items WHERE user_id = 1 AND status = 'VISITED';
```

不要把所有地點讀到 Node.js 再用 `filter().length` 計算，那會傳輸大量用不到的資料。

`GROUP BY` 有一個陷阱：沒有資料的狀態**不會出現**在結果中，而不是回傳 0。所以程式先準備三個 0，再填入查到的數字。

## 7. 索引：什麼時候需要

索引像書末的關鍵字頁碼。沒有索引時，資料庫要從第一頁翻到最後一頁。

`idx_items_user_created (user_id, created_at)` 能直接找到某個人的資料，而且已依時間排好。可以用 `EXPLAIN` 觀察：

```sql
EXPLAIN SELECT * FROM wishlist_items WHERE user_id = 1 ORDER BY created_at DESC LIMIT 12;
```

`key` 欄位會顯示使用的索引名稱。

為什麼不替 `status`、`country_code` 也加索引？先用 `user_id` 縮小到一個人的幾百筆後，剩下的篩選已經很快；而每個索引都會讓新增與修改變慢，也占用空間。等量測到變慢再加。

## 8. 自己動手驗證

先取得這個里程碑的程式碼，再啟動：

```bash
npm install
npm run db:up
npm run db:migrate
npm run dev
```

### 用 Swagger 走一次完整流程

開啟 <http://localhost:3000/api/docs>。Swagger 預填的範例不能直接送出，請換成下面的內容。

1. `POST /api/auth/register` 註冊，或用已有的帳號登入。
2. `POST /api/collections`：`{ "name": "2027 日本" }`，記下回傳的 `id`。
3. `POST /api/wishlist`，把 `collectionId` 換成剛才的 `id`：

   ```json
   {
     "type": "ATTRACTION",
     "name": "清水寺",
     "countryCode": "JP",
     "city": "京都",
     "budget": 30000,
     "plannedDate": "2027-04-01",
     "priority": 3,
     "collectionId": 1
   }
   ```

4. `PATCH /api/wishlist/{id}`：`{ "status": "VISITED" }`。確認 `priority` 仍然是 3。
5. `GET /api/dashboard/summary`：`VISITED` 與 `visitedCountryCount` 應該都是 1。
6. `DELETE /api/collections/{id}`，再查詢地點：地點還在，`collection` 變成 `null`。

### 親自嘗試偷看別人的資料

開一個無痕視窗，註冊第二個帳號，用第一個帳號的地點 id 執行 `GET /api/wishlist/{id}`，應該得到 404。

### 故意弄壞它

1. 在 `wishlist.service.ts` 的 `findOwned`，把 `where: { id, userId }` 改成 `where: { id }`，再重做上面的偷看實驗。
2. 在 `applyFilters` 拿掉 `(${condition})` 的括號。

每次改完執行 `npm run test:integration`，看看哪個測試失敗，再改回來。

## 9. 目前的限制

- 城市是自由文字，「京都」與「Kyoto」不會互相搜尋到。
- 依名稱排序時，中文使用 MySQL 的 Unicode 規則，不是注音或筆畫順序。
- 兩個分頁同時修改同一個欄位時，後送出的會蓋掉先送出的，沒有提示。個人使用影響不大；若之後做共同編輯，需要加上版本檢查。
- 分頁使用 `OFFSET`，頁數非常深時會變慢。個人收藏的資料量不會遇到。

## 10. 檢查自己是否理解

1. API 已經要求登入，為什麼還會發生資料外洩？
2. 前端傳了 `{ "name": "新名稱" }`，後端怎麼知道不要清空其他欄位？
3. 為什麼不能直接用 `sortBy` 的值組成 `ORDER BY`？

<details>
<summary>參考答案</summary>

1. 登入只確認身分，沒有確認資料屬於誰。必須把 `userId` 放進查詢條件。
2. 沒有傳的欄位不會出現在 `changes` 物件，更新時只寫入有出現的欄位。`null` 才代表清空。
3. 欄位名稱無法當成參數傳遞，直接組合會有 SQL injection 風險。應使用白名單對照。

</details>

## 下一個里程碑

任務 010 到 013 會建立前端，在瀏覽器完成註冊、登入與地點管理。你會看到同一份 Zod schema 如何同時驗證表單與 API。
