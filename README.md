# shippingwang / product

发布模型与产品页 → 线上 `/product/`

## 目录

```
products/          # 每个产品一个 markdown
static/
build.py
```

权重大文件不要进 Git。放 Hugging Face / ModelScope / R2，产品页只写链接与说明。

## 本地

```bash
python3 build.py
npx --yes serve dist
```

## 发布

```bash
MSG="update product" ./scripts/publish.sh product
```
