require('dotenv').config();
const initializeApp = require('./app');
const { Logger } = require('./utils/logger');

// 端口配置
const port = process.env.BACKEND_PORT || process.env.PORT || 3001;

initializeApp().then(app => {
  app.listen(port, () => {
    Logger.info(`后端服务器启动成功`);
    Logger.info(`环境: ${process.env.NODE_ENV || 'development'}`);
    Logger.info(`端口: ${port}`);
    Logger.info(`管理界面后端访问: ${process.env.ENABLE_ADMIN_ON_BACKEND === 'true' ? '启用' : '禁用'}`);
    Logger.info(`CORS源: ${process.env.CORS_ORIGIN || 'http://localhost:8080'}`);
    console.log(`服务器运行在端口 ${port}`);
  });
}).catch(err => {
  Logger.error('后端服务器初始化失败:', err);
  console.error('初始化失败:', err);
  process.exit(1);
});