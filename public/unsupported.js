/* Pip's Wind-Ups — classic compatibility bootstrap (ES5 syntax only).
 *
 * Loaded in index.html as a CLASSIC script before the module bundle, so it runs
 * first on every browser, also one that cannot parse the bundle. It probes what
 * the game needs (floor: Safari/iOS 15, Chrome/Edge 111, Firefox 114). When a
 * probe fails it sets window.__PIP_UNSUPPORTED__ (src/main.js then does not
 * start) and shows #unsupported instead of #loading.
 *
 * Keep this file strictly ES5: tools/compat-lint.mjs parses it as ES5.
 */
(function () {
  'use strict';

  var FLOOR = 'Chrome/Edge 111+, Firefox 114+, Safari 15+ (iPhone/iPad: iOS 15+)';

  var MESSAGES = {
    nl: {
      title: 'Je browser heeft een update nodig',
      text: 'Pip’s Wind-Ups is een 3D-spel en heeft een moderne browser met WebGL 2 nodig. Gebruik ' + FLOOR + '. Op dit apparaat kan de 3D-versie niet starten.',
      detail: 'Ontbrekende ondersteuning'
    },
    fr: {
      title: 'Votre navigateur doit être mis à jour',
      text: 'Pip’s Wind-Ups est un jeu 3D qui nécessite un navigateur moderne avec WebGL 2. Utilisez ' + FLOOR + '. Sur cet appareil, la version 3D ne peut pas démarrer.',
      detail: 'Support manquant'
    },
    de: {
      title: 'Dein Browser braucht ein Update',
      text: 'Pip’s Wind-Ups ist ein 3D-Spiel und benötigt einen modernen Browser mit WebGL 2. Nutze ' + FLOOR + '. Auf diesem Gerät kann die 3D-Version nicht starten.',
      detail: 'Fehlende Unterstützung'
    },
    en: {
      title: 'Your browser needs an update',
      text: 'Pip’s Wind-Ups is a 3D game and needs a modern browser with WebGL 2. Use ' + FLOOR + '. The 3D version cannot start on this device.',
      detail: 'Missing support'
    },
    es: {
      title: 'Tu navegador necesita una actualización',
      text: 'Pip’s Wind-Ups es un juego 3D y necesita un navegador moderno con WebGL 2. Usa ' + FLOOR + '. En este dispositivo la versión 3D no puede arrancar.',
      detail: 'Falta compatibilidad'
    },
    pt: {
      title: 'Seu navegador precisa de atualização',
      text: 'Pip’s Wind-Ups é um jogo 3D e precisa de um navegador moderno com WebGL 2. Use ' + FLOOR + '. Neste aparelho a versão 3D não consegue iniciar.',
      detail: 'Suporte ausente'
    },
    it: {
      title: 'Il tuo browser va aggiornato',
      text: 'Pip’s Wind-Ups è un gioco 3D e richiede un browser moderno con WebGL 2. Usa ' + FLOOR + '. Su questo dispositivo la versione 3D non può partire.',
      detail: 'Supporto mancante'
    },
    pl: {
      title: 'Przeglądarka wymaga aktualizacji',
      text: 'Pip’s Wind-Ups to gra 3D i potrzebuje nowoczesnej przeglądarki z WebGL 2. Użyj: ' + FLOOR + '. Na tym urządzeniu wersja 3D nie może się uruchomić.',
      detail: 'Brakuje obsługi'
    },
    tr: {
      title: 'Tarayıcının güncellenmesi gerekiyor',
      text: 'Pip’s Wind-Ups bir 3D oyundur ve WebGL 2 destekli modern bir tarayıcı ister. Şunu kullan: ' + FLOOR + '. Bu cihazda 3D sürüm açılamıyor.',
      detail: 'Eksik destek'
    },
    id: {
      title: 'Browser perlu diperbarui',
      text: 'Pip’s Wind-Ups adalah game 3D dan memerlukan browser modern dengan WebGL 2. Gunakan ' + FLOOR + '. Di perangkat ini versi 3D tidak bisa dijalankan.',
      detail: 'Dukungan yang kurang'
    },
    ru: {
      title: 'Нужно обновить браузер',
      text: 'Pip’s Wind-Ups — это 3D-игра, ей нужен современный браузер с WebGL 2. Используйте ' + FLOOR + '. На этом устройстве 3D-версия не запускается.',
      detail: 'Не поддерживается'
    },
    ar: {
      title: 'متصفحك يحتاج إلى تحديث',
      text: 'Pip’s Wind-Ups لعبة ثلاثية الأبعاد وتحتاج إلى متصفح حديث يدعم WebGL 2. استخدم ' + FLOOR + '. لا يمكن تشغيل النسخة ثلاثية الأبعاد على هذا الجهاز.',
      detail: 'دعم مفقود'
    },
    hi: {
      title: 'आपके ब्राउज़र को अपडेट चाहिए',
      text: 'Pip’s Wind-Ups एक 3D खेल है और इसे WebGL 2 वाला नया ब्राउज़र चाहिए। ' + FLOOR + ' इस्तेमाल करें। इस डिवाइस पर 3D संस्करण शुरू नहीं हो सकता।',
      detail: 'यह सुविधा नहीं है'
    },
    zh: {
      title: '浏览器需要更新',
      text: 'Pip’s Wind-Ups 是一款 3D 游戏，需要支持 WebGL 2 的新版浏览器。请使用 ' + FLOOR + '。这台设备无法运行 3D 版本。',
      detail: '缺少支持'
    },
    ja: {
      title: 'ブラウザの こうしんが 必要です',
      text: 'Pip’s Wind-Ups は 3D ゲームで、WebGL 2 に対応した新しいブラウザが必要です。' + FLOOR + ' をお使いください。この端末では 3D 版を起動できません。',
      detail: '対応していない機能'
    },
    ko: {
      title: '브라우저를 업데이트해야 해요',
      text: 'Pip’s Wind-Ups는 3D 게임이라 WebGL 2를 지원하는 최신 브라우저가 필요합니다. ' + FLOOR + '를 사용해 주세요. 이 기기에서는 3D 버전을 시작할 수 없습니다.',
      detail: '지원되지 않는 기능'
    }
  };

  // Syntax probes: new Function() only parses, so a browser without the
  // feature throws SyntaxError here. The names mention the Safari version
  // that introduced the feature. Static class fields/blocks (16.4) are NOT
  // probed: the build lowers them (build.target safari15), so iOS 15 can run.
  var SYNTAX_PROBES = [
    ['optional chaining (13.1+)', 'var x = a?.b;'],
    ['nullish coalescing (13.1+)', 'var x = a ?? b;'],
    ['logical assignment (14+)', 'var x; x ||= 1;'],
    ['class fields (14.1+)', 'class A { x = 1; }'],
    ['private class fields (14.1+)', 'class A { #x = 1; }'],
    ['private methods (15+)', 'class A { #m() {} }'],
    ['private brand checks (15+)', 'class A { #x; static h(o) { return #x in o; } }']
  ];

  function detectLocale() {
    var lang = 'en';
    try {
      var list = navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || 'en'];
      lang = String(list[0] || 'en').toLowerCase().slice(0, 2);
    } catch (e) {
      lang = 'en';
    }
    return MESSAGES[lang] ? lang : 'en';
  }

  function probeSyntax(source) {
    try {
      new Function(source);
      return true;
    } catch (e) {
      return false;
    }
  }

  function collectFailures() {
    var failures = [];
    var i;
    try {
      if (!('noModule' in document.createElement('script'))) failures.push('ES modules (10.1+)');
    } catch (e) { failures.push('ES modules (10.1+)'); }
    for (i = 0; i < SYNTAX_PROBES.length; i++) {
      if (!probeSyntax(SYNTAX_PROBES[i][1])) failures.push(SYNTAX_PROBES[i][0]);
    }
    try {
      var canvas = document.createElement('canvas');
      if (typeof canvas.getContext !== 'function' || !canvas.getContext('webgl2')) failures.push('WebGL 2 (15+)');
    } catch (e) { failures.push('WebGL 2 (15+)'); }
    try {
      if (!('PointerEvent' in window)) failures.push('Pointer Events (13+)');
    } catch (e) { failures.push('Pointer Events (13+)'); }
    try {
      if (!('ResizeObserver' in window)) failures.push('ResizeObserver (13.1+)');
    } catch (e) { failures.push('ResizeObserver (13.1+)'); }
    try {
      if (typeof document.createElement('div').replaceChildren !== 'function') failures.push('Element.replaceChildren (14+)');
    } catch (e) { failures.push('Element.replaceChildren (14+)'); }
    try {
      if (typeof window.matchMedia !== 'function') failures.push('matchMedia');
      else if (typeof window.matchMedia('(min-width: 0px)').addEventListener !== 'function') failures.push('MediaQueryList.addEventListener (14+)');
    } catch (e) { failures.push('MediaQueryList.addEventListener (14+)'); }
    try {
      if (typeof window.Promise !== 'function') failures.push('Promise');
    } catch (e) { failures.push('Promise'); }
    return failures;
  }

  function showUnsupported(failures) {
    // Set the flag FIRST: src/main.js must never boot, even if the DOM
    // update below fails for any reason.
    window.__PIP_UNSUPPORTED__ = true;
    var msg = MESSAGES[detectLocale()];
    try {
      var loading = document.getElementById('loading');
      var unsupported = document.getElementById('unsupported');
      if (loading && loading.classList) loading.classList.add('is-hidden');
      if (unsupported) {
        if (unsupported.classList) unsupported.classList.remove('is-hidden');
        if (detectLocale() === 'ar') unsupported.setAttribute('dir', 'rtl');
        var title = unsupported.getElementsByTagName('h1')[0];
        var text = unsupported.getElementsByTagName('p')[0];
        if (title) title.textContent = msg.title;
        if (text) text.textContent = msg.text;
        var detail = document.getElementById('unsupported-detail');
        if (!detail) {
          detail = document.createElement('p');
          detail.id = 'unsupported-detail';
          detail.className = 'unsupported-detail';
          unsupported.appendChild(detail);
        }
        detail.textContent = msg.detail + ': ' + failures.join(', ');
      }
    } catch (e) {
      if (window.console && typeof window.console.warn === 'function') {
        window.console.warn('Wind-Ups: could not show the unsupported message.', e);
      }
    }
  }

  var failures = collectFailures();
  if (failures.length > 0) showUnsupported(failures);
})();
