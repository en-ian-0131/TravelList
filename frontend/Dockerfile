# 以專案根目錄為 build context，因為需要一起編譯 shared
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --ignore-scripts -w shared -w frontend --include-workspace-root
COPY tsconfig.base.json ./
COPY shared shared
COPY frontend frontend
RUN npm run build -w shared && npm run build -w frontend

# 打包後只是靜態檔案，不需要 Node.js
FROM nginx:1.30-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
