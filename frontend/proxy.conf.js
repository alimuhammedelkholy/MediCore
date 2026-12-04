// Forwards /api calls from the Angular dev server to the .NET API, so the browser never hits CORS in development.
// The API listens on http://localhost:5180 by default (see backend/src/MediCore.API/Properties/launchSettings.json).
// Point at another address with:  API_URL=http://host:port npm start
const target = process.env.API_URL || 'http://localhost:5180';

module.exports = {
  '/api': { target, secure: false, changeOrigin: true },
};
