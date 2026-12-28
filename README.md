# Travel Wishlist

收藏想去的國家、城市、景點與餐廳，並追蹤從「想去」到「已完成」的進度。

目前進度：可以在瀏覽器註冊、登入與管理地點；清單管理頁與 Dashboard 尚未開始。完整規劃見[開發任務](docs/07-development-roadmap.md)。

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

## 常用指令

| 指令 | 用途 |
| --- | --- |
| `npm run check` | 執行全部檢查：格式、型別、lint、單元與整合測試 |
| `npm test` | 單元與前端元件測試，不需要資料庫 |
| `npm run test:integration` | 整合測試，使用獨立的 `travel_wishlist_test` 資料庫 |
| `npm run build` | 編譯後端並打包正式版前端 |
| `npm run format` | 自動排版 |
| `npm run db:down` | 停止 MySQL，資料會保留 |

### 修改資料表

1. 修改 `backend/src/` 內的 `*.entity.ts`，再執行 `npm run build`。
2. 執行 `npm run migration:generate -w backend -- src/database/migrations/說明用的英文名稱`。
3. 閱讀產生的 SQL，並把 class 加入 `backend/src/database/migrations/index.ts`。
4. 執行 `npm run db:migrate`。

## 遇到問題

- **連不上 MySQL**：確認 Docker Desktop 已開啟，再執行 `npm run db:up`。
- **3306 port 已被使用**：電腦上可能已安裝 MySQL。把 `.env` 的 `DB_PORT` 改成 `3307`，再執行 `npm run db:up`。
- **MySQL 拒絕登入**：密碼只在第一次建立資料時設定，之後修改 `.env` 不會改變資料庫的密碼。如果可以捨棄本機資料，執行 `docker compose down -v` 後重新執行 `npm run db:up` 與 `npm run db:migrate`。`-v` 會**刪除所有本機資料**。

## 文件

- [產品需求](docs/01-product-requirements.md)
- [系統架構與資料庫](docs/03-system-architecture.md)
- [API 規格](docs/05-api-specification.md)
- [開發任務與進度](docs/07-development-roadmap.md)
- 教學：[里程碑 1 後端基礎](docs/learning/01-backend-foundation.md)、[里程碑 2 清單、地點與統計 API](docs/learning/02-wishlist-api.md)、[里程碑 3 前端網站](docs/learning/03-frontend.md)
