# 系統架構與資料庫設計

- 狀態：待確認（隨 PR 合併生效）
- 日期：2026-12-24
- 依據：[01 產品需求](./01-product-requirements.md)
- 範圍：系統架構，以及原計畫的 04 資料庫設計。API 細節見 [05 API 規格](./05-api-specification.md)，程式規範見 [AGENTS.md](../AGENTS.md)。

## 1. 整體架構

```text
瀏覽器
  │  同一個來源（same origin）
  ▼
前端入口        開發：Vite dev server　　正式：nginx
  │  /       → React 靜態檔
  │  /api/*  → 轉送到後端
  ▼
NestJS 後端
  │  Guard → 驗證 → Controller → Service → Repository
  ▼
MySQL
```

瀏覽器只會看到一個來源，`/api` 由前端入口轉送。這樣登入 cookie 可以使用 `SameSite=Lax`，也不需要設定 CORS。代價是前後端若部署在不同網域，要另外處理轉送。

地點照片由瀏覽器直接向圖片來源載入，不經過後端。

## 2. 技術選型與版本

版本於 2026-12-24 查詢 npm registry、Docker Hub 與官方文件。實際版本以 lockfile 為準。

| 項目 | 選擇 | 說明 |
| --- | --- | --- |
| Node.js | 24 | React Router 8 需要 22.22 以上，TypeORM 1 在 24 系列需要 24.11 以上。 |
| TypeScript | 6.0.x | npm 最新版是 7.1，但 typescript-eslint 目前只支援到 6.0。等它支援後再升級。 |
| 後端 | NestJS 12、TypeORM 1.1、mysql2 | NestJS 12 的套件只提供 ESM，相對路徑的 import 要寫 `.js` 副檔名。 |
| 資料庫 | MySQL 9.7 LTS | 一般支援到 2031 年，比 8.4 LTS 多兩年。 |
| 前端 | React 19、Vite 8、MUI 9、React Router 8、TanStack Query 5、React Hook Form 7、Zod 4、Zustand 5 | |
| 測試 | Vitest、Supertest、Playwright | NestJS 12 的專案範本已改用 Vitest。 |
| 套件管理 | npm workspaces | 包含 `shared`、`backend`、`frontend` 三個套件，共用根目錄的一份 lockfile。 |

NestJS 12 的範本會附帶 `@nestjs/observe`（遙測服務）與 `@nestjs/mau`（部署服務）。兩者都不在需求內，初始化時移除。

## 3. 專案結構

```text
travellist/
├── shared/
│   └── src/                   前後端共用的 Zod schema、型別、enum
├── backend/
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── config/            環境變數讀取與檢查
│   │   ├── database/          DataSource、migrations/
│   │   ├── common/            錯誤格式、驗證與回應設定、CurrentUser decorator
│   │   ├── auth/
│   │   ├── users/
│   │   ├── wishlist/
│   │   ├── collections/
│   │   └── dashboard/
│   └── test/                  API 整合測試
├── frontend/
│   └── src/
│       ├── app/               router、providers、theme、版面
│       ├── api/               共用 client、query key
│       ├── features/          auth、wishlist、collections、dashboard
│       └── shared/            真正被多個 feature 使用的元件與工具
├── e2e/                       Playwright
├── docs/
├── package.json               npm workspaces 與共用指令
├── docker-compose.yml
├── .env.example
├── AGENTS.md
└── CLAUDE.md
```

### 後端模組

| 模組 | 職責 | 依賴 |
| --- | --- | --- |
| Auth | 註冊、登入、登出、JWT Guard | Users |
| Users | 使用者資料存取，不對外提供 API | 無 |
| Collections | 清單 CRUD、確認清單擁有者 | 無 |
| Wishlist | 地點 CRUD、搜尋與篩選 | Collections |
| Dashboard | 統計查詢 | 直接讀取 WishlistItem 的 Repository |

Service 直接使用 TypeORM 的 Repository，不另外包一層自訂 repository。目前沒有更換 ORM 的需求，多一層只會增加檔案。

## 4. 一個請求的處理順序

以 `PATCH /api/wishlist/12` 為例：

