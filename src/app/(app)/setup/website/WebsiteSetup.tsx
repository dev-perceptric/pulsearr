"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { External, Refresh } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { Answers, FIRST_PICK, InstallGuide, More, Snippet, type Picked } from "@/components/InstallGuide";
import { CHECKOUT_CODE, IDENTIFY_CODE, noVisit, RESET_CODE } from "@/components/installGuides";
import { SiteIcon } from "@/components/Marks";
import { rpcWrite } from "@/components/rpcWrite";
import { Setup, SetupDone, useStep } from "@/components/Setup";
import { looksLikeSite, SITE_STEPS, siteStep } from "@/components/setupState";
import { notify } from "@/components/Undo";
import { announceChange, Button, buttonClass, ErrorNote, Field, Input, Loading } from "@/components/ui";
import { type Site } from "@/components/visitorState";
import { useSites } from "@/components/visitors";
import { fmtAgo } from "@/lib/format";

// Add a website: its address, the script (by an AI agent or by hand), the first visit as it lands, and the lines that tie visitors to
// people and to Stripe customers. The website is in the address, so this opens again for any of them.

export function WebsiteSetup() {
  const { sb, workspace } = useShell();
  const [query, go] = useStep("/setup/website");
  const [picked, setPicked] = useState<Picked>(FIRST_PICK);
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
      <Loading page />
    );
  const to = (step: string) => go(step, { site: site!.id });
  if (at === "address" || !site) return <Address sites={data} onPick={(id, step) => go(step, { site: id })} />;
  if (at === "script") return <Script site={site} picked={picked} onPick={setPicked} onBack={() => go("address")} onNext={() => to("visit")} />;
  if (at === "visit") return <FirstVisit site={site} onBack={() => to("script")} onNext={() => to("people")} />;
  if (at === "people") return <People site={site} agent={picked.how === "agent"} onBack={() => to("visit")} onNext={() => to("done")} />;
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
              <span className="min-w-0 flex-1 text-body wrap-anywhere">
                {s.domain}
                <span className="block text-body text-muted">Waiting for the first visit</span>
              </span>
              <Button type="button" variant="secondary" onClick={() => onPick(s.id, "script")}>
                Carry on
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </Setup>
  );
}

function Script({ site, picked, onPick, onBack, onNext }: { site: Site; picked: Picked; onPick: (p: Picked) => void; onBack: () => void; onNext: () => void }) {
  const [origin] = useState(() => window.location.origin);
  const [copied, setCopied] = useState(false);
  return (
    <Setup title="Add the script" lead={`It counts the visits on ${site.domain}. Have an AI agent add it, or do it yourself in a few minutes.`} {...stepOf("script")} scene="site" level={copied ? 1 : 0.6} tall onBack={onBack} next={{ label: "It’s on my website", run: onNext, quiet: !copied }}>
      <InstallGuide app={origin} siteKey={site.key} domain={site.domain} picked={picked} onPick={onPick} onCopy={() => setCopied(true)} />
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
          <p className="flex items-center gap-2 text-body" role="status">
            <Loader size={4} className="text-brand" />
            Listening for {site.domain}
          </p>
          <p className="text-body text-muted">It usually takes a few seconds. You can leave this page too, and the visit will still be counted.</p>
          <More label="Nothing showing up?">
            <Answers of={noVisit(site.domain)} />
          </More>
        </div>
      )}
    </Setup>
  );
}

/** What each addition is for and where it goes. */
const PEOPLE: { label: string; text: string; code: string }[] = [
  { label: "1. When someone signs up or signs in", text: "This runs in the browser, on the page people land on once they're in. It ties their earlier visits to their name, so you can see what brought them. Use the permanent id from your database, because emails can change.", code: IDENTIFY_CODE },
  { label: "2. When they sign out", text: "This matters on shared computers, so the next person isn't mistaken for the last one.", code: RESET_CODE },
  { label: "3. Where your server starts a Stripe checkout", text: "This tells Stripe which visitor is paying, so the revenue goes to the right channel. This one is for Node. In another language, read the same cookie and send the same metadata. If you create customers yourself, put it in the customer's metadata instead.", code: CHECKOUT_CODE },
];

function People({ site, agent, onBack, onNext }: { site: Site; agent: boolean; onBack: () => void; onNext: () => void }) {
  return (
    <Setup title="Put names to visitors" lead="Three short additions in your own code. You can come back for them later." {...stepOf("people")} scene="people" tall onBack={onBack} next={{ label: "Done", run: onNext }}>
      <div className="space-y-8">
        <p className="text-body text-muted">
          {agent ? "Your AI agent was asked to add these too, so check its summary first. " : ""}
          If nobody signs in or pays on {site.domain}, you can skip this step. Without the third one, PulseARR still matches customers by email when it can.
        </p>
        {PEOPLE.map((p) => (
          <Snippet key={p.label} {...p} />
        ))}
      </div>
    </Setup>
  );
}
