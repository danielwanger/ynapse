import { Link } from "react-router-dom";
import type { LabelCount } from "./useHubArticles";
import "./hubtimeline.css";

function LabelList({ title, labels }: { title: string; labels: LabelCount[] }) {
  if (labels.length === 0) return null;

  return (
    <section>
      <h3>{title}</h3>
      <ul>
        {labels.map((l) => (
          <li key={l.id}>
            <Link to={`/topics/${l.id}`}>{l.name}</Link> · {l.count}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface HubSidebarProps {
  childTopics: LabelCount[];
  related: LabelCount[];
}

export default function HubSidebar({ childTopics, related }: HubSidebarProps) {
  if (childTopics.length === 0 && related.length === 0) return null;

  return (
    <aside className="hub-aside">
      <LabelList title="Unterthemen" labels={childTopics} />
      <LabelList title="Oft zusammen mit" labels={related} />
    </aside>
  );
}