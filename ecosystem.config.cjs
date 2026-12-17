const path = require("node:path");

module.exports = {
  apps: [
    {
      name: process.env.DEPLOY_PM2_APP_NAME || "meeting-check",
      cwd: __dirname,
      script: "build/index.js",
      node_args: "--env-file=" + path.join(__dirname, ".env"),
      env: {
        NODE_ENV: "production",
        PORT: process.env.PORT || "3000",
      },
      time: true,
    },
  ],
};
