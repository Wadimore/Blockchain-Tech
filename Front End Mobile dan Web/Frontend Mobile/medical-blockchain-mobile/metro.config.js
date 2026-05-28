// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.unstable_enablePackageExports = false;
config.resolver.blockList = [/.*[/\\]\.agents([/\\].*)?$/, /.*[/\\]\.codex([/\\].*)?$/];

module.exports = config;
