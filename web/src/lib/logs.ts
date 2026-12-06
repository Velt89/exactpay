import type { AbiEvent, Address, GetLogsReturnType, PublicClient } from "viem";

/**
 * eth_getLogs over any range with bounded parallelism and per-chunk retries.
 *
 * Aevum caps eth_getLogs at 1,000 blocks per call, so a since-deploy scan is
 * hundreds of calls. Running them one by one (the kit's getLogsChunked) takes
 * minutes; running them all at once would hammer the public RPC. A small pool
 * of workers keeps it fast and polite, and a transient RPC failure on one
 * chunk retries that chunk instead of failing the whole scan.
 */
export interface ParallelLogsArgs<E extends AbiEvent> {
  address: Address;
  event: E;
  args?: Record<string, unknown>;
  fromBlock: bigint;
  toBlock?: bigint;
  /** Blocks per request. Aevum rejects more than 1,000. */
  step?: bigint;
  /** How many chunk requests run at once. */
  concurrency?: number;
  /** Called with completion percent (0-100) after each chunk. */
  onProgress?: (pct: number) => void;
}

const MAX_STEP = 1000n;

export async function getLogsParallel<E extends AbiEvent>(
  client: PublicClient,
  { address, event, args, fromBlock, toBlock, step = MAX_STEP, concurrency = 10, onProgress }: ParallelLogsArgs<E>,
): Promise<GetLogsReturnType<E>> {
  if (step < 1n || step > MAX_STEP) throw new Error(`step must be between 1 and ${MAX_STEP}`);
  const end = toBlock ?? (await client.getBlockNumber());
  const ranges: { from: bigint; to: bigint }[] = [];
  for (let from = fromBlock; from <= end; from += step) {
    ranges.push({ from, to: from + step - 1n > end ? end : from + step - 1n });
  }
  if (ranges.length === 0) return [] as GetLogsReturnType<E>;

  const perRange: unknown[][] = new Array(ranges.length);
  let next = 0;
  let done = 0;

  async function fetchRange(i: number): Promise<unknown[]> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (await client.getLogs({ address, event, args, fromBlock: ranges[i].from, toBlock: ranges[i].to } as any)) as unknown[];
      } catch (e) {
        lastError = e;
        if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
    throw lastError;
  }

  async function worker() {
    while (next < ranges.length) {
      const i = next++;
      perRange[i] = await fetchRange(i);
      done++;
      onProgress?.(Math.round((done / ranges.length) * 100));
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, ranges.length) }, worker));
  return perRange.flat() as GetLogsReturnType<E>;
}
