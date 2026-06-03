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

        console.log(`[Slack → Manager] ${userText}`);

        // Try harness first
        if (this.harness?.sendMessage) {
          await this.harness.sendMessage(userText);
        }

        await say({
          text: `✅ Sent to Manager: "${userText}"`,
          thread_ts: this.currentThreadTs
        });
      } catch (err) {
        console.error('[Slack] Error:', err);
        await say("Error forwarding message.").catch(() => {});
      }
    });

    await this.app.start();
    console.log('✅ Slack Socket Mode connected');
  }

  async sendToSlack(text) {
    if (this.slackSay && this.currentThreadTs) {
      await this.slackSay({
        text: text,
        thread_ts: this.currentThreadTs
      }).catch(() => {});
    }
  }
}

export default new SlackService();