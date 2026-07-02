#!/bin/bash
# Persistent launcher for the MT5 bridge service
cd /home/z/my-project/mini-services/mt5-bridge
exec bun --hot index.ts
