module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Must stay last — https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/installation/#babel-plugin
      'react-native-reanimated/plugin',
    ],
  };
};
