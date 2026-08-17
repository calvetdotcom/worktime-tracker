# 阶段1：构建前端
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps

COPY . .
RUN npm run build

# 阶段2：运行后端 + 静态文件
FROM node:20-alpine

WORKDIR /app

# 安装生产依赖
COPY package*.json ./
RUN npm install --production --legacy-peer-deps

# 复制构建产物和后端代码
COPY --from=builder /app/dist ./dist
COPY server ./server

# 创建数据目录
RUN mkdir -p /app/data

# 暴露端口
EXPOSE 3000

# 环境变量
ENV NODE_ENV=production
ENV PORT=3000
ENV JWT_SECRET=worktime-secret-change-me-in-production

# 启动命令
CMD ["node", "--import", "tsx", "server/index.ts"]
