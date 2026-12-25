<div align="center">

# QUANT · 量化研究工作台
### Quant Research Workbench

从研究筛选、前瞻模拟到模拟盘表现复核，让每一项结论都有数据日期与证据可追溯。

**[打开公开 Demo ↗](https://seanfan1228-a11y.github.io/quant-research-workbench/) · [查看量化大赛报告 ↗](https://seanfan1228-a11y.github.io/quant-research-workbench/output/agent_console/competition.html)**

[![Publish research workbench](https://github.com/seanfan1228-a11y/quant-research-workbench/actions/workflows/pages.yml/badge.svg)](https://github.com/seanfan1228-a11y/quant-research-workbench/actions/workflows/pages.yml)
![Hosting](https://img.shields.io/badge/Hosting-GitHub%20Pages-2563eb)
![Account](https://img.shields.io/badge/Account-Paper%20Trading-0f766e)

</div>

---

## Multi-Agent 金融投研案例

[核查 AAPL 研报](https://seanfan1228-a11y.github.io/quant-research-workbench/cases.html#agents) · [解释候选进出](https://seanfan1228-a11y.github.io/quant-research-workbench/cases.html#daily) · [查看策略实验](https://seanfan1228-a11y.github.io/quant-research-workbench/cases.html#strategy) · [区分模拟盘记录](https://seanfan1228-a11y.github.io/quant-research-workbench/cases.html#paper)

[![并行取证、多空论证与风险复核](research-roles.svg)](https://seanfan1228-a11y.github.io/quant-research-workbench/cases.html#agents)

**研究分工**　我基于 TradingAgents 配置研究角色、资料范围和提示词。基本面、技术面、新闻与情绪各自整理依据，多空双方交叉核对，风险 Agent 标记需要人确认的冲突和缺失来源。归档示例保留了 AAPL 的价格规则和研报时点，避免将均线判断混作模型输出。

**每日监控**　2026 年 11 月 18 日的 A 股样例中，一只股票得分上升却退出名单。复盘时既要拆分四因子贡献，也要核对相对排名和行业名额。日更排名与月末模拟调仓分别处理。

**策略验证**　金融行业目标权重上限由 40% 调至 30% 后，对照期内累计净收益下降 2.33 个百分点，最大回撤幅度增加 0.39 个百分点。因此保留原版，测试版留作后续研究。

<details>
<summary>查看两组历史回测及实验条件</summary>

![回测区间、单边交易成本与两组策略表现](strategy-test.svg)

</details>

## 先看 Demo

无需安装或登录。这个仓库保存可直接访问的公开网站与经过校验的研究快照。

| 入口 | 可以查看什么 |
| --- | --- |
| **[研究工作台](https://seanfan1228-a11y.github.io/quant-research-workbench/)** | A 股市场总览、研究日报、候选与因子、持仓与交易追溯、策略研究及数据状态 |
| **[量化大赛 · 报告与分析](https://seanfan1228-a11y.github.io/quant-research-workbench/output/agent_console/competition.html)** | IBKR 模拟盘净资产、每日收益、累计 TWR、回撤、持仓特征及收益来源分析 |
| [发布运行记录](https://github.com/seanfan1228-a11y/quant-research-workbench/actions/workflows/pages.yml) | 查看最近一次同步、校验和部署是否成功 |

**最新数据日期以页面上的行情日、财务因子日和报表日为准。** 仓库提交时间或网站发布时间不等于市场数据日期。

## 项目解决的问题

研究结果经常分散在报表、回测文件和账户页面中，难以确认“数据是否新、策略是否执行、收益来自哪里”。

本项目把这些信息放到一个可复核的工作台：

- **研究到跟踪：** 展示固定四因子筛选、候选名单与冻结版本的前瞻模拟账本，保留历史研究证据。
- **收益到解释：** 分开呈现每日收益、复利累计收益与回撤；结合持仓盯市、应计利息变动、汇率转换和未分类差额解释最新日报表损益。
- **结论到证据：** 保留研报下载、数据日期、计算口径和待核验事项，区分历史回测、前瞻研究模拟与 IBKR Paper 账户。
- **多市场浏览：** 提供 A 股、美股和加密货币入口，各模块按自身数据范围标注，不把历史研究包装成实时行情。

## 数据如何更新

| 数据链 | 更新方式 | 边界 |
| --- | --- | --- |
| A 股研究 | 本地每日增量研究完成后，由独立任务每 5 分钟检查变化，校验后发布到本仓库 | 依赖本机与 Codex 任务运行；部署有延迟，不是秒级同步；不重复研究或回测 |
| IBKR Paper | 既有私有采集流程生成报告；本仓库在北京时间／新加坡时间 **09:45、18:45、23:45** 校验公开快照并部署 | 目前仍通过原站的公开数据源中转；GitHub 排队可能延迟 |
| 页面与分析代码 | 更新版本化文件，再由 GitHub Actions 部署 | 部署失败时保留此前在线版本；刷新网页不会触发券商查询 |

本地同步任务也会将 GitHub 上较新的已校验 Paper 记录同步回工作台；本地页面和分析源文件是发布依据，遇到双方修改冲突时保留文件并报告，不静默覆盖。

公开 Paper 同步会检查历史日期、数据范围与收益一致性，并仅保留允许公开的字段。此仓库不保存券商凭据、账号标识或原始账户报表。

## 如何理解报告

- **A 股前瞻模拟与 IBKR Paper 是两条独立记录。** 不能把一方的策略说明直接当作另一方的实际执行证明。
- **TWR（时间加权收益率）**按每日收益复利计算，用于与金额损益分别观察。
- **最新日收益分解**用于解释报表损益；尚未完成完整区间逐笔费用、利息结转和现金流水归因。
- 量化大赛页面保留规则与赛期说明；参赛账户绑定、正式成绩、完整基准和风险调整评估仍有待核验。
- 网站为只读研究展示，不执行交易；模拟结果不代表可实现的实盘收益。

## 仓库结构

```text
.github/workflows/pages.yml   # 公开快照校验与 GitHub Pages 部署
index.html                    # 工作台入口
output/agent_console/         # 工作台、量化大赛、公开数据和分析脚本
output/                       # 可下载的研究报告与公开结果
research/                     # 导出的研究资料
scripts/                      # 公开 Paper 同步及收益计算
public-export-manifest.json   # 公开导出范围与数据日期
```

这是**公开发布仓库**，不包含完整的本地研究环境、私有采集配置或凭据。直接访问 Demo 即可浏览结果。

---

**[进入公开工作台 →](https://seanfan1228-a11y.github.io/quant-research-workbench/)**
