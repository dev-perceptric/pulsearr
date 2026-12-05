# PulseARR fork notes

PulseARR is built on [Bigcapital](https://github.com/bigcapitalhq/bigcapital), used under the GNU Affero General Public
License v3.0 (see `LICENSE`). The full source code of the running app is public at
https://github.com/dev-perceptric/pulsearr, and the app links to it in its footer.

- Upstream: `bigcapitalhq/bigcapital`, forked at commit `cdbe583b6` (December 2026).
- Changed lines are marked with a `PulseARR change` comment where the file type allows it.
- Bigcapital's CSS, components and layout are kept as they are. Only the name, logo and icons change.

## What changed from Bigcapital

| Area              | Files                                                                                                                                                                                                           | Change                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Name              | Language files (`packages/webapp/src/lang/*`), visible strings in `packages/webapp/src`, `packages/server/src`, `shared/email-components`, `shared/sdk-ts`                                                      | "Bigcapital" shown to users became "PulseARR". Code names (`isBigcapitalCloud`, `@bigcapital/*` packages) are unchanged.                  |
| Logo and icons    | `packages/webapp/src/components/Icons/PulseArrLogo.tsx` (new), the auth, setup, sidebar, loading and error screens, `packages/webapp/public` (favicons, app icons, `manifest.json`, `index.html`)               | PulseARR logo and icons.                                                                                                                  |
| Footer links      | `packages/webapp/src/constants/footerLinks.tsx`                                                                                                                                                                 | Support, source code and PulseARR links.                                                                                                  |
| Sample PDF data   | `shared/pdf-templates/src/components/_constants.ts`                                                                                                                                                             | A made-up sample address.                                                                                                                 |
| AI assistant      | `packages/server/src/common/config/ai.ts`, `packages/server/src/modules/AiAssistant/providers/ai-model.provider.ts`, `AiAssistant.service.ts`, `packages/server/package.json`, `pnpm-lock.yaml`, `.env.example` | Claude (`@ai-sdk/anthropic`, default model `claude-sonnet-5-5`) is the default. OpenAI still works with `AI_PROVIDER=openai`.             |
| Images and deploy | `.github/workflows/build-images.yml` (new), `deploy/pulsearr-books/` (new), `packages/webapp/Dockerfile` (`/version.json`), `docker/migration/Dockerfile` (built on PulseARR's server image)                    | Images on ghcr.io and the OVH server setup.                                                                                               |
| CI                | `.github/workflows/*`                                                                                                                                                                                           | Removed the workflows that publish Bigcapital's Docker Hub images or commit to the repo. The checks also run on `claude/bigcapital-base`. |
| Docs              | `PULSEARR.md`, `docs/pulsearr/`                                                                                                                                                                                 | These notes and the features roadmap.                                                                                                     |

## Pulling upstream changes

```sh
git fetch upstream && git merge upstream/develop
```

Keep new PulseARR code in new files where possible, so merges stay small.
