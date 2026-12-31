# Travel Wishlist

收藏想去的國家、城市、景點與餐廳，並追蹤從「想去」到「已完成」的進度。

目前進度：第一版功能已完成，尚未公開部署。完整規劃見[開發任務](docs/07-development-roadmap.md)。

## 需要先安裝

- [Node.js](https://nodejs.org/) 24
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)，使用時要保持開啟

## 第一次啟動

```bash
npm install
npm run env:init     # 建立 .env，自動填入隨機密碼
npm run db:up        # 用 Docker 啟動 MySQL，第一次需要下載
npm run db:migrate   # 建立資料表
npm run dev          # 啟動前端與後端，修改程式後自動更新
```

開啟 <http://localhost:5173> 使用網站，或到 <http://localhost:3000/api/docs> 用 Swagger 操作 API。之後每天只需要 `npm run db:up` 和 `npm run dev`。

## 用 Docker 啟動整個網站

不需要執行 `npm install` 或 migration：

```bash
npm run env:init     # 已有 .env 時會略過
npm run full:up      # 第一次需要建置，會花幾分鐘
```

開啟 <http://localhost:8080>。這是正式模式，與開發模式共用資料庫，沒有 Swagger。使用 `npm run full:down` 停止，資料會保留。

## 常用指令

| 指令 | 用途 |
| --- | --- |
| `npm run check` | 執行全部檢查：格式、型別、lint、單元與整合測試 |
| `npm test` | 單元與前端元件測試，不需要資料庫 |
| `npm run test:integration` | 整合測試，使用獨立的 `travel_wishlist_test` 資料庫 |
| `npm run test:e2e` | 用瀏覽器走完核心流程。第一次先執行 `npx playwright install chromium`。會在開發資料庫留下 `e2e-` 開頭的測試帳號 |
| `npm run build` | 編譯後端並打包正式版前端 |
| `npm run format` | 自動排版 |
| `npm run db:down` | 停止 MySQL，資料會保留 |

### 修改資料表

1. 修改 `backend/src/` 內的 `*.entity.ts`，再執行 `npm run build`。
2. 執行 `npm run migration:generate -w backend -- src/database/migrations/說明用的英文名稱`。
3. 閱讀產生的 SQL，並把 class 加入 `backend/src/database/migrations/index.ts`。
4. 執行 `npm run db:migrate`。

## AI skill

使用 Claude Code 開啟這個專案時，會自動讀到 `.claude/skills/` 內的 skill，不需要另外安裝。

| Skill | 用途 |
| --- | --- |
| `/playwright-cli` | 讓 Claude 開瀏覽器操作與檢查網站 |
| `/ponytail` | 用最少的程式碼完成需求；輸入 `stop ponytail` 停用 |
| `/ponytail-review` | 審查這次的變更，只回報不修改 |
| `/ponytail-audit` | 審查整個專案，只回報不修改 |
| `/ponytail-debt` | 列出程式中的 `shortcut:` 註解，也就是刻意留下的簡化 |

換一台電腦時，`git pull` 後執行 `npm install` 即可，瀏覽器使用電腦上的 Google Chrome。沒有 Chrome 時，執行 `npx playwright install chromium`，並請 Claude 開瀏覽器時加上 `--browser=chromium`；Playwright 升級後需要重新下載一次。

來源、版本與更新方式見 [.claude/skills/README.md](.claude/skills/README.md)。

## 遇到問題

- **連不上 MySQL**：確認 Docker Desktop 已開啟，再執行 `npm run db:up`。
- **3306 port 已被使用**：電腦上可能已安裝 MySQL。把 `.env` 的 `DB_PORT` 改成 `3307`，再執行 `npm run db:up`。
- **8080 port 已被使用**：把 `.env` 的 `WEB_PORT` 改成其他數字，再執行 `npm run full:up`。
- **MySQL 拒絕登入**：密碼只在第一次建立資料時設定，之後修改 `.env` 不會改變資料庫的密碼。如果可以捨棄本機資料，執行 `docker compose down -v` 後重新執行 `npm run db:up` 與 `npm run db:migrate`。`-v` 會**刪除所有本機資料**。

## 文件

- [產品需求](docs/01-product-requirements.md)
- [系統架構與資料庫](docs/03-system-architecture.md)
- [API 規格](docs/05-api-specification.md)
- [開發任務與進度](docs/07-development-roadmap.md)
- 教學：[里程碑 1 後端基礎](docs/learning/01-backend-foundation.md)、[里程碑 2 清單、地點與統計 API](docs/learning/02-wishlist-api.md)、[里程碑 3 前端網站](docs/learning/03-frontend.md)、[里程碑 4 總覽、E2E 與 Docker](docs/learning/04-full-stack-docker.md)
