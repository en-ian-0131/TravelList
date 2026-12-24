# API 規格

- 狀態：待確認（隨 PR 合併生效）
- 日期：2026-12-24
- 依據：[01 產品需求](./01-product-requirements.md)、[03 系統架構](./03-system-architecture.md)

欄位規則的程式定義在 `shared` 的 Zod schema，Swagger（開發環境的 `/api/docs`）由它產生；本文件保留規則與設計決定。兩者不一致時，先確認哪一個正確再修正。

## 1. 共通規則

- 所有路徑以 `/api` 開頭，request 與 response 都是 JSON。
- 除了註冊、登入與登出，所有 API 都需要登入 cookie。
- 時間為 ISO 8601 UTC 字串；`plannedDate` 為 `YYYY-MM-DD`。
- 成功時直接回傳資料，不另外包一層 `data`，因為 HTTP status code 已能表示成功與否。
- 文字欄位先去除頭尾空白再驗證。選填文字欄位為空字串時視為 `null`。密碼不做任何修改。
- 出現未定義的欄位（包含 `userId`）時回應 400。
- PATCH 沒有帶的欄位維持不變；選填欄位傳 `null` 表示清空；必填欄位傳 `null` 回應 400。

### 錯誤格式

```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "輸入資料有誤",
  "fields": [{ "field": "name", "message": "名稱不可空白" }]
}
```

`fields` 只在欄位錯誤時出現，前端用它把錯誤顯示在對應欄位旁。前端依 `code` 判斷情況，不依賴 `message` 的文字。

| Status | code | 情況 |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | 欄位、查詢參數或 id 格式不符 |
| 401 | `UNAUTHENTICATED` | 未登入或登入已過期 |
| 401 | `INVALID_CREDENTIALS` | email 或密碼錯誤 |
| 403 | `REGISTRATION_DISABLED` | 已關閉註冊 |
| 404 | `NOT_FOUND` | 資料不存在，或屬於其他人 |
| 409 | `EMAIL_TAKEN` | email 已被註冊 |
| 409 | `COLLECTION_NAME_TAKEN` | 已有同名清單 |
| 429 | `TOO_MANY_REQUESTS` | 嘗試次數過多 |
| 500 | `INTERNAL_ERROR` | 非預期錯誤；不回傳細節，只寫入後端 log |

## 2. 端點總覽

| Method | 路徑 | 功能 | 成功 |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | 註冊並登入 | 201 |
| POST | `/api/auth/login` | 登入 | 200 |
| POST | `/api/auth/logout` | 登出 | 204 |
| GET | `/api/auth/me` | 目前使用者 | 200 |
| GET | `/api/wishlist` | 地點列表 | 200 |
| POST | `/api/wishlist` | 新增地點 | 201 |
| GET | `/api/wishlist/:id` | 地點詳情 | 200 |
| PATCH | `/api/wishlist/:id` | 修改地點 | 200 |
| DELETE | `/api/wishlist/:id` | 刪除地點 | 204 |
| GET | `/api/collections` | 清單列表 | 200 |
| POST | `/api/collections` | 新增清單 | 201 |
| PATCH | `/api/collections/:id` | 修改清單 | 200 |
| DELETE | `/api/collections/:id` | 刪除清單 | 204 |
| GET | `/api/dashboard/summary` | 統計 | 200 |

與原計畫相比，只新增 `POST /auth/logout`。httpOnly cookie 無法由前端 JavaScript 清除，必須由後端處理。

## 3. Auth

### POST /api/auth/register

```json
{ "email": "me@example.com", "username": "Ian", "password": "correct-horse" }
```

| 欄位 | 規則 |
| --- | --- |
| `email` | 有效 email，最多 254 字，轉小寫後儲存 |
| `username` | 1 到 50 字，可與他人重複 |
| `password` | 8 個字元以上，UTF-8 編碼後最多 72 個位元組 |

成功時設定登入 cookie，並回傳 User：

```json
{ "id": 1, "email": "me@example.com", "username": "Ian" }
```

錯誤：400、403、409 `EMAIL_TAKEN`。

### POST /api/auth/login

輸入 `email` 與 `password`，成功時設定 cookie 並回傳 User。錯誤：400、401 `INVALID_CREDENTIALS`、429。

### POST /api/auth/logout

清除 cookie。未登入時也回應 204，讓前端不必處理例外。

### GET /api/auth/me

回傳 User。前端用它判斷是否已登入。

## 4. Wishlist

### WishlistItem

