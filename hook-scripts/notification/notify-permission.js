#!/usr/bin/env node
/**
 * 通知钩子 - 当 Claude 需要用户输入时发送 Slack 警报。
 * 日志记录至：~/.claude/hooks-logs/YYYY-MM-DD.jsonl
 *
 * 在 .claude/settings.json 中配置：
 * {
 *   "hooks": {
 *     "Notification": [{
 *       "matcher": "permission_prompt|idle_prompt|elicitation_dialog",
 *       "hooks": [{ "type": "command", "command": "node /path/to/notify-permission.js" }]
 *     }]
 *   }
 * }
 *
 * 环境变量：CCH_SLA_WEBHOOK（Slack Webhook URL）
 */

const fs = require('fs');
const path = require('path');

// 渠道 Webhook（Discord/Telegram 即将支持）
const SLACK_WEBHOOK = process.env.CCH_SLA_WEBHOOK || '';

const LOG_DIR = path.join(process.env.HOME, '.claude', 'hooks-logs');

function log(data) {
  try {
    if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
    const file = path.join(LOG_DIR, `${new Date().toISOString().slice(0, 10)}.jsonl`);
    fs.appendFileSync(file, JSON.stringify({ ts: new Date().toISOString(), hook: 'notify-permission', ...data }) + '\n');
  } catch {}
}

function getNotificationType(data) {
  if (data.notification_type) return data.notification_type;
  const msg = (data.message || '').toLowerCase();
  if (msg.includes('permission') || msg.includes('approve')) return 'permission_prompt';
  if (msg.includes('idle') || msg.includes('waiting')) return 'idle_prompt';
  if (msg.includes('elicitation') || msg.includes('mcp')) return 'elicitation_dialog';
  return 'notification';
}

function getProjectName(cwd) {
  return cwd ? path.basename(cwd) : '未知项目';
}

function getShortSessionId(sessionId) {
  return sessionId ? sessionId.slice(0, 6) : '????';
}

function getEmoji(type) {
  return { permission_prompt: '🔐', idle_prompt: '💤', elicitation_dialog: '🔧' }[type] || '🔔';
}

function getTitle(type, message) {
  const msg = (message || '').toLowerCase();

  if (type === 'elicitation_dialog' || msg.includes('select') || msg.includes('choose') || msg.includes('which')) {
    return 'Claude 需要您做出选择';
  }
  if (type === 'permission_prompt') {
    if (msg.includes('bash') || msg.includes('command')) return 'Claude 需要权限许可（Bash）';
    if (msg.includes('write') || msg.includes('create file')) return 'Claude 需要权限许可（Write）';
    if (msg.includes('edit') || msg.includes('modify')) return 'Claude 需要权限许可（Edit）';
    if (msg.includes('read')) return 'Claude 需要权限许可（Read）';
    return 'Claude 需要您的关注';
  }
  if (type === 'idle_prompt') return 'Claude 正在等待您的操作';
  return 'Claude 通知';
}

function formatMessage(message) {
  if (!message) return '_未提供详细信息_';
  return message.length > 200 ? message.slice(0, 200) + '...' : message;
}

async function sendSlack(data, type) {
  if (!SLACK_WEBHOOK) return { channel: 'slack', sent: false, reason: '未配置 Webhook' };

  const payload = {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: `${getEmoji(type)} ${getTitle(type, data.message)}`, emoji: true },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*项目：*\n\`${getProjectName(data.cwd)}\`` },
          { type: 'mrkdwn', text: `*会话：*\n\`${getShortSessionId(data.session_id)}\`` },
        ],
      },
      {
        type: 'section',
        text: { type: 'mrkdwn', text: `*详情：*\n${formatMessage(data.message)}` },
      },
      {
        type: 'context',
        elements: [
          { type: 'mrkdwn', text: `📁 \`${data.cwd || '未知路径'}\`` },
          { type: 'mrkdwn', text: `🕐 ${new Date().toLocaleTimeString()}` },
        ],
      },
    ],
  };

  try {
    const res = await fetch(SLACK_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok ? { channel: 'slack', sent: true } : { channel: 'slack', sent: false, error: `HTTP ${res.status}` };
  } catch (e) {
    return { channel: 'slack', sent: false, error: e.message };
  }
}

async function sendAll(data, type) {
  return Promise.all([sendSlack(data, type)]);
}

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;

  try {
    const data = JSON.parse(input);
    if (data.hook_event_name !== 'Notification') return console.log('{}');

    log({ level: 'INPUT', notification_type: data.notification_type, message: data.message, session_id: data.session_id });

    const type = getNotificationType(data);
    const results = await sendAll(data, type);

    const sent = results.filter(r => r.sent).map(r => r.channel);
    const failed = results.filter(r => !r.sent && r.error);

    log({ level: sent.length ? 'SENT' : 'NONE', type, sent, failed, session_id: data.session_id });
    console.log('{}');
  } catch (e) {
    log({ level: 'ERROR', error: e.message });
    console.log('{}');
  }
}

if (require.main === module) {
  main();
} else {
  module.exports = {
    SLACK_WEBHOOK,
    getNotificationType,
    getProjectName,
    getShortSessionId,
    getEmoji,
    getTitle,
    formatMessage,
    sendSlack,
    sendAll,
  };
}
