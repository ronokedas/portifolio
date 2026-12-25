import {
  expect,
  test as playwright,
  type BrowserContext,
  type Page,
} from "@playwright/test";

export const demos = [
  "gestao",
  "vistoria",
  "cobranca",
  "campo",
  "loja",
] as const;
type Slug = (typeof demos)[number];

// Os testes rodam no build local, em uma base de teste. Nenhum contato é enviado.
async function monitor(context: BrowserContext, base: URL, errors: string[]) {
  await context.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const local = url.origin === base.origin;
    const endpoint = url.pathname.replace(/^\/portifolio\/api\//, "");
    const allowed = ["metricas", "certificado"].includes(endpoint);
    if (
      !local ||
      (url.pathname.includes("/api/") && !allowed) ||
      (!["GET", "HEAD"].includes(req.method()) && !allowed)
    ) {
      errors.push(`Bloqueado: ${req.method()} ${url.origin}${url.pathname}`);
      return route.abort("blockedbyclient");
    }
    return route.continue();
  });
  context.on("weberror", (err) => errors.push(err.error().message));
  context.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  context.on("response", (res) => {
    if (res.status() >= 400)
      errors.push(`${res.status()} ${new URL(res.url()).pathname}`);
  });
  context.on("requestfailed", (req) => {
    const reason = req.failure()?.errorText ?? "";
    if (!/aborted|cancelled|canceled/i.test(reason))
      errors.push(`${reason} ${new URL(req.url()).pathname}`);
  });
}

export class Demo {
  constructor(
    readonly page: Page,
    readonly base: URL,
  ) {}

  button(name: string | RegExp) {
    return this.page.getByRole("button", { name, exact: true });
  }

  field(name: string | RegExp) {
    return this.page
      .getByLabel(name, { exact: true })
      .or(this.page.getByRole("combobox", { name, exact: true }));
  }

  metric(name: string) {
    return this.page
      .locator("dt")
      .filter({ hasText: new RegExp("^" + name + "$") })
      .locator("..")
      .locator("dd")
      .first();
  }

  async evidence(name: string) {
    if (
      process.env.CAPTURAR_TELAS === "1" &&
      test.info().project.name === "chromium"
    ) {
      await this.capture(`../06-documentacao/evidencias/demos/${name}.png`);
    }
  }

  async qr(name: string, selector: RegExp) {
    const image = this.page.getByRole("img", { name: selector });
    await expect(image).toBeVisible();
    if (
      process.env.CAPTURAR_TELAS === "1" &&
      test.info().project.name === "chromium"
    ) {
      await image.screenshot({
        path: `../06-documentacao/evidencias/demos/qr-${name}.png`,
        animations: "disabled",
      });
    }
  }

  async click(name: string | RegExp) {
    await this.button(name).click();
  }

  async open(slug: Slug) {
    await this.page.goto(`${this.base.origin}/portifolio/demos/${slug}`);
  }

  async login(slug: Slug) {
    await this.open(slug);
    await expect(this.field("Usuário")).toHaveValue(`${slug}@exemplo.invalid`);
    await expect(this.field("Senha")).toHaveValue(/\S/);
    await expect(this.button("Entrar")).toBeEnabled();
    await this.fit();
    await this.button("Entrar").press("Enter");
    await expect(this.field("Perfil")).toBeVisible();
    await expect(this.field("Módulo").locator("option:checked")).toHaveCount(
      1,
      { timeout: 15000 },
    );
    await this.fit();
  }

  async role(name: string) {
    await this.field("Perfil").selectOption({ label: name });
    await expect(this.field("Perfil").locator("option:checked")).toHaveText(
      name,
    );
    await this.dismiss();
  }

  async module(name: string) {
    const select = this.field("Módulo");
    if (await select.isVisible()) {
      await select.selectOption({ label: name });
      await expect(select.locator("option:checked")).toHaveText(name);
    } else {
      const target = this.page
        .getByRole("navigation", { name: "Navegação do sistema" })
        .getByRole("button", { name, exact: true });
      await target.click();
      await expect(target).toHaveAttribute("aria-current", "page");
    }
    await this.fit();
  }

  async dismiss() {
    const close = this.button("Fechar aviso");
    if (await close.isVisible()) await close.click();
  }

  async reset() {
    await this.dismiss();
    const reset = this.button("Restaurar dados da demonstração");
    if (!(await reset.isVisible())) await this.click("Opções da demonstração");
    await reset.click();
    await this.page
      .getByRole("dialog")
      .getByRole("button", { name: "Restaurar dados", exact: true })
      .click();
    await expect(this.page.getByRole("dialog")).toHaveCount(0);
    await expect(this.field("Módulo").locator("option:checked")).toHaveCount(
      1,
      { timeout: 15000 },
    );
    await this.dismiss();
  }

  async fit() {
    await this.page.evaluate(async () => {
      await document.fonts.ready;
    });
    const width = this.page.viewportSize()?.width;
    await expect
      .poll(
        () =>
          this.page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        { message: `Rolagem horizontal a ${width} px` },
      )
      .toBeLessThanOrEqual(1);
  }

  async capture(path: string) {
    await this.dismiss();
    await expect(this.page.getByRole("dialog")).toHaveCount(0);
    await this.page.mouse.move(0, 0);
    await this.page.evaluate(async () => {
      window.scrollTo({ left: 0, top: 0, behavior: "instant" });
      await Promise.all(Array.from(document.images, (image) => image.decode()));
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });
    await this.fit();
    await this.page.screenshot({
      path,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    });
  }
}

export const test = playwright.extend<{ demo: Demo }>({
  locale: "pt-BR",
  timezoneId: "America/Sao_Paulo",
  serviceWorkers: "block",
  actionTimeout: 6000,
  viewport: { width: 1366, height: 768 },
  demo: async ({ page, baseURL }, provide) => {
    const base = new URL(baseURL ?? "http://localhost:3210/portifolio");
    if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
      throw new Error(
        "BASE_URL precisa apontar para o servidor local de teste.",
      );
    }
    const errors: string[] = [];
    await monitor(page.context(), base, errors);
    await provide(new Demo(page, base));
    expect(errors, "Falhas de navegador ou rede").toEqual([]);
  },
});
