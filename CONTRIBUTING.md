# 贡献指南

感谢你对 claude-code-hooks-zh 的关注！

## 添加新钩子

1. **在对应目录中创建钩子脚本**：
   - `hook-scripts/pre-tool-use/` — 在工具执行前运行
   - `hook-scripts/post-tool-use/` — 在工具执行后运行
   - `hook-scripts/notification/` — 处理通知事件
   - `hook-scripts/session/` — 会话开始/结束事件

2. **遵循现有代码模式：**
   ```javascript
   #!/usr/bin/env node
   /**
    * 钩子名称 - 针对 Matcher 的事件钩子
    * 简要描述。
    * 日志记录至：~/.claude/hooks-logs/
    *
    * 在 .claude/settings.json 中配置：
    * { ... }
    */

   // 实现代码

   if (require.main === module) {
     main();
   } else {
     module.exports = { /* 导出供测试使用的函数 */ };
   }
   ```

3. **添加测试**到 `hook-scripts/tests/<事件类型>/<钩子名称>.test.js`：
   - 针对导出函数的单元测试
   - 针对 stdin/stdout 流程的集成测试
   - 配置验证测试

4. **更新 README.md**，将你的钩子添加到对应的表格中。

## 代码风格

- 保持简洁 — 不要过度设计
- 优先使用 Node.js 内置模块
- 使用 JSONL 格式记录日志到 `~/.claude/hooks-logs/`
- 优雅处理错误 — 失败时始终输出 `{}`
- 导出核心函数以便测试

## 测试

```bash
# 运行所有测试
npm test

# 运行指定的测试文件
node --test hook-scripts/tests/pre-tool-use/your-hook.test.js
```

所有测试必须通过后才能合并。

## Pull Request 流程

1. Fork 本仓库
2. 创建功能分支（`git checkout -b feat/my-hook`）
3. 添加你的钩子及测试
4. 运行 `npm test` 确保所有测试通过
5. 更新 README.md
6. 提交 PR 并附上清晰的描述

## 钩子创意

正在寻找灵感？以下是一些可能有用的钩子：

- [ ] 代码修改后自动格式化（prettier、eslint --fix）
- [ ] 权限提示时通过 Discord/Telegram 发送通知
- [ ] 阻止向受保护分支写入
- [ ] 将所有命令记录到外部服务
- [ ] 限制工具调用频率
- [ ] 会话开始时注入上下文

## 有问题？

如果你有问题或想在实现之前讨论钩子创意，请提交 Issue。
