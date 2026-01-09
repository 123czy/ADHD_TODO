/**
 * @file page.tsx
 * @input PolicyNode models, storage adapter, Focus Protocol logger, Next.js font loader
 * @output RSIP strategic map page with tree rendering and cascade deletion
 * @pos App / Nextjs Route
 * @invariant Storage access occurs after hydration; tree remains consistent
 */
"use client";

import { Newsreader, Saira_Stencil_One } from "next/font/google";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { cn, getPolicyNodes, setPolicyNodes } from "@acme/web";
import { type PolicyNode, createPolicyNode } from "@acme/validators";
import { createFocusProtocolLogger } from "@acme/logging";

type PolicyTreeNode = {
  node: PolicyNode;
  children: PolicyTreeNode[];
};

const DAILY_ROOT_LIMIT = 1;

const displayFont = Saira_Stencil_One({
  subsets: ["latin"],
  weight: "400",
});

const bodyFont = Newsreader({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const createEventId = (prefix: string): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}`;
};

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
  });
};

const isSameLocalDay = (left: string, right: Date): boolean => {
  const leftDate = new Date(left);
  if (Number.isNaN(leftDate.getTime())) {
    return false;
  }
  return leftDate.toDateString() === right.toDateString();
};

const buildTree = (nodes: PolicyNode[]): PolicyTreeNode[] => {
  const byParent = new Map<string | null, PolicyNode[]>();
  nodes.forEach((node) => {
    const key = node.parent_id ?? null;
    const group = byParent.get(key) ?? [];
    group.push(node);
    byParent.set(key, group);
  });

  const sortByCreated = (items: PolicyNode[]) =>
    [...items].sort((a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

  const build = (parentId: string | null): PolicyTreeNode[] => {
    const children = sortByCreated(byParent.get(parentId) ?? []);
    return children.map((node) => ({
      node,
      children: build(node.id),
    }));
  };

  return build(null);
};

const collectCascadeIds = (
  rootId: string,
  nodes: PolicyNode[],
): Set<string> => {
  const byParent = new Map<string, string[]>();
  nodes.forEach((node) => {
    if (!node.parent_id) {
      return;
    }
    const list = byParent.get(node.parent_id) ?? [];
    list.push(node.id);
    byParent.set(node.parent_id, list);
  });

  const ids = new Set<string>([rootId]);
  const stack = [rootId];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      continue;
    }
    const children = byParent.get(current) ?? [];
    children.forEach((childId) => {
      if (!ids.has(childId)) {
        ids.add(childId);
        stack.push(childId);
      }
    });
  }
  return ids;
};

export default function RsipPage() {
  const [hydrated, setHydrated] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [nodes, setNodes] = useState<PolicyNode[]>([]);
  const [parentId, setParentId] = useState<string | null>(null);
  const [contentIf, setContentIf] = useState("");
  const [contentThen, setContentThen] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const dailyLimitLoggedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const logger = useMemo(
    () => createFocusProtocolLogger({ name: "rsip-map" }),
    [],
  );

  useEffect(() => {
    const storedNodes = getPolicyNodes();
    setNodes(storedNodes);
    setHydrated(true);
    setReveal(true);
  }, []);

  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const createdTodayRoots = useMemo(() => {
    const now = new Date();
    return nodes.filter(
      (node) => !node.parent_id && isSameLocalDay(node.created_at, now),
    ).length;
  }, [nodes]);
  const dailyLimitReached = createdTodayRoots >= DAILY_ROOT_LIMIT;
  const addDisabled = dailyLimitReached && parentId === null;

  useEffect(() => {
    if (!dailyLimitReached || dailyLimitLoggedRef.current) {
      return;
    }
    dailyLimitLoggedRef.current = true;
    logger.rsipDailyLimitTriggered({
      actorAddress: "local",
      occurredAt: new Date().toISOString(),
      source: "web",
      limit: DAILY_ROOT_LIMIT,
      attemptedCount: createdTodayRoots,
    });
  }, [createdTodayRoots, dailyLimitReached, logger]);

  const basePayload = () => ({
    actorAddress: "local",
    occurredAt: new Date().toISOString(),
    source: "web" as const,
  });

  const persistNodes = (next: PolicyNode[]): void => {
    const normalized = setPolicyNodes(next);
    setNodes(normalized);
  };

  const handleAddNode = (): void => {
    const trimmedIf = contentIf.trim();
    const trimmedThen = contentThen.trim();
    if (!trimmedIf || !trimmedThen) {
      setStatusNote("Both IF and THEN fields are required.");
      return;
    }
    if (addDisabled) {
      setStatusNote("Daily root limit reached. Add a child instead.");
      return;
    }

    const nextNode = createPolicyNode({
      content_if: trimmedIf,
      content_then: trimmedThen,
      parent_id: parentId ?? null,
    });
    const nextNodes = [...nodes, nextNode];
    persistNodes(nextNodes);
    logger.rsipNodeAdded({
      ...basePayload(),
      nodeId: nextNode.id,
      parentNodeId: nextNode.parent_id ?? undefined,
      label: `${trimmedIf} -> ${trimmedThen}`,
    });

    setContentIf("");
    setContentThen("");
    setStatusNote("Directive anchored to the map.");
  };

  const handleDeleteNode = (nodeId: string): void => {
    const cascadeIds = collectCascadeIds(nodeId, nodes);
    const targetNode = nodes.find((node) => node.id === nodeId);
    const nextNodes = nodes.filter((node) => !cascadeIds.has(node.id));
    persistNodes(nextNodes);

    logger.rsipNodeDeleted({
      ...basePayload(),
      nodeId,
      parentNodeId: targetNode?.parent_id ?? undefined,
      reason: "manual",
    });
    if (cascadeIds.size > 1) {
      logger.rsipNodeCascadeDeleted({
        ...basePayload(),
        rootNodeId: nodeId,
        deletedCount: cascadeIds.size,
        reason: "cascade",
      });
    }

    if (parentId && cascadeIds.has(parentId)) {
      setParentId(null);
    }
    setStatusNote(`Directive erased (${cascadeIds.size} nodes).`);
  };

  const handleAddChild = (nodeId: string): void => {
    setParentId(nodeId);
    setStatusNote("Child directive queued.");
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return;
    }
    inputRef.current?.focus();
  };

  const renderNode = (item: PolicyTreeNode, depth = 0): ReactNode => {
    return (
      <li key={item.node.id} className="relative">
        <div
          data-testid={`rsip-node-${item.node.id}`}
          className={cn(
            "group relative rounded-2xl border border-emerald-300/20 bg-[#0f1a18]/80 p-4 shadow-[0_20px_40px_rgba(0,0,0,0.45)]",
            depth > 0 && "ml-6",
          )}
        >
          {depth > 0 && (
            <span className="absolute -left-6 top-6 h-px w-6 bg-emerald-300/30" />
          )}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-emerald-200">
                Policy Node
              </p>
              <p
                className={cn(
                  displayFont.className,
                  "mt-2 text-lg uppercase tracking-[0.2em] text-emerald-100",
                )}
              >
                {item.node.content_if || "Untitled directive"}
              </p>
              <p className="mt-1 text-sm text-emerald-200/80">
                Then: {item.node.content_then || "Define the response"}
              </p>
            </div>
            <div className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[11px] uppercase tracking-[0.3em] text-emerald-100">
              {formatDate(item.node.created_at)}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em]">
            <button
              type="button"
              data-testid={`rsip-add-child-${item.node.id}`}
              onClick={() => handleAddChild(item.node.id)}
              className="rounded-full border border-emerald-300/40 px-4 py-2 text-emerald-100 transition hover:-translate-y-0.5 hover:bg-emerald-300/15"
            >
              Add child
            </button>
            <button
              type="button"
              data-testid={`rsip-delete-${item.node.id}`}
              onClick={() => handleDeleteNode(item.node.id)}
              className="rounded-full border border-rose-300/40 px-4 py-2 text-rose-200 transition hover:-translate-y-0.5 hover:bg-rose-300/15"
            >
              Dismantle
            </button>
          </div>
        </div>

        {item.children.length > 0 && (
          <div className="relative mt-4 border-l border-emerald-300/20 pl-6">
            <ul className="space-y-4">
              {item.children.map((child) => renderNode(child, depth + 1))}
            </ul>
          </div>
        )}
      </li>
    );
  };

  return (
    <main
      className={cn(
        bodyFont.className,
        "relative min-h-screen overflow-hidden bg-[#0a0f0e] text-emerald-50",
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.18),_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_90%,_rgba(251,191,36,0.1),_transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,_rgba(255,255,255,0.04)_0%,_transparent_30%,_rgba(0,0,0,0.7)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(transparent_1px,_rgba(16,185,129,0.08)_1px)] [background-size:28px_28px]" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16">
        <header
          className={cn(
            "flex flex-col gap-4 transition-all duration-700",
            reveal ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
          )}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-emerald-300/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-emerald-200">
              RSIP
            </span>
            <span className="text-xs uppercase tracking-[0.4em] text-emerald-200/80">
              Strategic Policy Map
            </span>
            <span className="ml-auto text-[11px] uppercase tracking-[0.2em] text-emerald-500">
              {hydrated ? "Local sync active" : "Syncing local memory"}
            </span>
          </div>
          <h1
            className={cn(
              displayFont.className,
              "text-3xl font-semibold uppercase tracking-[0.28em] text-emerald-100 md:text-5xl",
            )}
          >
            Recursive Strategic Intent Program
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-emerald-200/80 md:text-base">
            Anchor habits as a living doctrine. Each node is a sworn directive;
            break a parent, and the entire lineage collapses.
          </p>
        </header>

        <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-emerald-300/15 bg-[#0c1513]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  className={cn(
                    displayFont.className,
                    "text-lg uppercase tracking-[0.22em] text-emerald-100",
                  )}
                >
                  Doctrine Tree
                </h2>
                <p className="text-xs text-emerald-300/70">
                  Nodes in play: {nodes.length}
                </p>
              </div>
              <div className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] uppercase tracking-[0.28em] text-emerald-100">
                {dailyLimitReached ? "Daily root limit" : "Map open"}
              </div>
            </div>

            <div
              data-testid="rsip-tree"
              className="mt-6 rounded-2xl border border-emerald-300/10 bg-black/40 p-5"
            >
              {tree.length === 0 ?
                (
                  <div className="grid gap-3 text-center text-sm text-emerald-200/70">
                    <p className={displayFont.className}>
                      No directives yet.
                    </p>
                    <p>
                      Draft your first policy on the right to establish the
                      root.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-4">{tree.map((node) => renderNode(node))}</ul>
                )}
            </div>
          </div>

          <aside className="flex flex-col gap-6">
            <div className="rounded-3xl border border-emerald-300/15 bg-[#0c1513]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur">
              <div className="flex items-center justify-between">
                <h3
                  className={cn(
                    displayFont.className,
                    "text-base uppercase tracking-[0.25em] text-emerald-100",
                  )}
                >
                  New Directive
                </h3>
                <span className="text-[11px] uppercase tracking-[0.3em] text-emerald-400">
                  {parentId ? "Child" : "Root"}
                </span>
              </div>

              <div className="mt-4 grid gap-4">
                <label className="grid gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                  If condition
                  <input
                    ref={inputRef}
                    data-testid="rsip-input-if"
                    value={contentIf}
                    onChange={(event) => setContentIf(event.target.value)}
                    placeholder="If I finish dinner..."
                    className="w-full rounded-xl border border-emerald-300/20 bg-black/50 px-3 py-2 text-sm text-emerald-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                  Then action
                  <input
                    data-testid="rsip-input-then"
                    value={contentThen}
                    onChange={(event) => setContentThen(event.target.value)}
                    placeholder="Then I clean the desk."
                    className="w-full rounded-xl border border-emerald-300/20 bg-black/50 px-3 py-2 text-sm text-emerald-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                  Parent directive
                  <select
                    data-testid="rsip-parent-select"
                    value={parentId ?? "root"}
                    onChange={(event) =>
                      setParentId(
                        event.target.value === "root" ? null : event.target.value,
                      )
                    }
                    className="w-full rounded-xl border border-emerald-300/20 bg-black/60 px-3 py-2 text-sm text-emerald-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                  >
                    <option value="root">Root directive</option>
                    {nodes.map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.content_if || "Untitled directive"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="button"
                data-testid="rsip-add-node"
                onClick={handleAddNode}
                disabled={addDisabled}
                className={cn(
                  "mt-5 w-full rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-[0.3em] transition",
                  addDisabled
                    ? "cursor-not-allowed bg-emerald-900/50 text-emerald-400"
                    : "bg-emerald-300 text-emerald-950 shadow-lg shadow-emerald-400/30 hover:-translate-y-0.5 hover:bg-emerald-200",
                )}
              >
                Anchor directive
              </button>

              <div className="mt-4 rounded-2xl border border-emerald-300/10 bg-black/40 p-4 text-xs text-emerald-200/80">
                <p>
                  Daily root limit: {DAILY_ROOT_LIMIT}. Root creation locks after
                  first directive. Child directives remain available.
                </p>
                {dailyLimitReached && parentId === null && (
                  <p
                    data-testid="rsip-daily-limit"
                    className="mt-2 text-emerald-200"
                  >
                    Daily root limit reached. Switch to a parent to add children.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-emerald-300/15 bg-[#0c1513]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur">
              <h3
                className={cn(
                  displayFont.className,
                  "text-base uppercase tracking-[0.25em] text-emerald-100",
                )}
              >
                Situation Report
              </h3>
              <div className="mt-4 grid gap-3 text-sm text-emerald-200/80">
                <div className="flex items-center justify-between">
                  <span>Root directives today</span>
                  <span className="text-emerald-100">{createdTodayRoots}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Total directives</span>
                  <span className="text-emerald-100">{nodes.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Active parent</span>
                  <span className="text-emerald-100">
                    {parentId ? "Child" : "Root"}
                  </span>
                </div>
              </div>
              {statusNote && (
                <div className="mt-4 rounded-2xl border border-emerald-300/10 bg-black/40 px-4 py-3 text-xs uppercase tracking-[0.2em] text-emerald-200/80">
                  {statusNote}
                </div>
              )}
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