1. **Guard**：從 cookie 取出 JWT 並驗證，得到 `userId`。失敗回應 401。
2. **StandardSchemaValidationPipe**：用 `shared` 的 schema 檢查輸入，出現未定義的欄位就拒絕（`z.strictObject`）。失敗回應 400。
3. **Controller**：只負責接收參數與呼叫 Service。
4. **Service**：以 `id = 12 AND user_id = 目前使用者` 查詢。查不到回應 404，接著套用業務規則並儲存。
5. **Exception Filter**：把所有錯誤轉成同一種格式。

資料隔離的關鍵在第 4 步：**擁有者是查詢條件的一部分**，而不是先查出資料再比對。後者只要漏寫一次檢查就會外洩。

TypeORM 1 的 `find` 條件遇到 `undefined` 預設會拋錯。這個預設必須保留，因為若 `userId` 意外是 `undefined` 而被忽略，查詢會回傳所有人的資料。

## 5. 登入機制

- 密碼以 argon2id 雜湊。長度上限沿用需求文件的 72 個位元組。
- 登入成功後簽發 JWT，內容只有 `sub`（使用者 id）與時間欄位，效期 7 天。
- Cookie 屬性：`HttpOnly`、`SameSite=Lax`、`Path=/api`，正式環境加上 `Secure`。
- Guard 預設套用到所有 API；不需要登入的 API 要明確標記 `@Public()`。漏標的結果是「進不去」，而不是「不小心公開」。

**為什麼不放 localStorage**：網站若有 XSS 漏洞，攻擊者可以讀走 localStorage 裡的 token；httpOnly cookie 讀不到。但 XSS 仍能在頁面上冒用使用者身分發送請求，所以這是降低損害，不是免疫。

**CSRF**：cookie 會自動帶上，因此需要防範跨站請求。做法是 `SameSite=Lax`、寫入只用 POST、PATCH、DELETE，並且只接受 JSON body。GET 不得有副作用。

**登入失敗限制**：每個 IP 加 email 的組合每分鐘最多 10 次，計數存在記憶體。限制是後端重啟會歸零，也不能跨多台主機共用；第一版只有一台，足夠使用。

**帳號不存在時**仍執行一次雜湊比對，避免從回應時間猜出 email 是否註冊過。註冊時會明確告知 email 已被使用，這點仍可用來探測帳號，是為了易用性接受的取捨。

## 6. 資料庫設計

### 6.1 ERD

```mermaid
erDiagram
    users ||--o{ collections : owns
    users ||--o{ wishlist_items : owns
    collections |o--o{ wishlist_items : groups

    users {
        int id PK
        varchar email UK
        varchar username
        varchar password_hash
        datetime created_at
        datetime updated_at
    }
    collections {
        int id PK
        int user_id FK
        varchar name
        varchar description
        datetime created_at
        datetime updated_at
    }
    wishlist_items {
        int id PK
        int user_id FK
        int collection_id FK "nullable"
        enum type
        varchar name
        char country_code
        varchar city "nullable"
        varchar address "nullable"
        varchar description "nullable"
        varchar note "nullable"
        varchar image_url "nullable"
        int budget "nullable"
        date planned_date "nullable"
        enum status
        tinyint priority
        datetime created_at
        datetime updated_at
    }
```

### 6.2 資料表定義

以下是目標結構。實作時由 TypeORM entity 產生 migration，產出的結構必須與此一致。

```sql
CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs NOT NULL,
  username VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE collections (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(500) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_collections_user_name (user_id, name),
  CONSTRAINT fk_collections_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE wishlist_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  collection_id INT UNSIGNED NULL,
  type ENUM('COUNTRY', 'CITY', 'ATTRACTION', 'RESTAURANT') NOT NULL,
  name VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  city VARCHAR(100) NULL,
  address VARCHAR(255) NULL,
  description VARCHAR(2000) NULL,
  note VARCHAR(2000) NULL,
  image_url VARCHAR(2048) NULL,
  budget INT UNSIGNED NULL,
  planned_date DATE NULL,
  status ENUM('WANT_TO_GO', 'PLANNED', 'VISITED') NOT NULL DEFAULT 'WANT_TO_GO',
  priority TINYINT UNSIGNED NOT NULL DEFAULT 2,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_items_user_created (user_id, created_at),
  KEY idx_items_collection (collection_id),
  CONSTRAINT fk_items_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_items_collection FOREIGN KEY (collection_id) REFERENCES collections (id) ON DELETE SET NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
```

