export default ({ config }) => ({
  ...config,
  extra: {
    apiUrl:
      process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.23:3000',
  },
});
