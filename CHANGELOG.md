# Changelog

All notable changes to the "Claude Profile Switcher" extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2025-12-01

### Added

- Initial release
- Profile detection from `.claude-profiles` directory
- Status bar showing current active profile
- Quick pick profile switcher
- Commands: "Switch Profile" and "Show Current Profile"
- Configuration options for directory names and status bar visibility
- Automatic profile detection by comparing CLAUDE.md content
- File system watcher for real-time status bar updates
- Preservation of executable permissions for shell scripts
