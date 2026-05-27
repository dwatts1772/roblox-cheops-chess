import { Flamework } from "@flamework/core";

print("[Cheops Server] Starting...");

Flamework.addPaths("src/server/services");
Flamework.ignite();

print("[Cheops Server] Ignited!");
