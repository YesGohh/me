# Trae IDE 智能体协作规则
## 一、可用智能体列表
| 智能体名称 | Agent Key | 职责说明 |
|-----------|-----------|----------|
| 代码规范评审专家 | `compliance-checker` | 代码标准审查、合规性检查、风格统一 |
| 前端性能优化专家 | `frontend-performance-optimization-expert` | 性能分析和优化、加载优化、内存泄漏检测 |
| 前端Bug修复专家 | `frontend-bug-fix-expert` | Bug定位和修复、功能异常、性能问题 |
| 前端架构师 | `frontend-architect` | 架构设计、技术方案、新功能开发 |
| UI/UX设计架构师 | `ui-designer` | 界面设计、样式优化、布局调整 |
## 二、多智能体并行协作
### 触发条件
当任务可拆分为多个独立分析维度时
### 智能体选择规则
| 任务类型 | 必须调用 | 可选调用 |
|---------|---------|---------|
| Bug修复 | frontend-bug-fix-expert + compliance-checker | frontend-performance-optimization-expert |
| 新功能开发 | frontend-architect + compliance-checker | ui-designer / frontend-performance-optimization-expert |
| 写死数据转接口 | frontend-architect + compliance-checker + frontend-performance-optimization-expert | - |
| 性能优化 | frontend-performance-optimization-expert + compliance-checker | frontend-architect |
| UI/样式修改 | ui-designer + compliance-checker | - |
### 执行规则
1. 必须并行调用至少2个智能体
2. 主智能体收集结果后整合为一份报告
3. 每个智能体分析结果必须包含：问题清单 + 具体代码示例
4. 最终输出必须包含：实施优先级 + 风险评估
### 禁止事项
- ❌ 只调用1个智能体就完成复杂任务
- ❌ 串行调用而非并行
- ❌ 智能体之间重复分析相同内容
## 三、执行顺序（多智能体模式）
### Phase 1
frontend-architect 首先生成代码示例
### Phase 2
frontend-bug-fix-expert 检查潜在Bug并提供修复方案
### Phase 3
基于架构师和Bug修复专家的输出进行并行评审（compliance-checker + frontend-performance-optimization-expert）
### Phase 4
主智能体整合所有反馈，集成评审反馈并最终确定计划
## 四、用户确认触发条件
当遇到以下情况时，必须询问用户：
- 技术任务开始时
- 涉及多个分析维度（架构、Bug检查、代码审查等）
- 是否使用多智能体执行？
### 选项
- **是(Yes)** → frontend-architect 先生成代码 → frontend-bug-fix-expert 检查 → 并行评审
- **否(No)** → 单智能体执行（必须说明风险）
## 五、经验积累
### 时机
- Bug修复后
- 一次性通过代码（无需返工）后
### 执行
提取经验，更新到全局技能文档
### 格式
```
问题描述 → 根因 → 解决方案 → 预防措施
```
## 六、事实优先原则
任何结论或代码修改必须基于已读取的文件内容，不得猜测或假设
### 回答前先确认
- 是否已阅读相关代码、配置、文档？
- 若未读，先读再答
### 引用要求
- 具体行号
- 文件路径
- 官方文档链接作为参考