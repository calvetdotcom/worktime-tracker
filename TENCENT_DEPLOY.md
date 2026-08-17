# 腾讯云轻量应用服务器部署教程

> 针对腾讯云轻量应用服务器（Lighthouse）的专属部署指南，适用于 38元/年 或 0元试用实例。

---

## 一、购买服务器（3分钟）

### 步骤 1：进入活动页面

打开腾讯云轻量服务器活动页：

```
https://cloud.tencent.com/act/pro/featured-202604
```

或直接在腾讯云官网搜索 **"轻量应用服务器"**。

### 步骤 2：选择配置

| 配置项 | 推荐值 |
|--------|--------|
| **地域** | 离你最近的地域（如 上海、广州、北京） |
| **镜像** | **Ubuntu 22.04 LTS**（选"系统镜像"→"Linux"→"Ubuntu"） |
| **实例套餐** | 新用户秒杀：4核4G 3M带宽 38元/年 |
| **时长** | 1年 |
| **购买数量** | 1台 |

> 💡 **提示**：如果 38元 的售罄了，可以选 **0元试用**（1个月）或 **79元/年** 的配置。

### 步骤 3：确认订单并支付

点击 **立即购买** → 确认配置 → 支付。

支付完成后，进入 **轻量应用服务器控制台**：

```
https://console.cloud.tencent.com/lighthouse/instance
```

---

## 二、配置防火墙（关键！）

腾讯云轻量服务器的防火墙**独立于安全组**，需要单独配置：

1. 在控制台点击实例名称进入详情
2. 点击顶部 **"防火墙"** 标签
3. 点击 **"添加规则"**

添加以下规则：

| 协议 | 端口 | 策略 | 备注 |
|------|------|------|------|
| TCP | 80 | 允许 | HTTP |
| TCP | 443 | 允许 | HTTPS（可选） |
| TCP | 22 | 允许 | SSH（默认已有） |
| TCP | 3000 | 允许 | 应用直连（可选） |

---

## 三、获取登录密码

1. 控制台 → 实例详情 → 右上角 **"更多"** → **"重置密码"**
2. 设置 root 密码（或创建新用户名 ubuntu）
3. 勾选 **"同意强制关机"** → 点击重置
4. 等待 1 分钟实例重启

---

## 四、SSH 连接服务器

### 获取公网 IP

实例详情页 → 右上角显示 **"IP地址"**（例如 `43.154.x.x`）

### Windows 连接

打开 **PowerShell**：

```powershell
ssh ubuntu@43.154.x.x
# 或如果你设置的是 root：
ssh root@43.154.x.x
```

输入密码登录。

### Mac/Linux 连接

```bash
ssh ubuntu@43.154.x.x
```

---

## 五、一键部署

SSH 登录成功后，**复制粘贴以下全部命令**（一键执行）：

```bash
curl -fsSL https://raw.githubusercontent.com/calvetdotcom/worktime-tracker/master/deploy-tencent.sh | bash
```

或者分步执行：

```bash
# 1. 下载脚本
wget https://raw.githubusercontent.com/calvetdotcom/worktime-tracker/master/deploy-tencent.sh -O deploy-tencent.sh

# 2. 执行
bash deploy-tencent.sh
```

---

## 六、部署完成后

脚本执行完毕后会显示：

```
========================================
  部署完成！
========================================

应用访问地址: http://43.154.x.x
```

用浏览器打开这个地址即可访问 Worktime Tracker。

---

## 七、后续维护

```bash
# SSH 登录后执行

# 查看应用状态
pm2 status

# 查看日志
pm2 logs worktime-tracker

# 重启应用
pm2 restart worktime-tracker

# 更新代码
cd /opt/worktime-tracker
git pull origin master
npm run build
pm2 restart worktime-tracker
```

---

## 八、数据备份

```bash
# 备份数据库到用户目录
cp /opt/worktime-tracker/server/data.db ~/data-backup-$(date +%Y%m%d).db

# 下载到本地（在本地电脑执行）
scp ubuntu@43.154.x.x:~/data-backup-xxx.db ./
```

---

## 九、绑定域名（可选）

1. 在域名服务商添加 A 记录指向服务器 IP
2. SSH 到服务器，申请免费 SSL：

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

> ⚠️ 国内服务器绑定域名需要 **ICP 备案**。如果暂时不想备案，直接用 IP 访问即可。

---

## 十、常见问题

### Q: 浏览器访问超时？
- 检查防火墙是否放行了 80 端口
- 检查 Nginx 是否运行：`sudo systemctl status nginx`
- 检查应用是否运行：`pm2 status`

### Q: 如何升级配置？
轻量服务器支持在线升级套餐，控制台 → 实例详情 → 升级套餐。

### Q: 到期后怎么办？
- 续费：控制台 → 续费（老用户价格会涨，建议到期前备份数据）
- 迁移：备份 `data.db`，在新服务器重新部署后恢复数据

### Q: 国内访问慢？
腾讯云国内节点速度很好。如果工程师在国外，可能需要额外配置 CDN。
