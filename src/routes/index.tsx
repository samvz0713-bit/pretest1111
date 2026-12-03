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

        <footer>© 2026 Esquenta para o Carnaval · Beba com moderação · Ingresso nominal e intransferível</footer>
      </main>
    </>
  );
}
