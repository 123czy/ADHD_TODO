/\*\*

- @file TODO.md
- @input Overview.md, /Users/chenziyang/.codex/skills/tdd-workflow/references/gen_todo_prompt.md
- @output Focus Protocol (FP) 分阶段可验收任务清单
- @pos Project Planning
- @invariant 每条 TODO 都包含明确可重复的验证步骤
  \*/

# Focus Protocol (FP) TODO

## 说明

- 文档用途：用于规划和跟踪项目落地的分阶段任务。
- 任务拆分原则：条目小而明确，尽量 0.5～1 人日可以完成。
- 标签说明（方括号标签）：
  - [repo] 仓库结构 / 分支 / 配置
  - [core] 核心业务 / 核心库 / 协议实现
  - [daemon] 守护进程 / 后台服务
  - [app] GUI 应用
  - [cli] 命令行工具
  - [agent] Guest 或远端 agent
  - [test] 自动化测试 / CI / E2E 脚本
  - [doc] 文档 / 设计记录 / README
  - [log] 日志 / 观测性
  - [ui] 视觉与交互

## Phase 0：MVP 端到端闭环（约 12 项）

### 目标（Goals）

- CTDP 与 RSIP 在 Next.js 中形成完整闭环（含持久化与关键交互）。
- 关键路径具备统一日志与三道 Gate（accept/test/verify）可重复回归。
- MVP 的 AC1～AC4 均可通过自动化或可重复步骤验证。

### 阶段性交付成果（Deliverables）

- `apps/nextjs` 中存在可运行的 CTDP 与 RSIP 页面与路由入口。
- `packages/validators` 提供 FocusChain/PolicyNode/UserConfig 的 Zod schema 与类型导出。
- `packages/web` 提供本地存储适配层，CTDP/RSIP 状态可持久化。
- `pnpm accept` / `pnpm test` / `pnpm verify` 三道 Gate 可执行。
- Vitest + RTL UI 测试覆盖 CTDP/RSIP 的 Happy Path 与关键规则。

### TODO

1. [repo] 在根 `package.json` 增加 `accept`/`test`/`verify` 脚本，并创建 `tools/acceptance` 脚本入口（串行 lint/typecheck/test）。

   - 验证：执行 `pnpm accept`/`pnpm test`/`pnpm verify`，确认三者存在且退出码为 0（可用空测试兜底）。

2. [core] 在 `packages/validators` 定义 FocusChain / PolicyNode / UserConfig 的 Zod schema 与类型导出（含状态枚举与默认值）。

   - 验证：在 Node REPL 中 `import` 并 `safeParse` 样例数据，确认成功/失败分支符合预期。

3. [core] 在 `packages/web` 实现本地存储适配层（LocalStorage/版本迁移/默认值回退）用于 CTDP 与 RSIP。

   - 验证：运行脚本或单元测试写入后刷新页面，数据仍可读且版本迁移生效。

4. [core][log] 建立 Focus Protocol 日志门面（事件名、等级、payload 约束）并与 CTDP/RSIP 关键路径绑定。

   - 验证：本地触发 CTDP/RSIP 关键操作后，控制台或日志收集器可看到带事件名的输出。

5. [app][ui] 实现 CTDP 战术终端完整流程（启动仪式 → 15min 缓冲 → 专注页 → 法庭判决），并持久化 Chain/耻辱柱（红色警示展示）。

   - 验证：按流程操作后刷新页面，连胜与耻辱柱仍可见；“失败清零”立即归零；“修宪”新增例外。

6. [app][ui] 实现 RSIP 战略地图（树状图渲染、添加节点、删除父节点级联删除、每日创建限制禁用按钮）。

   - 验证：添加父/子节点后删除父节点，子孙节点消失且页面树正确更新；当天再次添加按钮为禁用。

7. [test] 为 `packages/validators` 添加 schema 单元测试（覆盖 TODO#2 的合法/非法输入与默认值）。

   - 验证：运行 `pnpm -F validators test`（或等价脚本），所有用例通过。

8. [test] 为本地存储适配层添加单元测试（覆盖 TODO#3 的持久化、默认值回退、版本迁移）。

   - 验证：运行 `pnpm -F web test`（或等价脚本），持久化相关用例通过。

9. [test] 为状态层添加测试（覆盖 TODO#4/5/6 的初始化、持久化同步、关键状态流转）。

   - 验证：运行 `pnpm -F nextjs test`，FocusChain/PolicyTree 相关用例通过。

10. [test] 为 CTDP 页面添加 UI Happy Path 测试（Vitest + RTL，使用 `data-testid` 覆盖 TODO#5 的启动/失败/修宪）。

   - 验证：运行 `pnpm -F nextjs test`，CTDP 测试通过且包含“失败清零”“修宪”断言。

11. [test] 为 RSIP 页面添加 UI 测试（Vitest + RTL，使用 `data-testid` 覆盖 TODO#6 的添加/级联删除/每日限制）。

   - 验证：运行 `pnpm -F nextjs test`，RSIP 测试通过且包含级联删除断言。

12. [test][log] 增加日志验证与 Gate 联动（覆盖 TODO#4/5/6 的关键路径日志，目标日志覆盖 100%）。

   - 验证：执行 `pnpm verify`，测试断言日志事件齐全且无异常 ERROR/FATAL 日志。

