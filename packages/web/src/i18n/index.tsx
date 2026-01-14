/**
 * @file index.tsx
 * @input React context/hooks, localStorage for locale persistence, EN/zh dictionaries for settings/main/rsip/ctdp
 * @output I18n provider, hook, locale metadata, and dictionaries
 * @pos Utility / Web I18n
 * @invariant Locale values always match supported dictionaries
 */
"use client";

import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const LOCALE_STORAGE_KEY = "focus-protocol:locale";

const DICTIONARIES = {
  en: {
    settings: {
      title: "Settings",
      subtitle: "Language and backup controls",
      languageLabel: "Language",
      languageHint: "Switch interface language",
      backupTitle: "Backup",
      backupHint: "Export or import Focus data",
      exportLabel: "Export backup",
      importLabel: "Import backup",
      exportReady: "Backup ready",
      importReady: "Backup restored",
      importError: "Invalid backup data",
      statusIdle: "No backup action yet",
      exportOutputLabel: "Backup JSON",
      importInputLabel: "Restore JSON",
      exportPlaceholder: "Exported backup JSON will appear here",
      importPlaceholder: "Paste backup JSON",
    },
    main: {
      brand: "Focus Protocol",
      brandTagline: "Discipline engine for deep work",
      nav: {
        rsip: "RSIP Map",
        ctdp: "CTDP Terminal",
        settings: "Settings",
      },
      languageLabel: "Language",
      languageHint: "Persisted across modules",
      heroEyebrow: "Protocol entry",
      heroTitle: "Focus Protocol",
      heroSubtitle:
        "A private system that weaponizes loss aversion to enforce focus.",
      heroDescription:
        "Enter CTDP for tactical sessions or map long-term discipline inside RSIP.",
      heroPrimaryAction: "Enter CTDP",
      heroSecondaryAction: "Open RSIP",
      missionTitle: "Protocol stance",
      missionNote: "No rankings. No feeds. Only your rules.",
      missionPoints: {
        oath: "Failure must hurt to matter.",
        ritual: "Ritual before focus, always.",
        cascade: "Break a root, lose the tree.",
      },
      modulesTitle: "Protocol modules",
      modulesSubtitle: "Choose a layer to enforce right now.",
      modules: {
        ctdp: {
          title: "CTDP Tactical Terminal",
          description:
            "Ritual + buffer + court flow that locks a single focus session.",
          action: "Launch CTDP",
        },
        rsip: {
          title: "RSIP Strategic Map",
          description:
            "Habit policy tree with cascade deletion and daily root limits.",
          action: "Open RSIP",
        },
        settings: {
          title: "Settings & Backup",
          description:
            "Manage language, export local state, and restore protocol data.",
          action: "Open Settings",
        },
      },
      footerNote: "Local-first. Offline by default. Your data stays here.",
    },
    rsip: {
      languageLabel: "Language",
      languageHint: "Switch interface language",
      syncActive: "Local sync active",
      syncing: "Syncing local memory",
      tagline: "Strategic Policy Map",
      title: "Recursive Strategic Intent Program",
      subtitle:
        "Anchor habits as a living doctrine. Each node is a sworn directive; break a parent, and the entire lineage collapses.",
      treeTitle: "Doctrine Tree",
      nodesInPlay: (count: number) => `Nodes in play: ${count}`,
      mapStatusLimit: "Daily root limit",
      mapStatusOpen: "Map open",
      emptyTitle: "No directives yet.",
      emptySubtitle: "Draft your first policy on the right to establish the root.",
      newDirectiveTitle: "New Directive",
      parentLabel: {
        child: "Child",
        root: "Root",
      },
      ifLabel: "If condition",
      ifPlaceholder: "If I finish dinner...",
      thenLabel: "Then action",
      thenPlaceholder: "Then I clean the desk.",
      parentDirectiveLabel: "Parent directive",
      parentRootOption: "Root directive",
      submitLabel: "Anchor directive",
      dailyLimitNote: (limit: number) =>
        `Daily root limit: ${limit}. Root creation locks after first directive. Child directives remain available.`,
      dailyLimitReachedNote:
        "Daily root limit reached. Switch to a parent to add children.",
      policyNodeLabel: "Policy Node",
      policyNodeUntitled: "Untitled directive",
      thenPrefix: "Then:",
      thenFallback: "Define the response",
      addChildLabel: "Add child",
      dismantleLabel: "Dismantle",
      modalTitle: "Destruction protocol",
      modalConfirm: (days: number) =>
        `Confirm dismantling ${days} days of effort?`,
      modalCascadeSingle: "This cascade will erase the selected directive.",
      modalCascadeMultiple: (count: number) =>
        `This cascade will erase ${count} directives.`,
      modalCancel: "Stand down",
      modalConfirmAction: "Confirm",
      situationTitle: "Situation Report",
      situationRootToday: "Root directives today",
      situationTotal: "Total directives",
      situationActiveParent: "Active parent",
      activeParent: {
        child: "Child",
        root: "Root",
      },
      statusNotes: {
        missingFields: "Both IF and THEN fields are required.",
        dailyLimit: "Daily root limit reached. Add a child instead.",
        anchored: "Directive anchored to the map.",
        childQueued: "Child directive queued.",
        erased: (count: number) => `Directive erased (${count} nodes).`,
      },
      unknownDate: "Unknown",
    },
    ctdp: {
      languageLabel: "Language",
      languageHint: "Switch interface language",
      syncActive: "Local sync active",
      syncing: "Syncing local memory",
      tagline: "Tactical Focus Terminal",
      title: "Focus Chain Discipline Protocol",
      subtitle:
        "This terminal stages ritual, buffer, focus, and court in a single pipeline. Lock the seat, protect the buffer, execute the focus, and record the verdict.",
      phaseDeckTitle: "Phase Deck",
      currentStatusLabel: "Current status:",
      phases: {
        RITUAL: { label: "Ritual", detail: "Seat + signal" },
        BUFFER: { label: "Buffer", detail: "Window staged" },
        FOCUS: { label: "Focus", detail: "Plan locked" },
        COURT: { label: "Court", detail: "Verdict" },
      },
      ritual: {
        seatLabel: "Sacred seat",
        seatPlaceholder: "Example: north desk, lamp lit",
        seatChecked: "Seat claimed",
        signalLabel: "Signal",
        signalPlaceholder: "Example: headphones on, timer armed",
        signalChecked: "Signal confirmed",
        confirmButton: "Confirm ritual",
      },
      buffer: {
        title: "Buffer window",
        hint: (minutes: number) => `Protect the next ${minutes} minutes.`,
        phaseDetail: (minutes: number) => `${minutes} minute shield`,
        windowLabel: "Buffer minutes",
        windowHint: "Persisted across sessions",
        startBuffer: "Start buffer",
        startFocus: "Start focus",
        note: "Buffer ends when focus begins.",
      },
      focus: {
        title: "Focus live",
        plannedMinutes: (minutes: number) => `Planned minutes: ${minutes}`,
        phaseDetail: (minutes: number) => `${minutes} minute plan`,
        plannedLabel: "Planned minutes",
        plannedHint: "Logged at focus start",
        startedAt: (time: string) => `Started: ${time}`,
        inMotion: "In motion",
        countdownLabel: "Focus countdown",
        countdownHint: "Time remaining",
        countdownComplete: "Focus window complete. Open court to log the verdict.",
        openCourt: "Open court",
      },
      court: {
        successLabel: "Success",
        successPlaceholder: "Reward notes, proof, highlights",
        successButton: "Declare success",
        failureLabel: "Failure",
        failurePlaceholder: "Break reason for the record",
        failureButton: "Declare failure",
        amendmentLabel: "Amendment",
        amendmentPlaceholder: "Exception or constitutional amendment",
        amendmentButton: "File amendment",
        note: "Failure resets streak to zero and adds a shame entry.",
      },
      chainStatusTitle: "Chain status",
      currentStreakLabel: "Current streak",
      maxStreakLabel: "Max streak",
      shamePillarTitle: "Shame pillar",
      shamePillarHint: "Failures and amendments recorded for discipline.",
      shamePillarEmpty: "No entries.",
      amendmentsLabel: "Amendments",
      shameEntriesLabel: "Shame entries",
      bufferTimeoutReason: "Buffer timeout",
      focusBreachReason: "Focus breach",
      notifications: {
        focusCompleteTitle: "Focus complete",
        focusCompleteBody: "Session logged. Move to court.",
        focusTimerCompleteTitle: "Focus window complete",
        focusTimerCompleteBody: "Open court to log the verdict.",
        bufferTimeoutTitle: "Buffer expired",
        bufferTimeoutBody: "Window elapsed. Session reset.",
      },
    },
  },
  zh: {
    settings: {
      title: "\u8bbe\u7f6e",
      subtitle: "\u8bed\u8a00\u4e0e\u5907\u4efd\u63a7\u5236",
      languageLabel: "\u8bed\u8a00",
      languageHint: "\u5207\u6362\u754c\u9762\u8bed\u8a00",
      backupTitle: "\u5907\u4efd",
      backupHint: "\u5bfc\u51fa\u6216\u5bfc\u5165\u4e13\u6ce8\u6570\u636e",
      exportLabel: "\u5bfc\u51fa\u5907\u4efd",
      importLabel: "\u5bfc\u5165\u5907\u4efd",
      exportReady: "\u5907\u4efd\u5df2\u751f\u6210",
      importReady: "\u5907\u4efd\u5df2\u6062\u590d",
      importError: "\u5907\u4efd\u6570\u636e\u65e0\u6548",
      statusIdle: "\u5c1a\u672a\u8fdb\u884c\u5907\u4efd\u64cd\u4f5c",
      exportOutputLabel: "\u5907\u4efd JSON",
      importInputLabel: "\u5bfc\u5165 JSON",
      exportPlaceholder:
        "\u5bfc\u51fa\u7684\u5907\u4efd JSON \u5c06\u663e\u793a\u5728\u8fd9\u91cc",
      importPlaceholder: "\u7c98\u8d34\u5907\u4efd JSON",
    },
    main: {
      brand: "\u4e13\u6ce8\u534f\u8bae",
      brandTagline: "\u4e13\u6ce8\u7eaa\u5f8b\u5f15\u64ce",
      nav: {
        rsip: "RSIP \u5730\u56fe",
        ctdp: "CTDP \u7ec8\u7aef",
        settings: "\u8bbe\u7f6e",
      },
      languageLabel: "\u8bed\u8a00",
      languageHint: "\u5728\u6240\u6709\u6a21\u5757\u4e2d\u4fdd\u6301",
      heroEyebrow: "\u534f\u8bae\u5165\u53e3",
      heroTitle: "\u4e13\u6ce8\u534f\u8bae",
      heroSubtitle:
        "\u4e00\u4e2a\u79c1\u4eba\u7cfb\u7edf\uff0c\u7528\u635f\u5931\u6076\u53cd\u8f6c\u5316\u4e3a\u4e13\u6ce8\u52a8\u529b\u3002",
      heroDescription:
        "\u9009\u62e9 CTDP \u8fdb\u884c\u6218\u672f\u4e13\u6ce8\uff0c\u6216\u5728 RSIP \u4e2d\u7f16\u5236\u957f\u671f\u7eaa\u5f8b\u3002",
      heroPrimaryAction: "\u8fdb\u5165 CTDP",
      heroSecondaryAction: "\u6253\u5f00 RSIP",
      missionTitle: "\u534f\u8bae\u7acb\u573a",
      missionNote: "\u6ca1\u6709\u6392\u884c\u699c\uff0c\u6ca1\u6709\u52a8\u6001\uff0c\u53ea\u6709\u4f60\u7684\u89c4\u5219\u3002",
      missionPoints: {
        oath: "\u5931\u8d25\u5fc5\u987b\u6709\u75db\u611f\u3002",
        ritual: "\u4eea\u5f0f\u5728\u524d\uff0c\u4e13\u6ce8\u5728\u540e\u3002",
        cascade: "\u8d25\u4e00\u6839\uff0c\u6bc1\u5168\u6811\u3002",
      },
      modulesTitle: "\u534f\u8bae\u6a21\u5757",
      modulesSubtitle:
        "\u9009\u4e00\u4e2a\u7ea7\u522b\uff0c\u7acb\u5373\u6267\u884c\u7eaa\u5f8b\u3002",
      modules: {
        ctdp: {
          title: "CTDP \u6218\u672f\u7ec8\u7aef",
          description:
            "\u4eea\u5f0f + \u7f13\u51b2 + \u6cd5\u5ead\uff0c\u9501\u5b9a\u5355\u6b21\u4e13\u6ce8\u3002",
          action: "\u542f\u52a8 CTDP",
        },
        rsip: {
          title: "RSIP \u6218\u7565\u5730\u56fe",
          description:
            "\u56fd\u7b56\u6811\u4e0e\u7ea7\u8054\u6bc1\u706d\uff0c\u6bcf\u65e5\u9650\u5236\u6839\u8282\u70b9\u3002",
          action: "\u6253\u5f00 RSIP",
        },
        settings: {
          title: "\u8bbe\u7f6e\u4e0e\u5907\u4efd",
          description:
            "\u7ba1\u7406\u8bed\u8a00\uff0c\u5bfc\u51fa\u672c\u5730\u72b6\u6001\uff0c\u6062\u590d\u534f\u8bae\u6570\u636e\u3002",
          action: "\u6253\u5f00\u8bbe\u7f6e",
        },
      },
      footerNote: "\u672c\u5730\u4f18\u5148\uff0c\u79bb\u7ebf\u9ed8\u8ba4\u3002\u6570\u636e\u7559\u5728\u4f60\u7684\u8bbe\u5907\u4e0a\u3002",
    },
    rsip: {
      languageLabel: "\u8bed\u8a00",
      languageHint: "\u5207\u6362\u754c\u9762\u8bed\u8a00",
      syncActive: "\u672c\u5730\u540c\u6b65\u5df2\u5f00\u542f",
      syncing: "\u6b63\u5728\u540c\u6b65\u672c\u5730\u8bb0\u5fc6",
      tagline: "\u6218\u7565\u653f\u7b56\u56fe\u8c31",
      title: "\u9012\u5f52\u6218\u7565\u610f\u56fe\u8ba1\u5212",
      subtitle:
        "\u5c06\u4e60\u60ef\u951a\u5b9a\u4e3a\u6d3b\u7684\u6559\u4e49\u3002\u6bcf\u4e2a\u8282\u70b9\u90fd\u662f\u5ba3\u8a93\u7684\u6307\u4ee4\uff1b\u6253\u7834\u7236\u7ea7\uff0c\u5168\u90e8\u8c31\u7cfb\u90fd\u4f1a\u5d29\u89e3\u3002",
      treeTitle: "\u6559\u4e49\u6811",
      nodesInPlay: (count: number) => `\u8282\u70b9\u6570\u91cf\uff1a${count}`,
      mapStatusLimit: "\u6bcf\u65e5\u6839\u8282\u70b9\u4e0a\u9650",
      mapStatusOpen: "\u5730\u56fe\u53ef\u7528",
      emptyTitle: "\u6682\u65e0\u6307\u4ee4\u3002",
      emptySubtitle:
        "\u5728\u53f3\u4fa7\u8d77\u8349\u9996\u6761\u653f\u7b56\u4ee5\u5efa\u7acb\u6839\u8282\u70b9\u3002",
      newDirectiveTitle: "\u65b0\u6307\u4ee4",
      parentLabel: {
        child: "\u5b50",
        root: "\u6839",
      },
      ifLabel: "\u5982\u679c\u6761\u4ef6",
      ifPlaceholder:
        "\u5982\u679c\u6211\u5403\u5b8c\u665a\u996d...",
      thenLabel: "\u90a3\u4e48\u884c\u52a8",
      thenPlaceholder:
        "\u90a3\u4e48\u6211\u6e05\u7406\u684c\u9762\u3002",
      parentDirectiveLabel: "\u7236\u7ea7\u6307\u4ee4",
      parentRootOption: "\u6839\u6307\u4ee4",
      submitLabel: "\u951a\u5b9a\u6307\u4ee4",
      dailyLimitNote: (limit: number) =>
        `\u6bcf\u65e5\u6839\u8282\u70b9\u4e0a\u9650\uff1a${limit}\u3002\u521b\u5efa\u9996\u6761\u6839\u6307\u4ee4\u540e\u5c06\u9501\u5b9a\u6839\u8282\u70b9\uff1b\u4ecd\u53ef\u6dfb\u52a0\u5b50\u6307\u4ee4\u3002`,
      dailyLimitReachedNote:
        "\u5df2\u8fbe\u6bcf\u65e5\u6839\u8282\u70b9\u4e0a\u9650\u3002\u8bf7\u5207\u6362\u7236\u6307\u4ee4\u4ee5\u6dfb\u52a0\u5b50\u8282\u70b9\u3002",
      policyNodeLabel: "\u653f\u7b56\u8282\u70b9",
      policyNodeUntitled: "\u672a\u547d\u540d\u6307\u4ee4",
      thenPrefix: "\u5219\uff1a",
      thenFallback: "\u5b9a\u4e49\u54cd\u5e94",
      addChildLabel: "\u6dfb\u52a0\u5b50\u8282\u70b9",
      dismantleLabel: "\u62c6\u89e3",
      modalTitle: "\u6467\u6bc1\u534f\u8bae",
      modalConfirm: (days: number) =>
        `\u786e\u5b9a\u8981\u6467\u6bc1 ${days} \u5929\u7684\u52aa\u529b\u5417\uff1f`,
      modalCascadeSingle:
        "\u6b64\u6b21\u8fde\u9501\u5c06\u6e05\u9664\u9009\u5b9a\u7684\u6307\u4ee4\u3002",
      modalCascadeMultiple: (count: number) =>
        `\u6b64\u6b21\u8fde\u9501\u5c06\u6e05\u9664 ${count} \u6761\u6307\u4ee4\u3002`,
      modalCancel: "\u64a4\u9500",
      modalConfirmAction: "\u786e\u8ba4",
      situationTitle: "\u6001\u52bf\u62a5\u544a",
      situationRootToday: "\u4eca\u65e5\u6839\u6307\u4ee4",
      situationTotal: "\u6307\u4ee4\u603b\u6570",
      situationActiveParent: "\u5f53\u524d\u7236\u7ea7",
      activeParent: {
        child: "\u5b50",
        root: "\u6839",
      },
      statusNotes: {
        missingFields:
          "IF \u4e0e THEN \u5b57\u6bb5\u5747\u4e3a\u5fc5\u586b\u3002",
        dailyLimit:
          "\u5df2\u8fbe\u6bcf\u65e5\u6839\u8282\u70b9\u4e0a\u9650\u3002\u8bf7\u6539\u4e3a\u6dfb\u52a0\u5b50\u8282\u70b9\u3002",
        anchored: "\u6307\u4ee4\u5df2\u951a\u5b9a\u5728\u5730\u56fe\u4e2d\u3002",
        childQueued: "\u5df2\u51c6\u5907\u6dfb\u52a0\u5b50\u6307\u4ee4\u3002",
        erased: (count: number) =>
          `\u6307\u4ee4\u5df2\u6e05\u9664\uff08${count} \u4e2a\u8282\u70b9\uff09\u3002`,
      },
      unknownDate: "\u672a\u77e5",
    },
    ctdp: {
      languageLabel: "\u8bed\u8a00",
      languageHint: "\u5207\u6362\u754c\u9762\u8bed\u8a00",
      syncActive: "\u672c\u5730\u540c\u6b65\u5df2\u5f00\u542f",
      syncing: "\u6b63\u5728\u540c\u6b65\u672c\u5730\u8bb0\u5fc6",
      tagline: "\u6218\u672f\u4e13\u6ce8\u7ec8\u7aef",
      title: "\u4e13\u6ce8\u94fe\u7eaa\u5f8b\u534f\u8bae",
      subtitle:
        "\u8be5\u7ec8\u7aef\u5c06\u4eea\u5f0f\u3001\u7f13\u51b2\u3001\u4e13\u6ce8\u4e0e\u88c1\u51b3\u4e32\u8054\u4e3a\u4e00\u6761\u6d41\u7a0b\u3002\u9501\u5b9a\u5ea7\u4f4d\uff0c\u4fdd\u62a4\u7f13\u51b2\uff0c\u6267\u884c\u4e13\u6ce8\uff0c\u5e76\u8bb0\u5f55\u88c1\u51b3\u3002",
      phaseDeckTitle: "\u9636\u6bb5\u9762\u677f",
      currentStatusLabel: "\u5f53\u524d\u72b6\u6001\uff1a",
      phases: {
        RITUAL: {
          label: "\u4eea\u5f0f",
          detail: "\u5c31\u4f4d + \u4fe1\u53f7",
        },
        BUFFER: {
          label: "\u7f13\u51b2",
          detail: "\u7a97\u53e3\u5f85\u547d",
        },
        FOCUS: {
          label: "\u4e13\u6ce8",
          detail: "\u8ba1\u5212\u9501\u5b9a",
        },
        COURT: {
          label: "\u88c1\u51b3",
          detail: "\u5224\u5b9a",
        },
      },
      ritual: {
        seatLabel: "\u4e13\u6ce8\u5ea7\u4f4d",
        seatPlaceholder:
          "\u793a\u4f8b\uff1a\u5317\u4fa7\u684c\u9762\uff0c\u706f\u5df2\u70b9\u4eae",
        seatChecked: "\u5ea7\u4f4d\u5df2\u5c31\u7eea",
        signalLabel: "\u4fe1\u53f7",
        signalPlaceholder:
          "\u793a\u4f8b\uff1a\u8033\u673a\u5df2\u6234\uff0c\u8ba1\u65f6\u5668\u5c31\u4f4d",
        signalChecked: "\u4fe1\u53f7\u5df2\u786e\u8ba4",
        confirmButton: "\u786e\u8ba4\u4eea\u5f0f",
      },
      buffer: {
        title: "\u7f13\u51b2\u7a97\u53e3",
        hint: (minutes: number) =>
          `\u4fdd\u62a4\u63a5\u4e0b\u6765\u7684 ${minutes} \u5206\u949f\u3002`,
        phaseDetail: (minutes: number) =>
          `${minutes} \u5206\u949f\u62a4\u76fe`,
        windowLabel: "\u7f13\u51b2\u5206\u949f",
        windowHint: "\u914d\u7f6e\u4fdd\u5b58\u8de8\u4f1a\u8bdd",
        startBuffer: "\u542f\u52a8\u7f13\u51b2",
        startFocus: "\u5f00\u59cb\u4e13\u6ce8",
        note: "\u4e13\u6ce8\u5f00\u59cb\u5373\u7ed3\u675f\u7f13\u51b2\u3002",
      },
      focus: {
        title: "\u4e13\u6ce8\u8fdb\u884c\u4e2d",
        plannedMinutes: (minutes: number) =>
          `\u8ba1\u5212\u65f6\u957f\uff1a${minutes} \u5206\u949f`,
        phaseDetail: (minutes: number) =>
          `${minutes} \u5206\u949f\u8ba1\u5212`,
        plannedLabel: "\u8ba1\u5212\u5206\u949f",
        plannedHint: "\u5f00\u59cb\u4e13\u6ce8\u65f6\u8bb0\u5f55",
        startedAt: (time: string) =>
          `\u5f00\u59cb\u4e8e\uff1a${time}`,
        inMotion: "\u6b63\u5728\u6267\u884c",
        countdownLabel: "\u4e13\u6ce8\u5012\u8ba1\u65f6",
        countdownHint: "\u5269\u4f59\u65f6\u95f4",
        countdownComplete:
          "\u4e13\u6ce8\u65f6\u95f4\u7ed3\u675f\uff0c\u8bf7\u8fdb\u5165\u88c1\u51b3\u8bb0\u5f55\u3002",
        openCourt: "\u5f00\u542f\u88c1\u51b3",
      },
      court: {
        successLabel: "\u6210\u529f",
        successPlaceholder:
          "\u5956\u52b1\u8bb0\u5f55\u3001\u8bc1\u636e\u3001\u4eae\u70b9",
        successButton: "\u5ba3\u544a\u6210\u529f",
        failureLabel: "\u5931\u8d25",
        failurePlaceholder: "\u8bb0\u5f55\u8fdd\u7ea6\u539f\u56e0",
        failureButton: "\u5ba3\u544a\u5931\u8d25",
        amendmentLabel: "\u4fee\u8ba2",
        amendmentPlaceholder:
          "\u4f8b\u5916\u6216\u5baa\u6cd5\u4fee\u8ba2",
        amendmentButton: "\u63d0\u4ea4\u4fee\u8ba2",
        note:
          "\u5931\u8d25\u5c06\u628a\u8fde\u51fb\u5f52\u96f6\u5e76\u8bb0\u5f55\u7f9e\u803b\u6761\u76ee\u3002",
      },
      chainStatusTitle: "\u94fe\u8def\u72b6\u6001",
      currentStreakLabel: "\u5f53\u524d\u8fde\u51fb",
      maxStreakLabel: "\u6700\u9ad8\u8fde\u51fb",
      shamePillarTitle: "\u7f9e\u803b\u4e4b\u67f1",
      shamePillarHint:
        "\u8bb0\u5f55\u5931\u8d25\u4e0e\u4fee\u8ba2\u4ee5\u7ef4\u6301\u7eaa\u5f8b\u3002",
      shamePillarEmpty: "\u6682\u65e0\u8bb0\u5f55\u3002",
      amendmentsLabel: "\u4fee\u8ba2",
      shameEntriesLabel: "\u7f9e\u803b\u8bb0\u5f55",
      bufferTimeoutReason: "\u7f13\u51b2\u8d85\u65f6",
      focusBreachReason: "\u4e13\u6ce8\u8fdd\u7ea6",
      notifications: {
        focusCompleteTitle: "\u4e13\u6ce8\u5b8c\u6210",
        focusCompleteBody:
          "\u4efb\u52a1\u5df2\u8bb0\u5f55\uff0c\u8fdb\u5165\u88c1\u51b3\u3002",
        focusTimerCompleteTitle: "\u4e13\u6ce8\u65f6\u95f4\u7ed3\u675f",
        focusTimerCompleteBody:
          "\u8bf7\u8fdb\u5165\u88c1\u51b3\u8bb0\u5f55\u4e13\u6ce8\u7ed3\u679c\u3002",
        bufferTimeoutTitle: "\u7f13\u51b2\u7a97\u53e3\u7ed3\u675f",
        bufferTimeoutBody:
          "\u7f13\u51b2\u65f6\u957f\u5df2\u7528\u5c3d\uff0c\u672c\u6b21\u91cd\u7f6e\u3002",
      },
    },
  },
} as const;

