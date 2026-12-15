import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  MessageCircle,
  PencilLine,
  X,
  ZoomIn,
} from "lucide-react";
import { families, types } from "./data.js";
import { softwareBrief } from "./profile-content.js";
import software from "./software.json";
import "./software.css";

const portrait = (code) => `/illustrations/${code.toLowerCase()}.webp`;
function palette(type) {
  const { ink, pale } = families[type.family];
  return { "--sw-ink": ink, "--sw-pale": pale };
}

function SoftwareScene({ type, step }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const dialog = useRef(null);
  const caption = useId();
  const item = software[type.code];
  const src = `/illustrations/software/${type.code.toLowerCase()}.webp`;
  const label = `${type.name} (${type.code})`;

  useEffect(() => {
    if (open) dialog.current.showModal();
  }, [open]);

  function navigate(event) {
    if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <>
      <button ref={trigger} type="button" className="sw-scene"
        aria-haspopup="dialog" aria-label={`Forstør billede af ${label}`}
        onClick={() => setOpen(true)}>
        <img src={src} width="1200" height="800" alt={item.alt} />
        <ZoomIn size={22} aria-hidden="true" />
      </button>
      {open && (
        <dialog ref={dialog} className="sw-dialog" aria-labelledby={caption}
          onKeyDown={navigate}
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current.close();
          }}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}>
          <button type="button" className="sw-close" aria-label="Luk billede"
            onClick={() => dialog.current.close()}>
            <X size={22} aria-hidden="true" />
          </button>
          <img src={src} width="1200" height="800" alt={item.alt} />
          <div className="sw-caption">
            <div id={caption} aria-live="polite" aria-atomic="true">
              <span className="sw-label">{label}</span>
              <strong>{item.focus}</strong>
            </div>
            {step && (
              <div className="sw-controls">
                <button type="button" aria-label="Forrige billede" onClick={() => step(-1)}>
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <span>{types.indexOf(type) + 1} af {types.length}</span>
                <button type="button" aria-label="Næste billede" onClick={() => step(1)}>
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}

function CaseStudy({ item, inGuide = false }) {
  return (
    <div className="sw-case">
      <div>
        <h3><Camera size={19} aria-hidden="true" /> I udlånsappen</h3>
        <p>{inGuide && softwareBrief + " "}{item.example}</p>
      </div>
      <div>
        <h3><Eye size={19} aria-hidden="true" /> En mulig faldgrube</h3>
        <p>{item.pitfall}</p>
      </div>
      <div className="sw-exercise">
        <h3><PencilLine size={19} aria-hidden="true" /> Prøv selv</h3>
        <p>{item.practice}</p>
      </div>
    </div>
  );
}

// Keep this choice on the gallery's history entry, separate from the test result.
function compare(event, code) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.location.hash = "/software";
  window.history.replaceState({ ...window.history.state, softwareCode: code }, "");
}

export function SoftwareExample({ code, onPractice }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const type = types.find((item) => item.code === code);
  const item = software[code];
  if (!type || !item) return null;
  return (
    <section className="sw-example" style={palette(type)} aria-label="Softwareudvikling">
      <div className="sw-preview">
        <SoftwareScene type={type} />
        <div>
          <span className="sw-label">
            <Code2 size={20} aria-hidden="true" /> Softwareudvikling · {type.name} ({code})
          </span>
          <h2>{item.focus}</h2>
          <p>{item.reason}</p>
          <button type="button" className="sw-action" aria-controls={id}
            aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? "Skjul eksemplet" : "Se softwareeksempel"}
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id={id} hidden={!expanded}>
        <CaseStudy item={item} inGuide />
        <div className="sw-links">
          {onPractice ? (
            <button type="button" onClick={onPractice}>
              Læs kapitel 4 om softwareprojekter <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            <a href={`#/typer/${code}`}>
              Læs hele profilen <ArrowRight size={17} aria-hidden="true" />
            </a>
          )}
          <a href="#/software" onClick={(event) => compare(event, code)}>
            Se alle 16 tilgange <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function SoftwareExplorer() {
  const [selected, setSelected] = useState(() =>
    types.find((type) => type.code === window.history.state?.softwareCode)
      ?? types.find((type) => type.code === "ISTP"),
  );
  const grid = useRef(null);
  const index = types.indexOf(selected);
  const item = software[selected.code];

  function choose(type) {
    setSelected(type);
    window.history.replaceState({ ...window.history.state, softwareCode: type.code }, "");
  }
  function step(delta) {
    choose(types[(index + delta + types.length) % types.length]);
  }
  useEffect(() => {
    const list = grid.current;
    if (list.scrollWidth <= list.clientWidth) return;
    const card = list.children[index];
    list.scrollLeft = card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2;
  }, [index]);

  return (
    <div className="sw-explorer">
      <header className="sw-intro">
        <span className="sw-label"><Code2 size={20} aria-hidden="true" /> Softwareudvikling</span>
        <h1>Én app, <span>16 tilgange</span></h1>
        <p>{softwareBrief} Vælg en figur, og se, hvordan den kunne gribe opgaven an.</p>
      </header>
      <div className="sw-desktop">
        <div className="sw-cast">
          <div className="sw-controls">
            <h2>Vælg en profil</h2>
            <div>
              <button type="button" aria-label="Forrige profil" onClick={() => step(-1)}>
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <span>{index + 1} af {types.length}</span>
              <button type="button" aria-label="Næste profil" onClick={() => step(1)}>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="sw-grid" role="group" aria-label="Vælg en profil" ref={grid}>
            {types.map((type) => (
              <button key={type.code} type="button" style={palette(type)}
                aria-pressed={type === selected} onClick={() => choose(type)}>
                <img src={portrait(type.code)} alt="" width="72" height="72" />
                <strong>{type.name}</strong>
                <span>{type.code}</span>
                {type === selected && <Check size={19} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
        <article className="sw-reader" style={palette(selected)}>
          <header>
            <SoftwareScene type={selected} step={step} />
            <div aria-live="polite" aria-atomic="true">
              <span className="sw-label">{selected.name} ({selected.code})</span>
              <h2>{item.focus}</h2>
            </div>
          </header>
          <p className="sw-reason">{item.reason}</p>
          <CaseStudy item={item} />
          <div className="sw-links">
            <details>
              <summary>
                <MessageCircle size={17} aria-hidden="true" /> Idé til dit CV
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <blockquote>»{item.cv}«</blockquote>
              <p>Brug kun det, du genkender. Tilføj et eksempel fra dit eget projekt.</p>
            </details>
            <a href={`#/typer/${selected.code}`}>
              Læs hele profilen <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
