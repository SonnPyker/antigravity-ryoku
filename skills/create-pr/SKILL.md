---
name: create-pr
description: >-
  Create or update a GitHub pull request for the current branch and session changes.
  Triggered by `/create-pr`, `/create-pr --draft`, or the Create PR button in the Ryoku Studio side panel.
---

# Create Pull Request (`create-pr`)

Create a pull request for the changes in the current workspace/session, modeled on Claude's `<create-pr-command>` workflow.

## Draft vs Ready Mode

- **Default (`/create-pr`)**: Create a PR **ready for review** — do **not** pass `--draft`. An explicit `/create-pr` request overrides any saved memory, standing instruction, or earlier plan to open a draft PR.
- **Draft (`/create-pr --draft` or explicit draft request)**: Pass `--draft` to `gh pr create`.

## Steps

1. **Inspect repository state**:
   - Check `git status`, current branch (`git branch --show-current`), and unpushed commits (`git log --oneline -n 10`).
   - If you are directly on the repository's default branch (e.g., `main` or `master`) and have local changes to put in a PR, create and switch to a concise, descriptive feature branch first before committing/pushing.
2. **Commit uncommitted changes (if any)**:
   - Check for staged, unstaged, or untracked changes.
   - If any relevant changes exist, stage and commit them with a clear commit message that describes **what** changed and **why**.
   - Do **not** add AI attribution or `Co-Authored-By` trailers unless the repository or user explicitly requests them.
3. **Push branch to remote**:
   - Push the current branch to `origin` (`git push -u origin HEAD`).
4. **Check for an existing PR**:
   - Run `gh pr view --json number,title,url,state,isDraft` for the current branch.
   - If an open PR already exists for this branch: do **not** create a duplicate. Leave its draft/ready state as it is, confirm new commits are pushed, and report the existing PR URL.
5. **Open the PR with `gh pr create`**:
   - Determine the base branch: if the user named a target base branch and it exists on origin (`git ls-remote --heads origin <base>`), pass `--base <base>`; otherwise omit `--base` and let `gh` infer the repository default.
   - Check if the repository has a pull request template (e.g. `.github/pull_request_template.md`) and follow it if present.
   - Write a concise title summarizing the change and a clear body covering:
     - **What changed**
     - **Why**
     - **Reviewer notes / verification**
   - Pass `--draft` **only** when draft mode was requested; otherwise omit `--draft`.
6. **Report the PR URL**:
   - Output the PR URL clearly when finished so the user can open it directly.