### 6.3 設計理由

- **`budget` 用整數，不用原計畫的 Decimal**：需求已定為新台幣整數，整數同樣沒有浮點誤差。DECIMAL 經 TypeORM 讀出會是字串，處處都要轉型。日後支援多幣別時再用 migration 改型別。
- **`planned_date` 用 DATE，程式中以 `YYYY-MM-DD` 字串處理**：旅行日期沒有時區。轉成 JavaScript `Date` 再轉回來，可能差一天。
- **`created_at` 一律存 UTC**，由前端轉成使用者的時區。
- **刪除清單時由外鍵的 `ON DELETE SET NULL` 處理**，地點自動變成未分類，不需要額外程式。
- **外鍵無法保證清單與地點屬於同一人**，所以 Service 寫入前必須檢查清單的擁有者，並以整合測試驗證。
- **Email 由後端轉小寫後儲存**，欄位使用區分重音的定序。一般文字欄位使用 `utf8mb4_0900_ai_ci`，搜尋時不分大小寫。
- **索引只建必要的**：所有查詢都先用 `user_id` 縮小到一個人的資料，通常只有數百筆。每多一個索引，寫入就多一份成本。
- **關鍵字用 `LIKE '%關鍵字%'`**：這種寫法用不到索引，但在單一使用者的資料量下沒有問題。資料變大時再評估全文索引。

### 6.4 Migration

- 任何環境都不開啟 `synchronize`。它會依 entity 直接改資料表，可能刪除欄位與資料。
- 修改 entity 後產生 migration，人工閱讀 SQL 後再提交。
- 已合併的 migration 不修改，要修正就新增一個。

## 7. 前後端共用 Zod

API 輸入與輸出的規則只在 `shared` 套件定義一次，2026-12-24 由專案負責人決定採用：

```text
shared 的 Zod schema
  ├─ 後端：驗證 request、過濾 response、產生 Swagger
  ├─ 前端：驗證表單
  └─ 兩邊：以 z.infer 推導 TypeScript 型別
```

原計畫的「DTO 負責輸入驗證」由這些 schema 取代，不再使用 class-validator。

| 用途 | 做法 |
| --- | --- |
| 驗證 body、query、路徑參數 | 全域 `StandardSchemaValidationPipe`，搭配 `@Body({ schema })`、`@Query({ schema })`、`@Param('id', { schema })` |
| 過濾回應欄位 | 全域 `StandardSchemaSerializerInterceptor`，搭配 `@SerializeOptions({ schema })`；schema 沒有列出的欄位會被移除 |
| Swagger 的回應格式 | `@ApiOkResponse({ standardSchema })`。寫成 `schema` 會輸出錯誤的內容 |
| 前端表單 | `useForm({ resolver: zodResolver(schema) })` |
| 錯誤訊息 | 啟用 Zod 內建的 `zhTW` 語系；使用者常遇到的規則另寫自訂訊息 |

以上都已用 NestJS 12.7.6、Zod 4.6.7、TypeScript 6.0.3 與 Vite 8 實測，包含同一個 `shared` 套件在前後端都能載入。

**`shared` 的界線**：只放 API 輸入輸出的 schema、型別與 enum。不放 TypeORM entity、需要查資料庫的規則或任何機密，因為內容會被打包進公開的前端程式。

**注意 `.partial()` 會保留預設值**：如果用 `createSchema.partial()` 產生 PATCH 的 schema，而新增用的 schema 有 `priority` 預設 2，那麼只修改狀態的請求也會把優先順序改回 2。因此共用的基礎 schema 不寫預設值，只在新增用的 schema 加上。

**取捨**：少維護一份規則，前後端不會不同步。代價是需要 npm workspaces，修改 `shared` 後要重新編譯（開發時由監看模式自動處理），而且多數 NestJS 教學使用 class-validator，查資料時要自行轉換。

## 8. 前端狀態放在哪裡

