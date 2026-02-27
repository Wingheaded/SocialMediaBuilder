# Environment & Deployment Workflow (Mandatory)

This project uses **three separate Firebase projects** to enforce strict environment isolation and prevent accidental data loss or security breaches.

This workflow is **non-negotiable** and applies to all human contributors and all automated coding agents (including MCP-enabled agents).

---

## Environments Overview

The system is deployed across three Firebase projects:

### DEV (Development)
- **Firebase project:** `social-tracker-dev`
- **Purpose:** Active development, experimentation, and testing
- **Data:** Demo / test data only
- **Who can write:** Coding agents and developers
- **Risk tolerance:** High (safe to break)

### STAGING
- **Firebase project:** `social-tracker-staging`
- **Purpose:** Pre-production validation
- **Data:** Controlled test data (production-like, but not real)
- **Who can write:** Humans only, after review
- **Risk tolerance:** Medium

### PROD (Production)
- **Firebase project:** `social-tracker-prod`
- **Purpose:** Live system for real clients
- **Data:** Real client data
- **Who can write:** Humans only, explicitly
- **Risk tolerance:** Zero

---

## Environment Lock Rule (Critical)

At any given time, **an agent or developer may target only ONE environment**.

When working on this project, the active environment **must be explicitly declared**.

Example:
