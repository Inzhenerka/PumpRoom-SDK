async function buildTypes() {
  const { outputs } = await Bun.build({
    entrypoints: ["src/index.ts"],
    tsconfig: "tsconfig.build.json",
    dts: true,
  });

  // Vite already builds the runtime bundles. Skip Bun's JS and AOT sources.
  const declarations = outputs.filter((file) => file.kind === "declaration");
  if (!declarations.some((file) => file.path === "index.d.ts")) {
    throw new Error("Missing SDK entry declaration");
  }
  await Promise.all(declarations.map((file) => Bun.write(`dist/types/${file.path}`, file)));
}

buildTypes().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
