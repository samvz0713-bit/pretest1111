import { Link } from "@tanstack/react-router";
import { useUser } from "@/hooks/use-session";
import { Mask } from "@/components/Mask";
import { ShoppingCart } from "lucide-react";

export function Nav() {
  const user = useUser();
  return (
    <nav>
      <Link className="logo" to="/">ESQUENTA PRÉ CARNAVAL</Link>
      <Link className="nav-mask" to="/" aria-label="Início"><Mask className="logo-mask" /></Link>
      {user ? <Link className="nav-account" to="/conta">Minha conta</Link> : <Link className="nav-account" to="/auth">Entrar</Link>}
      <Link to="/carrinho" aria-label="Carrinho" title="Carrinho" className="nav-cart inline-flex h-10 w-10 shrink-0 items-center justify-center"><ShoppingCart size={22} aria-hidden="true" /></Link>
    </nav>
  );
}
