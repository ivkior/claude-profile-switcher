import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

let statusBarItem: vscode.StatusBarItem;

interface ProfileInfo {
  name: string;
  path: string;
  description?: string;
}

export function activate(context: vscode.ExtensionContext) {
  console.log('Claude Profile Switcher is now active');

  // Create status bar item
  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBarItem.command = 'claude-profile-switcher.switch';
  context.subscriptions.push(statusBarItem);

  // Register commands
  const switchCommand = vscode.commands.registerCommand(
    'claude-profile-switcher.switch',
    () => switchProfile()
  );

  const showCurrentCommand = vscode.commands.registerCommand(
    'claude-profile-switcher.showCurrent',
    () => showCurrentProfile()
  );

  context.subscriptions.push(switchCommand, showCurrentCommand);

  // Initial status bar update
  updateStatusBar();

  // Watch for changes in .claude directory
  const workspaceFolder = getWorkspaceFolder();
  if (workspaceFolder) {
    const watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(workspaceFolder, '.claude/**/*')
    );
    watcher.onDidChange(() => updateStatusBar());
    watcher.onDidCreate(() => updateStatusBar());
    watcher.onDidDelete(() => updateStatusBar());
    context.subscriptions.push(watcher);
  }
}

export function deactivate() {
  if (statusBarItem) {
    statusBarItem.dispose();
  }
}

function getWorkspaceFolder(): string | undefined {
  const folders = vscode.workspace.workspaceFolders;
  return folders && folders.length > 0 ? folders[0].uri.fsPath : undefined;
}

function getConfig() {
  const config = vscode.workspace.getConfiguration('claudeProfileSwitcher');
  return {
    profilesDirectory: config.get<string>('profilesDirectory', '.claude-profiles'),
    targetDirectory: config.get<string>('targetDirectory', '.claude'),
    showStatusBar: config.get<boolean>('showStatusBar', true),
  };
}

function getProfilesPath(): string | undefined {
  const workspaceFolder = getWorkspaceFolder();
  if (!workspaceFolder) {
    return undefined;
  }
  const config = getConfig();
  const profilesPath = path.join(workspaceFolder, config.profilesDirectory);
  return fs.existsSync(profilesPath) ? profilesPath : undefined;
}

function getTargetPath(): string | undefined {
  const workspaceFolder = getWorkspaceFolder();
  if (!workspaceFolder) {
    return undefined;
  }
  const config = getConfig();
  return path.join(workspaceFolder, config.targetDirectory);
}

async function getProfiles(): Promise<ProfileInfo[]> {
  const profilesPath = getProfilesPath();
  if (!profilesPath) {
    return [];
  }

  try {
    const entries = await fs.promises.readdir(profilesPath, { withFileTypes: true });
    const profiles: ProfileInfo[] = [];

    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        const profilePath = path.join(profilesPath, entry.name);
        const description = await getProfileDescription(profilePath);
        profiles.push({
          name: entry.name,
          path: profilePath,
          description,
        });
      }
    }

    return profiles.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.error('Error reading profiles:', error);
    return [];
  }
}

