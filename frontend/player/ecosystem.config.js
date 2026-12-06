module.exports = {
  apps: [
    {
      name: 'slotpol-player',
      script: '.next/standalone/server.js',
      cwd: '/var/www/slotpol/frontend/player',
      env: {
        PORT: 3006,
        NODE_ENV: 'production',
        BACKEND_URL: 'http://localhost:8081',
      },
    },
  ],
}
