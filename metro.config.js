const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

const projectRoot = __dirname;
const localNativeModulePath = path.resolve(projectRoot, 'modules/syncbox-native');

config.watchFolders = [localNativeModulePath];

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  'syncbox-native': localNativeModulePath,
};

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@/')) {
    const mappedPath = path.resolve(projectRoot, 'src', moduleName.slice(2));
    return context.resolveRequest(context, mappedPath, platform);
  }
  if (moduleName === 'syncbox-native') {
    return context.resolveRequest(
      context,
      path.resolve(localNativeModulePath, 'index.ts'),
      platform
    );
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

// Optimize release JS bundle size: strip console.debug and dead comments in production minifier
config.transformer.minifierConfig = {
  compress: {
    drop_debugger: true,
    passes: 2,
  },
  mangle: {
    keep_fnames: false,
  },
  output: {
    comments: false,
    ascii_only: true,
  },
};

module.exports = config;
