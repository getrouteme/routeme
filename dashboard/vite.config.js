export default {
  server: { port: 5767, proxy: { '/api': 'http://127.0.0.1:5766', '/v1': 'http://127.0.0.1:5766', '/byok': 'http://127.0.0.1:5766' } },
  build: { outDir: 'dist' },
};
