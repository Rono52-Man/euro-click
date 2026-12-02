import type { ReactNode } from "react";
import { authScreenCss } from "../lib/auth-screen-css";

export function AuthScreen({
  kicker,
  title,
  lede,
  children,
  footer,
}: {
  kicker: string;
  title: string;
  lede?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="ec-auth" dir="rtl" lang="he">
      <style dangerouslySetInnerHTML={{ __html: authScreenCss }} />
      <div className="ec-auth-wrap">
        <section className="ec-auth-card">
          <div className="ec-auth-accent" aria-hidden="true" />
          <div className="ec-auth-body">
            <div className="ec-brand">
              <span className="ec-mark" aria-hidden="true"><i /><i /><i /></span>
              <span>
                <strong>יורו קליק</strong>
                <small>EURO CLICK</small>
              </span>
            </div>
            <p className="ec-kicker">{kicker}</p>
            <h1>{title}</h1>
            {lede}
            {children}
          </div>
        </section>
        {footer ? <div className="ec-auth-links">{footer}</div> : null}
      </div>
    </main>
  );
}
