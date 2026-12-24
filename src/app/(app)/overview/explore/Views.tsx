"use client";

import { useRef, useState } from "react";
import { useShell } from "@/components/AppShell";
import { askConfirm, askText } from "@/components/Dialogs";
import { PRESETS, viewQuery, type SavedView } from "@/components/exploreState";
import { Floating } from "@/components/Floating";
import { ChevronsUpDown, Plus, Trash } from "@/components/Icons";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { buttonClass, CONTROL, ErrorNote, IconButton, useLoad } from "@/components/ui";
import { loadViews } from "@/components/visitors";

// The views to open: two to start from, then the ones the team saved. Anyone saves one; whoever did, or an owner or admin,
// deletes it. The demo has no one to save for.

const ITEM = `flex min-w-0 flex-1 items-center gap-2 rounded-xs px-2 py-1 text-left wrap-anywhere hover:bg-hover ${CONTROL}`;

export function Views({ onOpen }: { onOpen: (query: string) => void }) {
  const { sb, user, workspace, demo } = useShell();
  const box = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { data, error, reload } = useLoad<SavedView[]>(async () => (demo ? [] : loadViews(sb, workspace.id)), `views:${workspace.id}`, `views:${workspace.id}`);
  const go = (query: string) => {
    setOpen(false);
    onOpen(query);
  };

  // One id for every try, so a save whose answer got lost isn't saved twice.
  async function write(id: string, name: string, query: string) {
    const r = await rpcWrite(sb, "save_view", { p_ws: workspace.id, p_id: id, p_name: name, p_query: query });
    if (!r.ok) return notify(r.message, r.hiccup ? { label: "Retry", run: () => void write(id, name, query) } : undefined);
    reload();
    notify("View saved");
  }
  async function save() {
    setOpen(false);
    const query = viewQuery(window.location.search);
    const name = (await askText("Name this view"))?.trim();
    if (name) void write(crypto.randomUUID(), name.slice(0, 80), query);
  }
  async function drop(v: SavedView) {
    const r = await rpcWrite(sb, "delete_view", { p_id: v.id });
    if (!r.ok) return notify(r.message, r.hiccup ? { label: "Retry", run: () => void drop(v) } : undefined);
    reload();
    notify("View deleted");
  }
  async function remove(v: SavedView) {
    setOpen(false);
    if (await askConfirm(`Delete “${v.name}”?`, { body: "Everyone in the workspace loses this view.", ok: "Delete", danger: true })) void drop(v);
  }

  return (
    <>
      <button ref={box} type="button" className={buttonClass("secondary")} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Views
        <ChevronsUpDown size={16} className="text-muted" />
      </button>
      {open ? (
        <Floating anchor={box} placement="bottom-end" onClose={() => setOpen(false)} role="dialog" aria-label="Views" className="w-72 max-w-[calc(100vw-16px)] rounded-md border border-line bg-panel p-1 shadow-pop">
          {PRESETS.map((p) => (
            <div key={p.name} className="flex">
              <button type="button" className={ITEM} onClick={() => go(p.query)}>
                {p.name}
              </button>
            </div>
          ))}
          {demo ? null : (
            <>
              {data?.length ? <hr className="my-1 border-line" /> : null}
              {data?.map((v) => (
                <div key={v.id} className="flex items-center">
                  <button type="button" className={ITEM} onClick={() => go(v.query)}>
                    {v.name}
                  </button>
                  {v.created_by === user.id || isAdmin(workspace.role) ? (
                    <IconButton label={`Delete ${v.name}`} onClick={() => void remove(v)}>
                      <Trash size={16} />
                    </IconButton>
                  ) : null}
                </div>
              ))}
              {error && !data ? <ErrorNote message={error} /> : null}
              <hr className="my-1 border-line" />
              <div className="flex">
                <button type="button" className={ITEM} onClick={() => void save()}>
                  <Plus size={16} className="text-muted" />
                  Save this view
                </button>
              </div>
            </>
          )}
        </Floating>
      ) : null}
    </>
  );
}
