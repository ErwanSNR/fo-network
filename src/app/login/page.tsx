"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeading } from "@/components/ui";
import { ApiError, toApiError } from "@/lib/api/errors";
import { login } from "@/lib/api/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      window.dispatchEvent(new Event("datacore:session-changed"));
      router.replace("/cables");
      router.refresh();
    } catch (requestError) {
      setError(toApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack login-page">
      <PageHeading
        eyebrow="AUTHENTICATION"
        title="Sign in"
        description="Sign in with your FO Network account to access DATACORE network operations."
      />
      <section className="panel login-panel">
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field form-span">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="form-field form-span">
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && (
            <div className="inline-error form-span" role="alert">
              <div>
                <strong>
                  {error.code === "UNAUTHORIZED"
                    ? "Sign-in failed"
                    : error.code === "FORBIDDEN"
                      ? "Access denied"
                      : "Unable to sign in"}
                </strong>
                <p>{error.message}</p>
              </div>
            </div>
          )}
          <div className="form-actions form-span">
            <button
              className="button button-primary"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
