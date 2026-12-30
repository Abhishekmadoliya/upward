const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Watch all files inside the pnpm monorepo so shared @fitpro/* TS packages hot-reload.
config.watchFolders = [monorepoRoot];

// Resolve packages from both app and root node_modules.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Required for modern packages with conditional exports (e.g. @ably/pubsub-device "react-native").
config.resolver.unstable_enablePackageExports = true;

// Keep symlink resolution working reliably with pnpm on Windows.
config.resolver.disableHierarchicalLookup = false;

module.exports = config;
