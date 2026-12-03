import { createFileRoute, Link } from "@tanstack/react-router";
import { Nav } from "@/components/Nav";
import { Fireworks } from "@/components/Fireworks";
import carnavalBg from "@/assets/carnaval_bg.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Esquenta para o Carnaval · 30/01 no Espaço Aurora" },
      { name: "description", content: "Esquenta para o Carnaval: shows ao vivo, DJs, open bar e show de fogos em 30 de janeiro de 2027 no Espaço Aurora." },
      { property: "og:title", content: "Esquenta para o Carnaval" },
      { property: "og:description", content: "A contagem regressiva começa aqui. 30/01/2027, das 20h às 3h, Espaço Aurora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  ["01", "Abertura dos portões", "20h: recepção, welcome drink e DJ de abertura na pista."],
  ["02", "Shows ao vivo", "00h: banda principal e sets de DJs convidados até de madrugada."],
  ["03", "Show de fogos", "À 1h30: espetáculo pirotécnico sobre a pista, com trilha sincronizada."],
  ["04", "Open bar e food", "Open bar nos setores Premium e VIP; food trucks para todos."],
];

function Index() {
  return (
    <>
      <Nav />
      <main>
        <header className="hero">
          <div className="hero-bg" style={{ backgroundImage: `url(${carnavalBg.url})` }} aria-hidden="true" />
          <Fireworks />
          <div className="hero-in">
            <p className="kicker">A contagem regressiva começa aqui</p>
            <h1><span>ESQUENTA</span><span>PARA O CARNAVAL</span></h1>
            <div className="chips">
              <span className="chip">📅 30 de janeiro de 2027</span>
              <span className="chip">🕗 Das 20h às 3h</span>
              <span className="chip">📍 Espaço Aurora</span>
            </div>
            <Link className="btn" to="/ingressos">Garantir meu ingresso</Link>
          </div>
        </header>

        <section className="blk">
          <h2>Como vai funcionar</h2>
          <p className="sub">Uma noite inteira para esquentar a virada do ano.</p>
          <div className="grid">
            {steps.map(([n, t, d]) => (
              <div className="card" key={n}><div className="n">{n}</div><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </section>

        <section className="blk" style={{ paddingTop: 0 }}>
          <h2>Quando e onde</h2>
          <p className="sub">Anote na agenda e chegue cedo.</p>
          <div className="info">
            <div className="card"><b>Data</b><strong>Sábado, 30/01/2027</strong></div>
            <div className="card"><b>Horário</b><strong>20h às 3h</strong>Portões abrem às 20h</div>
            <div className="card"><b>Local</b><strong>Espaço Aurora</strong>Av. das Estrelas, 2026 · Centro</div>
            <div className="card"><b>Classificação</b><strong>18 anos</strong>Documento com foto obrigatório</div>
          </div>
        </section>
        <footer>© 2026 Esquenta para o Carnaval · Beba com moderação · Ingresso nominal e intransferível</footer>
      </main>
    </>
  );
}
