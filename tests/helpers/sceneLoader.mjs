// Node tests execute scene methods without starting a browser or loading WebGL.
export async function resolve(specifier, context, next) {
  if (specifier.endsWith('.css')) return { url: 'data:text/javascript,', shortCircuit: true };
  if (specifier === 'phaser') return { url: new URL('./sceneStub.mjs', import.meta.url).href, shortCircuit: true };
  const result = await next(specifier, context);
  if (result.url.endsWith('.json')) result.importAttributes = { type: 'json' };
  return result;
}
