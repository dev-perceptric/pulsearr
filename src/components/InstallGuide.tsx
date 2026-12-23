"use client";

import { useState } from "react";
import { Check, Copy, External } from "./Icons";
import { agentLinks, agentPrompt, CONSENT_CODE, GUIDES, guideOf, type GuideStep, type Install } from "./installGuides";
import { Logo } from "./Marks";
import { Button, buttonClass, CopyButton, Segmented, Switch } from "./ui";

// The script step of /setup/website: hand the job to an AI agent, or follow the guide for what the website is built with.
// The words and the code are in installGuides.ts.

/** What someone picked, kept while they move between the steps. */
export type Picked = { how: "agent" | "hand"; place: string; wait: boolean };
export const FIRST_PICK: Picked = { how: "agent", place: GUIDES[0]!.value, wait: false };

const MARKED = /(\*\*.+?\*\*|`.+?`)/; // e.g. "Open **Settings** and find `pulse.js`"

/** A guide's words, with what's on the other screen in bold and code in its own font. */
export const Rich = ({ children }: { children: string }) =>
  children.split(MARKED).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i} className="font-medium text-ink">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="rounded-xs bg-hover px-1 font-mono text-small text-ink">{part.slice(1, -1)}</code>;
    return part.replaceAll("'", "’");
  });

export const Code = ({ children }: { children: string }) => <pre className="rounded-md bg-paper p-3 font-mono text-small whitespace-pre-wrap wrap-anywhere text-ink">{children}</pre>;

export const Snippet = ({ label, text, code, onCopy }: { label: string; text?: string; code: string; onCopy?: () => void }) => (
  <div>
    <div className="mb-2 flex items-center gap-2">
      <span className="min-w-0 flex-1 text-body font-medium">{label}</span>
      <CopyButton text={code} onCopy={onCopy} />
    </div>
    {text ? (
      <p className="mb-3 text-body wrap-anywhere text-muted">
        <Rich>{text}</Rich>
      </p>
    ) : null}
    <Code>{code}</Code>
  </div>
);

export const More = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <details className="text-body">
    <summary className="tap cursor-pointer rounded-xs text-body font-medium text-brand hover:underline">{label}</summary>
    <div className="mt-3">{children}</div>
  </details>
);

/** Questions with their answers, one under the other. */
export const Answers = ({ of }: { of: [string, string][] }) => (
  <dl className="space-y-4">
    {of.map(([q, a]) => (
      <div key={q}>
        <dt className="text-body font-medium wrap-anywhere text-ink">
          <Rich>{q}</Rich>
        </dt>
        <dd className="mt-1 text-body wrap-anywhere text-muted">
          <Rich>{a}</Rich>
        </dd>
      </div>
    ))}
  </dl>
);

