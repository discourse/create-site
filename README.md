# @discourse/create-site

Agent-friendly CLI wizard to provision hosted Discourse communities via Discourse ID OAuth 2.0 Device Authorization Grant (RFC 8628).

Designed primarily for LLM coding agents (`--json` mode with structured exit code `2` handoffs and zero secret leakage) while also supporting a minimal interactive TTY wizard for humans.

## Quick Start (Interactive)

```bash
npx -y @discourse/create-site
```

## Agent Skill

Install the bundled [SKILL.md](skills/create-discourse-site/SKILL.md) across Claude Code, Codex, Cursor, Gemini CLI, OpenCode, or Antigravity:

```bash
npx skills add discourse/create-site
```

Discovery endpoints:
- Discourse ID agent auth spec: `https://id.discourse.com/auth.md`
- Discourse LLM discovery index: `https://www.discourse.org/llms.txt`

## Agent Workflow (`--json`)

In `--json` or non-TTY mode, the CLI **never blocks waiting for stdin** and **never prints `access_token` or `device_code` to stdout**. Credentials are stored per host with `0600` permissions in `~/.config/discourse-create-site/state.json`.

### Exit Codes
- `0`: Success
- `1`: Fatal or configuration error (`invalid_arguments`, `invalid_input`, `provisioning_disabled`, `expired_token`, `access_denied`, network/API error)
- `2`: Action required from the end user (`auth_required`, `authorization_pending`, `missing_input`, `terms_required`, `subdomain_taken`)

### Step-by-Step Agent Flow

1. **Check session & plans (or start device login if unauthenticated):**
   ```bash
   discourse-create-site create --json
   ```
   If unauthenticated, exits `2` with:
   ```json
   {
     "ok": false,
     "status": "action_required",
     "code": "auth_required",
     "user_code": "ABCD-EFGH",
     "verification_uri": "https://id.discourse.com/oauth/device",
     "verification_uri_complete": "https://id.discourse.com/oauth/device?user_code=ABCD-EFGH",
     "expires_in": 600,
     "interval": 5
   }
   ```
   Ask the user to open `verification_uri_complete` and confirm `user_code`. Pass `--signup` if the user needs to create a new Discourse ID account first.

2. **Complete device authorization:**
   ```bash
   discourse-create-site auth poll --json
   ```
   (Or use `--no-wait` for a single non-blocking poll returning exit `2` `authorization_pending` while waiting.)

3. **Step 1 — Collect community name, plan, and organization details:**
   Running `create --json` with missing inputs exits `2` (`step: 1`, `code: "missing_input"`) returning `available_plans`. Ask the user ONLY for their community name, desired plan, organization name (`--org-name`), and organization website (`--org-website`) (subdomain is auto-generated from the name unless they explicitly request `--subdomain`; region defaults to `global` unless overridden with `--region`).

4. **Step 2 — Show plan-specific terms & provision:**
   Run with `--name`, `--plan`, `--org-name`, and `--org-website` (without `--accept-terms` yet):
   ```bash
   discourse-create-site create \
     --name "My Community" \
     --plan free \
     --org-name "ExampleCo" \
     --org-website "example.com" \
     --json
   ```
   This exits `2` (`step: 2`, `code: "terms_required"`) with the exact `terms_urls` for that plan (`free-terms` or `trial-terms`, plus `user` 18+ terms if needed). After the user confirms, re-run with acceptance flags:
   ```bash
   discourse-create-site create \
     --name "My Community" \
     --plan free \
     --org-name "ExampleCo" \
     --org-website "example.com" \
     --accept-terms \
     --accept-account-terms \
     --json
   ```
   Pass `--subdomain <slug>` and `--region <global|eu>` only if requested (or `--customize` in interactive TTY mode to be prompted for them). On completion, exits `0` with `redirect_url` (one-time admin sign-in invite link), `user_handoff` guidance (share ONLY `redirect_url` directly with the user, not the bare site URL), primary `bot_setup` onboarding guidance for external AI bots (Free, Pro, and Business plans), and optional secondary `mcp_setup` tailored to the detected agent client or generic Streamable HTTP MCP configuration.

## Commands

- `discourse-create-site [create] [options]` — Provision a new community (default command)
- `discourse-create-site auth [options]` — Interactive device auth + poll
- `discourse-create-site auth start [--signup] [--open] [--json]` — Start device auth without blocking
- `discourse-create-site auth poll [--no-wait] [--timeout <s>] [--json]` — Poll for token completion
- `discourse-create-site auth status [--json]` — Check active token status
- `discourse-create-site auth logout [--all] [--json]` — Remove stored credentials
- `discourse-create-site info [--json]` — Show account details, terms status, and available plans
- `discourse-create-site status <token> [--wait] [--json]` — Check or wait for site readiness

## Configuration

| Flag | Environment Variable | Description | Default |
| --- | --- | --- | --- |
| `--id-url` | `DISCOURSE_ID_URL` | Discourse ID base URL | `https://id.discourse.com` |
| `--client-id` | `DISCOURSE_ID_CLIENT_ID` | Non-confidential OAuth `client_id` | Built-in default for https://id.discourse.com |
| `--config-dir` | `DISCOURSE_CREATE_SITE_CONFIG_DIR` | Credential storage dir | `$XDG_CONFIG_HOME/discourse-create-site` or `~/.config/discourse-create-site` |
| `--token` | `DISCOURSE_ID_TOKEN` | Explicit Bearer access token | Stored host token |

## Post-Provisioning External AI Bot Setup (Recommended)

After opening `redirect_url` directly and completing admin sign-in, the recommended way to connect an AI agent (available on Free, Pro, and Business plans) is an external AI bot:

1. Visit `<site_origin>/admin/plugins/discourse-ai/ai-agents/external/new` (**Admin -> Plugins -> AI -> Agents -> Connect bot**).
2. Choose **"Create a new bot"** (keep **"Generate an API key"** checked) and click **Connect bot**. Click **"Enable AI bot"** if AI bot functionality is turned off.
3. Store the one-time Bot API key in your secret config (sent with `Api-Key` and `Api-Username` headers; never echo raw keys in chat), click **"Copy instructions"**, and paste those instructions into your bot agent or service.
4. Test the connection with **"Talk to this bot"**.

`bot_setup` in `--json` output provides `recommended: true`, `admin_connect_bot_url`, `admin_bots_url`, `admin_ai_agents_url`, `auth_headers`, `key_scope`, `agent_instructions`, and `steps`.

## Post-Provisioning MCP Setup (Optional / Secondary)

If you also or instead want direct MCP access, newly provisioned sites do not enable Discourse's built-in MCP server by default. Once the user opens `redirect_url` directly and finishes admin sign-in:

1. Visit `<site_origin>/admin/config/mcp/settings` and enable MCP (`mcp_server_enabled`).
2. Reply `"now add mcp support"` inside your AI agent session so the agent configures `<site_origin>/mcp` (Streamable HTTP, OAuth discovery at `<site_origin>/.well-known/oauth-protected-resource/mcp`) for you without needing to run an external CLI command.
3. After MCP setup is confirmed: Restart your coding agents after the setup. Most agents read their skills directory and MCP configuration at startup.

`mcp_setup` in `--json` output includes `optional: true`, `admin_mcp_url`, `user_prompt_suggestion` (`"now add mcp support"`), `agent_instructions`, `post_setup_note`, and `client_instructions` as a reference for the detected agent client (or generic Streamable HTTP configuration).

## Development

```bash
npm install
npm run typecheck
npm test
```
