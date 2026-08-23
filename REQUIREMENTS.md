# Worktime Tracker — 工时统计系统需求规格书

## 一、项目概述

开发一个网页端工时统计系统，供维修工程师团队使用。工程师通过网页录入每日工作时间及工作分类，系统自动生成日报、周报、月报图表统计。系统需支持外部访问，便于分布在各地的现场服务工程师随时登录使用。

---

## 二、用户与登录

### 2.1 用户角色

| 角色 | 说明 |
|------|------|
| **工程师** | 8名固定工程师，录入个人工时 |
| **管理员 (Admin)** | 1名，可查看全部数据、重置密码 |

### 2.2 工程师名单（初始）

Jack Xiao, Terry Nie, Jonathan Li, Penghui Li, Will Xu, Jeton Zhou, Ricky Zhang, Aaron Yao

> 后续 Admin 可在管理界面随时 **增加 / 删除 / 重命名** 工程师。

Jack Xiao, Terry Nie, Jonathan Li, Penghui Li, Will Xu, Jeton Zhou, Ricky Zhang, Aaron Yao

### 2.3 登录机制

- 首次登录时设置 **4位数字密码**
- 后续登录凭用户名 + 密码验证
- **Admin** 用户名：`Admin`，初始密码：`3128`
- Admin 可重置所有工程师密码
- **Admin 可新增、删除、重命名工程师账户**
- 密码存储需加密（bcrypt）
- 密码存储需加密（bcrypt）

---

## 三、工时录入

### 3.1 时间规则

- 时间最小单位：**15分钟**
- 录入字段：日期、开始时间、结束时间（或时长）
- 系统根据起止时间自动计算 `durationMinutes`

### 3.2 三级分类体系

#### Level 1 — 工作地点

| 选项 | 说明 |
|------|------|
| Field | 现场 |
| Office | 办公室 |
| Service Center | 服务中心 |
| Home office | 居家办公 |
| **Leave** | 请假（特殊逻辑，见下文） |

> **Leave 特殊逻辑**：
> - 选择 `Leave` 时，Level 2 固定为请假类型（Annual Leave / Sick Leave / Compensation Leave / Other Leave）
> - Level 3 为时长选项：**AM** / **PM** / **Full Day**
> - AM 或 PM → 当天可用时间扣减为 **4小时**
> - Full Day → 当天可用时间扣减为 **0小时**
> - Leave 记录不参与 Level 1 和 Level 3 的图表统计

#### Level 2 — 工作类型

| 选项 | 说明 | 触发条件 |
|------|------|---------|
| Valve inspection | 现场核心工作 | Level 1 ≠ Leave |
| Documentation | 报告文档、邮件处理（FA Report + Email） | Level 1 ≠ Leave |
| Customer Communication | 客户沟通（Phone support + Meeting with customer） | Level 1 ≠ Leave |
| Internal Collaboration | 内部协作（Internal meetings + Training + Team Event） | Level 1 ≠ Leave |
| Others | 其他非直接工作（如报销填报等） | Level 1 ≠ Leave |
| Annual Leave | 年假 | Level 1 = Leave |
| Sick Leave | 病假 | Level 1 = Leave |
| Compensation Leave | 调休假 | Level 1 = Leave |
| Other Leave | 其他假 | Level 1 = Leave |

#### Level 3 — 项目/计费类别

| 选项 | 触发条件 |
|------|---------|
| Warranty | Level 1 ≠ Leave |
| Fair Deal | Level 1 ≠ Leave |
| Paid | Level 1 ≠ Leave |
| TBD | Level 1 ≠ Leave |
| Others | Level 1 ≠ Leave |
| AM | Level 1 = Leave |
| PM | Level 1 = Leave |
| Full Day | Level 1 = Leave |

### 3.3 录入界面要求

