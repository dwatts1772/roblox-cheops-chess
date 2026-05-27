import { Flamework } from "@flamework/core";

print("[Cheops Client] Starting...");

Flamework.addPaths("src/client/controllers");
Flamework.ignite();

print("[Cheops Client] Ignited!");
