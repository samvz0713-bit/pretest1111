import { Link } from "@tanstack/react-router";
import { useUser } from "@/hooks/use-session";

export function Nav() {
  const user = useUser();
  return (
    <nav>
      <Link className="logo" to="/">PRÉ REVEILLON 2026</Link>
      <div>
        <Link to="/">Início</Link>
        {user ? <Link to="/conta">Minha conta</Link> : <Link to="/auth">Entrar</Link>}
      </div>
    </nav>
  );
}
