# WorkTime Tracker — 免费云服务器部署指南

## 方案对比

| 方案 | 费用 | 稳定性 | 难度 | 推荐度 |
|------|------|--------|------|--------|
| **Oracle Cloud 永久免费 VPS** | 永久免费 | ★★★★★ | 中等 | ⭐⭐⭐⭐⭐ |
| **Render.com** | 免费（有休眠） | ★★★ | 简单 | ⭐⭐⭐⭐ |
| **Railway** | $5/月起 | ★★★★ | 简单 | ⭐⭐⭐ |
| **腾讯云/阿里云新用户** | 首年免费/低价 | ★★★★★ | 中等 | ⭐⭐⭐ |

---

## 方案一：Oracle Cloud 永久免费 VPS（最推荐）

### 注册
1. 访问 https://www.oracle.com/cloud/free/
2. 注册账号（需要信用卡验证，但不会被扣费）
3. 创建实例时选择 **Always Free** 资源：
   - **AMD**：2个实例，各 1核 + 1GB 内存
   - **ARM**：1个实例，4核 + 24GB 内存

### 部署步骤

```bash
# 1. SSH 登录服务器后，安装 Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. 安装 Git
sudo apt-get install -y git

# 3. 克隆项目（或用 scp 上传）
git clone <你的GitHub仓库地址> /opt/worktime-tracker
cd /opt/worktime-tracker

# 4. 安装依赖
npm install --legacy-peer-deps

# 5. 构建前端
npm run build

# 6. 安装 PM2（进程管理器）
sudo npm install -g pm2

# 7. 启动服务
pm2 start npm --name "worktime" -- run server

# 8. 设置开机自启
pm2 startup
pm2 save
```

### 防火墙放行
```bash
# Oracle Cloud 控制台 → 网络安全组 → 入站规则
# 添加规则：TCP 3000 端口 0.0.0.0/0

# 服务器本地防火墙
sudo ufw allow 3000/tcp
sudo ufw reload
```

### 访问地址
```
http://服务器公网IP:3000
```

---

## 方案二：Render.com（最简单，但会休眠）

### 部署步骤

1. **把代码推送到 GitHub**
```bash
cd worktime-tracker
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/你的用户名/worktime-tracker.git
git push -u origin main
```

2. **登录 Render.com**
   - 访问 https://render.com/
   - 用 GitHub 账号登录
   - New → Web Service
   - 选择你的 GitHub 仓库

3. **配置**
   - **Build Command**：`npm install --legacy-peer-deps && npm run build`
   - **Start Command**：`npm run server`
   - **Plan**：Free

4. **环境变量**
   - 添加 `JWT_SECRET`：设置一个随机字符串

5. **部署**
   - 点击 Deploy，等待 5-10 分钟

### 缺点
- 免费实例 **15分钟无访问会自动休眠**
- 首次访问需要等待 30 秒~1 分钟唤醒
- 如果团队经常使用，可以设置定时 ping 保持唤醒

---

## 方案三：腾讯云/阿里云新用户轻量服务器

### 费用
- 腾讯云轻量：首年约 50~100 元（2核2G）
- 阿里云 ECS：新用户首年免费或极低价格

### 部署步骤
与 Oracle Cloud 相同，只是服务器在国内，访问速度更快。

---

## 数据备份建议

无论选择哪种方案，定期备份数据库：

```bash
# 备份 SQLite 数据库
cp data/worktime.db data/worktime.db.backup.$(date +%Y%m%d)
```

---

## 推荐选择

| 场景 | 推荐方案 |
|------|----------|
| 不想花钱、愿意花时间折腾 | **Oracle Cloud 永久免费** |
| 想最快上线、能接受偶尔延迟 | **Render.com** |
| 国内访问、预算极少 | **腾讯云/阿里云新用户** |

---

**需要我帮你把项目推送到 GitHub 吗？** 这样可以更方便地在 Render 等平台一键部署。
