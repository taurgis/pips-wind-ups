export async function resolve(specifier, context, next) {
  if (specifier.startsWith('virtual:')) {
    return { url: 'data:text/javascript,export const registerSW = () => () => {};', shortCircuit: true };
  }
  return next(specifier, context);
}

export async function load(url, context, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return next(url, context);
}