async function getProfileDescription(profilePath: string): Promise<string | undefined> {
  const claudeMdPath = path.join(profilePath, 'CLAUDE.md');
  try {
    if (fs.existsSync(claudeMdPath)) {
      const content = await fs.promises.readFile(claudeMdPath, 'utf-8');
      // Extract first heading or first line as description
      const match = content.match(/^#\s+(.+)$/m);
      if (match) {
        return match[1].trim();
      }
      const firstLine = content.split('\n').find(line => line.trim());
      return firstLine?.substring(0, 50);
    }
  } catch {
    // Ignore errors
  }
  return undefined;
}

async function detectCurrentProfile(): Promise<string | undefined> {
  const targetPath = getTargetPath();
  const profilesPath = getProfilesPath();

  if (!targetPath || !profilesPath || !fs.existsSync(targetPath)) {
    return undefined;
  }

  const profiles = await getProfiles();

  for (const profile of profiles) {
    if (await compareDirectories(targetPath, profile.path)) {
      return profile.name;
    }
  }

  return undefined;
}

async function compareDirectories(dir1: string, dir2: string): Promise<boolean> {
  // Simple comparison: check if CLAUDE.md content matches
  const file1 = path.join(dir1, 'CLAUDE.md');
  const file2 = path.join(dir2, 'CLAUDE.md');

  try {
    if (fs.existsSync(file1) && fs.existsSync(file2)) {
      const content1 = await fs.promises.readFile(file1, 'utf-8');
      const content2 = await fs.promises.readFile(file2, 'utf-8');
      return content1 === content2;
    }
  } catch {
    // Ignore errors
  }

  return false;
}

async function updateStatusBar() {
  const config = getConfig();

  if (!config.showStatusBar) {
    statusBarItem.hide();
    return;
  }

  const profilesPath = getProfilesPath();
  if (!profilesPath) {
    statusBarItem.hide();
    return;
  }

  const currentProfile = await detectCurrentProfile();

  if (currentProfile) {
    statusBarItem.text = `$(settings-gear) Claude: ${currentProfile}`;
    statusBarItem.tooltip = `Current Claude profile: ${currentProfile}\nClick to switch`;
  } else {
    statusBarItem.text = '$(settings-gear) Claude: (none)';
    statusBarItem.tooltip = 'No Claude profile active\nClick to select one';
  }

  statusBarItem.show();
}

async function switchProfile() {
  const profilesPath = getProfilesPath();

  if (!profilesPath) {
    vscode.window.showWarningMessage(
      'No .claude-profiles directory found in this workspace. ' +
      'Create a .claude-profiles directory with your profile configurations.'
    );
    return;
  }

  const profiles = await getProfiles();

  if (profiles.length === 0) {
    vscode.window.showWarningMessage(
      'No profiles found in .claude-profiles directory. ' +
      'Add subdirectories with Claude configurations.'
    );
    return;
  }

  const currentProfile = await detectCurrentProfile();

  const items: vscode.QuickPickItem[] = profiles.map(profile => ({
    label: profile.name === currentProfile ? `$(check) ${profile.name}` : profile.name,
    description: profile.description,
    detail: profile.name === currentProfile ? 'Currently active' : undefined,
  }));

  const selected = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select a Claude profile to activate',
    title: 'Switch Claude Profile',
  });

  if (!selected) {
    return;
  }

  const profileName = selected.label.replace('$(check) ', '');
  const profile = profiles.find(p => p.name === profileName);

  if (!profile) {
    return;
  }

  await applyProfile(profile);
}

async function applyProfile(profile: ProfileInfo) {
  const targetPath = getTargetPath();

  if (!targetPath) {
    vscode.window.showErrorMessage('Could not determine target directory.');
    return;
  }

  try {
    // Remove existing .claude directory
    if (fs.existsSync(targetPath)) {
      await fs.promises.rm(targetPath, { recursive: true, force: true });
    }

    // Copy profile to .claude
    await copyDirectory(profile.path, targetPath);

    vscode.window.showInformationMessage(
      `Switched to Claude profile: ${profile.name}`
    );

    updateStatusBar();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    vscode.window.showErrorMessage(
      `Failed to switch profile: ${message}`
    );
  }
}

async function copyDirectory(src: string, dest: string) {
  await fs.promises.mkdir(dest, { recursive: true });

  const entries = await fs.promises.readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyDirectory(srcPath, destPath);
    } else {
      await fs.promises.copyFile(srcPath, destPath);
      // Preserve executable permissions for shell scripts
      if (entry.name.endsWith('.sh')) {
        const stat = await fs.promises.stat(srcPath);
        await fs.promises.chmod(destPath, stat.mode);
      }
    }
  }
}

async function showCurrentProfile() {
  const profilesPath = getProfilesPath();

  if (!profilesPath) {
    vscode.window.showInformationMessage(
      'No .claude-profiles directory found in this workspace.'
    );
    return;
  }

  const currentProfile = await detectCurrentProfile();

  if (currentProfile) {
    vscode.window.showInformationMessage(
      `Current Claude profile: ${currentProfile}`
    );
  } else {
    vscode.window.showInformationMessage(
      'No Claude profile is currently active.'
    );
  }
}
