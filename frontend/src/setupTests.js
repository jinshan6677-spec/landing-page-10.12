// Jest测试环境配置
require('@testing-library/jest-dom');

// 模拟DOM环境
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // 已弃用
    removeListener: jest.fn(), // 已弃用
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// 模拟fetch API
global.fetch = jest.fn();

// 清理每个测试后的状态
afterEach(() => {
  jest.clearAllMocks();
});