# 里程碑 4 教學：清單、總覽、E2E 測試與 Docker

讀完後，你應該能說明：image 與 container 差在哪裡、一個請求在 Docker 裡經過哪些程式、E2E 測試和前面的測試有什麼不同，以及為什麼「在我的電腦可以跑」不夠。

## 1. 這個階段做了什麼

| 任務 | 成果 | 主要位置 |
| --- | --- | --- |
| 014 | 清單分類頁：新增、編輯、刪除、進入清單的地點 | `frontend/src/features/collections/` |
| 015 | 總覽頁：各狀態數量、去過的國家數、最近新增 | `frontend/src/features/dashboard/` |
| 016 | 用真實瀏覽器自動走完核心流程 | `e2e/` |
| 017 | 一個指令啟動整個網站 | `docker-compose.yml`、兩個 `Dockerfile`、`docker/nginx.conf` |

014 與 015 沿用里程碑 3 的做法，這裡只補充一件事：**地點、清單、統計三種資料會互相影響**。刪除清單會讓地點變成未分類，改狀態會改變統計。所以任何異動都呼叫同一個 `invalidateUserData`，讓三種快取一起過期。逐一判斷「這個操作影響誰」比較省請求，但漏掉一個就會顯示舊數字。

## 2. Docker 基礎：image 與 container

- **Dockerfile**：食譜，寫著怎麼做。
- **Image**：依食譜做好的成品，內容固定，包含程式與執行環境。
- **Container**：從 image 啟動的執行實體，可以隨時刪掉重建。
- **Volume**：獨立於 container 的儲存空間。

Container 刪除時，裡面的檔案也會消失，所以 MySQL 的資料必須放在 volume。執行 `npm run full:down` 會刪除 container，但資料還在。只有加上 `-v` 才會刪除資料。

### Docker 解決什麼問題

程式能不能執行，取決於 Node.js 版本、作業系統、已安裝的套件。你的電腦曾經因為 Node.js 是 22 而不是 24 需要調整，這就是例子。Image 把這些一起打包，任何有 Docker 的機器執行結果都相同。

代價是建置較慢、多一層要理解的東西。所以**日常開發不用完整模式**，只用 Docker 執行 MySQL，前後端照常用 `npm run dev`。

## 3. 完整模式裡有什麼

```text
瀏覽器
  │ http://localhost:8080
  ▼
frontend（nginx）── 網頁檔案：直接回傳
  │ /api/*
  ▼
backend（NestJS :3000）
  │ TLS 加密
  ▼
mysql（:3306）── volume：mysql-data
```

這些 container 在同一個 Docker 網路裡，用**服務名稱**互相連線，例如 `http://backend:3000`。Container 裡的 `localhost` 是指它自己，不是你的電腦，這是初學最常見的錯誤。

後端沒有對外開放 port，只有 nginx 碰得到它。

### 啟動順序

「container 已啟動」不等於「服務已就緒」，MySQL 啟動後還要幾秒才能連線。所以每個服務都有 healthcheck，下一個服務等到檢查通過才啟動：

1. `mysql` 可以查詢。
2. `mysql-ca` 把 MySQL 的 CA 憑證複製給後端，然後結束。它顯示 `Exited (0)` 是正常的。
3. `backend` 先執行 migration，再啟動 API。
4. `frontend` 啟動。

## 4. Dockerfile 的三個重點

### 分階段建置（multi-stage）

編譯需要 TypeScript 等開發工具，執行時不需要。所以先在 `build` 階段編譯，最後的 image 只複製結果。前端的最終 image 連 Node.js 都沒有，因為打包後只是靜態檔案。

### 先複製 `package.json`，再複製程式碼

Docker 會快取每一步，某一步的輸入改變時，才重做它和後面的步驟。程式碼每天都改，套件很少改。先複製套件清單並安裝，改程式碼後重新建置就不必再安裝一次。

### `.dockerignore`

建置時，Docker 能讀到專案資料夾。如果不小心複製了 `.env`，密碼就會留在 image 裡，拿到 image 的人都能取出。這裡採用**白名單**：先排除全部，再放行需要的資料夾。新增檔案時預設不會進入 image。

`docker-compose.yml` 也逐一列出後端需要的變數，沒有直接把整份 `.env` 交給它，因此後端拿不到資料庫的 root 密碼。

## 5. nginx 做的三件事

1. **回傳靜態檔案**。`/assets/` 的檔名含有內容雜湊，內容一變檔名就變，所以可以快取一年；`index.html` 則每次都要確認是否更新。
2. **處理前端路由**。直接開啟 `/wishlist/7` 時，伺服器上沒有這個檔案。`try_files` 會改回傳 `index.html`，再由 React Router 顯示正確頁面。少了這行，首頁正常，但重新整理內頁就會 404。
3. **轉送 `/api`**，和開發時的 Vite 相同。

### 為什麼需要 `trust proxy`

登入次數以「IP + Email」計算。經過 nginx 後，後端看到的 IP 永遠是 nginx 的，所有人會被當成同一個 IP。所以 nginx 把真正的 IP 寫在 `X-Forwarded-For`，後端再讀取它。