## Phase 1：视觉反馈与防抖保护（约 12 项）

### 目标（Goals）

- 引入高仪式感视觉反馈（破碎、毁灭、确认）强化规则约束。
- 关键交互新增防抖与确认，减少误操作。
- 新增统计面板，提供长期反馈。

### 阶段性交付成果（Deliverables）

- CTDP 连胜清零与 RSIP 毁灭拥有可感知的动画与音效。
- RSIP 删除具备二次确认交互。
- 统计面板显示历史最高连胜与毁灭统计。
- 对应 UI 测试与日志验证可重复运行。

### TODO

1. [app][ui] 引入 Framer Motion 并建立动画基础配置（全局 motion 设置、可复用过渡）。

   - 验证：运行 `pnpm -F nextjs dev`，页面加载时动画正常、无控制台报错。

2. [app][ui] 实现 CTDP 连胜清零“破碎”动画与音效（尊重 `prefers-reduced-motion`）。

   - 验证：触发“失败清零”后动画出现，开启 `prefers-reduced-motion` 时动画降级。

3. [app][ui] 实现 RSIP 节点被删“毁灭”动画与级联高亮（含子孙节点）。

   - 验证：删除父节点时子孙节点出现高亮并伴随动画。

4. [app][ui] 增加 RSIP 删除前二次确认弹窗（“确定要摧毁 X 天的努力吗？”）。

   - 验证：点击删除按钮先弹窗确认，取消后不删除，确认后删除。

5. [app] 增加统计面板（历史最高连胜、已销毁国策树数量）。

   - 验证：连续操作后统计值变化并持久化。

6. [log] 扩展日志事件覆盖动画/确认/统计关键路径。

   - 验证：触发动画与确认流程后日志中出现对应事件名。

7. [test] CTDP 破碎动画与降级逻辑 UI 测试（覆盖 TODO#2）。

   - 验证：运行 `pnpm -F nextjs test`，动画相关断言通过。

8. [test] RSIP 毁灭动画与级联高亮 UI 测试（覆盖 TODO#3）。

   - 验证：运行 `pnpm -F nextjs test`，高亮与动画断言通过。

9. [test] RSIP 二次确认弹窗 UI 测试（覆盖 TODO#4）。

   - 验证：运行 `pnpm -F nextjs test`，确认/取消路径均通过。

10. [test] 统计面板数据更新测试（覆盖 TODO#5）。

   - 验证：运行 `pnpm -F nextjs test`，统计断言通过。

11. [test] 动画与音效在 `prefers-reduced-motion` 下的降级测试。

   - 验证：运行 `pnpm -F nextjs test`，降级断言通过。

12. [test][log] 验证动画/确认/统计日志覆盖（目标日志覆盖 100%）。

   - 验证：执行 `pnpm verify`，日志事件断言通过且无异常 ERROR/FATAL 日志。

## Phase 2：多端与备份扩展（约 10 项）

### 目标（Goals）

- 引入基础备份/恢复能力，降低浏览器缓存丢失风险。
- 提升移动端可用性与离线可达性。
- 完成日志覆盖率收尾检查。

### 阶段性交付成果（Deliverables）

- 支持 JSON 导出/导入（本地备份）。
- 提供基础 PWA 配置与移动端布局适配。
- 日志覆盖率收尾检查完成并记录。

### TODO

1. [app][repo] 配置 PWA 清单与基础离线缓存（限定静态资源与关键路由）。

   - 验证：浏览器中可安装为 PWA，断网后仍能打开首页与本地数据。

2. [core] 增加双语模式，在整个项目中支持 中/英 语言切换，且一个页面切换后，整个项目中都有效。

   - 验证：运行 `pnpm -F nextjs dev`，切换语言后页面语言切换。

3. [core] 增加本地 JSON 导出/导入能力（FocusChain/PolicyNode/UserConfig）。

   - 验证：导出后清空本地存储，再导入可恢复数据。

4. [app] 增加数据备份/恢复入口页（包含导出/导入按钮与风险提示）。

   - 验证：UI 入口可见，导入后页面状态同步更新。

5. [app][ui] 完成移动端布局适配（关键页面不溢出、不遮挡按钮）。

   - 验证：模拟手机视口检查 CTDP/RSIP 关键按钮可点击。

6. [doc] 更新文档说明备份策略、PWA 限制与风险。

   - 验证：文档中明确导出/导入路径与注意事项。

7. [test] 导出/导入流程测试（覆盖 TODO#2/3）。

   - 验证：运行 `pnpm -F nextjs test`，导入导出流程断言通过。

8. [test] PWA 清单与离线缓存基础校验（覆盖 TODO#1）。

   - 验证：运行 `pnpm -F nextjs test` 或脚本检查 manifest/service worker 注册。

9. [test] 移动端布局回归测试（覆盖 TODO#4）。

   - 验证：运行 `pnpm -F nextjs test`，移动端断言通过。

10. [test] 备份页的异常分支测试（文件格式错误/版本不匹配）。

   - 验证：运行 `pnpm -F nextjs test`，错误提示断言通过。

11. [test][log][doc] 日志覆盖率收尾检查并记录（目标日志覆盖 100%）。

   - 验证：执行 `pnpm verify`，生成覆盖检查记录且无异常 ERROR/FATAL 日志。
