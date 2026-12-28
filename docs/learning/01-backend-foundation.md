# 里程碑 1 教學：後端基礎與註冊登入

讀完後，你應該能說明：一個註冊請求經過哪些地方、每一層為什麼存在，以及資料怎麼安全地存進資料庫。

建議先依 [README](../../README.md) 把專案跑起來，邊看邊操作。

## 1. 這個階段做了什麼

| 任務 | 成果 | 主要位置 |
| --- | --- | --- |
| 001 專案骨架 | npm workspaces、Docker 的 MySQL、環境變數檢查 | 根目錄、`backend/src/config/` |
| 002 品質檢查 | ESLint、Prettier、測試、GitHub Actions | `backend/test/`、`.github/` |
| 003 資料表 | 三張資料表與第一個 migration | `*.entity.ts`、`backend/src/database/` |
| 004 API 共通基礎 | 統一的驗證、回應過濾、錯誤格式、Swagger | `backend/src/common/` |
| 005 登入 | 註冊、登入、登出、取得目前使用者 | `backend/src/auth/`、`backend/src/users/` |

順序是由下往上：先有資料庫，再有資料表，再有所有 API 共用的規則，最後才是功能。這樣寫註冊功能時，不必同時煩惱錯誤格式。

## 2. Docker：為什麼不直接安裝 MySQL

| 名詞 | 意思 | 類比 |
| --- | --- | --- |
| Image | 包好程式與環境的唯讀範本，例如 `mysql:9.7` | npm 上的套件 |
| Container | 由 image 執行起來的程式，可以隨時刪掉重建 | 執行中的 process |
| Volume | 獨立於 container 的儲存空間 | 外接硬碟 |

好處是每台電腦、CI 與你的環境版本完全相同，不用時也能乾淨移除。

看 `docker-compose.yml` 的三個設定：

- **`ports: 127.0.0.1:3306:3306`**：把你電腦的 3306 接到容器的 3306。前面的 `127.0.0.1` 表示只有你的電腦能連，同一個 Wi-Fi 的人連不到。
- **`volumes: mysql-data`**：資料放在 volume，所以 `docker compose down` 刪掉容器後資料還在。加上 `-v` 才會連資料一起刪除。
- **`healthcheck`**：容器「啟動」不等於 MySQL「可以使用」。它會反覆嘗試登入，成功才算就緒。

## 3. 資料庫：Entity、Migration、限制

### Entity 是描述，Migration 才是動作

`user.entity.ts` 用 TypeScript 描述「資料表應該長什麼樣子」。真正改變資料庫的是 migration 裡的 SQL。

為什麼不讓 TypeORM 自動同步（`synchronize: true`）？假設你把 `name` 改名成 `title`，自動同步可能判斷為「刪除 `name`、新增 `title`」，資料就不見了。Migration 讓你在執行前先看到 SQL，也能像 Git 一樣追蹤每次變更。

已執行的 migration 會記錄在資料庫的 `migrations` 表，所以重複執行 `npm run db:migrate` 不會出錯。

### 讓資料庫守住規則

| 限制 | 用在哪裡 | 防止什麼 |
| --- | --- | --- |
| `UNIQUE` | `users.email` | 同一個 email 註冊兩次 |
| `FOREIGN KEY` | `wishlist_items.user_id` | 地點屬於不存在的使用者 |
| `ON DELETE SET NULL` | `wishlist_items.collection_id` | 刪除清單時誤刪地點 |
| `NOT NULL` | 必填欄位 | 缺少必要資料 |

為什麼程式已經檢查，資料庫還要限制？以註冊為例，直覺的寫法是「先查 email 是否存在，沒有才新增」。但兩個請求同時進來時：

```text
請求 A：查詢 → 沒有
請求 B：查詢 → 沒有
請求 A：新增 → 成功
請求 B：新增 → 也成功，資料重複
```

