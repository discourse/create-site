import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildBotSetup, formatBotGuidance } from "../src/bot-setup.js";

describe("External AI bot onboarding guidance", () => {
  it("builds primary bot onboarding URLs and agent instructions from site origin", () => {
    const setup = buildBotSetup("https://my-forum.discourse.group/invites/accept/token");

    assert.equal(setup.recommended, true);
    assert.equal(
      setup.admin_connect_bot_url,
      "https://my-forum.discourse.group/admin/plugins/discourse-ai/ai-agents/external/new",
    );
    assert.equal(
      setup.admin_bots_url,
      "https://my-forum.discourse.group/admin/users/list/bots",
    );
    assert.equal(
      setup.admin_ai_agents_url,
      "https://my-forum.discourse.group/admin/plugins/discourse-ai/ai-agents",
    );
    assert.deepEqual(setup.auth_headers, ["Api-Key", "Api-Username"]);
    assert.equal(setup.key_scope, "global_single_bot");

    assert.match(setup.agent_instructions, /Free, Pro, and Business/);
    assert.match(
      setup.agent_instructions,
      /https:\/\/my-forum\.discourse\.group\/admin\/plugins\/discourse-ai\/ai-agents\/external\/new/,
    );
    assert.match(setup.agent_instructions, /Create a new bot/);
    assert.match(setup.agent_instructions, /Generate an API key/);
    assert.match(setup.agent_instructions, /Enable AI bot/);
    assert.match(setup.agent_instructions, /Copy instructions/);
    assert.match(setup.agent_instructions, /Talk to this bot/);
    assert.match(setup.agent_instructions, /Api-Key/);
    assert.match(setup.agent_instructions, /Api-Username/);
    assert.match(setup.agent_instructions, /secondary\/optional/i);

    assert.equal(setup.steps.length, 5);
    assert.ok(setup.steps[1].includes(setup.admin_connect_bot_url));
  });

  it("formats human-readable bot guidance without printing raw MCP CLI commands", () => {
    const setup = buildBotSetup("https://example-forum.discourse.group");
    const formatted = formatBotGuidance(setup);

    assert.match(formatted, /^Recommended: Connect an external AI bot/m);
    assert.match(formatted, /Free, Pro, and Business/);
    assert.match(
      formatted,
      /https:\/\/example-forum\.discourse\.group\/admin\/plugins\/discourse-ai\/ai-agents\/external\/new/,
    );
    assert.match(formatted, /Create a new bot/);
    assert.match(formatted, /Generate an API key/);
    assert.match(formatted, /Copy instructions/);
    assert.match(formatted, /Talk to this bot/);
    assert.equal(formatted.includes("claude mcp add"), false);
  });
});
