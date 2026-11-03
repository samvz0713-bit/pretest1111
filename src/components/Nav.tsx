import { Link } from "@tanstack/react-router";

export function Nav() {
  return (
    <nav>
      <Link className="logo" to="/">PRÉ REVEILLON 2026</Link>
      <div>
        <Link to="/">Início</Link>
        <Link className="btn" to="/ingressos" style={{ padding: "9px 20px" }}>Ingressos</Link>
      </div>
    </nav>
  );
}
