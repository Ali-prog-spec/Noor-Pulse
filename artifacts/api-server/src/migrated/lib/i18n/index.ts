// @ts-nocheck
import A from "./ur-a";
import B from "./ur-b";
import C from "./ur-c";
import D from "./ur-d";
import CORE from "./ur-core";

// English text → Urdu. Later files win on duplicate keys.
export const UR: Record<string, string> = { ...CORE, ...A, ...B, ...C, ...D };
