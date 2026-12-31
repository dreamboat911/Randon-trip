// app.json에 덧붙일 값. 하위 경로에 웹 체험판을 올릴 때만 쓴다.
module.exports = ({ config }) => {
  const baseUrl = process.env.WEB_BASE_PATH;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
