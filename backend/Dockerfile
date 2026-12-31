# 以專案根目錄為 build context，因為需要一起編譯 shared
FROM node:24-slim AS manifests
WORKDIR /app
# 先只複製套件清單：程式碼改變時，Docker 可以沿用已安裝的套件
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM manifests AS build
RUN npm ci --ignore-scripts -w shared -w backend --include-workspace-root
COPY tsconfig.base.json ./
COPY shared shared
COPY backend backend
RUN npm run build -w shared && npm run build -w backend

# 最終 image 只有執行需要的套件與編譯結果，不含原始碼與開發工具
FROM manifests
ENV NODE_ENV=production
RUN npm ci --omit=dev -w shared -w backend && npm cache clean --force
COPY --from=build /app/shared/dist shared/dist
COPY --from=build /app/backend/dist backend/dist
USER node
WORKDIR /app/backend
# exec 讓 Node 直接收到停止訊號，才能正常關閉資料庫連線
CMD ["sh", "-c", "npm run migration:run && exec node --enable-source-maps dist/main.js"]