type Dictionary = (typeof DICTIONARIES)[keyof typeof DICTIONARIES];
type Locale = keyof typeof DICTIONARIES;

const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  zh: "\u4e2d\u6587",
};

const DEFAULT_LOCALE: Locale = "en";
const LOCALES = Object.keys(DICTIONARIES) as Locale[];

const isLocale = (value: string): value is Locale => {
  return LOCALES.includes(value as Locale);
};

const readStoredLocale = (): Locale | null => {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return raw && isLocale(raw) ? raw : null;
  } catch {
    return null;
  }
};

const writeStoredLocale = (locale: Locale): void => {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage failures.
  }
};

type I18nContextValue = {
  locale: Locale;
  dictionary: Dictionary;
  locales: Locale[];
  localeLabels: Record<Locale, string>;
  setLocale: (locale: Locale) => void;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const I18nProvider = ({
  children,
  initialLocale,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) => {
  const [locale, setLocaleState] = useState<Locale>(
    initialLocale ?? DEFAULT_LOCALE,
  );

  useEffect(() => {
    if (initialLocale) {
      return;
    }
    const stored = readStoredLocale();
    if (stored && stored !== locale) {
      setLocaleState(stored);
    }
  }, [initialLocale, locale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    writeStoredLocale(nextLocale);
  }, []);

  const dictionary = useMemo(() => DICTIONARIES[locale], [locale]);
  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dictionary,
      locales: LOCALES,
      localeLabels: LOCALE_LABELS,
      setLocale,
    }),
    [dictionary, locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

const useI18n = (): I18nContextValue => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("i18n_context_missing");
  }
  return context;
};

export {
  DEFAULT_LOCALE,
  DICTIONARIES,
  I18nProvider,
  LOCALES,
  LOCALE_LABELS,
  useI18n,
};
export type { Dictionary, Locale };
