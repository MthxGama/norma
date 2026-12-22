# Materiais de Portfólio da Norma

Salve aqui as imagens dos seus projetos (`.webp`, `.jpg` ou `.png`), organizadas por pasta do case:

```text
public/portfolio/
├── kora-arquitetura/
│   ├── capa.webp
│   ├── 01-logo.webp
│   ├── 02-paleta.webp
│   ├── 03-papelaria.webp
│   └── 04-mockups.webp
├── vertice-cafe/
│   ├── capa.webp
│   └── ...
└── norte-clinica/
    ├── capa.webp
    └── ...
```

Depois, basta informar o caminho (ex.: `coverImage: "/portfolio/kora-arquitetura/capa.webp"` e `image: "/portfolio/kora-arquitetura/01-logo.webp"`) no arquivo `src/lib/portfolio.ts` que as imagens aparecem automaticamente na Landing Page (`/#portfolio`), em `/portfolio` e na página individual `/portfolio/[slug]`.
