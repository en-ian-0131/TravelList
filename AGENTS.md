# Travel Wishlist 開發規範

個人旅遊願望清單網站。前端 React，後端 NestJS，資料庫 MySQL。

## 先讀這些文件

- `docs/01-product-requirements.md`：要做什麼、驗收條件
- `docs/03-system-architecture.md`：架構、資料庫、環境變數
- `docs/05-api-specification.md`：API 規則

## 工作方式

- 一次只做一個 Task，不加入需求以外的功能。
- 規格互相衝突，或需要更改已確認的架構時，先停下來提出，不自行決定。
- 改到 API、entity 或需求時，同一個 PR 內更新對應文件。
- 開始前先看 `docs/07-development-roadmap.md` 的「目前狀態」，任務完成後更新。
- 完成時回報：改了哪些檔案、測試結果、尚未解決的問題。沒有執行過的測試不可寫成通過。

## 與專案負責人合作

- 用繁體中文（台灣用語）回覆，技術名詞可保留英文。先給結論，再說明原因與取捨。
- 共四個里程碑。每完成一個就停下來，等負責人看過並同意，才合併與開始下一個。
- 每個里程碑都要教學：做了什麼、為什麼這樣設計、一個請求怎麼走完、有哪些取捨、怎麼自己操作驗證。寫進 `docs/learning/`，格式參考 `01-backend-foundation.md`。
- 負責人是前端工程師，正在學 NestJS、TypeORM、MySQL、Docker。後端、資料庫、Docker 從基礎講起，前端只講重點。
- 直接指出錯誤、風險與過度設計，不要迎合。

## 不可違反

- 查詢、修改、刪除使用者資料時，`userId` 必須是查詢條件的一部分，而且只能來自登入憑證。
- 新的資料 API 必須有「另一個使用者無法存取」的整合測試。
- 資料表變更只透過 migration，任何環境都不開啟 `synchronize`。
- 機密只放在根目錄的 `.env`，不寫進程式碼、測試、文件或 log。新增變數時同步更新 `.env.example`，機密欄位留空。
- 前端不放機密；`VITE_` 開頭的變數會公開。

## TypeScript

- 開啟 `strict`，不使用 `any`；型別不明時用 `unknown` 再縮小範圍。
- 檔名用 kebab-case，React 元件檔用 PascalCase。
- 資料庫欄位用 snake_case，程式與 API 用 camelCase。

## 共用 schema（`shared/`）

- API 輸入與輸出只在這裡定義，型別用 `z.infer` 推導，不另外手寫一份。
- 輸入用 `z.strictObject`，拒絕未定義的欄位。
- 基礎 schema 不寫 `.default()`，只在新增用的 schema 加上。`.partial()` 會保留預設值，讓 PATCH 改到沒有傳的欄位。
- 不放 entity、機密或需要查資料庫的規則；內容會進入公開的前端程式。

## 後端

- NestJS 12 只支援 ESM：相對路徑 import 要加 `.js`；沒有 `__dirname`，改用 `import.meta.dirname`。
- Entity 之間互相引用時，屬性型別用 TypeORM 的 `Relation<T>` 包起來，否則 ESM 的循環引用會在啟動時出錯。
- Controller 不寫業務邏輯，也不直接回傳 entity；用 `@SerializeOptions({ schema })` 過濾，避免 `passwordHash` 外洩。
- 輸入驗證用 `StandardSchemaValidationPipe` 與 `shared` 的 schema，不使用 class-validator。
- Swagger 回應用 `@ApiOkResponse({ standardSchema })`，不是 `schema`。
- 唯一性以資料庫的 unique 限制為準，把重複鍵錯誤轉成 409。先查再寫會有同時送出的漏洞。

## 前端

- API 資料由 TanStack Query 管理，不複製到 Zustand。
- 篩選、排序、頁碼存在網址。
- 每個讀取資料的頁面都要處理載入中、無資料、失敗三種狀態。
- 表單用 `zodResolver` 搭配 `shared` 的 schema，不重寫規則。
- 元件先放在所屬 feature，有第二個 feature 使用時才移到 `shared/`。
- 介面文字使用繁體中文台灣用語。

## Skill（`.claude/skills/`）

- Skill 與本文件、`docs/` 衝突時，以本文件和 `docs/` 為準。
- ponytail 的「最少程式碼、簡短回覆」只適用於程式碼。不可因此省略已確認的需求、測試、文件或教學，也不可縮短里程碑的教學說明；審查報告同樣使用繁體中文。
- 瀏覽器操作使用 `npx playwright cli <指令>`，不要另外安裝全域的 `playwright-cli`。
- 只用本機測試帳號操作本機網站，不連接負責人平常使用的瀏覽器（`attach`）。
- 登入狀態檔含 cookie，等同密碼，不可 commit。
- 不直接修改 skill 內容。更新方式見 `.claude/skills/README.md`，看過 diff 才合併。

## Git

- 每個里程碑使用獨立的 PR，不直接 push 到 `main`。完成後附上 `docs/learning/` 的教學，等專案負責人看過再繼續。
- Commit 訊息格式：`feat:`、`fix:`、`docs:`、`test:`、`chore:` 加上簡短說明。
