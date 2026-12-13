import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, MessageCircleQuestion } from "lucide-react";
import { types, families } from "./data.js";
import { expandTypeCodes } from "./engine.js";
import { stories, storyImage, topics } from "./stories/index.js";
import "./stories.css";

export const galleryRoute = "/typer/hverdag";
const galleryLink = (code, topic) => `#${galleryRoute}/${code}/${topic + 1}`;
function palette(type) {
  return {
    "--story-pale": families[type.family].pale,
    "--story-ink": families[type.family].ink,
  };
}

function StoryReader({ type, topic, onTopic, gallery = false }) {
  const { code, name } = type;
  const story = stories[code][topic];
  const Heading = gallery ? "h2" : "h3";
  return (
    <div className="story-reader" style={palette(type)}>
      <div className="story-choices" role="group" aria-label="Vælg situation">
        {topics.map((label, index) => (
          <button type="button" key={label} aria-pressed={topic === index}
            onClick={() => onTopic(index)}>
            <img src={storyImage(code, index)} width="90" height="60" alt="" loading="lazy" />
            {label}
          </button>
        ))}
      </div>
      <article className="story-scene" aria-live="polite" aria-atomic="true">
        <img key={code + topic} className="story-art" src={storyImage(code, topic)}
          alt={story.alt} width="756" height="504" loading={gallery ? "eager" : "lazy"} />
        <div className="story-text">
          <div className="story-speaker">
            <img src={`/illustrations/${code.toLowerCase()}.webp`} width="51" height="51" alt="" loading="lazy" />
            <span>{name} ({code}) fortæller</span>
          </div>
          <Heading>{story.title}</Heading>
          <blockquote>»{story.quote}«</blockquote>
          <p><MessageCircleQuestion size={21} aria-hidden="true" />{story.question}</p>
          {gallery && (
            <a className="story-link" href={`#/typer/${code}`}>
              Læs hele profilen <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}
        </div>
      </article>
    </div>
  );
}

export function ProfileStories({ code }) {
  const [topic, setTopic] = useState(0);
  const [narrator, setNarrator] = useState("");
  const mixed = code.includes("X");
  const type = types.find(item => item.code === (mixed ? narrator : code));
  return (
    <section className="profile-stories" aria-label="Tre situationer fra hverdagen">
      <div className="story-header">
        <h2>Kan du genkende dig selv?</h2>
        <a className="story-link" href={type ? galleryLink(type.code, topic) : "#" + galleryRoute}>
          Se alle 16 i hverdagen <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
      {mixed && (
        <div className="story-mid">
          <p>Flere typer kan passe til dine svar. Skift fortæller, og se, hvordan de griber en opgave an. Det ændrer ikke dit resultat.</p>
          <select aria-label="Vælg fortæller" value={narrator} onChange={event => setNarrator(event.target.value)}>
            <option value="">Vælg en fortæller</option>
            {expandTypeCodes(code).map(match => (
              <option key={match} value={match}>{types.find(t => t.code === match).name} ({match})</option>
            ))}
          </select>
        </div>
      )}
      {type && <StoryReader type={type} topic={topic} onTopic={setTopic} />}
    </section>
  );
}

export function StoryGallery({ route }) {
  const heading = useRef(null);
  useEffect(() => {
    if (document.activeElement?.closest(".story-gallery-grid")) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [route]);
  const [, , , code, scene] = route.split("/");
  const type = types.find(t => t.code === code) ?? types[0];
  const topic = topics.findIndex((_, i) => String(i + 1) === scene);
  const selected = topic < 0 ? 0 : topic;
  const index = types.indexOf(type);
  const neighbor = offset => types[(index + offset + types.length) % types.length];
  return (
    <section className="page story-gallery" style={palette(type)}>
      <a className="back-link" href="#/typer"><ArrowLeft size={17} aria-hidden="true" /> Alle personlighedstyper</a>
      <div className="story-header">
        <h1 tabIndex={-1} ref={heading}>16 typer i hverdagen</h1>
        <nav className="story-navigation" aria-label="Skift fortæller">
          <a href={galleryLink(neighbor(-1).code, selected)} aria-label="Forrige fortæller"><ChevronLeft /></a>
          <span>{index + 1} af {types.length}</span>
          <a href={galleryLink(neighbor(1).code, selected)} aria-label="Næste fortæller"><ChevronRight /></a>
        </nav>
      </div>
      <StoryReader type={type} topic={selected} gallery
        onTopic={next => { window.location.hash = galleryLink(type.code, next); }} />
      <h2>Vælg en anden fortæller</h2>
      <p>Her er 16 måder at opleve hverdagen på. Måske kan du genkende dig selv i flere af dem.</p>
      <div className="story-gallery-grid">
        {types.map(item => (
          <a key={item.code} href={galleryLink(item.code, selected)} style={palette(item)}
            aria-current={type === item ? "true" : undefined}>
            <img src={storyImage(item.code, selected)} alt="" loading="lazy" width="270" height="180" />
            <strong>{item.name} <span>{item.code}</span></strong>
            <span>{stories[item.code][selected].title}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
