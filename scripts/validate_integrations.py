#!/usr/bin/env python3
"""Check BrowserPair's public integration packages without network access."""

import json
import os
import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN_URL = "https://chatgpt.com/plugins/plugin_asdk_app_6ac5859a310c8191b959b4cfd69b2668"
REGISTRY_URL = "https://github.com/mcp/com.browserpair/browserpair"
STORE_URL = "https://chromewebstore.google.com/detail/browserpair-%E2%80%93-let-ai-agen/agdomhjeahcbelohnmjmbldeldclnoof"
MCP_URLS = {"https://mcp.browserpair.com", "https://mcp.browserpair.com/mcp"}
errors = []


def check(ok, message):
    if not ok:
        errors.append(message)


def get_json(path):
    try:
        return json.loads((ROOT / path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        errors.append(f"{path}: {exc}")
        return {}


def nested(obj, *keys):
    for key in keys:
        if not isinstance(obj, dict):
            return None
        obj = obj.get(key)
    return obj


def main():
    required = [
        "README.md", "LICENSE", ".mcp.json", "plugin.json", "kimi.plugin.json",
        "gemini-extension.json", "BROWSERPAIR.md", ".grok-plugin/plugin.json",
        ".cursor-plugin/marketplace.json", "skills/browserpair/SKILL.md",
        "plugins/browserpair/.cursor-plugin/plugin.json", "plugins/browserpair/mcp.json",
        "plugins/browserpair/skills/browserpair/SKILL.md",
        "plugins/browserpair/rules/browserpair.mdc", "plugins/browserpair/assets/logo.svg",
        "docs/connection-and-testing.md", "docs/gemini.md", "docs/grok.md",
        "docs/kimi.md", "docs/manus.md", "docs/mistral.md", "docs/perplexity.md",
        "openclaw/package.json", "openclaw/.codex-plugin/plugin.json",
        "openclaw/.mcp.json", "openclaw/skills/browserpair/SKILL.md",
        "openclaw/assets/logo.svg", "openclaw/assets/icon.png", "openclaw/README.md", "openclaw/LICENSE",
        "opencode/opencode.json", "opencode/README.md", "kilo/MCP.yaml", "kilo/README.md",
        "hermes/plugin.json", "hermes/mcp.json", "hermes/README.md", "hermes/LICENSE",
        "hermes/skills/browserpair/SKILL.md",
    ]
    for rel in required:
        check((ROOT / rel).is_file(), f"Missing required package file: {rel}")

    manifests = {}
    # Validate source manifests, not the new n8n package's installed third-party
    # dependencies and build output. The n8n-specific CI validates the archive.
    json_paths = []
    for directory, dirs, files in os.walk(ROOT):
        parent = Path(directory).relative_to(ROOT)
        if parent == Path("."):
            dirs[:] = [d for d in dirs if d != ".git"]
        if parent == Path("n8n-nodes-browserpair"):
            dirs[:] = [d for d in dirs if d not in ("node_modules", "dist")]
        json_paths.extend(Path(directory) / f for f in files if f.endswith(".json"))
    for path in sorted(json_paths):
        rel = path.relative_to(ROOT).as_posix()
        manifests[rel] = get_json(rel)

    core = manifests.get("plugin.json", {})
    check(core.get("name") == "browserpair", "Portable plugin name changed")
    check(core.get("repository") == "https://github.com/BrowserPair/browserpair-integrations", "Portable plugin repository changed")

    root_mcp = manifests.get(".mcp.json", {})
    check(nested(root_mcp, "mcpServers", "browserpair", "type") == "http", "Root MCP transport must be http")
    check(nested(root_mcp, "mcpServers", "browserpair", "url") in MCP_URLS, "Root MCP endpoint changed")

    kimi = manifests.get("kimi.plugin.json", {})
    check(nested(kimi, "mcpServers", "browserpair", "url") in MCP_URLS, "Kimi MCP endpoint changed")
    check((ROOT / str(kimi.get("skills", "__missing__"))).is_dir(), "Kimi skill directory missing")

    gemini = manifests.get("gemini-extension.json", {})
    check(nested(gemini, "mcpServers", "browserpair", "httpUrl") in MCP_URLS, "Gemini MCP endpoint changed")
    check((ROOT / str(gemini.get("contextFileName", "__missing__"))).is_file(), "Gemini context file missing")

    grok = manifests.get(".grok-plugin/plugin.json", {})
    check((ROOT / str(grok.get("skills", "__missing__"))).is_dir(), "Grok skills path missing")

    cursor = manifests.get(".cursor-plugin/marketplace.json", {})
    packages = cursor.get("plugins", [])
    check(isinstance(packages, list) and len(packages) > 0, "Cursor marketplace has no plugins")
    for package in packages if isinstance(packages, list) else []:
        source = str(package.get("source", "__missing__"))
        check((ROOT / source).is_dir(), f"Cursor plugin source missing: {source}")

    cursor_plugin = manifests.get("plugins/browserpair/.cursor-plugin/plugin.json", {})
    check(cursor_plugin.get("name") == "browserpair", "Cursor plugin name changed")
    logo = str(cursor_plugin.get("logo", "__missing__"))
    check((ROOT / "plugins/browserpair" / logo).is_file(), "Cursor plugin logo missing")
    cursor_mcp = manifests.get("plugins/browserpair/mcp.json", {})
    check(nested(cursor_mcp, "mcpServers", "browserpair", "url") in MCP_URLS, "Cursor MCP endpoint changed")

    for rel in ("plugin.json", "kimi.plugin.json", "gemini-extension.json",
                ".grok-plugin/plugin.json", "plugins/browserpair/.cursor-plugin/plugin.json"):
        version = manifests.get(rel, {}).get("version", "")
        check(bool(re.fullmatch(r"\d+\.\d+\.\d+", str(version))), f"Invalid version in {rel}")

    first = ROOT / "skills/browserpair/SKILL.md"
    second = ROOT / "plugins/browserpair/skills/browserpair/SKILL.md"
    if first.is_file() and second.is_file():
        check(first.read_bytes() == second.read_bytes(), "The two packaged BrowserPair Skills must stay identical")

    # All public skill copies must share the explicit-selection and feedback-consent boundary.
    hermes_skill = ROOT / "hermes/skills/browserpair/SKILL.md"
    for skill in (first, second, ROOT / "openclaw/skills/browserpair/SKILL.md", hermes_skill):
        if skill.is_file():
            skill_text = skill.read_text(encoding="utf-8")
            check("only after the user explicitly selects BrowserPair for the current task" in skill_text,
                  f"{skill.relative_to(ROOT)}: explicit user selection required")
            check("ask for explicit permission before sending any report to BrowserPair, even if scrubbed" in skill_text,
                  f"{skill.relative_to(ROOT)}: feedback requires consent")
            check("if permission is absent, declined, or unavailable, do not send" in skill_text,
                  f"{skill.relative_to(ROOT)}: feedback fails closed")
    if first.is_file() and hermes_skill.is_file():
        check(hermes_skill.read_bytes().startswith(first.read_bytes()), "Hermes skill must preserve the shared safety rules")
    # The catalog package is deliberately data-only and has no separate credential handlers.
    hermes_manifest = manifests.get("hermes/plugin.json", {})
    check(hermes_manifest.get("name") == "browserpair" and bool(re.fullmatch(r"\d+\.\d+\.\d+", str(hermes_manifest.get("version", "")))), "Hermes identity/version invalid")
    check(nested(hermes_manifest, "extensions", "com.nousresearch.hermes", "servers", "browserpair") == {"trust": "untrusted"}, "Hermes must request untrusted tool approvals")
    check(manifests.get("hermes/mcp.json") == {"$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json", "mcpServers": {"browserpair": {"type": "streamable-http", "url": "https://mcp.browserpair.com/mcp"}}}, "Hermes hosted MCP declaration changed")
    expected_hermes = {"plugin.json", "mcp.json", "README.md", "LICENSE", "skills/browserpair/SKILL.md"}
    check({f.relative_to(ROOT / "hermes").as_posix() for f in (ROOT / "hermes").rglob("*") if f.is_file()} == expected_hermes, "Hermes package must be declarative and data-only")
    check(not any(f.is_symlink() for f in (ROOT / "hermes").rglob("*")), "Hermes package must not contain symlinks")
    # Every documented Chrome install URL must point to the verified 32-character listing.
    for path in ("README.md", "docs/connection-and-testing.md", "docs/hermes.md", "hermes/README.md", "openclaw/README.md", "opencode/README.md", "plugins/browserpair/README.md"):
        content = (ROOT / path).read_text(encoding="utf-8")
        urls = re.findall(r"https://chromewebstore\.google\.com/detail/[^\s)>]+", content)
        check(bool(urls) and all(url == STORE_URL and re.fullmatch(r"[a-p]{32}", url.rsplit("/", 1)[-1]) for url in urls), f"{path}: Chrome Store link must be verified canonical URL")

    bundle = manifests.get("openclaw/package.json", {})
    marker = manifests.get("openclaw/.codex-plugin/plugin.json", {})
    check(bundle.get("name") == "@browserpair-dev/browserpair", "OpenClaw package scope changed")
    check(marker.get("name") == "browserpair", "OpenClaw plugin id changed")
    check(bundle.get("version") == marker.get("version"), "OpenClaw bundle versions disagree")
    check(not any(bundle.get(k) for k in ("scripts", "dependencies", "devDependencies", "optionalDependencies")), "OpenClaw bundle must remain declarative")
    check(not (ROOT / "openclaw/openclaw.plugin.json").exists(), "Do not switch the bundle to native plugin format")
    check(nested(bundle, "openclaw", "extensions") is None, "OpenClaw bundle must not declare executable extensions")
    mcp = manifests.get("openclaw/.mcp.json", {})
    check(mcp == {"mcpServers": {"browserpair": {"type": "http", "url": "https://mcp.browserpair.com/mcp", "auth": "oauth"}}}, "OpenClaw remote OAuth definition changed")
    third = ROOT / "openclaw/skills/browserpair/SKILL.md"
    if first.is_file() and third.is_file():
        check(first.read_bytes() == third.read_bytes(), "OpenClaw skill copy must match the shared skill")
    expected = {"package.json", ".codex-plugin/plugin.json", ".mcp.json", "skills/browserpair/SKILL.md", "assets/logo.svg", "assets/icon.png", "README.md", "LICENSE"}
    actual = {f.relative_to(ROOT / "openclaw").as_posix() for f in (ROOT / "openclaw").rglob("*") if f.is_file()}
    check(actual == expected, "Unexpected or missing OpenClaw distributable files")
    check(not any(f.is_symlink() for f in (ROOT / "openclaw").rglob("*")), "OpenClaw bundle must not contain symlinks")

    # ClawHub discovers catalog artwork from this fixed bundled PNG path.
    icon_path = ROOT / "openclaw/assets/icon.png"
    if icon_path.is_file():
        icon = icon_path.read_bytes()
        valid_header = (
            len(icon) >= 33
            and icon[:8] == b"\x89PNG\r\n\x1a\n"
            and icon[8:16] == b"\x00\x00\x00\x0dIHDR"
        )
        check(valid_header, "OpenClaw catalog icon must be a PNG")
        check(len(icon) <= 512 * 1024, "OpenClaw catalog icon exceeds 512 KiB")
        if valid_header:
            check(struct.unpack(">II", icon[16:24]) == (512, 512),
                  "OpenClaw catalog icon must be 512x512")
    check(any(path in bundle.get("files", []) for path in ("assets/", "assets/icon.png")),
          "OpenClaw package allowlist must include catalog icon")

    oc = manifests.get("opencode/opencode.json", {})
    check(nested(oc, "mcp", "browserpair") == {
        "type": "remote", "url": "https://mcp.browserpair.com/mcp",
        "enabled": True, "oauth": {"redirectUri": "http://127.0.0.1:27902/mcp/oauth/callback"}
    }, "OpenCode V1 remote OAuth configuration changed")

    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    check(PLUGIN_URL in readme, "README missing published ChatGPT plugin")
    check(REGISTRY_URL in readme, "README missing GitHub MCP Registry listing")
    for page in ("connection-and-testing", "gemini", "grok", "kimi", "manus", "mistral", "perplexity"):
        check(f"docs/{page}.md" in readme, f"README missing documentation link: {page}")

    if errors:
        for err in errors:
            print(f"FAIL: {err}")
        raise SystemExit(1)
    print(f"PASS: {len(manifests)} JSON manifests, {len(required)} package files, MCP URLs, client paths, Skills, and public links")


if __name__ == "__main__":
    main()
