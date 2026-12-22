"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Code, External, Globe, Refresh, Shield, UserCheck } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { Logo, SiteIcon, StripeLogo } from "@/components/Marks";
import { rpcWrite } from "@/components/rpcWrite";
import { Setup, SetupDone, useStep } from "@/components/Setup";
import { looksLikeSite, PLACES, SITE_STEPS, siteStep } from "@/components/setupState";
import { notify } from "@/components/Undo";
import { announceChange, Button, buttonClass, CopyButton, ErrorNote, Field, Input, Loading } from "@/components/ui";
import { nextScript, snippets, type Site } from "@/components/visitorState";
import { useSites } from "@/components/visitors";
import { fmtAgo } from "@/lib/format";

// Add a website: its address, the script to paste, the first visit as it lands, and the two lines that tie visitors to
// people and to Stripe customers. The website is in the address, so this opens again for any of them.

export function WebsiteSetup() {
  const { sb, workspace } = useShell();
  const [query, go] = useStep("/setup/website");
  const { data, error, reload } = useSites(sb, workspace.id, query.get("site"));
  const { at, site } = siteStep(query.get("step"), query.get("site"), data ?? []);
  if (!data)
    return error ? (
      <Setup title="Add your website" scene="site">
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button type="button" variant="secondary" onClick={reload}>
            <Refresh size={16} />
            Retry
          </Button>
        </div>
      </Setup>
    ) : (
      <Loading />
    );
  const to = (step: string) => go(step, { site: site!.id });
  if (at === "address" || !site) return <Address sites={data} onPick={(id, step) => go(step, { site: id })} />;
  if (at === "script") return <Script site={site} onBack={() => go("address")} onNext={() => to("visit")} />;
  if (at === "visit") return <FirstVisit site={site} onBack={() => to("script")} onNext={() => to("people")} />;
  if (at === "people") return <People site={site} onBack={() => to("visit")} onNext={() => to("done")} />;
  return (
    <SetupDone
      id="site"
      title={site.last_event_at ? `${site.domain} is live` : `${site.domain} is added`}
      lead={site.last_event_at ? undefined : "Its numbers start with the first visit."}
      scene="site"
      open={{ label: "Open Visitors", href: "/visitors" }}
    />
  );
}

const stepOf = (s: (typeof SITE_STEPS)[number]) => ({ step: SITE_STEPS.indexOf(s) + 1, of: SITE_STEPS.length });

