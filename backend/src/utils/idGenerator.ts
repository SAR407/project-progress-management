import crypto from 'crypto';

export function generateId(prefix: string): string {
  const shortUuid = crypto.randomUUID().split('-')[0];
  const timestampPart = Date.now().toString(36);
  return `${prefix}-${timestampPart}-${shortUuid}`;
}
