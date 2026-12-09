# New Chat Defaults Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline execution and a final independent review.

**Goal:** Enable the three requested tools and first available machine for every fresh chat, retaining per-chat opt-out.

**Architecture:** Use the existing Chat.svelte initialization and defaults reconciliation. Extract feature defaults and first-machine selection into a small tested helper. Remove the UI's machine/Python mutual exclusion.

**Tech Stack:** Svelte, TypeScript, Vitest, Node 22, Docker.

**Spec:** docs/superpowers/specs/2026-12-09-new-chat-defaults-design.md

## Global Constraints

- Respect global availability, permissions, model capabilities, and explicit folder/model machine configurations.
- Preserve existing chat selections and allow manual opt-out until the next fresh chat.
- Retain fork customizations and deploy in place without a production backup or retained rollback container.

## Review Focus

- Model switches must not re-enable a feature the user disabled.
- Restored drafts must not suppress the defaults of a newly started chat.
- Machine results may arrive after the new-chat component mounts.
- Temporary chats must skip saved-chat-only machines and match picker ordering.
- Python and machine controls must both remain enabled and independently editable.

## Task 1: Initialize editable new-chat defaults

- [ ] Write helper tests covering fresh versus saved feature defaults, permissions/capabilities, machine ordering, empty lists and temporary scope.
- [ ] Run tests and observe the expected failures before implementation.
- [ ] Integrate the helper in Chat.svelte's fresh-chat paths and retain existing model reconciliation for manual opt-outs.
- [ ] Remove machine/Python mutual exclusion in Chat.svelte and MessageInput.svelte.
- [ ] Run the frontend suite and production build; review the final diff.
- [ ] Push to fork/main and deploy the frontend artifact into the existing Horizon deployment.
- [ ] Verify public build identity, health, fresh-chat controls, manual opt-out, reset on another fresh chat, and request tool flags.
