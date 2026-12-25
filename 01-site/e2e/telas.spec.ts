import { demos, test } from "./demo";

// Em 01-site, com CAPTURAR_TELAS=1, rode playwright test e2e/telas.spec.ts --project=chromium
// para atualizar os originais dos materiais comerciais, sem alterar a interface do site.
if (process.env.CAPTURAR_TELAS === "1") {
  test.use({ reducedMotion: "reduce" });
  for (const slug of demos) {
    for (const viewport of [
      { width: 1366, height: 860 },
      { width: 390, height: 844 },
    ]) {
      test(`${slug} • captura ${viewport.width} × ${viewport.height}`, async ({
        demo,
        browserName,
      }) => {
        test.skip(
          browserName !== "chromium",
          "Gerar um único original por formato.",
        );
        await demo.page.setViewportSize(viewport);
        await demo.login(slug);
        const file = slug + (viewport.width === 390 ? "-mobile" : "");
        await demo.capture(`../05-mockups-e-imagens/telas/${file}.png`);
      });
    }
  }
}
