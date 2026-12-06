import { Link } from "@tanstack/react-router";
import { useUser } from "@/hooks/use-session";
import { Mask } from "@/components/Mask";
import { ShoppingCart } from "lucide-react";

export function Nav() {
  const user = useUser();
  return (
    <nav>
      <Link className="logo" to="/"><Mask className="logo-mask" />ESQUENTA PRÉ CARNAVAL</Link>
      <div>
        <Link to="/">Início</Link>
        <Link to="/carrinho" aria-label="Carrinho" title="Carrinho" className="inline-flex h-10 w-10 shrink-0 items-center justify-center"><ShoppingCart size={22} aria-hidden="true" /></Link>
        {user ? <Link to="/conta">Minha conta</Link> : <Link to="/auth">Entrar</Link>}
      </div>
    </nav>
  );
}