但這個 header 任何人都能自己加。如果無條件相信，攻擊者每次換一個假 IP 就能無限嘗試密碼。因此有兩道防護：

- 後端預設不相信，只有設定 `TRUST_PROXY_HOPS=1` 時才讀取。
- nginx **覆寫**這個 header，丟棄使用者自己送來的內容。

兩種情況都有整合測試。我也對完整環境用 11 個不同的假 IP 嘗試登入，第 11 次仍然被擋下。

### 為什麼資料庫連線要加密

MySQL 9 以密碼登入時，若連線沒有加密，就需要額外取得公鑰，過程可能被攔截。TLS 會加密連線，而 CA 憑證讓後端確認對方真的是這台 MySQL。實際測試時，沒有提供 CA 的連線會被拒絕。

在同一台電腦上，這個風險其實很小。先做好是因為之後連到雲端資料庫時，設定方式相同。

## 6. E2E 測試

| 測試 | 替換了什麼 | 能發現什麼 | 速度 |
| --- | --- | --- | --- |
| 單元與元件 | 網路 | 邏輯、畫面反應 | 幾秒 |
| API 整合 | 不使用前端 | 權限、SQL、資料規則 | 幾秒 |
| E2E | 沒有 | 各部分接起來能不能用 | 較慢 |

E2E 最接近真實使用，但慢，而且失敗時較難找原因。所以只測核心流程，細節留給前兩種。

每個測試都註冊新帳號。資料依使用者隔離，所以測試之間不會互相影響，也不會看到你的資料。代價是會在開發資料庫留下 `e2e-` 開頭的帳號。

### 一次真實的不穩定測試

手機尺寸的測試曾經失敗一次：狀態選單打開後就消失了。

原因是詳情頁和編輯頁**都有**狀態選單。測試點「編輯」後立刻找狀態選單，此時頁面還沒換完，於是打開了詳情頁上的那個，接著它隨頁面消失。真人不會快到這種程度，所以不是產品錯誤。

修法是先等編輯頁的標題出現，再操作。之後重複執行 24 次都通過。

學到的事：測試偶爾失敗時，不要只重跑到通過，也不要加固定的等待秒數。找出它**應該等待哪個畫面**。

## 7. 自己動手驗證

### 啟動完整網站

先用 `Ctrl+C` 停止 `npm run dev`，並確認 Docker Desktop 已開啟：

```bash
npm run full:up
```

第一次需要下載與建置，會花幾分鐘。完成後開啟 <http://localhost:8080>。它和開發模式使用同一個資料庫，所以可以用原本的帳號登入。

依序嘗試：

1. `docker compose --profile full ps`：查看每個服務的狀態。
2. `docker compose logs backend`：查看後端 log，最前面是 migration。
3. 進入任一地點後重新整理，確認不會 404。
4. 開啟 <http://localhost:8080/api/docs>，應該是 404，因為正式模式不提供 Swagger。
5. `npm run full:down` 後再 `npm run full:up`，確認資料還在。

### 執行 E2E

```bash
npx playwright install chromium   # 只需要第一次
npm run test:e2e
```

想看著瀏覽器操作，執行 `npm run test:e2e -- --headed --workers=1`。

### 故意弄壞它

1. 把 `docker/nginx.conf` 的 `try_files` 那行刪除，重新執行 `npm run full:up`，再重新整理內頁。
2. 停止資料庫 `docker compose stop mysql`，觀察網頁顯示什麼，再用 `docker compose start mysql` 恢復。

## 8. 目前的限制

- **這不是公開部署**。網站只開放給你的電腦使用。登入 cookie 在正式模式只透過 HTTPS 傳送，瀏覽器只對 `localhost` 破例，所以用手機連電腦的區域網路 IP 時無法登入。公開時需要網域與 HTTPS。
- Safari 對 `localhost` 可能沒有這個例外，請用 Chrome、Edge 或 Firefox 測試完整模式。
- 沒有自動備份資料庫。放入重要資料前應先處理。
- 多個後端同時啟動時會同時執行 migration。目前只有一個，擴充時要改成獨立步驟。

## 9. 檢查自己是否理解

1. 刪除 container 之後，為什麼資料還在？
2. 為什麼後端的 `DB_HOST` 在開發時是 `127.0.0.1`，在完整模式是 `mysql`？
3. 如果 nginx 是附加而不是覆寫 `X-Forwarded-For`，會有什麼風險？

<details>
<summary>參考答案</summary>

1. 資料存在 volume，不屬於 container。執行 `docker compose down -v` 才會刪除。
2. 開發時後端直接在你的電腦執行，MySQL 的 port 開放在本機。完整模式的後端在自己的 container 裡，`127.0.0.1` 是它自己，要用服務名稱找到 MySQL。
3. 使用者送來的假 IP 會留在 header 裡。是否會被採用取決於後端信任幾層代理，一旦設定有誤，攻擊者就能不斷更換 IP，繞過登入次數限制。

</details>
