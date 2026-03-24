module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['.'],
          alias: { '@': '.' },
        },
      ],
      'react-native-reanimated/plugin', // Doit être le dernier plugin (inclut worklets)
    ],
  };
};
