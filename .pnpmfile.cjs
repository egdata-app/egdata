/**
 * Detach the optional `@tanstack/react-start` peer dependency from runtime
 * packages (`better-auth`, `@tanstack/react-form`).
 *
 * `@tanstack/react-start` and `better-auth/tanstack-start` are bundled directly
 * into `dist/server/` via `rsbuild.config.ts` (`autoExternal.exclude`), so
 * keeping `@tanstack/react-start` attached as a peer causes `pnpm install --prod`
 * to pull `@rsbuild/core`, `@rspack/binding`, `webpack`, `esbuild`, `prettier`,
 * and `lightningcss` (~100+ MB of build toolchains) into the runtime container.
 */
function readPackage(pkg) {
  if (pkg.name === "better-auth" || pkg.name === "@tanstack/react-form") {
    if (pkg.peerDependencies) {
      delete pkg.peerDependencies["@tanstack/react-start"];
    }
    if (pkg.peerDependenciesMeta) {
      delete pkg.peerDependenciesMeta["@tanstack/react-start"];
    }
  }

  return pkg;
}

module.exports = {
  hooks: {
    readPackage,
  },
};
