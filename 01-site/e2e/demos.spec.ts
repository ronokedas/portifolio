import { expect } from "@playwright/test";
import { catalog } from "../src/demos/shared/catalog";
import { Demo, demos, test } from "./demo";

for (const slug of demos) {
  const { roles, subject } = catalog[slug];

  test(`${slug} • acesso direto, perfis, quatro larguras e sessão por aba`, async ({
    demo,
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await demo.login(slug);
    const profile = demo.field("Perfil");
    await expect(profile.locator("option")).toHaveText(roles);
    await expect(profile.locator("option:checked")).toHaveText(roles[0]);
    for (const [width, height] of [
      [360, 800],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
    ]) {
      await test.step(`${width} × ${height} px`, async () => {
        await page.setViewportSize({ width, height });
        await demo.fit();
        await expect(profile).toBeVisible();
        await expect(page.getByText(/Dados fictícios/i).first()).toBeVisible();
        await expect(
          page.locator('a:not([href]), a[href=""], a[href="#"]'),
        ).toHaveCount(0);
      });
    }

    const home = page.getByRole("link", { name: /voltar ao portfólio/i });
    await expect(home).toHaveAttribute("href", /^\/portifolio\/?$/);
    const quote = page.getByRole("link", { name: "Quero um sistema assim" });
    await expect(quote).toHaveAttribute(
      "href",
      `/portifolio?demo=${slug}#orcamento`,
    );
    const contact = page.getByRole("link", { name: "Falar com Rosano" });
    const target = new URL((await contact.getAttribute("href")) ?? "");
    expect(target.origin + target.pathname).toBe("https://wa.me/5591989340275");
    expect(target.searchParams.get("text")).toContain(subject);

    await page
      .getByRole("main")
      .getByRole("button", { name: "Ocultar roteiro" })
      .click();
    await expect(
      page.getByText(catalog[slug].task, { exact: true }),
    ).toHaveCount(0);
    await demo.click("Mostrar roteiro");
    await expect(
      page.getByText(catalog[slug].task, { exact: true }),
    ).toBeVisible();
    for (const role of roles.slice(1)) {
      await demo.role(role);
      await demo.fit();
    }
    await page.reload();
    await expect(profile.locator("option:checked")).toHaveText(roles[3]);
    // Uma nova aba no mesmo navegador também detecta vazamento via localStorage ou cookies.
    const other = new Demo(await context.newPage(), demo.base);
    await other.login(slug);
    await expect(other.field("Perfil").locator("option:checked")).toHaveText(
      roles[0],
    );
    await other.page.close();
    await expect(profile.locator("option:checked")).toHaveText(roles[3]);

    const restore = demo.button("Restaurar dados da demonstração");
    await restore.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("dialog").locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(restore).toBeFocused();
    await expect(profile.locator("option:checked")).toHaveText(roles[3]);
    await demo.reset();
    await expect(profile.locator("option:checked")).toHaveText(roles[0]);
    await demo.click("Sair");
    await demo.click("Sair e limpar");
    await expect(demo.button("Entrar")).toBeVisible();
  });
}

test("cobranca • inatividade avisa, aceita renovação e apaga após 60 minutos", async ({
  demo,
  page,
}) => {
  await page.clock.install();
  await demo.login("cobranca");
  await demo.click("Registrar pagamento");
  await expect(demo.button("Desfazer")).toBeVisible();
  await page.clock.fastForward("56:00");
  await demo.click("Continuar sessão");
  await page.clock.fastForward("05:00");
  await expect(demo.button("Desfazer")).toBeVisible();
  await page.clock.fastForward("01:00:00");
  await expect(demo.button("Entrar")).toBeVisible();
  await demo.click("Entrar");
  await expect(demo.button("Registrar pagamento")).toBeVisible();
});

test("restaurar outra demo preserva a baixa da cobrança na mesma aba", async ({
  demo,
}) => {
  await demo.login("cobranca");
  await demo.click("Registrar pagamento");
  await expect(demo.button("Desfazer")).toBeVisible();
  await demo.login("loja");
  await demo.reset();
  await demo.open("cobranca");
  await expect(demo.button("Desfazer")).toBeVisible();
  await demo.reset();
  await expect(demo.button("Registrar pagamento")).toBeVisible();
});
