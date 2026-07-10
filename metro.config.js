const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// whisper.rn → safe-buffer нь Node-ийн `buffer`-ыг require хийдэг. RN-д default байхгүй тул
// userland polyfill (buffer package) руу чиглүүлнэ.
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  buffer: require.resolve('buffer'),
};

module.exports = config;