這叫 **race condition**，單人測試時幾乎不會遇到。所以 `users.service.ts` 不先查詢，而是直接新增，由 `UNIQUE` 拒絕第二筆，再把資料庫錯誤轉成 409。`auth.test.ts` 有一個同時送出兩個請求的測試。

## 4. NestJS：先理解依賴注入

看 `auth.service.ts`：

```ts
constructor(
  private readonly users: UsersService,
  private readonly jwt: JwtService,
  private readonly config: ConfigService<Env, true>,
) {}
```

這裡沒有任何 `new UsersService(...)`。你只宣告「我需要什麼」，由 NestJS 建立並傳進來，這就是依賴注入（DI）。

可以把它想成 React 的 Context：元件用 `useContext` 取得需要的東西，不關心是誰提供的。差別是 NestJS 在啟動時就把所有依賴接好，少了一個會直接啟動失敗。

- **Provider**：可以被注入的 class，通常是 Service。
- **Module**：把相關的 provider 與 controller 放在一起，並決定哪些對外開放。`UsersModule` 必須 `exports: [UsersService]`，`AuthModule` 才能使用。

實際好處在測試：可以把某個 service 換成假的，不用改動使用它的程式。

## 5. 一個註冊請求的完整旅程

前端送出：

```http
POST /api/auth/register
{ "email": " Me@Example.com ", "username": "Ian", "password": "correct-horse" }
```

```text
Express 解析 JSON 與 cookie
  ↓
① Guard        有沒有資格進來？           auth.guard.ts
  ↓
② Pipe         資料格式正確嗎？           validation.pipe.ts
  ↓
③ Controller   呼叫誰、回傳什麼           auth.controller.ts
  ↓
④ Service      業務規則                   auth.service.ts
  ↓
⑤ Repository   轉成 SQL                   users.service.ts
  ↓
MySQL
  ↓
⑥ Interceptor  過濾回應欄位               common.module.ts
  ↓
瀏覽器收到 201 與 cookie

任何一步拋出錯誤 → ⑦ Exception Filter 統一格式
```

1. **Guard**：預設所有 API 都需要登入。註冊標記了 `@Public()`，所以放行。
2. **Pipe**：用 `shared/src/auth.ts` 的 `registerSchema` 驗證。email 會變成 `me@example.com`；多傳 `userId` 之類的欄位會被拒絕。前端表單之後會用同一份 schema。
3. **Controller**：只處理 HTTP 的事情，例如呼叫 service、設定 cookie。
4. **Service**：檢查是否開放註冊，並把密碼轉成雜湊。這裡不知道 HTTP request 的存在，所以容易重複使用。
5. **Repository**：TypeORM 產生 `INSERT`，並對每個值做跳脫處理，使用者輸入不會被當成 SQL 執行（避免 SQL injection）。
6. **Interceptor**：依 `userSchema` 只留下 `id`、`email`、`username`。Service 回傳的物件其實含有 `passwordHash`，在這裡被移除。
7. **Exception Filter**：email 重複時回應 409 與 `EMAIL_TAKEN`。未預期的錯誤只寫入後端 log，前端只會看到「系統發生錯誤」。

對前端來說，Guard 像路由守衛，Interceptor 像 axios interceptor，Filter 像 Error Boundary。

## 6. 登入的設計

### 密碼：雜湊不是加密

加密可以還原，雜湊不行。登入時是把輸入的密碼再算一次並比對，沒有人能從資料庫看出原始密碼。

使用 argon2id，因為它刻意設計得慢，而且耗費記憶體。SHA-256 太快，資料外洩後攻擊者可以快速大量猜測。每個密碼還會加上隨機的 salt，所以兩個人用相同密碼，雜湊也不同。

### JWT：簽章不是加密

JWT 的內容任何人都能解開閱讀，但沒有 `JWT_SECRET` 就無法偽造簽章。所以裡面只放使用者 id，不放敏感資料。

