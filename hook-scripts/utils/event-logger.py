#!/usr/bin/env python3
"""
事件日志记录器 - 将所有 Claude Code 钩子事件记录到文件中以供检查。

在构建自定义钩子时，了解 Claude Code 为每个事件提供了哪些数据非常重要。
此工具会记录所有钩子事件，以便您在编写自己的钩子之前检查负载结构并发现可用字段。

输出文件：~/.claude/hooks-logs/YYYY-MM-DD.jsonl

在 .claude/settings.json 中配置（添加到您想要检查的任意/全部事件中）：
{
  "hooks": {
    "PreToolUse": [{"hooks": [{"type": "command", "command": "python /path/to/event-logger.py"}]}],
    "PostToolUse": [{"hooks": [{"type": "command", "command": "python /path/to/event-logger.py"}]}],
    "Notification": [{"hooks": [{"type": "command", "command": "python /path/to/event-logger.py"}]}]
  }
}

全部 13 种支持的事件：
  SessionStart、SessionEnd、UserPromptSubmit、PreToolUse、PostToolUse、
  PostToolUseFailure、PermissionRequest、SubagentStart、SubagentStop、
  Stop、PreCompact、Setup、Notification

查看日志：
  cat ~/.claude/hooks-logs/$(date +%Y-%m-%d).jsonl | jq
  tail -f ~/.claude/hooks-logs/$(date +%Y-%m-%d).jsonl | jq
  cat ~/.claude/hooks-logs/*.jsonl | jq 'select(.hook_event_name=="PreToolUse")'
"""

import sys
import json
import os
from datetime import datetime
from pathlib import Path


def get_log_file_path():
    log_dir = Path.home() / ".claude" / "hooks-logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    return log_dir / f"{datetime.now().strftime('%Y-%m-%d')}.jsonl"


def truncate(value, max_len=2000):
    if isinstance(value, str) and len(value) > max_len:
        return f"{value[:max_len]}... ({len(value)} 个字符)"
    return value


def process(value, max_str=2000, max_list=50):
    if value is None or isinstance(value, bool):
        return value
    if isinstance(value, str):
        return truncate(value, max_str)
    if isinstance(value, (int, float)):
        return value
    if isinstance(value, list):
        items = [process(v) for v in value[:max_list]]
        if len(value) > max_list:
            items.append(f"... 还有 {len(value) - max_list} 项")
        return items
    if isinstance(value, dict):
        return {str(k): process(v) for k, v in value.items()}
    return str(value)


def main():
    stdin_data = sys.stdin.read()

    try:
        data = json.loads(stdin_data) if stdin_data else {}
    except json.JSONDecodeError:
        data = {"_raw": stdin_data}

    event = {
        "ts": datetime.now().isoformat(),
        "hook_event_name": data.get("hook_event_name", "unknown"),
        "cwd": os.getcwd(),
        "data": process(data),
    }

    log_file = get_log_file_path()
    with open(log_file, "a") as f:
        f.write(json.dumps(event, default=str) + "\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"[event-logger] 错误：{e}", file=sys.stderr)
