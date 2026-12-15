"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ChevronRight, MessageCircle, X } from "lucide-react";
import type { getOwnershipOffers } from "./api";
import styles from "./business-profile.module.css";

type Contact = Awaited<ReturnType<typeof getOwnershipOffers>>["contacts"][number];

function chatHref(item: Contact) {
  return `/messages?${new URLSearchParams({ product_id: String(item.id), product_slug: item.slug })}`;
}

export function BusinessMessage({ contacts, name }: { contacts: Contact[]; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [term, setTerm] = useState("");
  if (!contacts.length) return null;

  const label = <><MessageCircle size={18} aria-hidden="true"/>Mesaj yaz</>;
  if (contacts.length === 1) return <Link prefetch={false} className={styles.message} href={chatHref(contacts[0])}>{label}</Link>;

  const needle = term.trim().toLocaleLowerCase("az");
  const choices = contacts.filter(item => !needle || item.title.toLocaleLowerCase("az").includes(needle) || String(item.id) === needle);
  return <>
    <button type="button" className={styles.message} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{label}</button>
    <dialog ref={dialog} className={styles.chatDialog} aria-labelledby={heading} onClose={() => setTerm("")}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.chatPanel}>
        <div className={styles.chatHeading}>
          <div><small>{name}</small><h2 id={heading}>Hansı elanla bağlı yazırsınız?</h2></div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Bağla"><X size={20}/></button>
        </div>
        {contacts.length > 6 && <input aria-label="Biznesin elanını tap" placeholder="Elanın adı və ya nömrəsi" value={term} onChange={event => setTerm(event.target.value)}/>}
        <div className={styles.chatChoices}>
          {choices.map(item => <Link key={item.id} href={chatHref(item)} prefetch={false}>
            {item.image && <img loading="lazy" src={item.image} alt=""/>}
            <span>{item.title}<small>{item.price != null && item.price !== "" ? `${item.price} ₼ · ` : ""}№ {item.id}</small></span>
            <ChevronRight size={18} aria-hidden="true"/>
          </Link>)}
          {!choices.length && <p role="status">Uyğun elan tapılmadı.</p>}
        </div>
      </div>
    </dialog>
  </>;
}