| | JWT（目前做法） | Session 存在資料庫 |
| --- | --- | --- |
| 驗證時 | 只驗簽章，不查資料庫 | 每次查資料庫 |
| 立即撤銷 | 做不到，要等到期 | 刪除那筆資料即可 |

選 JWT 是依照你的原計畫。坦白說，以這個專案的規模，session 也完全合適，而且能立即登出所有裝置。如果之後要公開營運，值得重新比較。

### 為什麼放在 httpOnly cookie

JavaScript 讀不到 httpOnly cookie，所以網站若有 XSS 漏洞，token 不會直接被偷走。代價是瀏覽器會自動帶上 cookie，需要防範 CSRF，也就是別的網站冒用你的登入狀態送出請求。目前用 `SameSite=Lax` 與只接受 JSON 來防範。

### 兩個容易忽略的細節

- **錯誤訊息相同**：帳號不存在與密碼錯誤都顯示「Email 或密碼錯誤」。帳號不存在時仍會做一次雜湊比對，避免從回應速度看出差別。
- **登入次數以「IP + email」計算**：只看 email，任何人都能故意輸錯來鎖住你的帳號；只看 IP，同一個網路的人會互相影響。

## 7. 自己動手驗證

### 用 Swagger

1. 開啟 <http://localhost:3000/api/docs>，展開 `POST /api/auth/register`，按 **Try it out**。
2. 填入 email、名稱與至少 8 個字的密碼，按 **Execute**，應該看到 201。
3. 執行 `GET /api/auth/me`，應該看到自己的資料。你沒有手動帶 token，是瀏覽器自動送出 cookie。
4. 執行 logout，再執行一次 `me`，應該變成 401。
5. 開啟 DevTools 的 Application → Cookies，登入後可以看到 `access_token`。在 Console 輸入 `document.cookie`，裡面不會有它。

### 看資料庫

```bash
docker compose exec mysql sh -c 'MYSQL_PWD=$MYSQL_PASSWORD mysql -u$MYSQL_USER $MYSQL_DATABASE'
```

```sql
SHOW TABLES;
SELECT id, email, password_hash FROM users;
SHOW CREATE TABLE wishlist_items;
```

輸入 `exit` 離開。

### 故意弄壞它

改完看結果，再改回來。這是理解每一層用途最快的方法。

1. 把 `auth.controller.ts` 中 `register` 的 `@Public()` 拿掉。註冊會變成 401，因為預設需要登入。
2. 在 `userSchema` 刪除 `username`。回應會少一個欄位，但資料庫不受影響。
3. 把 `.env` 的 `JWT_SECRET` 改成別的值並重啟。原本的登入會失效，因為簽章對不上。

第 2 項改完後執行 `npm run test:integration`，看看是哪個測試抓到問題。

## 8. 目前的限制

- 登入次數記在記憶體，重新啟動就歸零。
- 註冊沒有次數限制，也不驗證 email 是否真的屬於本人。上線前要關閉註冊或補強。
- 登出只清除瀏覽器的 cookie；已被複製走的 token 在 7 天內仍然有效。

## 9. 檢查自己是否理解

1. 為什麼 email 重複要由資料庫檢查，而不是先查詢再新增？
2. `UsersService` 回傳的物件含有 `passwordHash`，為什麼前端看不到？
3. 忘記在新的 API 加上登入檢查，會發生什麼事？

<details>
<summary>參考答案</summary>

1. 兩個請求可能同時查詢並都得到「不存在」。只有資料庫的 `UNIQUE` 能保證唯一。
2. Interceptor 依 `userSchema` 過濾回應，沒有列出的欄位會被移除。
3. 仍然需要登入。Guard 套用到所有 API，只有標記 `@Public()` 的例外。

</details>

## 下一個里程碑

任務 006 到 009 會完成清單、地點、搜尋與統計的 API。重點是**資料隔離**：如何確保你永遠讀不到別人的資料，以及怎麼用測試證明。
