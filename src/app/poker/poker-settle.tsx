"use client";

import { useState } from "react";

type Player = {
  id: number;
  name: string;
  buyin: string;
  final: string;
};

type NetResult = {
  id: number;
  name: string;
  buyin: number;
  final: number;
  net: number;
};

type Transfer = {
  from: string;
  to: string;
  amount: number;
};

type Settlement = {
  totalIn: number;
  nets: NetResult[];
  transfers: Transfer[];
};

const initialPlayers: Player[] = [
  { id: 1, name: "Chris", buyin: "20", final: "" },
  { id: 2, name: "Mike", buyin: "20", final: "" },
  { id: 3, name: "Scott", buyin: "20", final: "" },
  { id: 4, name: "Steve", buyin: "20", final: "" },
  { id: 5, name: "Will", buyin: "20", final: "" },
];

const dollars = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

function toCents(value: string) {
  return Math.round(Number(value) * 100);
}

export default function PokerSettle() {
  const [players, setPlayers] = useState(initialPlayers);
  const [defaultBuyin, setDefaultBuyin] = useState("20");
  const [settlement, setSettlement] = useState<Settlement | null>(null);
  const [error, setError] = useState("");
  const [nextId, setNextId] = useState(6);

  function updatePlayer(id: number, field: "name" | "buyin" | "final", value: string) {
    setPlayers((current) => current.map((player) => (
      player.id === id ? { ...player, [field]: value } : player
    )));
    setSettlement(null);
    setError("");
  }

  function addPlayer() {
    const parsedBuyin = Number(defaultBuyin);
    const buyin = Number.isFinite(parsedBuyin) && parsedBuyin > 0 ? defaultBuyin : "20";
    setPlayers((current) => [
      ...current,
      { id: nextId, name: `Player ${current.length + 1}`, buyin, final: "" },
    ]);
    setNextId((current) => current + 1);
    setSettlement(null);
    setError("");
  }

  function removePlayer(id: number) {
    setPlayers((current) => current.filter((player) => player.id !== id));
    setSettlement(null);
    setError("");
  }

  function calculate() {
    if (players.length === 0) {
      setError("Add at least one player before calculating.");
      setSettlement(null);
      return;
    }

    const parsedPlayers: NetResult[] = [];
    for (const [index, player] of players.entries()) {
      if (player.final.trim() === "" || !Number.isFinite(Number(player.final))) {
        setError(`Enter a final stack for ${player.name || `Player ${index + 1}`}.`);
        setSettlement(null);
        return;
      }

      const buyin = player.buyin.trim() === "" ? 0 : Number(player.buyin);
      const final = Number(player.final);
      if (!Number.isFinite(buyin) || !Number.isFinite(final) || buyin < 0 || final < 0) {
        setError("Buy-ins and final stacks cannot be negative.");
        setSettlement(null);
        return;
      }

      const buyinCents = toCents(String(buyin));
      const finalCents = toCents(String(final));
      parsedPlayers.push({
        id: player.id,
        name: player.name.trim() || `Player ${index + 1}`,
        buyin: buyinCents,
        final: finalCents,
        net: finalCents - buyinCents,
      });
    }

    const totalIn = parsedPlayers.reduce((sum, player) => sum + player.buyin, 0);
    const totalOut = parsedPlayers.reduce((sum, player) => sum + player.final, 0);
    if (Math.abs(totalIn - totalOut) > 2) {
      setError(
        `Chip counts do not balance. Total bought in: ${dollars(totalIn)}; final stacks: ${dollars(totalOut)}.`,
      );
      setSettlement(null);
      return;
    }

    const creditors = parsedPlayers
      .filter((player) => player.net > 0)
      .map((player) => ({ name: player.name, amount: player.net }))
      .sort((a, b) => b.amount - a.amount);
    const debtors = parsedPlayers
      .filter((player) => player.net < 0)
      .map((player) => ({ name: player.name, amount: -player.net }))
      .sort((a, b) => b.amount - a.amount);
    const transfers: Transfer[] = [];

    let debtorIndex = 0;
    let creditorIndex = 0;
    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const amount = Math.min(debtors[debtorIndex].amount, creditors[creditorIndex].amount);
      if (amount > 0) {
        transfers.push({
          from: debtors[debtorIndex].name,
          to: creditors[creditorIndex].name,
          amount,
        });
      }
      debtors[debtorIndex].amount -= amount;
      creditors[creditorIndex].amount -= amount;
      if (debtors[debtorIndex].amount === 0) debtorIndex += 1;
      if (creditors[creditorIndex].amount === 0) creditorIndex += 1;
    }

    setError("");
    setSettlement({ totalIn, nets: parsedPlayers, transfers });
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="mb-10 text-center">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-spot/40 bg-spot/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-spot-bright">
          Home game
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          <span aria-hidden="true">♠ </span>Poker Settle
        </h1>
        <p className="mt-3 text-base leading-relaxed text-cream-dim">
          Track buy-ins, enter final stacks, and see the fewest transfers to settle up.
        </p>
      </header>

      <section className="rounded-2xl border border-stage-line bg-stage-raised/60 p-5 sm:p-7" aria-labelledby="players-title">
        <h2 id="players-title" className="mb-6 flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-spot text-sm font-bold text-stage">
            1
          </span>
          Players &amp; buy-ins
        </h2>

        <div className="mb-5 flex flex-wrap items-end gap-3">
          <label className="w-32 text-sm text-cream-dim">
            Default buy-in ($)
            <input
              type="number"
              min="0"
              step="0.01"
              value={defaultBuyin}
              onChange={(event) => setDefaultBuyin(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-stage-line bg-stage px-3 py-2 text-right text-cream outline-none transition focus:border-spot-bright"
            />
          </label>
          <button
            type="button"
            onClick={addPlayer}
            className="rounded-full border border-stage-line px-4 py-2 text-sm font-medium text-cream-dim transition hover:border-spot-bright hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spot-bright"
          >
            + Add player
          </button>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem_1.5rem] gap-1 border-b border-stage-line pb-2 text-[0.6rem] font-semibold uppercase tracking-wider text-muted sm:grid-cols-[minmax(0,1fr)_7rem_7rem_2.5rem] sm:gap-3 sm:text-[0.65rem] sm:tracking-widest">
          <span>Player</span>
          <span className="text-right">Buy-in $</span>
          <span className="text-right">Final $</span>
          <span aria-hidden="true" />
        </div>

        <div>
          {players.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No players yet. Add one above.</p>
          ) : players.map((player, index) => (
            <div
              key={player.id}
              className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem_1.5rem] items-center gap-1 border-b border-stage-line/70 py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_2.5rem] sm:gap-3"
            >
              <label className="sr-only" htmlFor={`player-name-${player.id}`}>
                Player {index + 1} name
              </label>
              <input
                id={`player-name-${player.id}`}
                type="text"
                value={player.name}
                onChange={(event) => updatePlayer(player.id, "name", event.target.value)}
                placeholder="Player name"
                className="min-w-0 rounded-lg border border-stage-line bg-stage px-2.5 py-2 text-sm text-cream outline-none transition focus:border-spot-bright sm:px-3"
              />
              <label className="sr-only" htmlFor={`player-buyin-${player.id}`}>
                {player.name || `Player ${index + 1}`} buy-in
              </label>
              <input
                id={`player-buyin-${player.id}`}
                type="number"
                min="0"
                step="0.01"
                value={player.buyin}
                onChange={(event) => updatePlayer(player.id, "buyin", event.target.value)}
                className="w-full rounded-lg border border-stage-line bg-stage px-2 py-2 text-right text-sm text-cream outline-none transition focus:border-spot-bright sm:px-3"
              />
              <label className="sr-only" htmlFor={`player-final-${player.id}`}>
                {player.name || `Player ${index + 1}`} final stack
              </label>
              <input
                id={`player-final-${player.id}`}
                type="number"
                min="0"
                step="0.01"
                value={player.final}
                onChange={(event) => updatePlayer(player.id, "final", event.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-stage-line bg-stage px-2 py-2 text-right text-sm text-cream outline-none transition focus:border-spot-bright sm:px-3"
              />
              <button
                type="button"
                onClick={() => removePlayer(player.id)}
                aria-label={`Remove ${player.name || `Player ${index + 1}`}`}
                className="rounded px-1 text-xl leading-none text-muted transition hover:text-spot-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spot-bright"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addPlayer}
            className="rounded-full border border-stage-line px-5 py-2.5 text-sm font-medium text-cream-dim transition hover:border-spot-bright hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spot-bright"
          >
            + Add another
          </button>
          <button
            type="button"
            onClick={calculate}
            className="rounded-full bg-cream px-5 py-2.5 text-sm font-semibold text-stage transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-spot-bright"
          >
            Calculate settlements
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}
      </section>

      {settlement && (
        <section
          className="mt-6 scroll-mt-24 rounded-2xl border border-stage-line bg-stage-raised/60 p-5 sm:p-7"
          aria-labelledby="results-title"
          aria-live="polite"
        >
          <h2 id="results-title" className="mb-6 flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-spot text-sm font-bold text-stage">
              2
            </span>
            Results &amp; minimal transfers
          </h2>

          <div className="mb-7 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-stage p-4 text-center">
              <p className="font-display text-2xl font-bold">{dollars(settlement.totalIn)}</p>
              <p className="mt-1 text-xs text-muted">Total in play</p>
            </div>
            <div className="rounded-xl bg-stage p-4 text-center">
              <p className="font-display text-2xl font-bold">{settlement.transfers.length}</p>
              <p className="mt-1 text-xs text-muted">Transfers needed</p>
            </div>
          </div>

          <h3 className="mb-2 text-sm font-semibold text-cream-dim">Net results</h3>
          <div>
            {settlement.nets.map((player) => (
              <div
                key={player.id}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-stage-line/70 py-3 text-sm last:border-b-0"
              >
                <span className="truncate">{player.name}</span>
                <span className="text-right text-xs text-muted sm:text-sm">
                  in {dollars(player.buyin)} <span aria-hidden="true">→</span> out {dollars(player.final)}
                </span>
                <span className={`min-w-20 text-right font-semibold ${player.net > 0 ? "text-green-400" : player.net < 0 ? "text-red-400" : "text-cream-dim"}`}>
                  {player.net > 0 ? "+" : ""}{dollars(player.net)}
                </span>
              </div>
            ))}
          </div>

          <h3 className="mb-3 mt-7 text-sm font-semibold text-cream-dim">Who pays whom</h3>
          {settlement.transfers.length === 0 ? (
            <p className="py-5 text-center text-sm text-muted">No transfers needed — everyone is even.</p>
          ) : (
            <div className="space-y-2">
              {settlement.transfers.map((transfer, index) => (
                <div
                  key={`${transfer.from}-${transfer.to}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stage-line bg-stage px-4 py-3"
                >
                  <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
                    <strong className="truncate">{transfer.from}</strong>
                    <span className="text-muted" aria-label="pays">→</span>
                    <strong className="truncate">{transfer.to}</strong>
                  </p>
                  <p className="shrink-0 font-display text-lg font-bold text-green-400">
                    {dollars(transfer.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="mt-6 text-sm leading-relaxed text-muted">
            These transfers settle the game. Open Venmo, Cash App, PayPal, or another payment app and
            send the amounts shown. Poker Settle never handles money.
          </p>
        </section>
      )}
    </main>
  );
}
