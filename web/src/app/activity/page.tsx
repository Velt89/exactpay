"use client";

import { invoicePayAbi, txUrl } from "@aevum-kit/aevum";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { formatUnits, getAbiItem, type PublicClient } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { useToken } from "@/components/useToken";
import { getLogsParallel } from "@/lib/logs";
import { useNetwork } from "@/lib/network";
import { orderLabel, short } from "@/lib/order";

// blocks: null = every payment since InvoicePay was deployed. This is the
// default: a fixed recent window silently hides older payments (the demo
// payments sit ~740k blocks behind the head), which reads as "nothing ever
// happened here" to a first-time visitor.
const WINDOWS: { blocks: bigint | null; label: string }[] = [
  { blocks: null, label: "All payments" },
  { blocks: 1_000n, label: "Last 1k blocks" },
  { blocks: 5_000n, label: "Last 5k blocks" },
  { blocks: 20_000n, label: "Last 20k blocks" },
];

// InvoicePay deploy block on Aevum testnet (README), used when the deploy-block
// env var is unset so "All payments" never scans from genesis.
const AEVUM_DEPLOY_BLOCK = 3_802_447n;

const PAID_EVENT = getAbiItem({ abi: invoicePayAbi, name: "Paid" });

export default function ActivityPage() {
  const { net } = useNetwork();
  const appChain = net.chain;
  const invoicePayAddress = net.invoicePay;
  const deployBlock = net.deployBlock;
  const hasExplorer = net.hasExplorer;
  const client = usePublicClient({ chainId: appChain.id }) as PublicClient | undefined;
  const { address } = useAccount();
  const token = useToken();
  const [windowSize, setWindowSize] = useState<bigint | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const [progress, setProgress] = useState(0);

  const logs = useQuery({
    queryKey: ["paid-logs", appChain.id, invoicePayAddress, windowSize?.toString() ?? "all", onlyMine ? address : null],
    enabled: Boolean(client && invoicePayAddress),
    queryFn: async () => {
      const head = await client!.getBlockNumber();
      const floor = deployBlock ?? (appChain.id === 44005 ? AEVUM_DEPLOY_BLOCK : 0n);
      let from = windowSize === null ? floor : head > windowSize ? head - windowSize + 1n : 0n;
      if (floor > from) from = floor;
      setProgress(0);
      const result = await getLogsParallel(client!, {
        address: invoicePayAddress!,
        event: PAID_EVENT,
        args: onlyMine && address ? { payer: address } : undefined,
        fromBlock: from,
        toBlock: head,
        onProgress: setProgress,
      });
      return { from, head, items: [...result].reverse() };
    },
  });

  const total = logs.data?.items.reduce((sum, l) => sum + (l.args.amount ?? 0n), 0n) ?? 0n;

  return (
    <main className="shell">
      <div className="page-head">
        <div>
          <p className="eyebrow">ExactPay · reading events</p>
          <h1>Payment activity</h1>
          <p className="lede">
            Every <code>Paid</code> event from your InvoicePay. Aevum serves at most 1,000 blocks per <code>eth_getLogs</code> call, so the kit
            reads in chunks.
          </p>
        </div>
        {logs.data && (
          <div className="score">
            <span className="score-num">{logs.data.items.length}</span>
            <span className="fine">
              payments · {formatUnits(total, token.decimals)} {token.symbol}
            </span>
          </div>
        )}
      </div>

      {!invoicePayAddress ? (
        <div className="card empty">
          No InvoicePay configured for {net.label}. Set <code>NEXT_PUBLIC_INVOICEPAY_{net.key.toUpperCase()}</code> in <code>web/.env.local</code>.
        </div>
      ) : (
        <section className="card flush">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", padding: "16px 20px", borderBottom: "1px solid var(--line)" }}>
            {WINDOWS.map((w) => (
              <button
                key={w.label}
                type="button"
                className={`btn small ${windowSize === w.blocks ? "" : "secondary"}`}
                aria-pressed={windowSize === w.blocks}
                onClick={() => setWindowSize(w.blocks)}
              >
                {w.label}
              </button>
            ))}
            <label style={{ display: "inline-flex", gap: 8, alignItems: "center", marginLeft: "auto", fontSize: 14, color: "var(--text-muted)" }}>
              <input type="checkbox" checked={onlyMine} disabled={!address} onChange={(e) => setOnlyMine(e.target.checked)} />
              Only my payments
            </label>
          </div>

          {logs.isFetching && (
            <div style={{ padding: "16px 20px" }} aria-live="polite">
              <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${progress}%` }} />
              </div>
              <p className="fine" style={{ marginTop: 8 }}>
                Scanning {windowSize === null ? "every block since InvoicePay was deployed" : `${windowSize.toLocaleString("en-US")} blocks`},
                1,000 at a time… {progress}%
              </p>
            </div>
          )}

          {logs.error && <p className="empty">Couldn&apos;t read events: {(logs.error as Error).message}</p>}

          {logs.data && logs.data.items.length === 0 && !logs.isFetching && (
            <p className="empty">
              No payments in blocks {logs.data.from.toString()}–{logs.data.head.toString()}. <Link href="/invoices">Create an invoice</Link>.
            </p>
          )}

          {logs.data && logs.data.items.length > 0 && (
            <div className="table-wrap">
              <table className="data activity-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Payer</th>
                    <th className="right">Amount</th>
                    <th className="right">Block</th>
                    <th>Links</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.data.items.map((l) => (
                    <tr key={`${l.transactionHash}-${l.logIndex}`}>
                      <td className="mono">{l.args.invoiceId ? orderLabel(l.args.invoiceId) : "—"}</td>
                      <td className="mono">{short(l.args.payer ?? "")}</td>
                      <td className="right num">
                        {formatUnits(l.args.amount ?? 0n, token.decimals)} {token.symbol}
                      </td>
                      <td className="right num">{l.blockNumber?.toString()}</td>
                      <td style={{ display: "flex", gap: 14 }}>
                        <Link href={`/receipts/${l.args.invoiceId}?tx=${l.transactionHash}&chain=${appChain.id}`}>Receipt</Link>
                        {hasExplorer && l.transactionHash && (
                          <a href={txUrl(l.transactionHash)} target="_blank" rel="noreferrer">
                            Tx
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
