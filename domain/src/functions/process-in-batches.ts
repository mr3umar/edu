export async function processInBatches<T>(
  items: T[],
  batchSize: number,
  asyncFn: (item: T) => Promise<void>
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(batch.map(asyncFn));
  }
}
