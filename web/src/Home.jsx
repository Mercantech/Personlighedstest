import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Clock3, Users, Zap } from "lucide-react";
import { MIN_TEST_LENGTH, questions, types, answeredPrefixCount } from "./data.js";
import { stories, storyImage, topics } from "./stories/index.js";
import { galleryRoute } from "./ProfileStories.jsx";

const groups = [
  ["INTP", "ENFP", "ISFJ", "ISTP"],
  ["ENTJ", "INFJ", "ISTJ", "ESFP"],
  ["INTJ", "ENFJ", "ESFJ", "ESTP"],
  ["ENTP", "INFP", "ESTJ", "ISFP"],
];
const symbols = [BookOpen, Users, Zap];

function InAction() {
  const [{ topic, group }, setView] = useState(() => {
    const last = window.history.state?.samspilHome;
    return groups[last?.group] && topics[last?.topic] ? last : { topic: 1, group: 0 };
  });
  function show(topic, group) {
    const view = { topic, group };
    window.history.replaceState({ ...window.history.state, samspilHome: view }, "");
    setView(view);
  }
  const move = (delta) => show(topic, (group + delta + groups.length) % groups.length);
  return (
    <section className="sp-explore" aria-labelledby="sp-explore-title">
      <div className="sp-stage-head">
        <h2 id="sp-explore-title">Typerne i aktion</h2>
        <div className="sp-topics" role="group" aria-label="Vælg situation">
          {topics.map((title, i) => {
            const Symbol = symbols[i];
            return (
              <button type="button" key={title} aria-pressed={topic === i} onClick={() => show(i, group)}>
                <Symbol aria-hidden="true" />{title}
              </button>
            );
          })}
        </div>
        <div className="sp-paging">
          <button type="button" aria-label="Forrige fire typer" onClick={() => move(-1)}><ArrowLeft /></button>
          <button type="button" aria-label="Næste fire typer" onClick={() => move(1)}><ArrowRight /></button>
        </div>
      </div>
      <div className="sp-episodes" aria-live="polite" aria-atomic="true">
        {groups[group].map(code => {
          const type = types.find(t => t.code === code);
          const story = stories[code][topic];
          return (
            <a key={code} href={`#${galleryRoute}/${code}/${topic + 1}`} className={`sp-episode ${type.family}`}>
              <div className="sp-still">
                <img src={storyImage(code, topic)} alt={story.alt} width="756" height="504" />
                <span>{code}</span>
              </div>
              <div className="sp-caption">
                <strong>{type.name}</strong>
                <span>{story.title}</span>
                <ArrowRight aria-hidden="true" />
              </div>
            </a>
          );
        })}
      </div>
      <a className="sp-all" href="#/typer">Se alle 16 typer <ArrowRight aria-hidden="true" /></a>
    </section>
  );
}

export function Home({ draft, user, hasProfile, onOpen }) {
  const count = answeredPrefixCount(draft.answers);
  return (
    <div className="sp-home">
      <section className="sp-cover">
        <div className="sp-illustration">
          <img className="sp-hero" src="/illustrations/holdet.webp" width="1536" height="1024" fetchPriority="high"
            alt="Fire venner ser en gul papirflyver lette fra Aktivistens hånd." />
        </div>
        <div className="sp-intro">
          <h1>Hvem er du <span>på holdet?</span></h1>
          <p>Opdag, hvad der giver dig energi, og hvordan du arbejder sammen med andre.</p>
          <div className="sp-cta">
            <a href="#/test" className="sp-primary">
              {count ? "Fortsæt testen" : "Start testen"} <ArrowRight aria-hidden="true" />
            </a>
            {hasProfile
              ? <a href="#/resultat" className="sp-more" onClick={onOpen}>Se min profil</a>
              : <a href="#/typer" className="sp-more">Mød de 16 typer</a>}
          </div>
          {count > 0
            ? <p className="sp-progress">Du har svaret på {count} af {questions.length} udsagn.
              {count >= MIN_TEST_LENGTH ? " Du kan se din profil nu." : ` ${MIN_TEST_LENGTH - count} mere til din profil.`}</p>
            : <p className="sp-progress"><Clock3 aria-hidden="true" />Ca. 5 minutter til de første {MIN_TEST_LENGTH} svar</p>}
        </div>
      </section>
      <InAction />
      <section className="sp-team">
        <img src="/illustrations/vaerksted.webp" alt="Fire elever samarbejder om en robot på værkstedet." width="1200" height="800" loading="lazy" />
        <div>
          <h2>Hvordan spiller I sammen?</h2>
          <p>Hvem får idéen, hvem bygger den første model, og hvem opdager fejlen? Brug jeres profiler til at tale om rollerne i jeres næste projekt.</p>
          <div className="sp-cta">
            <a className="sp-primary" href="#/grupper">Åbn gruppebyggeren <ArrowRight aria-hidden="true" /></a>
            <a href="#/software" className="sp-more">Software &amp; samarbejde</a>
          </div>
        </div>
      </section>
      <details className="sp-about">
        <summary>Sådan virker testen</summary>
        <p>Svar ud fra din hverdag. Du får en profil efter {MIN_TEST_LENGTH} svar og kan fortsætte op til {questions.length}. Profilen beskriver dine præferencer. Den måler ikke dine evner.</p>
        <p>{user ? "Du kan gemme resultatet på din konto." : "Du kan tage testen som gæst og logge ind for at gemme."} Du bestemmer selv, om din profil skal med i dit CV i LUP.</p>
        <a href="#/om">Læs om metoden og dine data</a>
      </details>
    </div>
  );
}
