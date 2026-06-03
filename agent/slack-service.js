import { App } from '@slack/bolt';

class SlackService {
  constructor() {
    this.app = null;
    this.slackSay = null;
    this.currentThreadTs = null;
  }

  async init(harness) {
    this.harness = harness;

    this.app = new App({
      token: process.env.SLACK_BOT_TOKEN,
      appToken: process.env.SLACK_APP_TOKEN,
      socketMode: true,
    });

    this.app.message(async ({ message, say }) => {
      try {
        if (message.subtype === 'bot_message' || message.bot_id) return;

        const userText = message.text.trim();
        this.currentThreadTs = message.thread_ts || message.ts;
        this.slackSay = say;

        console.log(`[Slack → Manager] Raw: ${userText}`);

        // Try multiple methods to get it into the manager
        if (this.harness) {
          // Option 1: Direct to harness
          if (typeof this.harness.sendMessage === 'function') {
            await this.harness.sendMessage(userText);
          }
          // Option 2: Broadcast like UI does
          if (typeof this.harness.broadcast === 'function') {
            this.harness.broadcast('user_message', { content: userText, source: 'slack' });
          }
        }

        await say({
          text: `✅ Forwarded: "${userText}"`,
          thread_ts: this.currentThreadTs
        });

      } catch (err) {
        console.error('[Slack] Error:', err);
        await say("Failed to forward.").catch(() => {});
      }
    });

    await this.app.start();
    console.log('✅ Slack trying multiple input paths');
  }

  async sendToSlack(text) {
    if (this.slackSay && this.currentThreadTs) {
      await this.slackSay({ text, thread_ts: this.currentThreadTs }).catch(() => {});
    }
  }
}

export default new SlackService();