#!/usr/bin/env python3
"""Build product pages for published models."""

from __future__ import annotations

import html
import re
import shutil
from dataclasses import dataclass
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRODUCTS = ROOT / "products"
STATIC = ROOT / "static"
DIST = ROOT / "dist"

SITE_TITLE = "product"
HOME_URL = "/"
BASE = "/product"


@dataclass
class Product:
    slug: str
    name: str
    tagline: str
    status: str
    date: str
    order: int
    body_html: str


def parse_front_matter(text: str) -> tuple[dict, str]:
    if not text.startswith("---"):
        return {}, text
    end = text.find("\n---", 3)
    if end < 0:
        return {}, text
    raw = text[3:end].strip()
    body = text[end + 4 :].lstrip("\n")
    meta: dict = {}
    for line in raw.splitlines():
        if ":" not in line:
            continue
        key, val = line.split(":", 1)
        meta[key.strip()] = val.strip().strip('"').strip("'")
    return meta, body


def md_inline(text: str) -> str:
    text = html.escape(text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", text)
    text = re.sub(
        r"\[([^\]]+)\]\((https?://[^)\s]+)\)",
        lambda m: (
            f'<a href="{html.escape(m.group(2), quote=True)}" '
            f'rel="noopener noreferrer">{m.group(1)}</a>'
        ),
        text,
    )
    return text


def md_to_html(text: str) -> str:
    blocks: list[str] = []
    para: list[str] = []
    list_items: list[str] = []
    ordered = False

    def flush_para() -> None:
        nonlocal para
        if not para:
            return
        blocks.append("<p>" + "<br />".join(md_inline(x) for x in para) + "</p>")
        para = []

    def flush_list() -> None:
        nonlocal list_items, ordered
        if not list_items:
            return
        tag = "ol" if ordered else "ul"
        items = "".join(f"<li>{md_inline(x)}</li>" for x in list_items)
        blocks.append(f"<{tag}>{items}</{tag}>")
        list_items = []
        ordered = False

    for raw in text.splitlines():
        line = raw.rstrip()
        if not line.strip():
            flush_para()
            flush_list()
            continue
        if line.startswith("## "):
            flush_para()
            flush_list()
            blocks.append(f"<h2>{md_inline(line[3:].strip())}</h2>")
            continue
        m_num = re.match(r"^(\d+)\.\s+(.+)$", line)
        if m_num:
            flush_para()
            if list_items and not ordered:
                flush_list()
            ordered = True
            list_items.append(m_num.group(2))
            continue
        if line.startswith("- "):
            flush_para()
            if list_items and ordered:
                flush_list()
            ordered = False
            list_items.append(line[2:].strip())
            continue
        flush_list()
        para.append(line)
    flush_para()
    flush_list()
    return "\n".join(blocks)


def load_products() -> list[Product]:
    products: list[Product] = []
    if not PRODUCTS.is_dir():
        return products
    for path in sorted(PRODUCTS.glob("*.md")):
        meta, body = parse_front_matter(path.read_text(encoding="utf-8"))
        slug = meta.get("slug") or path.stem
        products.append(
            Product(
                slug=slug,
                name=meta.get("name") or slug,
                tagline=meta.get("tagline") or "",
                status=meta.get("status") or "preview",
                date=meta.get("date") or date.today().isoformat(),
                order=int(meta.get("order") or 99),
                body_html=md_to_html(body),
            )
        )
    products.sort(key=lambda p: (p.order, p.date, p.slug))
    return products


def nav_html(active: str) -> str:
    def cls(name: str) -> str:
        return ' class="is-active"' if active == name else ""

    return f"""<nav class="nav__links" aria-label="primary">
        <a{cls("product")} href="{BASE}/">product</a>
        <a{cls("research")} href="/research/">research</a>
        <div class="nav-book">
          <a class="nav-book__trigger" href="/book/" aria-haspopup="true" aria-expanded="false">book</a>
          <div class="nav-book__panel" role="menu" aria-label="书架">
            <a class="nav-book__all" role="menuitem" href="/book/">全部书架</a>
            <p class="nav-book__group">现代大模型</p>
            <a role="menuitem" href="/book/llm/01-architecture/">第一册 · 现代大模型架构</a>
            <span class="nav-book__soon">第二册 · 训练与推理系统</span>
            <a role="menuitem" href="/book/llm/03-post-training/">第三册 · 后训练与智能体</a>
            <p class="nav-book__group">现代视觉模型</p>
            <a role="menuitem" href="/book/vision/01-perception/">第一册 · 现代视觉算法</a>
            <a role="menuitem" href="/book/vision/02-vlm/">第二册 · 视觉语言建模</a>
            <a role="menuitem" href="/book/vision/03-generation/">第三册 · 视觉生成</a>
          </div>
        </div>
        <a{cls("life")} href="/life/">life</a>
        <a{cls("idea")} href="/idea/">idea</a>
      </nav>"""


def shell(title: str, body: str, active: str = "product") -> str:
    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{html.escape(title)}</title>
  <link rel="icon" href="/assets/favicon.png" type="image/png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@400;600&family=ZCOOL+XiaoWei&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{BASE}/css/product.css" />
</head>
<body>
  <header class="nav">
    <div class="wrap nav__inner">
      <a class="nav__brand" href="{HOME_URL}" aria-label="shippingwang">
        <img class="nav__mark" src="/assets/favicon.png" alt="" width="28" height="28" />
        <span class="nav__brand-text">shippingwang</span>
      </a>
      {nav_html(active)}
    </div>
  </header>
  {body}
  <footer class="foot">
    <div class="wrap foot__inner">
      <span>shippingwang / product</span>
      <a href="{HOME_URL}">home</a>
    </div>
  </footer>
  <script src="{BASE}/js/product.js" defer></script>
</body>
</html>
"""


def render_index(products: list[Product]) -> str:
    if not products:
        body = """<main class="page wrap">
  <p class="empty">还没有产品。</p>
</main>"""
        return shell(SITE_TITLE, body)

    featured = products[0]
    rest = products[1:]

    rest_html = ""
    if rest:
        items = "".join(
            f"""<a class="catalog__item" href="{BASE}/{html.escape(p.slug)}/">
  <span class="catalog__name">{html.escape(p.name)}</span>
  <span class="catalog__tag">{html.escape(p.tagline)}</span>
</a>"""
            for p in rest
        )
        rest_html = f"""<section class="catalog wrap">
  <h2 class="catalog__label">More</h2>
  <div class="catalog__list">{items}</div>
</section>"""

    body = f"""
  <main>
    <section class="hero">
      <div class="wrap hero__inner">
        <p class="hero__kicker">Models</p>
        <h1 class="hero__name">{html.escape(featured.name)}</h1>
        <p class="hero__tag">{html.escape(featured.tagline)}</p>
        <div class="hero__actions">
          <a class="btn btn--primary" href="{BASE}/{html.escape(featured.slug)}/">了解产品</a>
          <span class="hero__status">{html.escape(featured.status)}</span>
        </div>
      </div>
    </section>
    <section class="intro wrap">
      <div class="intro__copy">{featured.body_html}</div>
    </section>
    {rest_html}
  </main>
"""
    return shell(SITE_TITLE, body)


def render_product(p: Product) -> str:
    body = f"""
  <main class="page wrap">
    <p class="crumb"><a href="{BASE}/">product</a> / {html.escape(p.name)}</p>
    <header class="product-head">
      <p class="product-head__status">{html.escape(p.status)}</p>
      <h1 class="product-head__name">{html.escape(p.name)}</h1>
      <p class="product-head__tag">{html.escape(p.tagline)}</p>
    </header>
    <article class="product-body">{p.body_html}</article>
  </main>
"""
    return shell(f"{p.name} · product", body)


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def main() -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)
    if STATIC.is_dir():
        shutil.copytree(STATIC, DIST, dirs_exist_ok=True)

    products = load_products()
    write(DIST / "index.html", render_index(products))
    for p in products:
        write(DIST / p.slug / "index.html", render_product(p))
    print(f"built {len(products)} products → {DIST}")


if __name__ == "__main__":
    main()
