import {
  findChange,
  findRepositoryRoot,
  listEnvFiles,
  listRemotes,
  listRepositoryRoot,
  readCommitChangedLines,
  readCommitDiff,
  readCommitMessage,
  readDisk,
  readMachine,
  readPendingCommits,
  runCommand,
} from "changelint";

const change = findChange();

export default {
  state: {
    rootEntries: listRepositoryRoot(),
    remotes: listRemotes(),
    envFiles: listEnvFiles(),

    lintCommand: "bun run lint",
    typecheckCommand: "bun run typecheck",
    testCommand: "bun run test",
    buildCommand: "bun run build",

    // ESLint plus the type-aware Oxlint pass, and the Vite/Nitro production build, both
    // peak above 1 GB on this project, so the default 1024 MB limit kills them.
    lintResult: await runCommand("bun run lint", {
      kind: "lint",
      memoryLimit: { megabytes: 2048, reason: "eslint and type-aware oxlint peak above 1 GB" },
    }),
    typecheckResult: await runCommand("bun run typecheck", { kind: "typecheck" }),
    testResult: await runCommand("bun run test", { kind: "test" }),
    buildResult: await runCommand("bun run build", {
      kind: "build",
      memoryLimit: { megabytes: 2048, reason: "the Vite/Nitro build peaks above 1 GB" },
    }),

    changeSource: change.source,
    commitMessage: readCommitMessage(change),
    commitDiff: readCommitDiff(change),
    commitChangedLines: readCommitChangedLines(change),
    pendingCommits: readPendingCommits(),

    machine: readMachine(),
    disk: readDisk(findRepositoryRoot()),
  },
};
