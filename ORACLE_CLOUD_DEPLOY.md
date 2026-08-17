# Oracle Cloud 部署教程

> 使用 Oracle Cloud **Always Free** 永久免费套餐部署 Worktime Tracker，支持 24/7 外部访问。

---

## 一、注册 Oracle Cloud（免费）

1. 打开 https://www.oracle.com/cloud/free/
2. 点击 **"Start for free"**
3. 使用邮箱注册，填写基本信息
4. 需要绑定信用卡（仅验证身份，**不会扣费**）
5. 注册成功后进入 Oracle Cloud Console

---

## 二、创建 Always Free VM 实例

### 步骤 1：进入计算实例页面

登录后，点击左上角 ☰ 菜单：

```
Compute → Instances
```

点击 **"Create instance"** 按钮。

### 步骤 2：配置实例

| 配置项 | 推荐值 |
|--------|--------|
| Name | `worktime-tracker` |
| Compartment | 保持默认 (root) |
| Placement | 保持默认 |
| Image and shape | **Edit** |

**Image 选择：**
- 点击 **"Change image"**
- 选择 **Canonical Ubuntu** → **Ubuntu 22.04** (或 24.04)
- 点击 **"Select image"**

**Shape 选择（关键！必须选 Always Free）：**
- 点击 **"Change shape"**
- Shape series: **Ampere** (ARM64) 或 **AMD**
- Shape name: **VM.Standard.E2.1.Micro** (AMD) 或 **VM.Standard.A1.Flex** (ARM，选 1 OCPU + 6GB 内存)
- 确认 OCPU 和 Memory 下方显示 **"Always Free-eligible"**
- 点击 **"Select shape"**

### 步骤 3：配置网络（重要）

**Primary VNIC information：**
- Don't assign a public IPv4 address: **取消勾选**（需要分配公网 IP）

**Add SSH keys：**
- 选择 **"Generate a key pair for me"**
- 点击 **"Save private key"** → 下载 `ssh-key-<日期>.key` 保存到电脑
- 点击 **"Save public key"**（可选）

### 步骤 4：创建实例

点击底部 **"Create"** 按钮，等待 1-2 分钟实例创建完成。

---

## 三、配置安全组（防火墙放行端口）

实例创建后，需要开放 HTTP (80) 和 SSH (22) 端口：

1. 在实例详情页，点击左侧 **"Primary VNIC"** 下的 **Subnet 链接**
2. 在子网页面，点击左侧 **"Security Lists"**
3. 点击默认的安全列表（如 `Default Security List for ...`）
4. 点击 **"Add Ingress Rules"**

添加两条规则：

**规则 1 - HTTP：**
- Source CIDR: `0.0.0.0/0`
- Destination port range: `80`
- Description: `HTTP`

**规则 2 - 应用端口（可选，如直接用 Nginx 则不需要）：**
- Source CIDR: `0.0.0.0/0`
- Destination port range: `3000`
- Description: `App direct access`

点击 **"Add Ingress Rules"**

---

## 四、SSH 连接到服务器

### Windows (PowerShell / Git Bash)

```powershell
# 修改私钥权限（PowerShell）
icacls "C:\Users\你的用户名\Downloads\ssh-key-xxx.key" /inheritance:r /grant:r "$($env:USERNAME):(R)"

# SSH 连接（替换为你的实例公网 IP）
ssh -i "C:\Users\你的用户名\Downloads\ssh-key-xxx.key" ubuntu@<实例公网IP>
```

### Mac / Linux

```bash
chmod 600 ~/Downloads/ssh-key-xxx.key
ssh -i ~/Downloads/ssh-key-xxx.key ubuntu@<实例公网IP>
```

> 实例公网 IP 在 Oracle Console → Instances → 你的实例 → Primary VNIC → Public IP address

---

## 五、一键部署

连接服务器后，执行以下命令：

```bash
# 下载并运行部署脚本
curl -fsSL https://raw.githubusercontent.com/calvetdotcom/worktime-tracker/master/deploy.sh -o deploy.sh
bash deploy.sh
```

脚本会自动完成：
- 安装 Node.js 20 + Git + Nginx + PM2
- 从 GitHub 拉取最新代码
- 安装依赖并构建前端
- 用 PM2 启动后端服务
- 配置 Nginx 反向代理

部署完成后会显示访问地址：
```
应用访问地址: http://<你的公网IP>
```

---

## 六、验证部署

1. 在浏览器打开 `http://<你的公网IP>`
2. 应该看到 Worktime Tracker 登录页面
3. 使用工程师账号或 Admin 账号登录测试

---

## 七、日常维护命令

```bash
# SSH 登录后执行

# 查看应用状态
pm2 status

# 查看实时日志
pm2 logs worktime-tracker

# 重启应用
pm2 restart worktime-tracker

# 更新代码（代码有更新时）
cd /opt/worktime-tracker
git pull origin master
npm install
npm run build
pm2 restart worktime-tracker

# 查看 Nginx 状态
sudo systemctl status nginx

# 重启 Nginx
sudo systemctl restart nginx
```

---

## 八、数据备份

SQLite 数据库文件位置：
```
/opt/worktime-tracker/server/data.db
```

定期备份命令：
```bash
# 备份到用户目录
cp /opt/worktime-tracker/server/data.db ~/data-backup-$(date +%Y%m%d).db
```

---

## 九、常见问题

### Q: 浏览器访问显示超时？
- 检查安全组是否放行了 80 端口
- 检查 Nginx 是否运行：`sudo systemctl status nginx`
- 检查应用是否运行：`pm2 status`

### Q: 如何绑定域名？
1. 在域名服务商添加 A 记录指向实例公网 IP
2. 修改 Nginx 配置中的 `server_name _;` 为你的域名
3. 可申请 Let's Encrypt 免费 SSL：
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

### Q: 实例重启后应用会自动启动吗？
会。部署脚本已配置 PM2 开机自启。

---

## 十、免费套餐限制

| 资源 | 限制 |
|------|------|
| VM 实例 | 最多 2 个 Always Free 实例 |
| 每月出站流量 | 10TB |
| 公网 IP | 2 个 |
| 块存储 | 200GB |

> 对于 Worktime Tracker 这种轻量级应用，Always Free 完全够用。
