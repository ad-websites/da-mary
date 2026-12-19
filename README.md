# da Mary — Sex shop e lingerie

Catálogo interativo e painel administrativo da loja **da Mary** (Pinhão - PR), desenvolvido em HTML, CSS e JavaScript puro com foco em design sensual, delicado e acolhedor, atendimento discreto pelo WhatsApp e embalagem 100% sigilosa.

---

## Principais Recursos

- **Identidade Visual da Mary:** paleta rosa antigo (`#C45A7C`), creme/blush claro (`#FBF3F4`), blush suave (`#F4D9E0`), vinho profundo (`#3B1F2B`), detalhes dourado rosado e grafite (`#1A1A1A`) no header e rodapé, com tipografia *Playfair Display* e *Poppins*.
- **Hero & Animações Leves (CSS/JS puro):**
  - Entrada com fade da logo, gota rosa e ondulação suave revelando o hero.
  - Hero tela cheia com suporte a `assets/hero.jpg` (fallback degradê blush/rosa + parallax sutil) e pétalas/corações discretos flutuando.
  - Scroll reveal suave e respeito integral a `prefers-reduced-motion`.
- **Aviso 18+ & Modo Discreto:** modal acolhedor na primeira visita salvo em `localStorage` e botão discreto no header para desfocar imagens.
- **Catálogo & Sacola com WhatsApp:**
  - Categorias na ordem oficial: **Sexshop, Lingerie, Pijamas, Biquínis, Modeladoras, Novidades, Promoções**.
  - Pedido direto pelo WhatsApp no card ou montagem completa na sacola com cálculo em centavos, frete por região, cupons e envio formatado para `wa.me/5542988047905`.
- **Painel Administrativo (`admin.html`):** cadastro/edição de peças com preview WYSIWYG ao vivo, taxas de entrega, cupons e configurações.

---

## Estrutura de Arquivos

- `index.html`: Catálogo público, hero, avaliações, localização, sacola e envio para o WhatsApp.
- `admin.html`: Painel administrativo da loja.
- `firebase-config.js`: Camada de dados (LocalStorage + único local para configurar o novo projeto Firebase).
- `style.css`: Design system mobile-first e animações puras.
- `database.rules.json`: Regras do Firebase Realtime Database para o nó `damary_data`.
- `assets/`: Pasta para `logo.png`, `hero.jpg` e imagens placeholder SVG.

---

## Pendências de Configuração Pós-Entrega

1. **Imagens da loja:** adicionar `assets/logo.png` e `assets/hero.jpg`.
2. **Novo projeto Firebase:** substituir `DEFAULT_FIREBASE_CONFIG` no topo de `firebase-config.js`, ativar Authentication + Realtime Database e publicar `database.rules.json`.
3. **Link direto de avaliações no Google:** atualizar os dois links marcados com `TODO` na seção `"O que dizem da da Mary"` em `index.html`.
