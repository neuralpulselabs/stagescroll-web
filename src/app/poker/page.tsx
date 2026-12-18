import type { Metadata } from "next";
import PokerSettle from "./poker-settle";

export const metadata: Metadata = {
  title: "Poker Settle",
  description: "Track home-game buy-ins and final stacks, then calculate who pays whom.",
  alternates: { canonical: "/poker" },
};

export default function PokerPage() {
  return <PokerSettle />;
}