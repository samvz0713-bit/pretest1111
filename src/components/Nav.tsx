import { Link } from "@tanstack/react-router";
import { useUser } from "@/hooks/use-session";
import { Mask } from "@/components/Mask";

export function Nav() {
  const user = useUser();
  return (
    <nav>
      <Link className="logo" to="/"><Mask className="logo-mask" />ESQUENTA PRÉ CARNAVAL</Link>
      <div>
        <Link to="/">Início</Link>
        <Link to="/carrinho">Carrinho</Link>
        {user ? <Link to="/conta">Minha conta</Link> : <Link to="/auth">Entrar</Link>}
      </div>
    </nav>
  );
}