function Address({ sites, onPick }: { sites: Site[]; onPick: (id: string, step: string) => void }) {
  const { sb, workspace } = useShell();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const waiting = sites.filter((s) => !s.last_event_at);

  async function add() {
    setBusy(true);
    setError("");
    const r = await rpcWrite<string>(sb, "create_site", { p_ws: workspace.id, p_domain: text });
    setBusy(false);
    if (!r.ok) return r.hiccup ? notify("Couldn't add it.", { label: "Retry", run: () => void add() }) : setError(r.message);
    announceChange();
    onPick(r.data, "script");
  }
  return (
    <Setup title={sites.length ? "Add another website" : "Add your website"} lead="See who visits, and which visitors become customers." {...stepOf("address")} scene="site" level={looksLikeSite(text) ? 0.5 : 0} next={{ label: "Add website", run: () => void add(), busy, disabled: !text.trim() }}>
      <Field label="Website address" error={error}>
        <Input
          autoFocus
          icon={<Globe size={16} />}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={300}
          aria-label="Website address"
          aria-invalid={error ? true : undefined}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          placeholder="example.com"
        />
      </Field>
      {waiting.length ? (
        <ul className="card mt-6" aria-label="Waiting for the first visit">
          {waiting.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-2 last:border-b-0">
              <SiteIcon domain={s.domain} />
              <span className="min-w-0 flex-1 text-[15px] leading-5 wrap-anywhere">
                {s.domain}
                <span className="block text-[14px] text-muted">Waiting for the first visit</span>
              </span>
              <Button type="button" variant="secondary" small onClick={() => onPick(s.id, "script")}>
                Carry on
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </Setup>
  );
}

const Snippet = ({ icon, label, code, onCopy }: { icon: React.ReactNode; label: string; code: string; onCopy?: () => void }) => (
  <div>
    <div className="mb-2 flex items-center gap-2">
      <span className="flex text-muted">{icon}</span>
      <span className="min-w-0 flex-1 text-[14px] leading-5 font-medium">{label}</span>
      <CopyButton text={code} onCopy={onCopy} />
    </div>
    <pre className="rounded-md bg-paper p-3 font-mono text-[13px] leading-5 whitespace-pre-wrap wrap-anywhere text-ink">{code}</pre>
  </div>
);

function Script({ site, onBack, onNext }: { site: Site; onBack: () => void; onNext: () => void }) {
  const [origin] = useState(() => window.location.origin);
  const [place, setPlace] = useState(PLACES[0]!.value);
  const [copied, setCopied] = useState(false);
  const script = snippets(origin, site.key)[0]!;
  return (
    <Setup title="Paste the script" lead={`It goes on every page of ${site.domain}.`} {...stepOf("script")} scene="site" level={copied ? 1 : 0.6} onBack={onBack} next={{ label: "It’s on my website", run: onNext }}>
      <div className="flex flex-wrap gap-2 sm:grid sm:grid-cols-3" role="group" aria-label="Built with">
        {PLACES.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={place === p.value}
            onClick={() => setPlace(p.value)}
            className={`btn flex min-h-11 min-w-0 grow items-center gap-2 rounded-md border px-2 text-left text-[14px] leading-5 font-medium sm:px-3 ${place === p.value ? "border-brand bg-brand-soft text-brand" : "border-line-strong text-ink hover:bg-hover"}`}
          >
            <Logo of="builder" name={p.value} size={18} />
            <span className="min-w-0 wrap-break-word">{p.label}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 mb-5 min-h-12 text-[15px] leading-6 wrap-break-word">{PLACES.find((p) => p.value === place)!.text}</p>
      <Snippet icon={<Code size={16} />} label="Script" code={place === "next" ? nextScript(origin, site.key) : script.code} onCopy={() => setCopied(true)} />
    </Setup>
  );
}

function FirstVisit({ site, onBack, onNext }: { site: Site; onBack: () => void; onNext: () => void }) {
  const here = Boolean(site.last_event_at);
  return (
    <Setup
      title={here ? "The first visit is in" : "Now visit your website"}
      lead={here ? `${site.domain} sent its latest visit ${fmtAgo(site.last_event_at!)}.` : "Open it once. This page moves on by itself when the visit lands."}
      {...stepOf("visit")}
      scene="waiting"
      done={here}
      onBack={onBack}
      next={here ? { label: "Continue", run: onNext } : undefined}
      more={
        here ? undefined : (
          <>
            <a href={`https://${site.domain}`} target="_blank" rel="noreferrer" className={buttonClass("primary")}>
              Open {site.domain}
              <External size={16} />
            </a>
            <Button type="button" variant="secondary" onClick={onNext}>
              Skip
            </Button>
          </>
        )
      }
    >
      {here ? null : (
        <div className="space-y-3">
          <p className="flex items-center gap-2.5 text-[15px] leading-6" role="status">
            <Loader size={4} className="text-brand" />
            Listening for {site.domain}
          </p>
          <p className="text-[14px] leading-5 text-muted">An ad blocker can hide your own visit. A private window usually gets past it. Visits on localhost aren’t counted.</p>
        </div>
      )}
    </Setup>
  );
}

function People({ site, onBack, onNext }: { site: Site; onBack: () => void; onNext: () => void }) {
  const [origin] = useState(() => window.location.origin);
  const [, identify, checkout, consent] = snippets(origin, site.key);
  return (
    <Setup title="Put names to visitors" lead="Two short additions in your own code. You can come back for them later." {...stepOf("people")} scene="people" onBack={onBack} next={{ label: "Done", run: onNext }}>
      <div className="space-y-6">
        <Snippet icon={<UserCheck size={16} />} {...identify!} />
        <Snippet icon={<StripeLogo size={16} />} {...checkout!} />
        <details className="text-[15px]">
          <summary className="cursor-pointer rounded-xs text-[14px] font-medium text-brand hover:underline">{consent!.label}</summary>
          <div className="mt-3">
            <Snippet icon={<Shield size={16} />} label="In place of the script" code={consent!.code} />
          </div>
        </details>
      </div>
    </Setup>
  );
}
