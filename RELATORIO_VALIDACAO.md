# Relatório de Adaptação e Validação — da Mary (Sex shop e lingerie)

## Resumo das Alterações

- **Identidade completa da Mary:** nome, subtítulo, WhatsApp (`5542988047905`), Instagram (`@maristelarozetti`), endereço em Pinhão - PR, link do Google Maps e referências a `assets/logo.png` (header, rodapé e favicon).
- **Limpeza integral da loja anterior:** remoção total de nomes, números, Instagram, chaves de `localStorage`/`sessionStorage`, prefixos e credenciais antigas do Firebase.
- **Firebase isolado:** bloco único e marcado `DEFAULT_FIREBASE_CONFIG` no topo de `firebase-config.js` e nó raiz atualizado para `damary_data` em `database.rules.json`.
- **Categorias na ordem oficial:** Sexshop, Lingerie, Pijamas, Biquínis, Modeladoras, Novidades, Promoções — replicadas no menu mobile, filtros do catálogo e painel administrativo.
- **Design e animações:** paleta rosa antigo, creme, blush, vinho profundo, dourado rosado e grafite no header/rodapé; intro da gota rosa, hero tela cheia com fallback blush + parallax, pétalas/corações sutis, scroll reveal, faixa de confiança, modal 18+ suave, seção de avaliações e bloco de localização.
