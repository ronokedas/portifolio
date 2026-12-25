import { url } from "@/content/brand";
import { products } from "@/content/products";
export default function sitemap() {
  return [
    "",
    ...products.map((p) => "/demos/" + p.slug),
    "/privacidade",
    "/termos",
  ].map((path) => ({ url: url + path }));
}
