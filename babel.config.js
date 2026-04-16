/** Reanimated: плагин обязан быть последним в списке (требование библиотеки). */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: ["react-native-reanimated/plugin"],
  };
};
