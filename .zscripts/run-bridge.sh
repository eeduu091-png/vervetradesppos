#!/bin/bash
# Persistent launcher for the MT5 bridge service
cd /home/z/my-project/mini-services/mt5-bridge

# Dev sandbox: the HTTPS proxy uses a self-signed cert that Node.js rejects.
# In production (Render/Railway/Fly.io), REMOVE this line — real MetaApi.cloud
# certificates are valid and should be verified.
export NODE_TLS_REJECT_UNAUTHORIZED=0

# Use plain `bun index.ts` (no --hot) for stability in the sandbox
exec bun index.ts