- Level 1 选择后，动态联动更新 Level 2 / Level 3 选项
- 时间选择器支持 **15 分钟** 粒度
- 表单验证：必填项、时间合理性（结束 > 开始）
- 提交成功后显示提示

---

## 四、节假日与工作日规则

### 4.1 数据来源

采用 **中国国务院办公厅** 发布的年度节假日安排通知。例如 2026 年安排参考：
http://www.scio.gov.cn/zdgz/jj/202511/t20251110_938367.html

### 4.2 2026 年节假日定义

| 节假日 | 放假日期 | 调休上班日 |
|--------|---------|-----------|
| 元旦 | 1/1-1/3 | 1/4（周日） |
| 春节 | 2/15-2/23 | 2/14（周六）、2/28（周六） |
| 清明节 | 4/4-4/6 | 无 |
| 劳动节 | 5/1-5/5 | 5/9（周六） |
| 端午节 | 6/19-6/21 | 无 |
| 中秋节 | 9/25-9/27 | 无 |
| 国庆节 | 10/1-10/7 | 9/20（周日）、10/10（周六） |

### 4.3 工作日判定规则

- **正常工作日**：周一到周五
- **周末**：周六、周日（默认休息，计为节假日/加班日）
- **法定节假日**：放假日期（计为节假日/加班日）
- **调休上班日**：原本是周末但被调整为工作日（如 9/20、10/10），计为正常工作日

> 调休上班日需正常计算 8 小时可用时间。

---

## 五、可用时间计算（Available Hours）

### 5.1 单日可用时间

对于每一位工程师，单日可用时间计算如下：

| 日期类型 | 无 Leave 记录 | 有 Leave（AM/PM） | 有 Leave（Full Day） |
|---------|--------------|-------------------|---------------------|
| 工作日 | 8 小时 | 4 小时 | 0 小时 |
| 调休上班日 | 8 小时 | 4 小时 | 0 小时 |
| 周末/节假日 | 0 小时（除非有加班记录） | — | — |

### 5.2 周末/节假日加班

- 周末或法定节假日如有工作记录（非 Leave），该工作时长计入 **Overtime**
- 同时，这些加班小时数也加到当天的 Available 中（因为 Available = workdays × 8h + overtime hours）

### 5.3 All Engineers 视图

当管理员选择 "All Engineers" 时：
- Available = 每位工程师当天可用时间的总和
- 需遍历所有工程师，检查每人当天是否有 Leave 记录
- 未录入任何数据的工程师默认按 8 小时可用计算（工作日）

---

## 六、报表与统计

### 6.1 报表类型

| 报表 | 时间维度 | 数据范围 |
|------|---------|---------|
| **Daily Report** | 单日 | 某一天的全部记录 |
| **Weekly Report** | 周（周一至周日） | 选定日期所在周 |
| **Monthly Report** | 月 | 选定月份 |

### 6.2 公共统计区域 — Available vs Actual

每个报表顶部均包含以下统计卡片：

| 指标 | 说明 |
|------|------|
| **Available** | 理论可用小时数（已扣减 Leave） |
| **Actual** | 实际录入工作小时数 |
| **Diff** | Actual - Available（正数=超工，负数=不足） |
| **Overtime** | 周末/节假日的实际工作小时数（仅显示数值） |
| **Leave** | Level 1 = Leave 的总小时数（仅显示数值） |

### 6.3 图表展示顺序

数据图表按以下顺序排列：

1. **By Category** — Level 3 分布（Warranty / Fair Deal / Paid / TBD / Others），横向柱状图，排除 Leave
2. **By Location** — Level 1 分布（Field / Office / Service Center / Home office），饼图，排除 Leave
3. **By Work Type** — Level 2 分布，横向柱状图
4. **By Engineer** — 各工程师工时（Admin 视图且多工程师时显示），横向柱状图

### 6.4 Weekly / Monthly 额外图表

- **Weekly**: Daily Actual vs Available — 柱状图，展示周一至周日的每日对比
- **Monthly**: Daily Overview — 柱状图，展示整月每日的 Actual vs Available

### 6.5 Daily 特有图表

- **Timeline** — 时间轴视图，按开始时间排序，显示每条记录的时段、时长、分类、工程师

---

## 七、技术架构

### 7.1 前端

| 技术 | 用途 |
|------|------|
| React 19 + TypeScript | UI 框架 |
| Vite | 构建工具 |
| Tailwind CSS + shadcn/ui | 样式组件 |
| Recharts | 图表库 |
| React Router | 路由 |
| date-fns | 日期处理 |

### 7.2 后端

| 技术 | 用途 |
|------|------|
| Express.js | Web 服务器 |
| better-sqlite3 | 本地数据库 |
| bcryptjs | 密码加密 |
| jsonwebtoken | 登录态（可选） |
| cors | 跨域支持 |

### 7.3 数据库表结构

```sql
-- 用户表（含工程师 + Admin）
users (id, username, display_name, password_hash, role, created_at)
-- role: 'engineer' | 'admin'
-- 工程师列表从此表读取，不再硬编码

-- 工时记录表
work_records (
  id, engineer, date, start_time, end_time,
  duration_minutes, level1, level2, level3,
  created_at
)
```
-- 用户表
users (id, username, display_name, password_hash, role, created_at)

-- 工时记录表
work_records (
  id, engineer, date, start_time, end_time,
  duration_minutes, level1, level2, level3,
  created_at
)
```

### 7.4 部署方式

- 前端构建为静态文件（`dist/`），由 Express 托管
- 后端监听 `0.0.0.0:3000`
- Nginx 反向代理 80 → 3000
- PM2 进程守护 + 开机自启

---

## 八、部署环境要求

### 8.1 服务器

| 项目 | 要求 |
|------|------|
| OS | Ubuntu 22.04 LTS |
| Node.js | v20+ |
| 内存 | 1GB+ |
| 带宽 | 1M+ |

### 8.2 推荐服务商

| 服务商 | 方案 | 价格 |
|--------|------|------|
| 腾讯云轻量 | 4核4G 3M | 38元/年（新用户） |
| 阿里云轻量 | 2核2G 3M | 61~99元/年 |
| Oracle Cloud | VM.Standard.E2.1.Micro | 永久免费 |

---

## 九、界面需求摘要

### 9.1 主要页面

| 页面 | 功能 |
|------|------|
| 登录页 | 用户名选择 + 密码输入 |
| 录入页 | 时间选择 + 三级分类联动 + 提交 |
| 记录列表 | 按日期展示历史记录，可删除 |
| Daily Report | 日报统计 + 图表 |
| Weekly Report | 周报统计 + 图表 |
| Monthly Report | 月报统计 + 图表 |
| 管理面板（Admin） | 重置密码、**新增/删除/重命名工程师** |

### 9.2 响应式

- 适配桌面端浏览器
- 工程师可能通过手机访问，需保证移动端可用

---

## 十、文件清单

| 文件 | 说明 |
|------|------|
| `src/data/holidays.ts` | 节假日数据（需按年度更新） |
| `src/data/users.ts` | 工程师列表 |
| `src/pages/DailyReport.tsx` | 日报页面 |
| `src/pages/WeeklyReport.tsx` | 周报页面 |
| `src/pages/MonthlyReport.tsx` | 月报页面 |
| `server/index.ts` | Express 入口 |
| `server/db.ts` | SQLite 数据库初始化 |
| `server/routes/users.ts` | 用户登录/密码接口 |
| `server/routes/records.ts` | 工时 CRUD 接口 |
| `deploy.sh` | Oracle Cloud 部署脚本 |
| `deploy-tencent.sh` | 腾讯云部署脚本 |

---

*文档版本：v1.2*
*更新日期：2026-08-23*
*更新日期：2026-08-23*