export const Steps = ({ of, install }: { of: GuideStep[]; install?: Install }) => (
  <ol className="space-y-5">
    {of.map((s, i) => (
      <li key={s.do} className="flex gap-3">
        <span className="num flex size-6 shrink-0 items-center justify-center rounded-xs bg-brand-soft text-small font-medium text-brand">{i + 1}</span>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-body wrap-anywhere text-ink">
            <Rich>{s.do}</Rich>
          </p>
          {s.why ? (
            <p className="text-body wrap-anywhere text-muted">
              <Rich>{s.why}</Rich>
            </p>
          ) : null}
          {s.list ? (
            <dl className="grid gap-x-4 gap-y-1 text-body sm:grid-cols-[auto_minmax(0,1fr)]">
              {s.list.map(([name, file]) => (
                <div key={name} className="flex flex-wrap gap-x-2 sm:contents">
                  <dt className="text-muted">{name}</dt>
                  <dd className="min-w-0 wrap-anywhere">
                    <Rich>{file}</Rich>
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {s.code && install ? <Code>{s.code(install)}</Code> : null}
        </div>
      </li>
    ))}
  </ol>
);

const AGENT_STEPS: GuideStep[] = [
  { do: "Copy the prompt above.", why: "Your website's key is already in it, so there's nothing to fill in." },
  { do: "Open your AI agent in your website's project and paste it.", why: "Any agent that can edit your code works. With a builder that has its own chat, such as Lovable, Replit or v0, paste it there." },
  { do: "Read what it found and what it changed.", why: "The prompt asks it to show you first and to wait before it publishes. If something isn't clear, ask it to explain." },
  { do: "When you're happy with it, tell it to publish.", why: "The script starts counting once it's on your live website." },
];

function Agent({ install, domain, onCopy }: { install: Install; domain: string; onCopy: () => void }) {
  const [done, setDone] = useState(false);
  const prompt = agentPrompt({ ...install, domain });
  const copy = () =>
    void navigator.clipboard.writeText(prompt).then(() => {
      setDone(true);
      onCopy();
    });
  return (
    <div className="space-y-6">
      <p className="text-body text-muted">Your agent finds the right files, adds the script, and connects sign-ups and Stripe if your code has them. It works when you have your website’s code. On a builder such as Webflow or Wix, adding it by hand is quicker.</p>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={done ? "secondary" : "primary"} onClick={copy}>
            {done ? <Check size={16} /> : <Copy size={16} />}
            {done ? "Prompt copied" : "Copy the prompt"}
          </Button>
          {agentLinks(prompt).map((a) => (
            <a key={a.name} href={a.href} onClick={onCopy} className={buttonClass("secondary")}>
              <Logo of="tool" name={a.name} size={16} />
              {a.label}
            </a>
          ))}
        </div>
        <p className="text-small text-muted">The two links type the prompt for you, and nothing runs until you send it. If nothing opens, or it opens in another folder, copy the prompt and paste it in your project instead.</p>
      </div>
      <Steps of={AGENT_STEPS} />
      <More label="Read the whole prompt">
        <Code>{prompt}</Code>
      </More>
    </div>
  );
}

function ByHand({ install, place, onPlace, onCopy }: { install: Install; place: string; onPlace: (v: string) => void; onCopy: () => void }) {
  const guide = guideOf(place);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Built with">
        {GUIDES.map((g) => (
          <button
            key={g.value}
            type="button"
            aria-pressed={place === g.value}
            onClick={() => onPlace(g.value)}
            className={`btn flex min-h-11 min-w-0 items-center gap-2 rounded-md border px-2 text-left text-body font-medium sm:px-3 ${place === g.value ? "border-brand bg-brand-soft text-brand" : "border-line-strong text-ink hover:bg-hover"}`}
          >
            <Logo of="builder" name={g.value} size={18} />
            <span className="min-w-0 wrap-break-word">{g.label}</span>
          </button>
        ))}
      </div>
      <p className="text-body text-muted">
        <Rich>{guide.before}</Rich>
      </p>
      <Snippet label="Your script" code={guide.script(install)} onCopy={onCopy} />
      <Steps of={guide.steps} install={install} />
      <More label="Something isn’t working">
        <Answers of={guide.stuck} />
      </More>
      {guide.help ? (
        <a href={guide.help.href} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
          <Rich>{guide.help.label}</Rich>
          <External size={16} />
        </a>
      ) : null}
    </div>
  );
}

export function InstallGuide({ app, siteKey, domain, picked, onPick, onCopy }: { app: string; siteKey: string; domain: string; picked: Picked; onPick: (p: Picked) => void; onCopy: () => void }) {
  const install = { app, key: siteKey, wait: picked.wait };
  return (
    <div className="space-y-6">
      <Segmented
        label="How to add it"
        value={picked.how}
        options={[
          { value: "agent", label: "With an AI agent" },
          { value: "hand", label: "By hand" },
        ]}
        onChange={(how) => onPick({ ...picked, how })}
      />
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <Switch on={picked.wait} label="My website asks before using cookies" onChange={(wait) => onPick({ ...picked, wait })} />
          <div className="min-w-0 flex-1">
            <p className="text-body font-medium">My website asks before using cookies</p>
            <p className="text-body text-muted">Turn this on if you have a cookie banner. The script then waits until someone accepts.</p>
          </div>
        </div>
        {picked.wait && picked.how === "hand" ? (
          <div className="space-y-2">
            <p className="text-body text-muted">Your cookie banner also needs these two lines. Most banners have a box for code that runs on accept, which is where the first one goes. Without it, no visits are counted.</p>
            <Snippet label="For your cookie banner" code={CONSENT_CODE} />
          </div>
        ) : null}
      </div>
      {picked.how === "agent" ? <Agent install={install} domain={domain} onCopy={onCopy} /> : <ByHand install={install} place={picked.place} onPlace={(place) => onPick({ ...picked, place })} onCopy={onCopy} />}
    </div>
  );
}
