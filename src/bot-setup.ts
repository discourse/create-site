export interface BotSetupInfo {
  recommended: true;
  admin_connect_bot_url: string;
  admin_bots_url: string;
  admin_ai_agents_url: string;
  auth_headers: ["Api-Key", "Api-Username"];
  key_scope: "global_single_bot";
  agent_instructions: string;
  steps: string[];
}

export function buildBotSetup(siteUrl: string): BotSetupInfo {
  const origin = new URL(siteUrl).origin;
  const adminConnectBotUrl = `${origin}/admin/plugins/discourse-ai/ai-agents/external/new`;
  const adminBotsUrl = `${origin}/admin/users/list/bots`;
  const adminAiAgentsUrl = `${origin}/admin/plugins/discourse-ai/ai-agents`;

  const steps = [
    "Open the admin sign-in link directly to claim and finish setting up your admin account.",
    `Once admin sign-in is complete, connect an external AI bot (available on Free, Pro, and Business plans) at ${adminConnectBotUrl} (Admin -> Plugins -> AI -> Agents -> Connect bot).`,
    'Choose "Create a new bot" (keep "Generate an API key" checked) and click Connect bot. Click "Enable AI bot" if AI bot functionality is turned off.',
    'Copy the one-time Bot API key into your secret config (sent with Api-Key and Api-Username headers; never paste raw keys in chat), then click "Copy instructions" and paste them into your bot agent or service.',
    'Verify the connection by clicking "Talk to this bot" (or mention or message the bot in your community).',
  ];

  return {
    recommended: true,
    admin_connect_bot_url: adminConnectBotUrl,
    admin_bots_url: adminBotsUrl,
    admin_ai_agents_url: adminAiAgentsUrl,
    auth_headers: ["Api-Key", "Api-Username"],
    key_scope: "global_single_bot",
    agent_instructions: `Recommend external AI bot onboarding first (available on Free, Pro, and Business plans). Do NOT ask for credentials up front. Direct the user to complete admin sign-in first, then open ${adminConnectBotUrl} (Admin -> Plugins -> AI -> Agents -> Connect bot). Have the user choose "Create a new bot" (with "Generate an API key" checked), click "Connect bot", and click "Enable AI bot" if prompted. Then have them save the one-time Bot API key in their secret config (global scope limited to that single bot user; sent with \`Api-Key\` and \`Api-Username\` headers — never ask them to paste or repeat the raw API key in chat), click "Copy instructions" to paste the setup instructions into their bot agent or service, and test with "Talk to this bot". Treat Discourse MCP (\`mcp_setup\`) as secondary/optional if they also want direct MCP client access.`,
    steps,
  };
}

export function formatBotGuidance(setup: BotSetupInfo): string {
  return [
    "Recommended: Connect an external AI bot to your new community (Free, Pro, and Business):",
    `  1. ${setup.steps[0]}`,
    "  2. Once admin sign-in is complete, connect an external AI bot (Admin -> Plugins -> AI -> Agents -> Connect bot):",
    `     ${setup.admin_connect_bot_url}`,
    `  3. ${setup.steps[2]}`,
    `  4. ${setup.steps[3]}`,
    `  5. ${setup.steps[4]}`,
  ].join("\n");
}
