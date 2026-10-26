import { Modal } from "./components/modal";
import { CREDITS } from "./credits";
import "./styles/credits.css";
export function CreditsScreen({ onClose }: { onClose: () => void }) {
  return (
    <Modal open title="Credits" onClose={onClose} class="credits-screen">
      <p>Kithmoor is made with help from the artists and creators below. Thank you.</p>
      <div class="credits-list" tabIndex={0} aria-label="Asset and font credits">
        {CREDITS.map((credit) => (
          <section key={credit.name}>
            <h3>{credit.name}</h3>
            <p>{credit.author}</p>
            <p>
              {credit.licenseUrl ? (
                <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">
                  {credit.license}
                </a>
              ) : (
                credit.license
              )}
            </p>
            {credit.source.startsWith("https://") && (
              <p>
                <a
                  href={credit.source.split(/[\s,]+/)[0] ?? credit.source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Original source
                </a>
              </p>
            )}
            <p class="credits-usage">{credit.usage}</p>
          </section>
        ))}
        <section>
          <h3>Original Kithmoor work</h3>
          <p>
            Procedural scenery, trade props, the inn bed, interface frames, character clothing and
            added animations are authored for this project. Source assets and changes are documented
            with the project.
          </p>
        </section>
      </div>
    </Modal>
  );
}
