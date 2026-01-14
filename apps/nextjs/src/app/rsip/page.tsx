/**
 * @file page.tsx
 * @input PolicyNode/FocusChain/FocusStats models, i18n hook, storage adapter, Focus Protocol logger, Next.js font loader, Framer Motion primitives
 * @output RSIP strategic map page with locale switching, tree rendering, confirmation flow, cascade deletion, stats panel, and mobile-safe layout
 * @pos App / Nextjs Route
 * @invariant Storage access occurs after hydration; tree remains consistent
 */
"use client";

import { Newsreader, Saira_Stencil_One } from "next/font/google";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  cn,
  getFocusChain,
  getFocusStats,
  getPolicyNodes,
  setFocusStats,
  setPolicyNodes,
  useI18n,
} from "@acme/web";
import {
  type FocusChain,
  type FocusStats,
  type PolicyNode,
  createFocusChain,
  createFocusStats,
  createPolicyNode,
} from "@acme/validators";
import { createFocusProtocolLogger } from "@acme/logging";

import { FocusStatsPanel } from "~/app/_components/focus-stats-panel";
import {
  AnimatePresence,
  cardVariants,
  containerVariants,
  listItemVariants,
  listVariants,
  m,
  pageVariants,
  sectionVariants,
  useReducedMotion,
} from "~/app/_motion";

type PolicyTreeNode = {
  node: PolicyNode;
  children: PolicyTreeNode[];
};

type StatusNote =
  | { type: "missingFields" }
  | { type: "dailyLimit" }
  | { type: "anchored" }
  | { type: "childQueued" }
  | { type: "erased"; count: number };

const DAILY_ROOT_LIMIT = 1;

const displayFont = Saira_Stencil_One({
  subsets: ["latin"],
  weight: "400",
});

const bodyFont = Newsreader({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const formatDate = (
  value: string,
  locale: string,
  unknownLabel: string,
): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return unknownLabel;
  }
  return date.toLocaleDateString(locale, {
    month: "short",
    day: "2-digit",
  });
};

