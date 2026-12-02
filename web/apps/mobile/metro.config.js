const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

// The shared package's sources (packages/core), as the web's Vite alias and
// tsconfig paths: '@edu-ai/core/api/learning' → packages/core/src/api/learning.
const coreSrc = path.resolve(__dirname, '../../packages/core/src');
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const name = moduleName.startsWith('@edu-ai/core/')
    ? path.join(coreSrc, moduleName.slice('@edu-ai/core/'.length))
    : moduleName;
  return (resolveRequest ?? context.resolveRequest)(context, name, platform);
};

// Uniwind must be the outermost wrapper.
module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/global.css',
  dtsFile: './src/uniwind-types.d.ts',
  // The kids' theme «البحّار» / Sailor (docs/kids-theme.md): its own light and dark (packages/tokens/uniwind.css).
  extraThemes: ['sailor-light', 'sailor-dark'],
});
