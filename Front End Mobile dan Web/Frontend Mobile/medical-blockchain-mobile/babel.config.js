module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        "babel-preset-expo",
        {
          // Nonaktifkan reanimated plugin karena tidak digunakan
          reanimated: false,
        },
      ],
    ],
  };
};
