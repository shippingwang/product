#!/usr/bin/env python3
"""Build product demo pages."""

from __future__ import annotations

import html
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

SAMPLE_BASE = """当然可以帮你分析一下这个问题。首先，我们需要从几个不同的维度来进行综合考虑。一般来说，这类问题往往涉及到背景信息、约束条件以及最终目标之间的权衡。

具体来说，你可以先明确自己真正想达成的结果是什么，然后再去看现有方案里哪些部分是必要的，哪些部分其实可以简化。与此同时，也建议你关注一下潜在的风险和机会成本，因为很多时候表面上看起来最优的选择，在长期视角下未必仍然成立。

总的来说，我的建议是：保持开放的态度，收集更多信息，小步迭代，并在过程中根据反馈不断调整。如果你愿意提供更多细节，我可以给出更有针对性的建议。"""


@dataclass
class Product:
    slug: str
    name: str
    tagline: str
    launch: str
    status: str
    date: str
    order: int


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


def load_products() -> list[Product]:
    products: list[Product] = []
    if not PRODUCTS.is_dir():
        return products
    for path in sorted(PRODUCTS.glob("*.md")):
        meta, _body = parse_front_matter(path.read_text(encoding="utf-8"))
        slug = meta.get("slug") or path.stem
        products.append(
            Product(
                slug=slug,
                name=meta.get("name") or slug,
                tagline=meta.get("tagline") or "",
                launch=meta.get("launch") or "",
                status=meta.get("status") or "demo",
                date=meta.get("date") or date.today().isoformat(),
                order=int(meta.get("order") or 99),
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
  <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500;8..60,600&family=ZCOOL+XiaoWei&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{BASE}/css/product.css" />
  <link rel="stylesheet" href="{BASE}/css/preview.css" />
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
    <div class="foot__inner">
      <span>shippingwang / product</span>
      <a href="{HOME_URL}">home</a>
    </div>
  </footer>
  <script src="{BASE}/js/product.js" defer></script>
</body>
</html>
"""


def product_intro(p: Product) -> str:
    if p.slug == "shishuo-xinyu":
        preview = (ROOT / "preview.html").read_text(encoding="utf-8")
        return preview.format(name=html.escape(p.name), launch=html.escape(p.launch)) + f"""
    <header class="wrap demo__compare">
      <h2>{html.escape(p.tagline)}</h2>"""
    return f"""
    <header class="demo__head wrap">
      <img class="demo__icon" src="/assets/favicon.png" alt="" width="52" height="52" />
      <div class="demo__copy">
        <h1 class="demo__name">{html.escape(p.name)}</h1>
        <p class="demo__tag">{html.escape(p.tagline)}</p>
      </div>
    </header>"""


def render_demo(p: Product) -> str:
    body = f"""
  <main class="demo">
    {product_intro(p)}
    <p class="wrap demo__price">新语结合你的问题和 Base 模型的原回答，按你的偏好重述，力求达到接近 Pro 的回答质量。新语订阅仅为主流 Pro 套餐的 <strong>1/10</strong>。</p>
    <section class="demo__stage wrap" aria-label="Base 原回答与新语重述对比">
      <div class="pane">
        <div class="pane__bar">
          <span class="pane__label">Base</span>
          <span class="pane__hint">粘贴 OpenAI / Claude / 其他模型的原始回答</span>
        </div>
        <textarea id="base-input" class="pane__input" rows="14" spellcheck="false">{html.escape(SAMPLE_BASE)}</textarea>
      </div>

      <div class="pane">
        <div class="pane__bar">
          <span class="pane__label">新语重述 · Pro</span>
          <span class="pane__hint" id="out-tier">NE</span>
        </div>
        <pre id="pro-output" class="pane__output" aria-live="polite"></pre>
      </div>

      <div class="demo__controls">
        <div class="tiers" role="radiogroup" aria-label="model tier">
          <button class="tier" type="button" role="radio" aria-checked="false" data-tier="epi">Epi</button>
          <button class="tier is-on" type="button" role="radio" aria-checked="true" data-tier="ne">NE</button>
          <button class="tier" type="button" role="radio" aria-checked="false" data-tier="da">DA</button>
        </div>
        <button id="run-demo" class="btn btn--primary" type="button">
          <img class="btn__mark" src="/assets/favicon.png" alt="" width="16" height="16" />
          用新语重述
        </button>
        <p id="demo-meta" class="demo__meta" aria-live="polite"></p>
      </div>
    </section>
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
    if not products:
        write(DIST / "index.html", shell(SITE_TITLE, '<main class="page wrap"><p>暂无产品。</p></main>'))
        print(f"built 0 products → {DIST}")
        return

    featured = products[0]
    write(DIST / "index.html", render_demo(featured))
    for p in products:
        write(DIST / p.slug / "index.html", render_demo(p))
    print(f"built {len(products)} products → {DIST}")


if __name__ == "__main__":
    main()
