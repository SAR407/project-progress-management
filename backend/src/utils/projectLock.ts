const projectLocks = new Map<string, Promise<void>>();

/**
 * Serializes allocation-sensitive mutations per projectId within the server process
 * so concurrent requests cannot bypass strict percentage validation checks.
 */
export async function withProjectLock<T>(
  projectId: string,
  operation: () => Promise<T>
): Promise<T> {
  const previous = projectLocks.get(projectId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  const chained = previous.then(() => current);
  projectLocks.set(projectId, chained);

  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (projectLocks.get(projectId) === chained) {
      projectLocks.delete(projectId);
    }
  }
}
