export class NativeModule {}

export class UnavailabilityError extends Error {
  constructor(moduleName: string, propertyName: string) {
    super(`UnavailabilityError: ${moduleName}.${propertyName}`);
    this.name = 'UnavailabilityError';
  }
}

export function requireOptionalNativeModule(): null {
  return null;
}
