// Production: the web server (nginx in Docker) proxies /api to the backend.
export const environment = {
  production: true,
  apiUrl: '/api/v1',
};