const getAgeInDays = (value: string): number => {
  const created = new Date(value);
  if (Number.isNaN(created.getTime())) {
    return 0;
  }
  const diffMs = Date.now() - created.getTime();
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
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
    [...items].sort(
      (a, b) =>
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
  const reducedMotion = useReducedMotion();
  const { locale, locales, localeLabels, setLocale, dictionary } = useI18n();
  const rsipDictionary = dictionary.rsip;
  const dateLocale = locale === "zh" ? "zh-CN" : "en-US";
  const [focusChain, setFocusChainState] = useState<FocusChain>(() =>
    createFocusChain(),
  );
  const [focusStats, setFocusStatsState] = useState<FocusStats>(() =>
    createFocusStats(),
  );
  const [nodes, setNodes] = useState<PolicyNode[]>([]);
  const [parentId, setParentId] = useState<string | null>(null);
  const [contentIf, setContentIf] = useState("");
  const [contentThen, setContentThen] = useState("");
  const [statusNote, setStatusNote] = useState<StatusNote | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<PolicyNode | null>(null);
  const [cascadeHighlightIds, setCascadeHighlightIds] = useState<string[]>([]);
  const [destroyingIds, setDestroyingIds] = useState<string[]>([]);
  const dailyLimitLoggedRef = useRef(false);
  const nodesRef = useRef<PolicyNode[]>([]);
  const parentIdRef = useRef<string | null>(null);
  const destructionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement | null>(null);

  const logger = useMemo(
    () => createFocusProtocolLogger({ name: "rsip-map" }),
    [],
  );

  useEffect(() => {
    const storedNodes = getPolicyNodes();
    const storedChain = getFocusChain();
    const storedStats = getFocusStats();
    setNodes(storedNodes);
    setFocusChainState(storedChain);
    setFocusStatsState(storedStats);
    setHydrated(true);
    setReveal(true);
  }, []);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    parentIdRef.current = parentId;
  }, [parentId]);

  useEffect(() => {
    return () => {
      if (destructionTimeoutRef.current !== null) {
        clearTimeout(destructionTimeoutRef.current);
      }
    };
  }, []);

  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const cascadeHighlightSet = useMemo(
    () => new Set(cascadeHighlightIds),
    [cascadeHighlightIds],
  );
  const destroyingSet = useMemo(() => new Set(destroyingIds), [destroyingIds]);
  const confirmCascadeIds = useMemo(() => {
    if (!confirmTarget) {
      return null;
    }
    return collectCascadeIds(confirmTarget.id, nodes);
  }, [confirmTarget, nodes]);
  const createdTodayRoots = useMemo(() => {
    const now = new Date();
    return nodes.filter(
      (node) => !node.parent_id && isSameLocalDay(node.created_at, now),
    ).length;
  }, [nodes]);
  const dailyLimitReached = createdTodayRoots >= DAILY_ROOT_LIMIT;
  const addDisabled = dailyLimitReached && parentId === null;
  const statusMessage = useMemo(() => {
    if (!statusNote) {
      return "";
    }
    switch (statusNote.type) {
      case "missingFields":
        return rsipDictionary.statusNotes.missingFields;
      case "dailyLimit":
        return rsipDictionary.statusNotes.dailyLimit;
      case "anchored":
        return rsipDictionary.statusNotes.anchored;
      case "childQueued":
        return rsipDictionary.statusNotes.childQueued;
      case "erased":
        return rsipDictionary.statusNotes.erased(statusNote.count);
      default:
        return "";
    }
  }, [rsipDictionary.statusNotes, statusNote]);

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

  const basePayload = useCallback(
    () => ({
      actorAddress: "local",
      occurredAt: new Date().toISOString(),
      source: "web" as const,
    }),
    [],
  );

  const persistNodes = (next: PolicyNode[]): void => {
    const normalized = setPolicyNodes(next);
    setNodes(normalized);
  };

  const handleAddNode = (): void => {
    const trimmedIf = contentIf.trim();
    const trimmedThen = contentThen.trim();
    if (!trimmedIf || !trimmedThen) {
      setStatusNote({ type: "missingFields" });
      return;
    }
    if (addDisabled) {
      setStatusNote({ type: "dailyLimit" });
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
    setStatusNote({ type: "anchored" });
  };

  const incrementDestroyedTrees = useCallback(
    (rootNodeId?: string) => {
      setFocusStatsState((prev) => {
        const next = createFocusStats({
          ...prev,
          destroyed_policy_trees: prev.destroyed_policy_trees + 1,
        });
        const normalized = setFocusStats(next);
        logger.rsipDestroyedTreesUpdated({
          ...basePayload(),
          destroyedCount: normalized.destroyed_policy_trees,
          previousCount: prev.destroyed_policy_trees,
          rootNodeId,
        });
        return normalized;
      });
    },
    [basePayload, logger],
  );

  const startDestruction = useCallback(
    (targetNode: PolicyNode, cascadeIds: Set<string>) => {
      const cascadeList = Array.from(cascadeIds);
      setCascadeHighlightIds(cascadeList);
      setDestroyingIds(cascadeList);
      logger.rsipNodeDestructionTriggered({
        ...basePayload(),
        rootNodeId: targetNode.id,
        cascadeCount: cascadeList.length,
        reducedMotion,
      });

      if (destructionTimeoutRef.current !== null) {
        clearTimeout(destructionTimeoutRef.current);
      }

      const duration = reducedMotion ? 0 : 650;
      destructionTimeoutRef.current = setTimeout(() => {
        const currentNodes = nodesRef.current;
        const nextNodes = currentNodes.filter(
          (node) => !cascadeIds.has(node.id),
        );
        persistNodes(nextNodes);

        logger.rsipNodeDeleted({
          ...basePayload(),
          nodeId: targetNode.id,
          parentNodeId: targetNode.parent_id ?? undefined,
          reason: "manual",
        });
        if (cascadeIds.size > 1) {
          logger.rsipNodeCascadeDeleted({
            ...basePayload(),
            rootNodeId: targetNode.id,
            deletedCount: cascadeIds.size,
            reason: "cascade",
          });
        }

        if (!targetNode.parent_id) {
          incrementDestroyedTrees(targetNode.id);
        }

        const activeParentId = parentIdRef.current;
        if (activeParentId && cascadeIds.has(activeParentId)) {
          setParentId(null);
        }
        setStatusNote({ type: "erased", count: cascadeIds.size });
        setCascadeHighlightIds([]);
        setDestroyingIds([]);
      }, duration);
    },
    [basePayload, incrementDestroyedTrees, logger, reducedMotion],
  );

  const handleRequestDelete = (nodeId: string): void => {
    const targetNode = nodes.find((node) => node.id === nodeId);
    if (!targetNode) {
      return;
    }
    const cascadeIds = collectCascadeIds(nodeId, nodes);
    logger.rsipDeleteConfirmOpened({
      ...basePayload(),
      nodeId,
      label: `${targetNode.content_if || "Untitled"} -> ${
        targetNode.content_then || ""
      }`,
      cascadeCount: cascadeIds.size,
    });
    setConfirmTarget(targetNode);
  };

  const handleCancelDelete = (): void => {
    if (confirmTarget) {
      logger.rsipDeleteConfirmCancelled({
        ...basePayload(),
        nodeId: confirmTarget.id,
        label: `${confirmTarget.content_if || "Untitled"} -> ${
          confirmTarget.content_then || ""
        }`,
      });
    }
    setConfirmTarget(null);
  };

  const handleConfirmDelete = (): void => {
    if (!confirmTarget) {
      return;
    }
    const cascadeIds = collectCascadeIds(confirmTarget.id, nodesRef.current);
    logger.rsipDeleteConfirmConfirmed({
      ...basePayload(),
      nodeId: confirmTarget.id,
      label: `${confirmTarget.content_if || "Untitled"} -> ${
        confirmTarget.content_then || ""
      }`,
      cascadeCount: cascadeIds.size,
    });
    setConfirmTarget(null);
    startDestruction(confirmTarget, cascadeIds);
  };

  const handleAddChild = (nodeId: string): void => {
    setParentId(nodeId);
    setStatusNote({ type: "childQueued" });
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return;
    }
    inputRef.current?.focus();
  };

  const renderNode = (item: PolicyTreeNode, depth = 0): ReactNode => {
    const isHighlighted = cascadeHighlightSet.has(item.node.id);
    const isDestroying = destroyingSet.has(item.node.id);

    return (
      <li key={item.node.id} className="relative">
        <m.div
          data-testid={`rsip-node-${item.node.id}`}
          data-cascade={isHighlighted ? "true" : "false"}
          data-destruction={isDestroying ? "true" : "false"}
          className={cn(
            "group relative rounded-2xl border border-emerald-300/20 bg-[#0f1a18]/95 p-4 shadow-[0_20px_40px_rgba(0,0,0,0.45)] backdrop-blur-sm",
            depth > 0 && "ml-6",
            isHighlighted &&
              "border-rose-300/60 shadow-[0_0_30px_rgba(244,63,94,0.35)]",
          )}
          animate={{
            opacity: isDestroying ? 0 : 1,
            scale: isDestroying ? 0.96 : 1,
            filter: isDestroying && !reducedMotion ? "blur(6px)" : "blur(0px)",
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.6,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {depth > 0 && (
            <span className="absolute -left-6 top-6 h-px w-6 bg-emerald-300/30" />
          )}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-emerald-300">
                {rsipDictionary.policyNodeLabel}
              </p>
              <p
                className={cn(
                  displayFont.className,
                  "mt-2 text-lg font-semibold uppercase tracking-[0.2em] text-white",
                )}
              >
                {item.node.content_if || rsipDictionary.policyNodeUntitled}
              </p>
              <p className="mt-1 text-sm font-medium text-emerald-100">
                {rsipDictionary.thenPrefix}{" "}
                {item.node.content_then || rsipDictionary.thenFallback}
              </p>
            </div>
            <div className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[11px] uppercase tracking-[0.3em] text-emerald-100">
              {formatDate(
                item.node.created_at,
                dateLocale,
                rsipDictionary.unknownDate,
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em]">
            <button
              type="button"
              data-testid={`rsip-add-child-${item.node.id}`}
              onClick={() => handleAddChild(item.node.id)}
              className="rounded-full border border-emerald-300/40 bg-emerald-300/5 px-4 py-2 font-medium text-emerald-100 transition hover:-translate-y-0.5 hover:bg-emerald-300/15"
            >
              {rsipDictionary.addChildLabel}
            </button>
            <button
              type="button"
              data-testid={`rsip-delete-${item.node.id}`}
              onClick={() => handleRequestDelete(item.node.id)}
              className="rounded-full border border-rose-300/40 bg-rose-300/5 px-4 py-2 font-medium text-rose-200 transition hover:-translate-y-0.5 hover:bg-rose-300/15"
            >
              {rsipDictionary.dismantleLabel}
            </button>
          </div>
        </m.div>

        {item.children.length > 0 && (
          <div className="relative mt-4 border-l border-emerald-300/20 pl-6">
            <m.ul variants={listVariants} className="space-y-4">
              {item.children.map((child) => renderNode(child, depth + 1))}
            </m.ul>
          </div>
        )}
      </li>
    );
  };

  return (
    <m.main
      className={cn(
        bodyFont.className,
        "relative min-h-screen min-h-[100dvh] overflow-x-hidden bg-[#0a0f0e] text-emerald-50",
      )}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      initial="hidden"
      animate={reveal ? "show" : "hidden"}
    >
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.18),_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_90%,_rgba(251,191,36,0.1),_transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(120deg,_rgba(255,255,255,0.04)_0%,_transparent_30%,_rgba(0,0,0,0.7)_100%)]" />
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(transparent_1px,_rgba(16,185,129,0.08)_1px)] [background-size:28px_28px]" />

      <AnimatePresence>
        {confirmTarget && (
          <m.div
            data-testid="rsip-delete-modal"
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.25 }}
          >
            <m.div
              className="w-full max-w-lg rounded-3xl border border-rose-300/30 bg-[#0b1311] p-6 text-emerald-50 shadow-[0_30px_60px_rgba(0,0,0,0.55)]"
              initial={{ y: reducedMotion ? 0 : 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reducedMotion ? 0 : 20, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.1 : 0.3 }}
            >
              <p className="text-xs uppercase tracking-[0.3em] text-rose-200">
                {rsipDictionary.modalTitle}
              </p>
              <h2
                className={cn(
                  displayFont.className,
                  "mt-3 text-2xl text-rose-100",
                )}
              >
                {rsipDictionary.modalConfirm(
                  getAgeInDays(confirmTarget.created_at),
                )}
              </h2>
              <p className="mt-3 text-sm text-emerald-200/80">
                {confirmCascadeIds
                  ? rsipDictionary.modalCascadeMultiple(confirmCascadeIds.size)
                  : rsipDictionary.modalCascadeSingle}
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  data-testid="rsip-delete-cancel"
                  onClick={handleCancelDelete}
                  className="rounded-full border border-emerald-300/30 px-5 py-2 text-xs uppercase tracking-[0.25em] text-emerald-100 transition hover:bg-emerald-300/10"
                >
                  {rsipDictionary.modalCancel}
                </button>
                <button
                  type="button"
                  data-testid="rsip-delete-confirm"
                  onClick={handleConfirmDelete}
                  className="rounded-full border border-rose-300/60 bg-rose-300/20 px-5 py-2 text-xs uppercase tracking-[0.25em] text-rose-100 transition hover:-translate-y-0.5 hover:bg-rose-300/30"
                >
                  {rsipDictionary.modalConfirmAction}
                </button>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      <m.div
        variants={pageVariants}
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16"
      >
        <m.header variants={sectionVariants} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-emerald-300/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-emerald-200">
              RSIP
            </span>
            <span className="text-xs uppercase tracking-[0.4em] text-emerald-200/80">
              {rsipDictionary.tagline}
            </span>
            <span className="ml-auto text-[11px] uppercase tracking-[0.2em] text-emerald-500">
              {hydrated ? rsipDictionary.syncActive : rsipDictionary.syncing}
            </span>
          </div>
          <h1
            className={cn(
              displayFont.className,
              "text-3xl font-semibold uppercase tracking-[0.28em] text-emerald-100 md:text-5xl",
            )}
          >
            {rsipDictionary.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-emerald-200/80 md:text-base">
            {rsipDictionary.subtitle}
          </p>
          <div className="grid gap-3 rounded-2xl border border-emerald-300/15 bg-[#0c1513]/80 p-4 shadow-2xl shadow-black/40 backdrop-blur md:max-w-md">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                {rsipDictionary.languageLabel}
              </span>
              <span className="text-xs text-emerald-200/70">
                {rsipDictionary.languageHint}
              </span>
            </div>
            <select
              className="w-full rounded-xl border border-emerald-300/30 bg-black/50 px-3 py-2 text-sm text-emerald-100 shadow-sm outline-none transition focus-visible:border-emerald-300/60 focus-visible:ring-2 focus-visible:ring-emerald-300/40"
              data-testid="rsip-locale-select"
              value={locale}
              onChange={(event) => {
                const nextLocale = event.target.value;
                if (locales.includes(nextLocale as typeof locale)) {
                  setLocale(nextLocale as typeof locale);
                }
              }}
            >
              {locales.map((option) => (
                <option key={option} value={option}>
                  {localeLabels[option]}
                </option>
              ))}
            </select>
          </div>
        </m.header>

        <m.section
          variants={containerVariants}
          className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]"
        >
          <m.div
            variants={cardVariants}
            className="rounded-3xl border border-emerald-300/15 bg-[#0c1513]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  className={cn(
                    displayFont.className,
                    "text-lg uppercase tracking-[0.22em] text-emerald-100",
                  )}
                >
                  {rsipDictionary.treeTitle}
                </h2>
                <p className="text-xs text-emerald-300/70">
                  {rsipDictionary.nodesInPlay(nodes.length)}
                </p>
              </div>
              <div className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] uppercase tracking-[0.28em] text-emerald-100">
                {dailyLimitReached
                  ? rsipDictionary.mapStatusLimit
                  : rsipDictionary.mapStatusOpen}
              </div>
            </div>

            <div
              data-testid="rsip-tree"
              data-reduced-motion={reducedMotion ? "true" : "false"}
              className="mt-6 rounded-2xl border border-emerald-300/10 bg-black/40 p-5"
            >
              {tree.length === 0 ? (
                <div className="grid gap-3 text-center text-sm text-emerald-200/70">
                  <p className={displayFont.className}>
                    {rsipDictionary.emptyTitle}
                  </p>
                  <p>{rsipDictionary.emptySubtitle}</p>
                </div>
              ) : (
                <m.ul variants={listVariants} className="space-y-4">
                  {tree.map((node) => renderNode(node))}
                </m.ul>
              )}
            </div>
          </m.div>

          <m.aside variants={containerVariants} className="flex flex-col gap-6">
            <m.div
              variants={cardVariants}
              className="rounded-3xl border border-emerald-300/15 bg-[#0c1513]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur"
            >
              <div className="flex items-center justify-between">
                <h3
                  className={cn(
                    displayFont.className,
                    "text-base uppercase tracking-[0.25em] text-emerald-100",
                  )}
                >
                  {rsipDictionary.newDirectiveTitle}
                </h3>
                <span className="text-[11px] uppercase tracking-[0.3em] text-emerald-400">
                  {parentId
                    ? rsipDictionary.parentLabel.child
                    : rsipDictionary.parentLabel.root}
                </span>
              </div>

              <div className="mt-4 grid gap-4">
                <label className="grid gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                  {rsipDictionary.ifLabel}
                  <input
                    ref={inputRef}
                    data-testid="rsip-input-if"
                    value={contentIf}
                    onChange={(event) => setContentIf(event.target.value)}
                    placeholder={rsipDictionary.ifPlaceholder}
                    className="w-full rounded-xl border border-emerald-300/20 bg-black/50 px-3 py-2 text-sm text-emerald-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                  {rsipDictionary.thenLabel}
                  <input
                    data-testid="rsip-input-then"
                    value={contentThen}
                    onChange={(event) => setContentThen(event.target.value)}
                    placeholder={rsipDictionary.thenPlaceholder}
                    className="w-full rounded-xl border border-emerald-300/20 bg-black/50 px-3 py-2 text-sm text-emerald-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                  />
                </label>
                <label className="grid gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                  {rsipDictionary.parentDirectiveLabel}
                  <select
                    data-testid="rsip-parent-select"
                    value={parentId ?? "root"}
                    onChange={(event) =>
                      setParentId(
                        event.target.value === "root"
                          ? null
                          : event.target.value,
                      )
                    }
                    className="w-full rounded-xl border border-emerald-300/20 bg-black/60 px-3 py-2 text-sm text-emerald-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                  >
                    <option value="root">
                      {rsipDictionary.parentRootOption}
                    </option>
                    {nodes.map((node) => (
                      <option key={node.id} value={node.id}>
                        {node.content_if || rsipDictionary.policyNodeUntitled}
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
                {rsipDictionary.submitLabel}
              </button>

              <div className="mt-4 rounded-2xl border border-emerald-300/10 bg-black/40 p-4 text-xs text-emerald-200/80">
                <p>{rsipDictionary.dailyLimitNote(DAILY_ROOT_LIMIT)}</p>
                {dailyLimitReached && parentId === null && (
                  <p
                    data-testid="rsip-daily-limit"
                    className="mt-2 text-emerald-200"
                  >
                    {rsipDictionary.dailyLimitReachedNote}
                  </p>
                )}
              </div>
            </m.div>

            <FocusStatsPanel
              tone="emerald"
              maxStreak={focusChain.max_streak}
              destroyedTrees={focusStats.destroyed_policy_trees}
            />

            <m.div
              variants={cardVariants}
              className="rounded-3xl border border-emerald-300/15 bg-[#0c1513]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur"
            >
              <h3
                className={cn(
                  displayFont.className,
                  "text-base uppercase tracking-[0.25em] text-emerald-100",
                )}
              >
                {rsipDictionary.situationTitle}
              </h3>
              <div className="mt-4 grid gap-3 text-sm text-emerald-200/80">
                <div className="flex items-center justify-between">
                  <span>{rsipDictionary.situationRootToday}</span>
                  <span className="text-emerald-100">{createdTodayRoots}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{rsipDictionary.situationTotal}</span>
                  <span className="text-emerald-100">{nodes.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{rsipDictionary.situationActiveParent}</span>
                  <span className="text-emerald-100">
                    {parentId
                      ? rsipDictionary.activeParent.child
                      : rsipDictionary.activeParent.root}
                  </span>
                </div>
              </div>
              {statusNote && (
                <div className="mt-4 rounded-2xl border border-emerald-300/10 bg-black/40 px-4 py-3 text-xs uppercase tracking-[0.2em] text-emerald-200/80">
                  {statusMessage}
                </div>
              )}
            </m.div>
          </m.aside>
        </m.section>
      </m.div>
    </m.main>
  );
}
