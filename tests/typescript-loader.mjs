export async function resolve(specifier, context, nextResolve) {
  if (
    specifier.startsWith(".") &&
    !/\.[cm]?js$|\.tsx?$/.test(specifier)
  ) {
    return nextResolve(`${specifier}.ts`, context);
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  const loaded = await nextLoad(url, context);
  if (url.endsWith("/lib/safetyEngine.ts")) {
    // Node's type stripper does not remove Member 2's non-type-only interface imports.
    return {
      ...loaded,
      source: String(loaded.source).replace(
        'import { POLICIES as P, ProposedAction, Context, Decision, Verdict } from "./policies";',
        'import { POLICIES as P } from "./policies";',
      ),
    };
  }

  return loaded;
}