| 狀態 | 位置 |
| --- | --- |
| 地點、清單、統計、目前使用者 | TanStack Query |
| 搜尋、篩選、排序、頁碼 | 網址的 query string |
| 表單輸入 | React Hook Form |
| 操作結果通知 | Zustand |
| 對話框開關等 | 元件的 `useState` |

依這個分法，第一版真正需要 Zustand 的只有通知。不要把 API 資料複製進 Zustand，否則會有兩份資料需要同步。

國家中文名稱由瀏覽器內建的 `Intl.DisplayNames` 產生，不另外維護整份名單；少數不符合台灣用語的名稱（例如香港、澳門）在前端以小型對照表覆寫。

地點或清單有異動時，要讓地點、清單與 Dashboard 三類 query 一起失效，否則統計數字會與列表不一致。

## 9. 環境變數與機密

- 所有機密只放在專案根目錄的 `.env`，Docker Compose 與後端共用這一份。`.env` 已列在 `.gitignore`。
- `.env.example` 列出全部變數，機密欄位留空。新增變數時必須同步更新。
- 後端啟動時檢查所有變數，缺少必填值或 `JWT_SECRET` 少於 32 個字元就停止啟動，並指出是哪個變數。程式中不得寫入備用的機密值。
- 根目錄的 `.dockerignore` 要排除 `.env`，避免機密被打包進 image。
- **前端沒有機密**：Vite 會把 `VITE_` 開頭的變數寫進公開的 JavaScript 檔，任何人都看得到。第一版前端不需要任何環境變數。
- 正式環境使用部署平台的環境變數或 secret 功能，不上傳 `.env`。
- 機密一旦被推上 GitHub 就視為外洩，必須更換；只刪除檔案沒有用，因為 Git 歷史仍然保留。

## 10. Docker

| 用途 | 指令 | 啟動內容 |
| --- | --- | --- |
| 日常開發 | `docker compose up -d mysql` | 只有 MySQL；前後端在本機用 `npm run` 執行 |
| 完整驗收 | `npm run full:up` | MySQL、後端、nginx 前端，網址為 `http://localhost:8080` |

日常開發不把前後端放進容器，因為 Windows 資料夾掛載到容器後，檔案監看與熱更新較慢，也較難除錯。

- MySQL 資料放在 named volume，port 只綁定 `127.0.0.1`。
- 後端等待 MySQL 健康檢查通過後才啟動。
- MySQL 9 預設的登入方式（`caching_sha2_password`）在未加密的連線上需要向伺服器取得公鑰。後端只對本機位址允許這麼做；連到其他主機時要設定 `DB_SSL_CA_FILE`，以 TLS 連線並驗證伺服器憑證。完整模式使用 MySQL 自動產生的 CA，由 `mysql-ca` 服務複製給後端。
- 後端 port 不對外開放，只能經過 nginx。nginx 覆寫 `X-Forwarded-For`，後端以 `TRUST_PROXY_HOPS=1` 讀取使用者的 IP，供登入次數限制使用。
- 前後端 image 都以專案根目錄為 build context，因為需要一起編譯 `shared`。
- 完整模式啟動時先執行 migration，再啟動後端。

## 11. 測試策略

| 層級 | 工具 | 範圍 |
| --- | --- | --- |
| 單元測試 | Vitest | 有判斷邏輯的函式，例如城市規則、網址檢查 |
| API 整合測試 | Vitest、Supertest、真實 MySQL | 每個 API 的成功、驗證失敗、未登入、存取他人資料 |
| E2E | Playwright | 需求文件第 5 節的核心流程 |

整合測試使用獨立的測試資料庫，不用 SQLite 代替，因為兩者的定序、ENUM 與日期行為不同。重點放在整合測試：這個專案的風險主要在權限與查詢條件，把資料庫 mock 掉就測不到。

GitHub Actions 在每個 PR 執行型別檢查、lint、單元與整合測試，再啟動完整 Docker 環境執行 E2E。

## 12. 已知限制

- 登出無法讓已外洩的 token 失效，最長要等 7 天。更換 `JWT_SECRET` 可以讓所有人立即登出。
- 登入次數限制只適用於單一後端。
- 城市是自由文字，「京都」與「Kyoto」會被視為不同城市。
