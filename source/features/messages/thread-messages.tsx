import { useState } from "react";
import { Check, CheckCheck } from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { LoadingSpinner } from "@/components/loading-spinner";
import { AudioPreview } from "./audio-preview";
import { defaultAvatar, latestReplyId, visibleMessageReceipt, deletedMessageText, type Conversation } from "./api";
import type { useThreadHistory } from "./use-thread-history";
import styles from "./messages.module.css";

const receiptLabels = { sent: "Göndərildi", delivered: "Çatdırıldı", read: "Oxundu" } as const;

type Props = { selectedConversation: Conversation; history: ReturnType<typeof useThreadHistory> };

export function ThreadMessages({ selectedConversation, history }: Props) {
  const { messagesContainer, unreadPending, olderMessages, chatLoading, messagePage, messageLastPage,
    firstUnreadId, gap, gapLoading, loadGap, typingName } = history;
  const replyId = latestReplyId(selectedConversation.messages);
  const [gallery, setGallery] = useState<{sources:string[]; at:number}>();
  const [receiptId,setReceiptId]=useState<number>();

  return <>
    <div className={styles.chatMessages} ref={messagesContainer} onScroll={event => {
      if (event.currentTarget.scrollTop < 70 && !unreadPending.current) void olderMessages();
    }}>
      {chatLoading && <LoadingSpinner label="Mesajlar yüklənir"/>}
      {!chatLoading && messagePage < messageLastPage && selectedConversation.messages.length > 0 &&
        <button type="button" className={styles.olderButton} onClick={() => void olderMessages()}>Əvvəlki mesajları göstər</button>}
      {selectedConversation.messages.map((item, index) => {
        const receipt = visibleMessageReceipt(item, replyId);
        return (
        <div key={item.id} data-message={item.id} className={styles.messageGroup}>
          {item.id===firstUnreadId && <span className={styles.dayLabel}>İlk oxunmamış mesaj</span>}
          {index === 0 && <time className={styles.dayLabel}>{item.time}</time>}
          <div className={item.mine ? styles.outgoingRow : styles.incomingRow}>
            {!item.mine && <img src={defaultAvatar} alt="" className={styles.messageAvatar} />}
            <div className={item.mine ? styles.outgoingBubble : styles.incomingBubble}>
              {item.content?.kind === "voice" && <AudioPreview src={item.content.src} duration={item.content.duration}/>}
              {item.content?.kind === "image" && [item.content.src, ...(item.content.extra ?? [])].map(source => (
                <button key={source} type="button" className={styles.messageImage} onClick={()=>{
                  const sources=selectedConversation.messages.flatMap(msg=>msg.content?.kind==="image"?[msg.content.src,...(msg.content.extra??[])]:[]);
                  setGallery({sources,at:sources.indexOf(source)});
                }} aria-label="Şəkli böyüt">
                  <img src={source} alt="Mesaj şəkli" loading="lazy"/>
                </button>
              ))}
              {item.deleted && <span className={styles.deletedMessage}>{deletedMessageText}</span>}
              {item.text && <span>{item.text}</span>}
              <small>
                {item.time}
                {item.mine && (
                  <button type="button" className={styles.receipt} data-status={receipt} aria-expanded={item.id===receiptId} onClick={()=>setReceiptId(old=>old===item.id?undefined:item.id)} aria-label={receiptLabels[receipt]} title={receiptLabels[receipt]}>
                    {receipt === "sent" ? <Check size={15} aria-hidden="true"/> : <CheckCheck size={15} aria-hidden="true"/>}
                  </button>
                )}
              </small>
              {item.mine && item.id===receiptId && <small>{receiptLabels[receipt]} · Göndərilib {item.timestamp || item.time}{item.readAt && " · Oxunub "+item.readAt}</small>}
            </div>
          </div>
          {gap && item.id===gap.after && <button className={styles.olderButton} type="button" disabled={gapLoading} onClick={()=>void loadGap()}>Aradakı mesajları yüklə</button>}
        </div>
        );
      })}
      {typingName && (
        <div className={styles.incomingRow} role="status" aria-live="polite">
          <img src={selectedConversation.image} alt="" className={styles.messageAvatar} />
          <div className={`${styles.incomingBubble} ${styles.typingBubble}`}>
            <span>{typingName} yazır<span className={styles.typingDots} aria-hidden="true"><i/><i/><i/></span></span>
          </div>
        </div>
      )}
    </div>
    {gallery && <ImageViewer title="Yazışmadakı şəkillər" images={gallery.sources.map(src=>({src}))} initialIndex={gallery.at} onClose={()=>setGallery(undefined)}/>}
  </>;
}
