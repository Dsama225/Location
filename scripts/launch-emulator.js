/**
 * Lance l'émulateur Android "flutter_emulator" en forçant le rendu logiciel
 * pour éviter l'écran noir : patch du config.ini AVD + option -gpu.
 * Si le SDK n'est pas trouvé, utilise Flutter en secours.
 */

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const AVD_NAME = 'flutter_emulator';

function getAvdBasePath() {
  return process.env.ANDROID_AVD_HOME ||
    path.join(process.env.USERPROFILE || process.env.HOME || '', '.android', 'avd');
}

function getAvdConfigPath() {
  return path.join(getAvdBasePath(), `${AVD_NAME}.avd`, 'config.ini');
}

function getAvdSnapshotsPath() {
  return path.join(getAvdBasePath(), `${AVD_NAME}.avd`, 'snapshots');
}

/** Supprime les snapshots incompatibles (erreur "feature 98"). */
function removeAvdSnapshots() {
  const snapPath = getAvdSnapshotsPath();
  if (!fs.existsSync(snapPath)) return;
  try {
    fs.rmSync(snapPath, { recursive: true });
    console.log('Snapshots supprimés (évite l\'erreur "feature 98").');
  } catch (e) {
    console.warn('Impossible de supprimer les snapshots:', e.message);
  }
}

function patchAvdForSoftwareGpu() {
  const configPath = getAvdConfigPath();
  if (!fs.existsSync(configPath)) {
    console.warn('AVD config non trouvé:', configPath);
    return false;
  }
  let content = fs.readFileSync(configPath, 'utf8');
  const fixes = {
    'hw.gpu.mode': 'swiftshader',
    'hw.gpu.enabled': 'yes',
  };
  let modified = false;
  for (const [key, value] of Object.entries(fixes)) {
    const regex = new RegExp(`^(\\s*${key.replace(/\./g, '\\.')}\\s*=\\s*).*`, 'gm');
    if (regex.test(content)) {
      content = content.replace(regex, `$1${value}`);
      modified = true;
    } else {
      content += `\n${key}=${value}`;
      modified = true;
    }
  }
  if (modified) {
    fs.writeFileSync(configPath, content, 'utf8');
    console.log('AVD config mis à jour : rendu logiciel (swiftshader) activé.');
  }
  return true;
}

function getEmulatorPath() {
  const roots = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
  ].filter(Boolean);

  for (const root of roots) {
    const emulator = path.join(root, 'emulator', 'emulator.exe');
    if (fs.existsSync(emulator)) return emulator;
  }
  return null;
}

function main() {
  patchAvdForSoftwareGpu();
  removeAvdSnapshots();

  const emulatorPath = getEmulatorPath();

  if (emulatorPath) {
    console.log('Lancement de l\'émulateur (rendu logiciel, sans snapshot)...');
    const child = spawn(emulatorPath, [
      '-avd', AVD_NAME,
      '-gpu', 'swiftshader_indirect',
      '-no-snapshot-load',
      '-no-snapshot-save',
    ], {
      stdio: 'inherit',
      shell: false,
      detached: true,
    });
    child.unref();
    return;
  }

  console.log('SDK Android non trouvé. Lancement via Flutter (AVD déjà patché si trouvé)...');
  const flutter = process.platform === 'win32' ? 'flutter.bat' : 'flutter';
  spawn(flutter, ['emulators', '--launch', AVD_NAME], {
    stdio: 'inherit',
    shell: true,
  });
}

main();
