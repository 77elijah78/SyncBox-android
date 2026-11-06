export const AppState = {
  currentState: 'active',
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
};

export const Platform = {
  OS: 'android',
  select: <T>(spec: { android?: T; default?: T }): T | undefined =>
    spec.android ?? spec.default,
};