```json
{
  "id": 12,
  "type": "ATTRACTION",
  "name": "清水寺",
  "countryCode": "JP",
  "city": "京都",
  "address": null,
  "description": null,
  "note": "想在櫻花季去",
  "imageUrl": "https://example.com/kiyomizu.jpg",
  "budget": 30000,
  "plannedDate": "2027-04-01",
  "status": "PLANNED",
  "priority": 3,
  "collection": { "id": 4, "name": "2027 日本" },
  "createdAt": "2026-12-24T08:00:00.000Z",
  "updatedAt": "2026-12-24T08:00:00.000Z"
}
```

`collection` 在未分類時為 `null`。寫入時使用 `collectionId`。

### POST /api/wishlist、PATCH /api/wishlist/:id

| 欄位 | 新增時 | 規則 |
| --- | --- | --- |
| `type` | 必填 | `COUNTRY`、`CITY`、`ATTRACTION`、`RESTAURANT` |
| `name` | 必填 | 1 到 100 字 |
| `countryCode` | 必填 | ISO 3166-1 alpha-2 大寫國碼 |
| `city` | 視類型 | 類型不是 `COUNTRY` 時必填，最多 100 字 |
| `address` | 選填 | 最多 255 字 |
| `description`、`note` | 選填 | 各最多 2,000 字 |
| `imageUrl` | 選填 | `https://` 開頭的有效網址，最多 2,048 字 |
| `budget` | 選填 | 0 到 99,999,999 的整數 |
| `plannedDate` | 選填 | 實際存在的日期 |
| `status` | 預設 `WANT_TO_GO` | `WANT_TO_GO`、`PLANNED`、`VISITED` |
| `priority` | 預設 2 | 1 低、2 中、3 高 |
| `collectionId` | 選填 | 必須是自己的清單 |

城市規則以「修改後的完整資料」判斷：

- 改為 `COUNTRY` 時，後端自動把 `city` 設為 `null`。類型為 `COUNTRY` 時帶入的 `city` 會被忽略。
- 從 `COUNTRY` 改為其他類型但沒有提供 `city`，回應 400，錯誤欄位為 `city`。

`collectionId` 不存在或屬於其他人時，一律回應 400，錯誤欄位為 `collectionId`，訊息相同。這裡不用 404，因為網址指向的地點本身存在，有問題的是欄位的值。

修改狀態也使用這個 PATCH，只帶 `status` 即可。

### GET /api/wishlist

| 參數 | 規則 |
| --- | --- |
| `page` | 從 1 開始，預設 1 |
| `limit` | 1 到 50，預設 12 |
| `keyword` | 最多 100 字；比對名稱、城市、描述、備註 |
| `status`、`type`、`countryCode`、`priority` | 各接受一個值 |
| `collectionId` | 清單 id，或 `none` 表示未分類 |
| `sortBy` | `createdAt`（預設）、`priority`、`plannedDate`、`name` |
| `order` | `DESC`（預設）、`ASC` |

```json
{
  "items": [],
  "meta": { "page": 1, "limit": 12, "total": 0, "totalPages": 0 }
}
```

- 條件之間為「且」。
- `keyword` 中的 `%`、`_`、`\` 需要跳脫，視為一般文字。
- `sortBy` 只接受上述白名單，對應到固定的欄位名稱，不把輸入直接組進 SQL。
- 主要排序相同時再以 `id` 排序，避免換頁時資料重複或遺漏。
- 依 `plannedDate` 排序時，沒有日期的地點不論升冪或降冪都在最後。
- 頁碼超過總頁數時回傳空的 `items`，不視為錯誤。
- 用他人的 `collectionId` 篩選時結果為空。

### GET、DELETE /api/wishlist/:id

不存在或屬於他人時回應 404。

## 5. Collections

```json
{
  "id": 4,
  "name": "2027 日本",
  "description": null,
  "itemCount": 8,
  "createdAt": "2026-12-24T08:00:00.000Z",
  "updatedAt": "2026-12-24T08:00:00.000Z"
}
```

- `GET /api/collections`：回傳 `{ "items": [...] }`，依名稱排序，不分頁。
- `POST`、`PATCH`：`name` 必填，1 到 50 字，同一使用者不可重複；`description` 選填，最多 500 字。重複時回應 409。
- `DELETE`：清單內的地點保留並變成未分類。
- 名稱比對不分大小寫。
- 查看某個清單的地點使用 `GET /api/wishlist?collectionId=4`，不另設 API。

## 6. Dashboard

### GET /api/dashboard/summary

```json
{
  "total": 20,
  "byStatus": { "WANT_TO_GO": 12, "PLANNED": 5, "VISITED": 3 },
  "visitedCountryCount": 2,
  "recentItems": []
}
```

- `byStatus` 永遠包含三個狀態，沒有資料時為 0。
- `visitedCountryCount` 是狀態為 `VISITED` 的地點中，不重複的國家數。
- `recentItems` 為最近新增的 5 個 WishlistItem。
