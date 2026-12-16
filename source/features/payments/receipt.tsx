"use client";
import { useState } from "react";
import type { PaymentTransaction } from "./api";
import { paymentTime } from "./payment-review";
import styles from "./payment-flow.module.css";

export function Receipt({ payment }: { payment: PaymentTransaction }) {
  const [notice, setNotice] = useState("");
  if (payment.status !== "paid") return null;
  const reference = payment.reference || payment.transaction_id;
  async function copy() {
    try { await navigator.clipboard.writeText(reference); setNotice("Nömrə kopyalandı."); }
    catch { setNotice("Nömrəni seçərək kopyalayın."); }
  }
  function save() {
    const text = [
      "Axtar.az · Ödəniş məlumatı", "Əməliyyat № " + payment.transaction_id,
      "İstinad № " + reference, payment.payment_direction, payment.service_title, payment.item_title,
      payment.paid_at && paymentTime(payment.paid_at), payment.amount_azn + " " + payment.currency,
    ].filter(Boolean).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }));
    link.download = "axtar-" + payment.transaction_id.replace(/[^a-z0-9_-]/gi, "") + ".txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <div className={styles.receipt}>
    <button type="button" onClick={copy}>{payment.reference ? "İstinadı kopyala" : "Nömrəni kopyala"}</button>
    <button type="button" onClick={save}>Qəbzi saxla (.txt)</button>
    {notice && <span role="status">{notice}</span>}
  </div>;
}
