import { useEffect, useState } from "react";

const KEY = "pr26-cookie-consent";
type Choice = "all" | "essential";

/** Aviso de cookies: aparece uma vez por dispositivo e guarda a escolha no navegador. */
export function CookieBanner() {
  const [show, setShow] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "all" || saved === "essential") setChoice(saved);
      else setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  useEffect(() => {
    document.body.classList.toggle("has-cookies", show);
    return () => document.body.classList.remove("has-cookies");
  }, [show]);

  const decide = (c: Choice) => {
    try {
      localStorage.setItem(KEY, c);
    } catch {
      /* sem armazenamento: só esconde o aviso */
    }
    setChoice(c);
    setShow(false);
  };

  if (!show) return null;

  return (
    <aside className="cookies" aria-label="Aviso de cookies">
      <p className="cookies-txt">
        <b>🍪 Cookies</b> Usamos cookies para o site funcionar e para saber quais ingressos fazem mais
        sucesso. Você escolhe: só os essenciais ou todos.
      </p>
      <div className="cookies-actions">
        <button type="button" className="btn btn-sm" onClick={() => decide("all")}>
          Aceitar todos
        </button>
        <button type="button" className="btn-ghost" onClick={() => decide("essential")}>
          Somente essenciais
        </button>
      </div>
    </aside>
  );
}
