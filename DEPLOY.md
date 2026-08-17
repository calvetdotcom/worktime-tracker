# WorkTime Tracker — 部署指南

## 快速启动（本地）

```bash
# 安装依赖
npm install --legacy-peer-deps

# 方式1：同时启动前端开发服务器 + 后端 API（开发模式）
# 终端1：启动后端
npm run server:dev

# 终端2：启动前端
npm run dev

# 方式2：构建并启动生产版本
npm start
```

## Docker 部署（推荐用于生产）

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

部署后访问 `http://服务器IP:3000`

## 默认账号

- **Admin**: 用户名 `Admin`，密码 `3128`
- **工程师**: 首次登录需设置 4 位数字 PIN

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | 3000 | 服务端口 |
| `JWT_SECRET` | worktime-secret-key... | JWT 签名密钥，生产环境务必修改 |
| `DB_PATH` | ./data/worktime.db | SQLite 数据库路径 |

## 数据备份

SQLite 数据库文件位于 `data/worktime.db`，直接备份此文件即可。

## 安全建议

1. 生产环境修改 `JWT_SECRET`
2. 使用 HTTPS 反向代理（Nginx/Caddy）
3. 定期备份 `data/worktime.db`
