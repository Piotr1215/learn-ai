// Only public build metadata belongs in a copied question.
export function siteVersion() {
  const meta=globalThis.document?.querySelector?.('meta[name="learn-ai-build"]');
  return meta?.dataset.source || meta?.content;
}
