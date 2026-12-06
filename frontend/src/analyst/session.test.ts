import { describe, expect, it } from "vitest";
import { canChat, DEFAULT_SESSION, installedModels, requestHeaders } from "./session";
import type { AnalystStatus } from "./liveClient";

const status: AnalystStatus = {
  groq_configured: false, groq_model: "fixture", ollama_reachable: true,
  ollama_model_installed: false, ollama_model: "not-installed", configured_provider: "deterministic",
  ollama_models: ["fixture:small"], setup_commands: [], live_backend: true,
};
describe("provider availability and private session state", () => {
  it("keeps the composer locked in evidence and snapshot modes", () => {
    expect(canChat(DEFAULT_SESSION, status, "api")).toBe(false);
    expect(canChat({...DEFAULT_SESSION, provider: "groq", groqKey: "fixture"}, status, "snapshot")).toBe(false);
    expect(canChat({...DEFAULT_SESSION, provider: "groq", groqKey: "fixture"}, null, "api")).toBe(false);
  });
  it("requires a Groq key or configured server and sends only selected provider headers", () => {
    const session = {...DEFAULT_SESSION, provider: "groq" as const, groqKey: " fixture ", ollamaModel: "fixture:small"};
    expect(canChat({...session, groqKey: ""}, status, "api")).toBe(false);
    expect(canChat(session, status, "api")).toBe(true);
    expect(requestHeaders(session)).toEqual({"X-Geomine-Groq-Key": "fixture"});
    expect(requestHeaders({...session, provider: "deterministic"})).toEqual({});
  });
  it("allows only models discovered on the configured local server", () => {
    const session = {...DEFAULT_SESSION, provider: "ollama" as const, ollamaModel: "fixture:small", groqKey: "fixture"};
    expect(installedModels(status)).toEqual(["fixture:small"]);
    expect(canChat(session, status, "api")).toBe(true);
    expect(canChat({...session, ollamaModel: "missing"}, status, "api")).toBe(false);
    expect(canChat(session, {...status, ollama_reachable: false}, "api")).toBe(false);
    expect(requestHeaders(session)).toEqual({"X-Geomine-Ollama-Model": "fixture:small"});
  });
});
