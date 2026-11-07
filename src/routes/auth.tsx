import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import "@lovable.dev/cloud-auth-js/styles.css";
import { Nav } from "@/components/Nav";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Pré Réveillon 2026" },
      { name: "description", content: "Entre ou crie sua conta para ver seus ingressos e o histórico de compras." },
      { property: "og:title", content: "Entrar · Pré Réveillon 2026" },
      { property: "og:description", content: "Acesse sua conta e veja seus ingressos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
      if (error) setMsg("E-mail ou senha incorretos.");
      else void nav({ to: "/conta" });
    } else {
      const { error } = await supabase.auth.signUp({
        email, password: pw, options: { emailRedirectTo: `${window.location.origin}/conta` },
      });
      setMsg(error ? error.message : "Conta criada! Confira seu e-mail para confirmar o cadastro.");
    }
    setBusy(false);
  };

  const social = async (p: "google" | "lovable") => {
    const r = await lovable.auth.signInWithOAuth(p, { redirect_uri: window.location.origin });
    if (r.error) return setMsg("Não foi possível entrar. Tente de novo.");
    if (r.redirected) return;
    void nav({ to: "/conta" });
  };

  return (
    <>
      <Nav />
      <main className="tk">
        <h1>{mode === "in" ? "Entrar" : "Criar conta"}</h1>
        <p className="sub">Veja seus ingressos e o histórico de compras.</p>
        <form onSubmit={submit}>
          <label htmlFor="em">E-mail</label>
          <input id="em" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="pw">Senha</label>
          <input id="pw" type="password" required minLength={6}
            autoComplete={mode === "in" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} />
          {msg && <p className="note" role="alert">{msg}</p>}
          <button className="btn" type="submit" style={{ width: "100%", marginTop: 20 }} disabled={busy}>
            {mode === "in" ? "Entrar" : "Criar conta"}
          </button>
          <button type="button" className="btn" style={{ width: "100%", marginTop: 10 }} onClick={() => void social("google")}>
            Continuar com Google
          </button>
          <button type="button" className="lovable-auth-button" style={{ width: "100%", marginTop: 10 }} onClick={() => void social("lovable")}>
            Continue with Lovable
          </button>
          <p className="note" style={{ marginTop: 16 }}>
            {mode === "in" ? "Ainda não tem conta? " : "Já tem conta? "}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
              {mode === "in" ? "Criar conta" : "Entrar"}
            </a>
          </p>
        </form>
      </main>
    </>
  );
}
