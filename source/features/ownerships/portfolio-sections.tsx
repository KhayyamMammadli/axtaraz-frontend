import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Portfolio } from "./portfolio";
import styles from "./portfolio.module.css";

export function PortfolioClients({ portfolio }: { portfolio: Portfolio }) {
  const linked = new Set(portfolio.projects.map(project => project.clientId));
  const clients = portfolio.clients.filter(client => client.logo || !linked.has(client.id));
  if (!clients.length) return null;
  return <section className={styles.clients}>
    <h3>Əməkdaşlıq etdiyimiz qurumlardan bəziləri</h3>
    <ul>{clients.map(client => <li key={client.id}>
      {client.logo ? <img src={client.logo} alt={client.name} loading="lazy" referrerPolicy="no-referrer"
        onError={event => { event.currentTarget.hidden = true; event.currentTarget.nextElementSibling?.removeAttribute("hidden"); }}/> : null}
      <span hidden={!!client.logo}>{client.name}</span>
    </li>)}</ul>
    {portfolio.clientSource && <a href={portfolio.clientSource} target="_blank" rel="noopener noreferrer">
      TEDU.az-da mənbəyə bax <ArrowUpRight size={15} aria-hidden="true"/>
    </a>}
  </section>;
}

export function Projects({ portfolio, clientId, onSelect, onContact }: {
  portfolio: Portfolio; clientId?: number; onSelect: (id?: number) => void; onContact?: () => void;
}) {
  const clients = new Map(portfolio.clients.map(client => [client.id, client]));
  const ids = [...new Set(portfolio.projects.map(project => project.clientId))];
  const projects = portfolio.projects.filter(project => !clientId || project.clientId === clientId);
  if (!projects.length) return null;
  return <>
    {ids.length > 1 && <div className={styles.filters} role="group" aria-label="Layihələri quruma görə süz">
      <button type="button" aria-pressed={!clientId} onClick={() => onSelect()}>Bütün layihələr</button>
      {ids.map(id => <button type="button" key={id} aria-pressed={clientId === id}
        onClick={() => onSelect(clientId === id ? undefined : id)}>{clients.get(id)?.name}</button>)}
    </div>}
    <div className={styles.projects}>
      {projects.map(project => <article key={project.id}>
        <div className={styles.clientName}>{clients.get(project.clientId)?.name}
          {project.duration && <span>{project.duration}</span>}
        </div>
        {project.image && <img src={project.image} alt={project.title} style={{width:"100%",maxHeight:260,objectFit:"contain",borderRadius:12}}/>}
        <h3>{project.title}</h3>
        <p>{project.description}</p>
        {project.result && <p><strong>Nəticə</strong> · {project.result}</p>}
        {project.source && <a href={project.source} target="_blank" rel="noopener noreferrer">
          Mənbəyə bax <ArrowUpRight size={16} aria-hidden="true"/>
        </a>}
      </article>)}
    </div>
    {onContact && <button type="button" onClick={onContact} className={styles.contact}>
      Oxşar layihə üçün əlaqə saxla <ArrowRight size={16} aria-hidden="true"/>
    </button>}
  </>;
}
