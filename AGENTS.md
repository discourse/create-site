# Agent Playbook: `@discourse/create-site`

Follow this playbook when provisioning a Discourse hosted site on behalf of a user. Your goal is to minimize user round-trips and never leak credentials or bypass legal terms acceptance.

## Rules

1. **Always pass `--json`** so the CLI never blocks waiting for interactive stdin and returns structured exit codes (`0` = done, `1` = error, `2` = user action required).
2. **Two-step create flow:** Ask ONLY for community name, plan, organization name, and organization website first, then show the plan-specific terms URLs in a separate confirmation message before creating the site.
3. **Never invent or auto-accept legal terms.** Only pass `--accept-terms` and `--accept-account-terms` after the user explicitly confirms the URLs returned in Step 2 (`terms_urls`).
4. **Skip subdomain and region by default:** Subdomain is automatically generated from the community name (with automatic collision retry), and region defaults to `global`. Only pass `--subdomain` or `--region` if the user explicitly asks to customize them.
5. **Never inspect or echo `state.json`.** Raw `access_token` and `device_code` values are intentionally omitted from CLI output.

## Minimal Agent Flow

### 1. Authenticate (if needed) & check Step 1 options
Run:
```bash
discourse-create-site create --json
```
- If exit code is `2` with `code: "auth_required"`:
  - Present `verification_uri_complete` and `user_code` to the user and ask them to approve in their browser (or re-run `auth start --signup --json` if they need a new Discourse ID account).
  - Once they approve, run `discourse-create-site auth poll --json`, then re-run `discourse-create-site create --json`.
- If exit code is `2` with `code: "missing_input"` (`step: 1`):
  - From `available_plans`, ask the user **ONLY** for:
    - Community name (`--name`)
    - Desired plan (`--plan`: `free`, `pro`, `business`; mention trial duration for paid plans)
    - Organization name (`--org-name`)
    - Organization website (`--org-website`, e.g. `example.com`)
  - Do **not** ask for subdomain or server region unless the user brings them up.

### 2. Fetch Step 2 terms for the chosen plan
Run:
```bash
discourse-create-site create \
  --name "<Community Name>" \
  --plan <plan> \
  --org-name "<Organization Name>" \
  --org-website "<example.com>" \
  [--subdomain "<custom-slug>"] \
  [--region <global|eu>] \
  --json
```
- This exits `2` with `code: "terms_required"` (`step: 2`), returning the exact `terms_urls` for the chosen plan (`terms_urls.hosting`, plus `terms_urls.user` when `user_terms_needed` is `true`).
- Show the user those exact URL(s) in a separate confirmation step and ask them to agree.

### 3. Provision the site
Once confirmed, run:
```bash
discourse-create-site create \
  --name "<Community Name>" \
  --plan <plan> \
  --org-name "<Organization Name>" \
  --org-website "<example.com>" \
  --accept-terms \
  [--accept-account-terms] \
  [--subdomain "<custom-slug>"] \
  [--region <global|eu>] \
  --json
```
- Only pass `--accept-account-terms` when `user_terms_needed` was `true`.
- If an explicit `--subdomain` fails with exit `2` (`code: "subdomain_taken"`), ask the user for another `--subdomain` and re-run `create`.
- Otherwise exit `0` returns:
  - `redirect_url`: One-time admin sign-in invite link (share ONLY this URL with the user)
  - `user_handoff`: Reminder to share only `redirect_url`
  - `bot_setup`: Recommended primary external AI bot onboarding guidance (`recommended: true`, `admin_connect_bot_url`, `admin_bots_url`, `admin_ai_agents_url`, `auth_headers`, `key_scope`, `agent_instructions`, `steps`) — available on Free, Pro, and Business plans
  - `mcp_setup`: Optional secondary MCP setup guidance (`optional: true`, `admin_mcp_url`, `site_setting`, `transport`, `mcp_endpoint`, `oauth_metadata_url`, `user_prompt_suggestion`, `agent_instructions`, `post_setup_note`, `detected_client`, `steps`, `client_instructions`)

### 4. Post-provisioning handoff
Share cleanly with the user in this order:
1. **Share ONLY `redirect_url`** as a clickable link to open the new site (do not also share the bare `https://<subdomain>.discourse.group` URL, because the user must open `redirect_url` directly to claim and sign in to their admin account).
2. **Recommend connecting an external AI bot first (`bot_setup`, available on Free, Pro, and Business plans):** Tell the user that once admin sign-in is complete, they can open a clickable link to `bot_setup.admin_connect_bot_url` (`<site_origin>/admin/plugins/discourse-ai/ai-agents/external/new`, **Admin -> Plugins -> AI -> Agents -> Connect bot**), choose **"Create a new bot"** (keeping **"Generate an API key"** checked), click **Connect bot**, and click **"Enable AI bot"** if turned off. Then have them save the one-time Bot API key in their secret config (`Api-Key` and `Api-Username` headers; global scope limited to that single bot — never repeat raw keys in chat), click **"Copy instructions"** to paste into their bot agent/service, and test with **"Talk to this bot"**.
3. **Optionally offer Discourse MCP (`mcp_setup`, secondary):** If the user also or instead wants to enable MCP (`mcp_server_enabled`), share a clickable link to `mcp_setup.admin_mcp_url` (`<site_origin>/admin/config/mcp/settings`) and tell them to reply `"now add mcp support"` once enabled (**do NOT** tell the user to run a separate CLI command outside the session).
4. When the user replies `"now add mcp support"`, follow `mcp_setup.agent_instructions` (using `mcp_setup.client_instructions` as reference if applicable) to add MCP for `mcp_setup.mcp_endpoint` directly. After MCP setup is confirmed, include `mcp_setup.post_setup_note`: "Restart your coding agents after the setup. Most agents read their skills directory and MCP configuration at startup."
