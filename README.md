# Claude Profile Switcher

A VS Code extension to switch [Claude Code](https://claude.ai/code) configuration profiles for different task types.

## Why?

When working with Claude Code on a single repository, you may have different task types:

- **Investigation**: Code exploration, dependency analysis, understanding existing code
- **Development**: Writing new features, fixing bugs, refactoring
- **Documentation**: Writing docs, comments, README files

Each task type benefits from different:
- Skills (`.claude/skills/`)
- Agents (`.claude/agents/`)
- Hooks (`.claude/hooks/`)
- Commands (`.claude/commands/`)
- Settings (`settings.json`)

Loading all configurations at once can:
- Consume context unnecessarily
- Cause Claude to select inappropriate skills
- Create conflicting instructions

This extension lets you **switch profiles before starting a Claude session**, ensuring only relevant configurations are loaded.

## How It Works

When you switch profiles, this extension performs a **complete replacement**:

```bash
# Equivalent to:
rm -rf .claude
cp -r .claude-profiles/<selected-profile>/. .claude/
```

This ensures:
- No leftover configurations from previous profiles
- Clean slate for each task type
- No unintended merging of settings

> **Note**: The `.claude/` directory is completely replaced. Make sure your profiles contain all necessary configurations.

## Features

- **Profile Detection**: Automatically detects `.claude-profiles` directory in your workspace
- **Status Bar**: Shows the currently active profile
- **Quick Switch**: One-click profile switching via status bar or command palette
- **Profile Preview**: Shows profile descriptions in the picker

## Usage

### 1. Create Profile Directory

Create a `.claude-profiles` directory in your project root with subdirectories for each profile:

```
your-project/
├── .claude-profiles/
│   ├── investigate/
│   │   ├── CLAUDE.md
│   │   └── skills/
│   │       └── codebase-survey.md
│   ├── develop/
│   │   ├── CLAUDE.md
│   │   ├── skills/
│   │   ├── agents/
│   │   ├── hooks/
│   │   └── settings.json
│   └── document/
│       ├── CLAUDE.md
│       └── skills/
└── .claude/              ← Active profile (managed by extension)
```

### 2. Switch Profiles

**Option A: Status Bar**
- Click on `Claude: <profile>` in the status bar
- Select a profile from the dropdown

**Option B: Command Palette**
- Press `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows/Linux)
- Type "Claude: Switch Profile"
- Select a profile

### 3. Start Claude Session

After switching, start your Claude Code session. Only the selected profile's configurations will be loaded.

## Commands

| Command | Description |
|---------|-------------|
| `Claude: Switch Profile` | Open profile picker and switch |
| `Claude: Show Current Profile` | Display the currently active profile |

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `claudeProfileSwitcher.profilesDirectory` | `.claude-profiles` | Directory containing profiles |
| `claudeProfileSwitcher.targetDirectory` | `.claude` | Target directory for active config |
| `claudeProfileSwitcher.showStatusBar` | `true` | Show current profile in status bar |

## Profile Structure

Each profile directory can contain:

```
profile-name/
├── CLAUDE.md           # Instructions for Claude (required for detection)
├── settings.json       # Claude Code settings
├── settings.local.json # Local settings (gitignored)
├── skills/             # Skill definitions
│   └── *.md
├── agents/             # Agent definitions
│   └── *.md
├── hooks/              # Hook scripts
│   └── *.sh
└── commands/           # Slash commands
    └── *.md
```

## Best Practices

1. **Keep profiles focused**: Each profile should have a clear purpose
2. **Use CLAUDE.md**: Add a descriptive heading to help identify profiles
3. **Minimal overlap**: Avoid duplicating configurations across profiles
4. **Git management**: Commit `.claude-profiles/`, gitignore `.claude/`

## Requirements

- VS Code 1.80.0 or higher
- A workspace with `.claude-profiles` directory

## Installation

### From VSIX (Local)

```bash
cd packages/claude-profile-switcher
npm install
npm run compile
npm run package
code --install-extension claude-profile-switcher-0.1.0.vsix
```

### From Marketplace

Search for "Claude Profile Switcher" in the VS Code Extensions view.

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or pull request.
