"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setError("Credenziali non valide. Riprova.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Impossibile contattare il server di autenticazione.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sf-splash flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="sf-glass flex flex-col items-center gap-1 p-8 text-center">
          <div className="sf-icon-cover-dark mb-3 flex size-16 items-center justify-center rounded-3xl">
            <Image
              src="/logo-white.svg"
              alt="Short Friend Agency"
              width={44}
              height={38}
              className="size-11 object-contain"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-sf-ink">
            SF<span className="sf-it">Reach</span>
          </h1>
          <p className="text-sm text-sf-mut">
            Discovery <Sparkles className="mb-0.5 inline size-3.5 text-sf-purple" />{" "}
            approvazione, con l&apos;intelligenza di MuseAI
          </p>

          {configured ? (
            <form onSubmit={handleSubmit} className="mt-6 flex w-full flex-col gap-3">
              <div className="flex flex-col items-start gap-1.5 text-left">
                <Label htmlFor="email" className="text-sf-mut">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@shortfriend.it"
                  className="h-11 rounded-2xl border-sf-line bg-white/80 px-4"
                />
              </div>
              <div className="flex flex-col items-start gap-1.5 text-left">
                <Label htmlFor="password" className="text-sf-mut">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 rounded-2xl border-sf-line bg-white/80 px-4"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-sf-bad">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="sf-btn-primary mt-2 h-11 rounded-full text-[0.95rem] font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Accesso in corso…
                  </>
                ) : (
                  "Accedi"
                )}
              </Button>
            </form>
          ) : (
            <div className="mt-6 rounded-2xl bg-sf-purple-bg/70 p-4 text-sm text-sf-purple-deep">
              Supabase non è configurato: aggiungi le variabili d&apos;ambiente in{" "}
              <code className="font-mono text-xs">.env.local</code> (vedi SETUP.md),
              oppure imposta <code className="font-mono text-xs">DEMO_MODE=1</code> per
              esplorare l&apos;interfaccia con dati dimostrativi.
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-white/40">
          Short Friend Entertainment — strumento interno
        </p>
      </div>
    </div>
  );
}
