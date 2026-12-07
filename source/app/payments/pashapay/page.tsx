import type { Metadata } from "next";
import { PaymentCenterSimulation } from "@/features/payments/payment-center-simulation";

export const metadata: Metadata = { title: "Ödəniş (test rejimi)", robots: { index: false, follow: false } };

/**
 * Plays the payment center while PashaPay is not connected (PASHAPAY_SIMULATE=true in the API).
 * The API redirects here with ?transaction=<id>&token=<token>; OK confirms the payment and sends the customer back to
 * the page the payment started from with ?payment=<id>.
 */
export default async function PashaPaySimulationPage({ searchParams }: { searchParams: Promise<{ transaction?: string; token?: string }> }) {
  const { transaction, token } = await searchParams;
  return <PaymentCenterSimulation transactionId={/^[A-Za-z0-9]{10,64}$/.test(transaction ?? "") ? transaction! : ""} token={/^[a-f0-9]{8,64}$/.test(token ?? "") ? token! : ""}/>;
}
