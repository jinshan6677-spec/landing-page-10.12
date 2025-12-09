// Jest环境配置
const { TextEncoder, TextDecoder } = require('util');

// 添加TextEncoder和TextDecoder到全局环境
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// 设置测试超时时间
jest.setTimeout(30000);

// 清理每个测试后的状态
afterEach(() => {
  jest.clearAllMocks();
});