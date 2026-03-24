const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('svg');

// Exclure backend-api et dist de la résolution de modules
config.resolver.blockList = [
  /backend-api\/.*/,
  /dist\/.*/,
];

// Limiter les watchFolders au répertoire du projet uniquement
config.watchFolders = [__dirname];

module.exports = config;
