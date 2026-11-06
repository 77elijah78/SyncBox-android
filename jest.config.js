/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__', '<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^syncbox-native$': '<rootDir>/modules/syncbox-native/index.ts',
    '^react-native$': '<rootDir>/__tests__/mocks/reactNativeMock.ts',
    '^expo-modules-core$': '<rootDir>/__tests__/mocks/expoModulesCoreMock.ts',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          strict: true,
          esModuleInterop: true,
          moduleResolution: 'node',
          jsx: 'react-jsx',
        },
      },
    ],
  },
};
