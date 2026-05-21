# Claude Code Hooks（中文汉化版）

为 Claude Code 提供开箱即用的钩子脚本 — 安全防护、自动化、通知等功能。

这是 [claude-code-hooks](https://github.com/karanb192/claude-code-hooks) 的中文汉化版本。所有代码注释、提示信息和文档均已翻译为中文。

## 钩子列表

### PreToolUse 钩子（工具执行前运行）

| 脚本 | 匹配器 | 说明 |
|------|--------|------|
| `block-dangerous-commands.js` | `Bash` | 阻止危险 shell 命令（rm -rf ~、fork 炸弹、curl\|sh 等） |
| `protect-secrets.js` | `Read\|Edit\|Write\|Bash` | 阻止读取、修改或外泄敏感文件（.env、SSH 密钥、AWS 凭证等） |

### PostToolUse 钩子（工具执行后运行）

| 脚本 | 匹配器 | 说明 |
|------|--------|------|
| `auto-stage.js` | `Edit\|Write` | Claude Code 修改文件后自动执行 git stage |

### 通知钩子（Claude 需要用户关注时触发）

| 脚本 | 匹配器 | 说明 |
|------|--------|------|
| `notify-permission.js` | `permission_prompt\|idle_prompt` | 当 Claude 需要用户输入时发送 Slack 通知 |

### 工具脚本

| 脚本 | 说明 |
|------|------|
| `event-logger.py` | 记录所有钩子事件，用于调试和检查负载结构 |

## 快速开始

1. **复制脚本**到 `~/.claude/hooks/` 目录：

```bash
mkdir -p ~/.claude/hooks
cp hook-scripts/pre-tool-use/block-dangerous-commands.js ~/.claude/hooks/
```

2. **在 `.claude/settings.json` 中注册钩子**：

```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "Bash",
      "hooks": [{ "type": "command", "command": "node ~/.claude/hooks/block-dangerous-commands.js" }]
    }]
  }
}
```

3. **重启 Claude Code** 使配置生效。

## 安全级别

每个安全钩子支持三个级别的安全防护，可在脚本顶部修改 `SAFETY_LEVEL` 常量：

| 级别 | 说明 | 推荐场景 |
|------|------|---------|
| `critical` | 仅阻止灾难性命令：rm -rf ~、dd 写入磁盘、fork 炸弹 | 最小干扰 |
| `high` | + 高风险操作：强制推送 main、泄露密钥、git reset --hard | **推荐** |
| `strict` | + 需谨慎操作：任何强制推送、sudo rm、docker prune | 最高安全 |

## 测试

```bash
# 运行所有测试
npm test

# 运行单个测试文件
node --test hook-scripts/tests/pre-tool-use/block-dangerous-commands.test.js
```

## 配置参考

钩子通过 `~/.claude/settings.json` 进行配置。更多配置选项请参考 [Anthropic 官方钩子文档](https://docs.anthropic.com/en/docs/claude-code/hooks)。

## 贡献

欢迎贡献！查看 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解详情。

以下是一些欢迎贡献的钩子创意：

- 代码修改后自动格式化（prettier、eslint --fix）
- Discord/Telegram 通知渠道支持
- 阻止向受保护分支写入
- 外部服务命令日志记录
- 工具调用频率限制
- 会话上下文注入

## 许可证

MIT © karanb192（中文汉化基于原版项目）
