/**
 * da Mary — Sex shop e lingerie
 * Camada de Dados e Resiliência (Firebase Realtime Database + Fallback LocalStorage)
 *
 * Configuração do Firebase (Realtime Database + Authentication) centralizada
 * neste arquivo. Em caso de ausência de conexão, o fallback LocalStorage mantém
 * o catálogo acessível.
 */

(function (window) {
  'use strict';

  // Configuração oficial do Firebase (Projeto: damary-5ac51)
  // Caso seu Realtime Database tenha sido criado em outra região (ex: southamerica-east1),
  // confirme se a URL em databaseURL coincide com a exibida no Firebase Console.
  const DEFAULT_FIREBASE_CONFIG = {
    apiKey: "AIzaSyDuFG9Th-sXFtQe-uAoIzMD-wfdxF0UYwo",
    authDomain: "damary-5ac51.firebaseapp.com",
    databaseURL: "https://damary-5ac51-default-rtdb.firebaseio.com",
    projectId: "damary-5ac51",
    storageBucket: "damary-5ac51.firebasestorage.app",
    messagingSenderId: "594023475127",
    appId: "1:594023475127:web:95550e0933058ad3222a32"
  };

  // Nó raiz no Firebase Realtime Database (deve coincidir com database.rules.json)
  const FIREBASE_ROOT_NODE = 'damary_data';

  // Ordem oficial das categorias da loja
  const STORE_CATEGORIES = [
    'Sexshop',
    'Lingerie',
    'Pijamas',
    'Biquínis',
    'Modeladoras',
    'Novidades',
    'Promoções'
  ];

  // Listas padrão de tamanhos (letras e numeração)
  const STANDARD_SIZES = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'G1', 'G2', 'G3', 'Único'];
  const NUMERIC_SIZES = ['34', '36', '38', '40', '42', '44', '46', '48'];

  // Normaliza listas de tamanhos/variações (suporta array, objeto Firebase ou texto separado por vírgula)
  function normalizeStringList(val) {
    let rawList = [];
    if (Array.isArray(val)) {
      rawList = val;
    } else if (val && typeof val === 'object') {
      rawList = Object.values(val);
    } else if (typeof val === 'string' && val.trim()) {
      rawList = val.split(',');
    }
    const seen = new Set();
    return rawList
      .map(v => String(v === null || v === undefined ? '' : v).trim())
      .filter(v => {
        if (!v) return false;
        const key = v.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  // Retorna os tamanhos selecionáveis do produto (com compatibilidade para produtos antigos)
  function getProductSizes(product) {
    if (!product || typeof product !== 'object') return [];
    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
      return normalizeStringList(product.sizes);
    }
    if (product.sizes === null || product.sizes === undefined) {
      return normalizeStringList(product.variacoes);
    }
    return [];
  }

  const STORAGE_KEYS = {
    PRODUCTS: 'damary_products_v1',
    CITIES: 'damary_cities_v1',
    COUPONS: 'damary_coupons_v1',
    SETTINGS: 'damary_settings_v1',
    CONFIG: 'damary_firebase_config_v1',
    ADMIN_SESSION: 'damary_admin_session_v1'
  };

  // Utilitário para parse seguro de JSON
  function safeJsonParse(data, fallback) {
    if (!data) return fallback;
    try {
      const parsed = JSON.parse(data);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      console.warn('Erro ao processar JSON armazenado:', e);
      return fallback;
    }
  }

  // Utilitário para escrita segura no LocalStorage
  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('Erro ao gravar no LocalStorage (quota ou restrição):', e.message);
      return false;
    }
  }

  // Sanitização de string contra XSS
  function escapeHtml(str) {
    if (typeof str !== 'string') return str === null || str === undefined ? '' : String(str);
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Validação segura de URL de imagem (aceita http/https ou assets locais válidos)
  function isValidImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    // Bloquear injeção de script ou protocolos perigosos
    if (/^(javascript|data|blob|vbscript):/i.test(trimmed)) return false;
    if (trimmed.includes('..')) return false;
    if (/^https?:\/\//i.test(trimmed)) return true;
    if (/^assets\/[a-zA-Z0-9._-]+\.(png|jpe?g|webp|svg|gif)$/i.test(trimmed)) return true;
    return false;
  }

  // Produtos demonstrativos neutros (lingerie, pijama e biquíni com imagens placeholder)
  const INITIAL_PRODUCTS = [
    {
      id: "prod-001",
      sku: "LIN-ROS-01",
      nome: "Conjunto de Lingerie em Renda Rosé",
      descricao: "Conjunto delicado confeccionado em renda macia com forro em algodão e alças reguláveis. Caimento leve e confortável para o dia a dia ou ocasiões especiais.",
      categoria: "Lingerie",
      precoOriginal: 149.90,
      precoPromocional: 124.90,
      imagens: [
        "assets/placeholder-lingerie.svg"
      ],
      sizes: ["P", "M", "G", "GG"],
      variacoes: ["P", "M", "G", "GG"],
      foraDeEstoque: false,
      novidade: true,
      destacarEstoqueBaixo: true,
      estoqueBaixoQtd: 3
    },
    {
      id: "prod-002",
      sku: "LIN-CET-02",
      nome: "Sutiã Bralette com Detalhe em Tule",
      descricao: "Modelagem anatômica sem aro que valoriza o busto com suavidade. Acabamento refinado em tule respirável e elástico aveludado.",
      categoria: "Lingerie",
      precoOriginal: 98.00,
      precoPromocional: 0,
      imagens: [
        "assets/placeholder-lingerie.svg"
      ],
      sizes: ["40", "42", "44", "46"],
      variacoes: ["40", "42", "44", "46"],
      foraDeEstoque: false,
      novidade: true,
      destacarEstoqueBaixo: false,
      estoqueBaixoQtd: 0
    },
    {
      id: "prod-003",
      sku: "PIJ-SET-03",
      nome: "Pijama Americano Curto em Cetim Blush",
      descricao: "Conjunto de camisa com botões encapados e short soltinho em cetim toque de seda. Elegância e frescor para noites tranquilas e aconchegantes.",
      categoria: "Pijamas",
      precoOriginal: 169.90,
      precoPromocional: 139.90,
      imagens: [
        "assets/placeholder-pijama.svg"
      ],
      sizes: ["P", "M", "G", "GG"],
      variacoes: ["P", "M", "G", "GG"],
      foraDeEstoque: false,
      novidade: true,
      destacarEstoqueBaixo: false,
      estoqueBaixoQtd: 0
    },
    {
      id: "prod-004",
      sku: "PIJ-MAL-04",
      nome: "Pijama Longo em Viscolycra Creme",
      descricao: "Blusa de manga longa e calça com cós anatômico em malha leve de toque ultra macio. Ideal para relaxar em casa com estilo e bem-estar.",
      categoria: "Pijamas",
      precoOriginal: 154.90,
      precoPromocional: 0,
      imagens: [
        "assets/placeholder-pijama.svg"
      ],
      sizes: ["PP", "P", "M", "G", "GG"],
      variacoes: ["PP", "P", "M", "G", "GG"],
      foraDeEstoque: false,
      novidade: false,
      destacarEstoqueBaixo: true,
      estoqueBaixoQtd: 2
    },
    {
      id: "prod-005",
      sku: "BIQ-COR-05",
      nome: "Biquíni Cortininha Clássico Rosa Antigo",
      descricao: "Conjunto com top cortininha ajustável, bojo removível e calcinha de amarração lateral. Tecido com proteção UV50+ e secagem rápida.",
      categoria: "Biquínis",
      precoOriginal: 139.90,
      precoPromocional: 114.90,
      imagens: [
        "assets/placeholder-biquini.svg"
      ],
      sizes: ["P", "M", "G"],
      variacoes: ["P", "M", "G"],
      foraDeEstoque: false,
      novidade: true,
      destacarEstoqueBaixo: false,
      estoqueBaixoQtd: 0
    },
    {
      id: "prod-006",
      sku: "BIQ-HOT-06",
      nome: "Biquíni Top Faixa com Calcinha Cintura Alta",
      descricao: "Design contemporâneo com sustentação confortável e cintura alta que modela suavemente. Forro duplo em tom suave para total segurança.",
      categoria: "Biquínis",
      precoOriginal: 159.00,
      precoPromocional: 0,
      imagens: [
        "assets/placeholder-biquini.svg"
      ],
      sizes: ["36", "38", "40", "42", "44"],
      variacoes: ["36", "38", "40", "42", "44"],
      foraDeEstoque: false,
      novidade: false,
      destacarEstoqueBaixo: false,
      estoqueBaixoQtd: 0
    }
  ];

  const INITIAL_CITIES = [
    { id: "city-01", nome: "Centro — Pinhão", taxa: 8.00 },
    { id: "city-02", nome: "Rádio Pioneira / Lindouro", taxa: 6.00 },
    { id: "city-03", nome: "Demais Bairros de Pinhão", taxa: 10.00 },
    { id: "city-04", nome: "Interior / Comunidades Próximas", taxa: 18.00 },
    { id: "city-05", nome: "Outras Cidades (A combinar)", taxa: 25.00 }
  ];

  const INITIAL_COUPONS = [
    { id: "cup-01", codigo: "BEMVINDA", tipo: "percentual", valor: 10, ativo: true },
    { id: "cup-02", codigo: "PRIMEIRACOMPRA", tipo: "fixo", valor: 15.00, ativo: true }
  ];

  const INITIAL_SETTINGS = {
    nomeLoja: "da Mary",
    whatsapp: "5542988047905",
    mensagemBoasVindas: "Olá! Seja bem-vinda à da Mary — Sex shop e lingerie. Atendimento delicado, acolhedor e 100% discreto pelo WhatsApp.",
    avisoEmbalagem: "Embalagem 100% sigilosa e neutra, sem identificação externa do conteúdo ou nome da loja."
  };

  class StoreDatabase {
    constructor() {
      this.firebaseApp = null;
      this.database = null;
      this.auth = null;
      this.isFirebaseReady = false;
      this.listeners = new Set();
      this.dbRefs = {};
      this.init();
    }

    init() {
      // 1. Inicializa LocalStorage com dados iniciais idempotentes
      this.seedLocalStorageIfEmpty();

      // 2. Tenta conectar ao Firebase se credenciais reais estiverem configuradas
      this.initFirebase();
    }

    seedLocalStorageIfEmpty() {
      if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
        safeStorageSet(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
      }
      if (!localStorage.getItem(STORAGE_KEYS.CITIES)) {
        safeStorageSet(STORAGE_KEYS.CITIES, INITIAL_CITIES);
      }
      if (!localStorage.getItem(STORAGE_KEYS.COUPONS)) {
        safeStorageSet(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
      }
      if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
        safeStorageSet(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
      }
    }

    initFirebase() {
      try {
        if (typeof window.firebase !== 'undefined' && window.firebase.initializeApp) {
          const customConfig = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CONFIG), null);
          const config = customConfig || DEFAULT_FIREBASE_CONFIG;

          // Se ainda estiver com credenciais placeholder, mantém fallback local silencioso
          if (
            !config ||
            !config.apiKey ||
            config.apiKey.includes('SUBSTITUA_') ||
            config.apiKey.includes('Placeholder')
          ) {
            this.isFirebaseReady = false;
            return;
          }

          if (!window.firebase.apps || window.firebase.apps.length === 0) {
            this.firebaseApp = window.firebase.initializeApp(config);
          } else {
            this.firebaseApp = window.firebase.apps[0];
          }

          if (this.firebaseApp && window.firebase.database) {
            this.database = window.firebase.database();
            this.isFirebaseReady = true;
            this.setupFirebaseListeners();
          }

          if (this.firebaseApp && window.firebase.auth) {
            this.auth = window.firebase.auth();
            this.auth.onAuthStateChanged((user) => {
              if (user) {
                const session = {
                  user: user.email || 'damary@gmail.com',
                  uid: user.uid,
                  role: 'admin',
                  isDemoAuth: false,
                  timestamp: Date.now()
                };
                sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(session));
              } else {
                const cur = this.getAdminSession();
                if (cur && !cur.isDemoAuth) {
                  sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
                }
              }
              this.notifyListeners('auth_change');
            });
          }
        }
      } catch (err) {
        console.warn('Firebase não inicializado, utilizando LocalStorage:', err.message);
        this.isFirebaseReady = false;
      }
    }

    setupFirebaseListeners() {
      if (!this.isFirebaseReady || !this.database) return;
      try {
        const rootRef = this.database.ref(FIREBASE_ROOT_NODE);
        this.dbRefs.root = rootRef;
        rootRef.on('value', (snapshot) => {
          const val = snapshot.val();
          if (val) {
            if (val.products) {
              const list = Array.isArray(val.products) ? val.products : Object.values(val.products);
              safeStorageSet(STORAGE_KEYS.PRODUCTS, list);
            }
            if (val.cities) {
              const list = Array.isArray(val.cities) ? val.cities : Object.values(val.cities);
              safeStorageSet(STORAGE_KEYS.CITIES, list);
            }
            if (val.coupons) {
              const list = Array.isArray(val.coupons) ? val.coupons : Object.values(val.coupons);
              safeStorageSet(STORAGE_KEYS.COUPONS, list);
            }
            if (val.settings) {
              safeStorageSet(STORAGE_KEYS.SETTINGS, val.settings);
            }
            this.notifyListeners('remote_sync');
          }
        }, (error) => {
          console.warn('Erro na escuta do Firebase Realtime Database:', error.message);
          this.isFirebaseReady = false;
        });
      } catch (e) {
        console.warn('Falha ao configurar listeners do Firebase:', e);
        this.isFirebaseReady = false;
      }
    }

    async fetchRemoteOnce() {
      if (!this.isFirebaseReady || !this.database) return false;
      try {
        const snapshot = await this.database.ref(FIREBASE_ROOT_NODE).once('value');
        const val = snapshot.val();
        if (val) {
          if (val.products) {
            const list = Array.isArray(val.products) ? val.products : Object.values(val.products);
            safeStorageSet(STORAGE_KEYS.PRODUCTS, list);
          }
          if (val.cities) {
            const list = Array.isArray(val.cities) ? val.cities : Object.values(val.cities);
            safeStorageSet(STORAGE_KEYS.CITIES, list);
          }
          if (val.coupons) {
            const list = Array.isArray(val.coupons) ? val.coupons : Object.values(val.coupons);
            safeStorageSet(STORAGE_KEYS.COUPONS, list);
          }
          if (val.settings) {
            safeStorageSet(STORAGE_KEYS.SETTINGS, val.settings);
          }
          this.notifyListeners('remote_fetch');
          return true;
        }
      } catch (err) {
        console.warn('Falha na busca ativa do Firebase:', err);
      }
      return false;
    }

    async syncAllToRemote() {
      if (!this.isFirebaseReady || !this.database) {
        return { success: false, message: 'Firebase não está conectado (usando modo local).' };
      }
      try {
        const productsList = this.getProducts();
        const productsMap = {};
        productsList.forEach(p => { productsMap[p.id] = p; });

        const citiesList = this.getCities();
        const citiesMap = {};
        citiesList.forEach(c => { citiesMap[c.id] = c; });

        const couponsList = this.getCoupons();
        const couponsMap = {};
        couponsList.forEach(c => { couponsMap[c.id] = c; });

        const settings = this.getSettings();

        await this.database.ref(FIREBASE_ROOT_NODE).set({
          products: productsMap,
          cities: citiesMap,
          coupons: couponsMap,
          settings: settings
        });

        return { success: true, count: productsList.length };
      } catch (err) {
        return { success: false, message: err.message };
      }
    }

    onDataChange(callback) {
      if (typeof callback === 'function') {
        this.listeners.add(callback);
      }
      return () => this.listeners.delete(callback);
    }

    notifyListeners(source = 'local') {
      this.listeners.forEach((fn) => {
        try {
          fn(source);
        } catch (e) {
          console.error('Erro em listener da base de dados:', e);
        }
      });
    }

    // --- PRODUTOS ---
    getProducts() {
      const items = safeJsonParse(localStorage.getItem(STORAGE_KEYS.PRODUCTS), INITIAL_PRODUCTS);
      const list = Array.isArray(items) ? items : Object.values(items || {});
      return list.map(p => {
        const hasSizesField = p.sizes !== undefined && p.sizes !== null;
        const normalizedSizes = hasSizesField ? normalizeStringList(p.sizes) : null;
        const normalizedVariacoes = normalizeStringList(p.variacoes);

        return {
          ...p,
          imagens: Array.isArray(p.imagens) ? p.imagens.filter(isValidImageUrl) : [],
          sizes: normalizedSizes,
          variacoes: normalizedVariacoes,
          precoOriginal: Math.max(0, parseFloat(p.precoOriginal) || 0),
          precoPromocional: (parseFloat(p.precoPromocional) > 0 && parseFloat(p.precoPromocional) < parseFloat(p.precoOriginal))
            ? parseFloat(p.precoPromocional)
            : 0
        };
      });
    }

    saveProduct(product) {
      if (!product || typeof product !== 'object') return false;
      const products = this.getProducts();

      const precoOrig = Math.max(0, parseFloat(product.precoOriginal) || 0);
      let precoPromo = Math.max(0, parseFloat(product.precoPromocional) || 0);
      if (precoPromo >= precoOrig) precoPromo = 0;

      const hasExplicitSizes = Array.isArray(product.sizes);
      const cleanSizes = hasExplicitSizes
        ? normalizeStringList(product.sizes)
        : normalizeStringList(product.variacoes);

      const sanitized = {
        id: product.id || 'prod-' + Date.now(),
        sku: String(product.sku || '').trim(),
        nome: String(product.nome || '').trim(),
        descricao: String(product.descricao || '').trim(),
        categoria: String(product.categoria || 'Novidades').trim(),
        precoOriginal: precoOrig,
        precoPromocional: precoPromo,
        imagens: Array.isArray(product.imagens) ? product.imagens.filter(isValidImageUrl) : [],
        sizes: cleanSizes,
        variacoes: [...cleanSizes],
        foraDeEstoque: Boolean(product.foraDeEstoque),
        novidade: Boolean(product.novidade),
        destacarEstoqueBaixo: Boolean(product.destacarEstoqueBaixo),
        estoqueBaixoQtd: Math.max(0, parseInt(product.estoqueBaixoQtd, 10) || 0)
      };

      const index = products.findIndex(p => p.id === sanitized.id);
      if (index >= 0) {
        products[index] = sanitized;
      } else {
        products.unshift(sanitized);
      }

      safeStorageSet(STORAGE_KEYS.PRODUCTS, products);

      if (this.isFirebaseReady && this.database) {
        const remotePayload = { ...sanitized };
        sanitized._remotePromise = this.database.ref(FIREBASE_ROOT_NODE + '/products/' + sanitized.id).set(remotePayload)
          .then(() => { sanitized._synced = true; return true; })
          .catch((err) => {
            console.warn('Aviso: salvo no LocalStorage, mas falhou ao gravar no Firebase:', err.message);
            sanitized._synced = false;
            return false;
          });
      } else {
        sanitized._remotePromise = Promise.resolve(false);
      }

      this.notifyListeners('save_product');
      return sanitized;
    }

    deleteProduct(id) {
      if (!id) return false;
      let products = this.getProducts();
      products = products.filter(p => p.id !== id);
      safeStorageSet(STORAGE_KEYS.PRODUCTS, products);

      if (this.isFirebaseReady && this.database) {
        this.database.ref(FIREBASE_ROOT_NODE + '/products/' + id).remove().catch((err) => {
          console.warn('Aviso: excluído no LocalStorage, mas falhou no Firebase:', err.message);
        });
      }

      this.notifyListeners('delete_product');
      return true;
    }

    // --- CIDADES / TAXAS DE ENTREGA ---
    getCities() {
      const items = safeJsonParse(localStorage.getItem(STORAGE_KEYS.CITIES), INITIAL_CITIES);
      return Array.isArray(items) ? items : Object.values(items || {});
    }

    saveCity(city) {
      if (!city || !city.nome) return false;
      const cities = this.getCities();
      const sanitized = {
        id: city.id || 'city-' + Date.now(),
        nome: String(city.nome).trim(),
        taxa: Math.max(0, parseFloat(city.taxa) || 0)
      };

      const index = cities.findIndex(c => c.id === sanitized.id);
      if (index >= 0) {
        cities[index] = sanitized;
      } else {
        cities.push(sanitized);
      }

      safeStorageSet(STORAGE_KEYS.CITIES, cities);
      if (this.isFirebaseReady && this.database) {
        this.database.ref(FIREBASE_ROOT_NODE + '/cities/' + sanitized.id).set(sanitized).catch(() => {});
      }

      this.notifyListeners('save_city');
      return sanitized;
    }

    deleteCity(id) {
      if (!id) return false;
      let cities = this.getCities();
      cities = cities.filter(c => c.id !== id);
      safeStorageSet(STORAGE_KEYS.CITIES, cities);

      if (this.isFirebaseReady && this.database) {
        this.database.ref(FIREBASE_ROOT_NODE + '/cities/' + id).remove().catch(() => {});
      }

      this.notifyListeners('delete_city');
      return true;
    }

    // --- CUPONS DE DESCONTO ---
    getCoupons() {
      const items = safeJsonParse(localStorage.getItem(STORAGE_KEYS.COUPONS), INITIAL_COUPONS);
      return Array.isArray(items) ? items : Object.values(items || {});
    }

    saveCoupon(coupon) {
      if (!coupon || !coupon.codigo) return false;
      const coupons = this.getCoupons();
      const sanitized = {
        id: coupon.id || 'cup-' + Date.now(),
        codigo: String(coupon.codigo).trim().toUpperCase(),
        tipo: coupon.tipo === 'fixo' ? 'fixo' : 'percentual',
        valor: Math.max(0, parseFloat(coupon.valor) || 0),
        ativo: coupon.ativo !== false
      };

      const index = coupons.findIndex(c => c.id === sanitized.id);
      if (index >= 0) {
        coupons[index] = sanitized;
      } else {
        coupons.push(sanitized);
      }

      safeStorageSet(STORAGE_KEYS.COUPONS, coupons);
      if (this.isFirebaseReady && this.database) {
        this.database.ref(FIREBASE_ROOT_NODE + '/coupons/' + sanitized.id).set(sanitized).catch(() => {});
      }

      this.notifyListeners('save_coupon');
      return sanitized;
    }

    deleteCoupon(id) {
      if (!id) return false;
      let coupons = this.getCoupons();
      coupons = coupons.filter(c => c.id !== id);
      safeStorageSet(STORAGE_KEYS.COUPONS, coupons);

      if (this.isFirebaseReady && this.database) {
        this.database.ref(FIREBASE_ROOT_NODE + '/coupons/' + id).remove().catch(() => {});
      }

      this.notifyListeners('delete_coupon');
      return true;
    }

    validateCoupon(code, subtotalInCents) {
      if (!code || typeof code !== 'string') return { valid: false, message: 'Informe o código do cupom.' };
      const normalized = code.trim().toUpperCase();
      const coupons = this.getCoupons();
      const coupon = coupons.find(c => c.codigo.toUpperCase() === normalized && c.ativo);

      if (!coupon) {
        return { valid: false, message: 'Cupom inválido ou expirado.' };
      }

      let discountInCents = 0;
      if (coupon.tipo === 'percentual') {
        const pct = Math.min(100, Math.max(0, coupon.valor));
        discountInCents = Math.round((subtotalInCents * pct) / 100);
      } else {
        discountInCents = Math.min(subtotalInCents, Math.round(coupon.valor * 100));
      }

      return {
        valid: true,
        coupon,
        discountInCents,
        message: `Cupom ${coupon.codigo} aplicado com sucesso!`
      };
    }

    // --- CONFIGURAÇÕES DA LOJA ---
    getSettings() {
      return safeJsonParse(localStorage.getItem(STORAGE_KEYS.SETTINGS), INITIAL_SETTINGS);
    }

    saveSettings(settings) {
      if (!settings || typeof settings !== 'object') return false;
      const current = this.getSettings();
      const sanitized = {
        nomeLoja: String(settings.nomeLoja || current.nomeLoja || 'da Mary').trim(),
        whatsapp: String(settings.whatsapp || '').replace(/\D/g, ''),
        mensagemBoasVindas: String(settings.mensagemBoasVindas || current.mensagemBoasVindas).trim(),
        avisoEmbalagem: String(settings.avisoEmbalagem || current.avisoEmbalagem).trim()
      };

      if (sanitized.whatsapp && (sanitized.whatsapp.length === 10 || sanitized.whatsapp.length === 11)) {
        sanitized.whatsapp = '55' + sanitized.whatsapp;
      }

      safeStorageSet(STORAGE_KEYS.SETTINGS, sanitized);
      if (this.isFirebaseReady && this.database) {
        this.database.ref(FIREBASE_ROOT_NODE + '/settings').set(sanitized).catch(() => {});
      }

      this.notifyListeners('save_settings');
      return sanitized;
    }

    // --- AUTENTICAÇÃO ADMINISTRATIVA (Firebase Auth + Fallback Local) ---
    async adminLogin(usuario, senha) {
      const u = String(usuario || '').trim();
      const s = String(senha || '').trim();

      // 1. Tenta autenticação real com Firebase Auth se configurado
      if (this.auth) {
        try {
          const userCredential = await this.auth.signInWithEmailAndPassword(u, s);
          const session = {
            user: userCredential.user.email || u,
            uid: userCredential.user.uid,
            role: 'admin',
            isDemoAuth: false,
            timestamp: Date.now()
          };
          sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(session));
          return { success: true, session, isFirebase: true };
        } catch (firebaseErr) {
          console.warn('Falha no Firebase Auth:', firebaseErr.message);
          let errorMsg = 'Falha no login.';
          if (
            firebaseErr.code === 'auth/user-not-found' ||
            firebaseErr.code === 'auth/wrong-password' ||
            firebaseErr.code === 'auth/invalid-credential'
          ) {
            errorMsg = 'E-mail ou senha incorretos.';
          } else if (firebaseErr.code === 'auth/network-request-failed') {
            errorMsg = 'Sem conexão com a internet. Verifique sua rede.';
          } else if (firebaseErr.message) {
            errorMsg = firebaseErr.message;
          }
          return { success: false, message: errorMsg };
        }
      }

      // 2. Caso o Firebase Auth não esteja disponível (offline ou SDK bloqueado)
      return { success: false, message: 'Não foi possível conectar ao Firebase Authentication. Verifique sua conexão com a internet.' };
    }

    getAdminSession() {
      return safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION), null);
    }

    async adminLogout() {
      if (this.auth) {
        try {
          await this.auth.signOut();
        } catch (e) {
          console.warn('Erro ao deslogar do Firebase:', e);
        }
      }
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      this.notifyListeners('auth_logout');
    }
  }

  // Instância global única e utilitários
  window.DAMARY_CATEGORIES = STORE_CATEGORIES;
  window.DAMARY_STANDARD_SIZES = STANDARD_SIZES;
  window.DAMARY_NUMERIC_SIZES = NUMERIC_SIZES;
  window.DB = new StoreDatabase();
  window.damaryEscapeHtml = escapeHtml;
  window.damaryIsValidImageUrl = isValidImageUrl;
  window.damaryGetProductSizes = getProductSizes;

})(window);
