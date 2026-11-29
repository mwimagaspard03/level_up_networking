import {
  Binary,
  FlaskConical,
  Globe2,
  Network,
  Route,
  Shuffle,
} from "lucide-react";

const topics = [
  { icon: Network, label: "Fondamentaux" },
  { icon: Binary, label: "Adressage IP" },
  { icon: Globe2, label: "IPv6" },
  { icon: Shuffle, label: "Switching" },
  { icon: Route, label: "Routing" },
  { icon: FlaskConical, label: "Packet Tracer" },
];

export default function TopicsStrip() {
  return (
    <div className="nl-strip">
      <div className="nl-container nl-strip__inner">
        {topics.map((topic) => {
          const Icon = topic.icon;
          return (
            <span className="nl-strip__item" key={topic.label}>
              <Icon size={15} aria-hidden="true" />
              {topic.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
