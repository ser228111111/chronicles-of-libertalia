/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  ХРОНИКИ ЛИБЕРТАЛИИ · engine.js  (ФИНАЛЬНАЯ ВЕРСИЯ · ПОЧИНЕН ЗАПУСК ОБУЧЕНИЯ)
 * ═══════════════════════════════════════════════════════════════════════════
 *  Что исправлено в этой версии:
 *   1. Акт 0 ищется во ВСЕХ возможных ключах window.LibertaliaGame:
 *      tutorial, act0, act_0, actZero, acts[0], acts.tutorial, data.tutorial,
 *      story.tutorial, tutorialAct, firstVoyage — и перепроверяется в момент
 *      клика (данные могли подгрузиться позже движка).
 *   2. Клик по ЛЮБОЙ кнопке Акта 0 перехватывается делегированным слушателем
 *      в фазе capture: по id, data-act="0" / "tutorial" / "act0",
 *      data-action="act0", а также по тексту «Первый рейс» / «Обучение» /
 *      «Акт 0». Дополнительно прямые слушатели навешиваются на найденные узлы.
 *   3. Экран каюты ищется как #hub-screen, #screen-cabin, #cabin-screen,
 *      #hero-select, .screen-cabin — если его нет, он создаётся. Сетка героев
 *      ищется как #hero-grid, #hub-grid, #hero-cards, .hero-grid.
 *   4. В режиме Обучения рисуются ровно 3 карточки (tut_01 Тоби,
 *      tut_02 Капитан Дюваль, tut_03 Инспектор Моро) с 2 тумблерами каждая,
 *      портретами из assets и прогрессом, отдельным от саги.
 *   5. «Начать плавание» берёт сцены строго из манифеста текущего акта.
 *   6. Если tutorial не найден — понятный console.error со списком ключей.
 *
 *  Сохранено: тумблеры без спойлеров, requires-домино, автоподмена картинок,
 *  журнал-дерево, вкладка ассетов с реальными пробами, раздельный звук
 *  с анти-спамом 80 мс, пропуск/ускорение, автосохранение и сброс.
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function () {
    "use strict";

    /* ====================================================================== */
    /* 0. ПРОСТРАНСТВО ИМЁН, КОНСТАНТЫ, БЕЗОПАСНЫЕ ХЕЛПЕРЫ                     */
    /* ====================================================================== */

    window.LibertaliaGame = window.LibertaliaGame || {};
    const LG = window.LibertaliaGame;

    const RealAudioContext = window.AudioContext || window.webkitAudioContext || null;

    const STORAGE_KEY = "libertalia_save_v2";
    const SAVE_DEBOUNCE_MS = 150;
    const TOAST_LIFE_MS = 3600;
    const TYPE_SPEED_CPS = 30;
    const FAST_MULTIPLIER = 3;
    const SKIP_DELAY_MS = 240;
    const BRANCH_DELAY_MS = 420;
    const ANTI_SPAM_MS = 80;
    const MAX_CLICK_VOICES = 3;
    const MUSIC_BUS_LEVEL = 0.16;
    const SFX_BUS_LEVEL = 0.5;
    const NOTE_INTERVAL_SEC = 0.92;
    const CREAK_MIN_MS = 11000;
    const CREAK_MAX_MS = 21000;

    const RATIO_PORTRAIT = "3:4";
    const RATIO_WIDE = "16:9";
    const EMOTIONS = ["neutral", "angry", "fear", "triumph"];

    const ACT_TUTORIAL = 0;
    const ACT_SAGA = 1;

    const ENDING_TYPE_LABELS = {
        bad: "Дурная",
        gray: "Серая",
        good: "Светлая",
        true: "Истинная",
        secret: "Тайная"
    };

    const CATEGORY_LABELS = {
        hero: "Портреты героев",
        npc_single: "Одиночные NPC",
        npc_crowd: "Толпа / отряды",
        background: "Фоны локаций",
        cg: "CG-сцены и концовки"
    };

    const ACT_TITLES = {
        0: "Акт 0 «Первый рейс» — Сен-Мало, 1690 · обучение",
        1: "Акт 1 «Хроники Либерталии» — 1690–1705, кругосветный путь"
    };

    const TUTORIAL_FALLBACK_NAMES = {
        tut_01: "Тоби",
        tut_02: "Капитан Дюваль",
        tut_03: "Инспектор Моро"
    };

    const BG_MOOD_MAP = {
        bg_saint_malo: "dawn",
        bg_london_docks: "fog",
        bg_tavern: "deck_night",
        bg_ship_hold: "deck_night",
        bg_deck_calm: "dawn",
        bg_ocean_storm: "storm",
        bg_plantation: "dawn",
        bg_port_royal: "dawn",
        bg_cape_hope: "storm",
        bg_calcutta: "fog",
        bg_coral_reefs: "dawn",
        bg_madagascar_jungle: "fog",
        bg_sacred_cave: "deck_night",
        bg_libertalia_bay: "dawn",
        bg_libertalia_square: "dawn",
        bg_shipyard_fort: "fog",
        bg_prison: "deck_night",
        bg_captain_cabin: "deck_night",
        bg_armory: "storm",
        bg_night_beach: "deck_night"
    };

    /** Призрачный элемент: любые записи в отсутствующий DOM безвредны. */
    const ghostEl = document.createElement("div");

    let initialized = false;
    let dom = {};
    let screenEls = { acts: null, hub: null, scene: null };
    let currentScreen = "acts";
    let openModalName = null;
    let journalFilter = "all";
    let saveTimer = 0;
    let actClickGuard = 0;

    /**
     * Возвращает первый существующий элемент по списку селекторов.
     * @param {string[]} selectors Селекторы.
     * @returns {HTMLElement|null}
     */
    function firstEl(selectors) {
        for (let i = 0; i < selectors.length; i++) {
            let found = null;
            try {
                found = document.querySelector(selectors[i]);
            } catch (err) {
                found = null;
            }
            if (found) {
                return found;
            }
        }
        return null;
    }

    /**
     * Собирает уникальные элементы по списку селекторов.
     * @param {string[]} selectors Селекторы.
     * @returns {HTMLElement[]}
     */
    function allEls(selectors) {
        const out = [];
        for (let i = 0; i < selectors.length; i++) {
            let list = null;
            try {
                list = document.querySelectorAll(selectors[i]);
            } catch (err) {
                list = null;
            }
            if (!list) {
                continue;
            }
            for (let j = 0; j < list.length; j++) {
                if (out.indexOf(list[j]) === -1) {
                    out.push(list[j]);
                }
            }
        }
        return out;
    }

    /**
     * Нормализует текст узла для поиска по надписи.
     * @param {Element} el Узел.
     * @returns {string}
     */
    function nodeText(el) {
        return (el.textContent || "").toLowerCase().replace(/\s+/g, " ").trim();
    }

    /* ====================================================================== */
    /* 1. БЕСШУМНАЯ ПЕСОЧНИЦА ДЛЯ НАСЛЕДИЯ-КАРКАСА ШАГА 1                      */
    /* ====================================================================== */

    function createSilentParam() {
        return {
            value: 0,
            setValueAtTime: function () { return this; },
            linearRampToValueAtTime: function () { return this; },
            exponentialRampToValueAtTime: function () { return this; },
            setTargetAtTime: function () { return this; },
            cancelScheduledValues: function () { return this; }
        };
    }

    function createSilentNode() {
        return {
            gain: createSilentParam(),
            frequency: createSilentParam(),
            Q: createSilentParam(),
            type: "sine",
            buffer: null,
            loop: false,
            connect: function (target) { return target; },
            disconnect: function () { return undefined; },
            start: function () { return undefined; },
            stop: function () { return undefined; }
        };
    }

    function createSilentAudioContext() {
        return {
            currentTime: 0,
            sampleRate: 44100,
            state: "running",
            destination: createSilentNode(),
            resume: function () { return Promise.resolve(); },
            createGain: function () { return createSilentNode(); },
            createOscillator: function () { return createSilentNode(); },
            createBiquadFilter: function () { return createSilentNode(); },
            createBufferSource: function () { return createSilentNode(); },
            createBuffer: function (channels, length) {
                const data = new Float32Array(length);
                return { getChannelData: function () { return data; } };
            }
        };
    }

    function installLegacyAudioSandbox() {
        if (!LG.ui) {
            return;
        }
        function SilentContext() {
            return createSilentAudioContext();
        }
        window.AudioContext = SilentContext;
        window.webkitAudioContext = SilentContext;
    }

    /* ====================================================================== */
    /* 2. МАНИФЕСТЫ: ПОИСК АКТА 0 ВО ВСЕХ ВОЗМОЖНЫХ КЛЮЧАХ                     */
    /* ====================================================================== */

    /** @type {Object.<string, Object>} Словарь ассетов. */
    let assets = {};

    /** Найденные манифесты по актам. */
    const manifests = { 0: null, 1: null };

    /** Откуда взят манифест (для диагностики). */
    const manifestSource = { 0: "—", 1: "—" };

    const allScenes = {};
    const allEndings = {};
    const endingAct = {};
    const endingOrder = [];
    const allHeroes = {};
    const heroOrder = { 0: [], 1: [] };
    const choiceToggleMap = {};
    const syntheticEndingScene = {};

    /**
     * Проверяет, что объект похож на манифест акта.
     * @param {*} candidate Кандидат.
     * @returns {boolean}
     */
    function looksLikeManifest(candidate) {
        if (!candidate || typeof candidate !== "object") {
            return false;
        }
        const hasHeroes = candidate.heroes && typeof candidate.heroes === "object" && Object.keys(candidate.heroes).length > 0;
        const hasScenes = candidate.scenes && typeof candidate.scenes === "object" && Object.keys(candidate.scenes).length > 0;
        return Boolean(hasHeroes && hasScenes);
    }

    /**
     * Ищет манифест акта по всем известным ключам и вложенным контейнерам.
     * @param {number} act Номер акта.
     * @returns {{manifest:Object|null, source:string}}
     */
    function findManifest(act) {
        const directKeys = act === ACT_TUTORIAL
            ? ["tutorial", "act0", "act_0", "actZero", "tutorialAct", "actTutorial", "firstVoyage", "tutorialData", "act0Data"]
            : ["mainSaga", "act1", "act_1", "actOne", "saga", "mainStory", "act1Data", "sagaData"];

        for (let i = 0; i < directKeys.length; i++) {
            const key = directKeys[i];
            if (looksLikeManifest(LG[key])) {
                return { manifest: LG[key], source: "LibertaliaGame." + key };
            }
        }

        const containers = ["acts", "act", "story", "data", "chapters", "storyData", "actsData"];
        const innerKeys = act === ACT_TUTORIAL
            ? ["0", "tutorial", "act0", "act_0", "firstVoyage"]
            : ["1", "mainSaga", "act1", "act_1", "saga"];

        for (let c = 0; c < containers.length; c++) {
            const box = LG[containers[c]];
            if (!box) {
                continue;
            }
            if (Array.isArray(box) && looksLikeManifest(box[act])) {
                return { manifest: box[act], source: "LibertaliaGame." + containers[c] + "[" + act + "]" };
            }
            if (typeof box === "object") {
                for (let k = 0; k < innerKeys.length; k++) {
                    if (looksLikeManifest(box[innerKeys[k]])) {
                        return { manifest: box[innerKeys[k]], source: "LibertaliaGame." + containers[c] + "." + innerKeys[k] };
                    }
                }
            }
        }

        const rootKeys = Object.keys(LG);
        for (let r = 0; r < rootKeys.length; r++) {
            const value = LG[rootKeys[r]];
            if (!looksLikeManifest(value)) {
                continue;
            }
            const declaredAct = typeof value.act === "number" ? value.act : (typeof value.actNumber === "number" ? value.actNumber : null);
            if (declaredAct === act) {
                return { manifest: value, source: "LibertaliaGame." + rootKeys[r] + " (act=" + act + ")" };
            }
            const id = String(value.id || "").toLowerCase();
            if (act === ACT_TUTORIAL && (id === "act_0" || id === "act0" || id === "tutorial")) {
                return { manifest: value, source: "LibertaliaGame." + rootKeys[r] + " (id=" + id + ")" };
            }
            if (act === ACT_SAGA && (id === "act_1" || id === "act1" || id === "mainsaga")) {
                return { manifest: value, source: "LibertaliaGame." + rootKeys[r] + " (id=" + id + ")" };
            }
        }

        return { manifest: null, source: "—" };
    }

    /**
     * Нормализует ключ героя концовки.
     * @param {Object} ending Концовка.
     * @returns {string}
     */
    function endingHeroId(ending) {
        return ending.heroId || ending.hero || "global";
    }

    /**
     * Регистрирует манифест в объединённых реестрах.
     * @param {Object} manifest Манифест.
     * @param {number} act Номер акта.
     * @returns {void}
     */
    function registerManifest(manifest, act) {
        const order = manifest.heroOrder && manifest.heroOrder.length
            ? manifest.heroOrder.slice()
            : Object.keys(manifest.heroes);

        heroOrder[act] = [];
        for (let i = 0; i < order.length; i++) {
            const heroId = order[i];
            const hero = manifest.heroes[heroId];
            if (!hero) {
                continue;
            }
            hero.act = act;
            if (!hero.toggles) {
                hero.toggles = [];
            }
            if (!hero.endings) {
                hero.endings = [];
            }
            if (!hero.name) {
                hero.name = TUTORIAL_FALLBACK_NAMES[heroId] || heroId;
            }
            if (!hero.accent) {
                hero.accent = act === ACT_TUTORIAL ? "#46d6ae" : "#e8b54d";
            }
            allHeroes[heroId] = hero;
            heroOrder[act].push(heroId);
        }

        const sceneIds = Object.keys(manifest.scenes || {});
        for (let s = 0; s < sceneIds.length; s++) {
            allScenes[sceneIds[s]] = manifest.scenes[sceneIds[s]];
        }

        const eOrder = manifest.endingOrder && manifest.endingOrder.length
            ? manifest.endingOrder.slice()
            : Object.keys(manifest.endings || {});
        for (let e = 0; e < eOrder.length; e++) {
            const endingId = eOrder[e];
            const ending = (manifest.endings || {})[endingId];
            if (!ending) {
                continue;
            }
            allEndings[endingId] = ending;
            endingAct[endingId] = act;
            if (endingOrder.indexOf(endingId) === -1) {
                endingOrder.push(endingId);
            }
        }
    }

    /**
     * Перечитывает манифесты из window.LibertaliaGame (данные могли прийти позже).
     * @returns {boolean} True, если набор героев изменился.
     */
    function refreshManifests() {
        assets = LG.assets && typeof LG.assets === "object" ? LG.assets : {};
        const before = Object.keys(allHeroes).length;

        for (let act = 0; act <= 1; act++) {
            const found = findManifest(act);
            if (found.manifest && manifests[act] !== found.manifest) {
                manifests[act] = found.manifest;
                manifestSource[act] = found.source;
                registerManifest(found.manifest, act);
            }
        }

        buildSyntheticEndingScenes();
        const after = Object.keys(allHeroes).length;
        return after !== before;
    }

    /**
     * Создаёт терминальные сцены для концовок без авторской сцены.
     * @returns {void}
     */
    function buildSyntheticEndingScenes() {
        for (let e = 0; e < endingOrder.length; e++) {
            const endingId = endingOrder[e];
            const ending = allEndings[endingId];
            if (!ending) {
                continue;
            }
            const syntheticId = "auto_" + endingId;
            syntheticEndingScene[endingId] = syntheticId;
            allScenes[syntheticId] = {
                id: syntheticId,
                location: "Финал рейса · " + (ending.title || "печать"),
                bg: ending.bg,
                left: { kind: "none", asset: null, name: "" },
                emotion: ending.emotion || "neutral",
                cg: ending.cg,
                lines: [{ who: "Летописец", text: ending.text || ending.quote || "Печать сломана." }],
                ending: endingId
            };
        }
    }

    /**
     * Разрешает цель перехода: сначала сцены ТЕКУЩЕГО акта, затем общие.
     * @param {string} target Ключ сцены или концовки.
     * @returns {Object|null}
     */
    function resolveScene(target) {
        if (!target) {
            return null;
        }
        const manifest = manifests[Scene.act];
        if (manifest && manifest.scenes && manifest.scenes[target]) {
            return manifest.scenes[target];
        }
        if (allScenes[target]) {
            return allScenes[target];
        }
        if (allEndings[target] && syntheticEndingScene[target]) {
            return allScenes[syntheticEndingScene[target]];
        }
        return null;
    }

    /**
     * Печатает понятную диагностику, если манифест акта не найден.
     * @param {number} act Номер акта.
     * @returns {void}
     */
    function reportMissingManifest(act) {
        const keys = Object.keys(window.LibertaliaGame);
        const label = act === ACT_TUTORIAL ? "Акт 0 «Первый рейс» (Обучение)" : "Акт 1 «Хроники Либерталии»";
        console.error(
            "[Хроники Либерталии] Не найден манифест " + label + ".\n" +
            "Ожидались ключи: " + (act === ACT_TUTORIAL
                ? "tutorial / act0 / act_0 / acts[0] / acts.tutorial / data.tutorial"
                : "mainSaga / act1 / act_1 / acts[1]") + ".\n" +
            "Сейчас в window.LibertaliaGame есть ключи: [" + keys.join(", ") + "].\n" +
            "Проверьте, что файл " + (act === ACT_TUTORIAL ? "data_assets_tutorial.js" : "data_main_story.js") +
            " подключён в index.html ДО engine.js и не упал с ошибкой."
        );
        toast(
            act === ACT_TUTORIAL
                ? "Обучение не загружено: нет данных Акта 0 (см. консоль)"
                : "Сага не загружена: нет данных Акта 1 (см. консоль)",
            "warn"
        );
    }

    /* ====================================================================== */
    /* 3. СОСТОЯНИЕ И СОХРАНЕНИЕ                                               */
    /* ====================================================================== */

    function freshHeroState(heroId) {
        const hero = allHeroes[heroId];
        const toggles = {};
        if (hero && hero.toggles) {
            for (let i = 0; i < hero.toggles.length; i++) {
                const toggle = hero.toggles[i];
                const unlocked = [];
                for (let p = 0; p < toggle.options.length; p++) {
                    unlocked.push(false);
                }
                toggles[toggle.id] = { revealed: false, current: 0, unlocked: unlocked };
            }
        }
        return { toggles: toggles, endings: [], seen: [], voyages: 0 };
    }

    function freshState() {
        return {
            version: 2,
            settings: { hints: false, music: true, sfx: true, musicVol: 60, sfxVol: 80, muted: false },
            selectedAct: ACT_TUTORIAL,
            selectedHero: { 0: "tut_01", 1: "hero_01" },
            heroes: {},
            endings: [],
            voyageCount: 0
        };
    }

    let State = freshState();

    function toggleHasAlternative(record) {
        if (!record || !record.unlocked) {
            return false;
        }
        for (let p = 1; p < record.unlocked.length; p++) {
            if (record.unlocked[p]) {
                return true;
            }
        }
        return false;
    }

    function normalizeToggleRecord(record) {
        const revealed = toggleHasAlternative(record);
        record.revealed = revealed;
        record.unlocked[0] = revealed;
        let current = parseInt(record.current, 10) || 0;
        if (current < 0 || current >= record.unlocked.length) {
            current = 0;
        }
        if (!record.unlocked[current]) {
            current = 0;
        }
        record.current = current;
    }

    /**
     * Валидирует выбор героя отдельно для обучения и саги.
     * @returns {void}
     */
    function validateSelections() {
        for (let act = 0; act <= 1; act++) {
            const order = heroOrder[act];
            if (!order || !order.length) {
                continue;
            }
            const chosen = State.selectedHero[act];
            if (!allHeroes[chosen] || allHeroes[chosen].act !== act) {
                State.selectedHero[act] = order[0];
            }
        }
        if (State.selectedAct !== ACT_TUTORIAL && State.selectedAct !== ACT_SAGA) {
            State.selectedAct = ACT_TUTORIAL;
        }
        if (!heroOrder[State.selectedAct] || !heroOrder[State.selectedAct].length) {
            State.selectedAct = heroOrder[ACT_TUTORIAL].length ? ACT_TUTORIAL : ACT_SAGA;
        }
    }

    function loadState() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.version === 2) {
                    State.settings = Object.assign(freshState().settings, parsed.settings || {});
                    State.settings.hints = Boolean(State.settings.hints);
                    State.selectedAct = parsed.selectedAct === ACT_SAGA ? ACT_SAGA : ACT_TUTORIAL;
                    State.selectedHero = Object.assign({ 0: "tut_01", 1: "hero_01" }, parsed.selectedHero || {});
                    State.endings = Array.isArray(parsed.endings) ? parsed.endings : [];
                    State.voyageCount = parsed.voyageCount || 0;
                    State.heroes = parsed.heroes || {};
                }
            }
        } catch (err) {
            State = freshState();
        }

        const heroIds = Object.keys(allHeroes);
        for (let i = 0; i < heroIds.length; i++) {
            const heroId = heroIds[i];
            const fresh = freshHeroState(heroId);
            const saved = State.heroes[heroId];
            if (saved) {
                fresh.endings = Array.isArray(saved.endings) ? saved.endings : [];
                fresh.seen = Array.isArray(saved.seen) ? saved.seen : [];
                fresh.voyages = saved.voyages || 0;
                const toggleIds = Object.keys(fresh.toggles);
                for (let t = 0; t < toggleIds.length; t++) {
                    const tid = toggleIds[t];
                    const savedToggle = (saved.toggles || {})[tid];
                    if (!savedToggle) {
                        continue;
                    }
                    const unlocked = savedToggle.unlocked || [];
                    for (let p = 0; p < fresh.toggles[tid].unlocked.length; p++) {
                        fresh.toggles[tid].unlocked[p] = Boolean(unlocked[p]);
                    }
                    fresh.toggles[tid].current = parseInt(savedToggle.current, 10) || 0;
                    normalizeToggleRecord(fresh.toggles[tid]);
                }
            }
            State.heroes[heroId] = fresh;
        }
        validateSelections();
    }

    function saveState() {
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(function () {
            try {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(State));
            } catch (err) {
                /* приватный режим */
            }
        }, SAVE_DEBOUNCE_MS);
    }

    function heroState(heroId) {
        if (!State.heroes[heroId]) {
            State.heroes[heroId] = freshHeroState(heroId);
        }
        return State.heroes[heroId];
    }

    function currentToggleValue(heroId, toggleIndex) {
        const hero = allHeroes[heroId];
        if (!hero || !hero.toggles[toggleIndex]) {
            return "";
        }
        const toggle = hero.toggles[toggleIndex];
        const record = heroState(heroId).toggles[toggle.id];
        const index = record ? record.current : 0;
        return toggle.options[index] || toggle.options[0];
    }

    function isPositionUnlocked(heroId, toggleIndex, value) {
        const hero = allHeroes[heroId];
        if (!hero || !hero.toggles[toggleIndex]) {
            return false;
        }
        const pos = hero.toggles[toggleIndex].options.indexOf(value);
        if (pos < 0) {
            return false;
        }
        const record = heroState(heroId).toggles[hero.toggles[toggleIndex].id];
        return Boolean(record && record.unlocked[pos]);
    }

    /* ====================================================================== */
    /* 4. DOM: ПЕРЕХВАТ, РАЗРЕШЕНИЕ ЭКРАНОВ, СОЗДАНИЕ НЕДОСТАЮЩЕГО             */
    /* ====================================================================== */

    function replaceWithClone(element) {
        if (!element || !element.parentNode) {
            return element;
        }
        const clone = element.cloneNode(true);
        element.parentNode.replaceChild(clone, element);
        return clone;
    }

    function takeOverDom() {
        if (!LG.ui) {
            return;
        }
        const topbar = document.querySelector(".topbar");
        if (topbar) {
            replaceWithClone(topbar);
        }
        const screens = document.getElementById("screens");
        if (screens) {
            replaceWithClone(screens);
        }
        const journal = document.getElementById("modal-journal");
        if (journal) {
            replaceWithClone(journal);
        }
        const settings = document.getElementById("modal-settings");
        if (settings) {
            replaceWithClone(settings);
        }
        const toasts = document.getElementById("toasts");
        if (toasts) {
            replaceWithClone(toasts);
        }
    }

    /**
     * Находит экран по всем возможным id/классам, при отсутствии создаёт.
     * @param {string} kind acts | hub | scene.
     * @returns {HTMLElement}
     */
    function ensureScreen(kind) {
        const selectors = {
            acts: ["#screen-acts", "#acts-screen", "#act-select", "#act-selection", "#act-screen", ".screen-acts", '[data-screen="acts"]'],
            hub: ["#hub-screen", "#screen-cabin", "#cabin-screen", "#hero-select", "#hero-screen", ".screen-cabin", ".hub-screen", '[data-screen="cabin"]', '[data-screen="hub"]'],
            scene: ["#screen-scene", "#scene-screen", ".screen-scene", '[data-screen="scene"]']
        }[kind];

        let el = firstEl(selectors);
        if (el) {
            return el;
        }

        const host = firstEl(["#screens", "main", "body"]);
        el = document.createElement("section");
        el.id = kind === "hub" ? "hub-screen" : (kind === "acts" ? "screen-acts" : "screen-scene");
        el.className = "screen screen-" + (kind === "hub" ? "cabin" : kind);
        el.style.display = "none";
        el.style.flexDirection = "column";
        el.style.position = "absolute";
        el.style.inset = "0";
        host.appendChild(el);

        if (kind === "hub") {
            const scroll = document.createElement("div");
            scroll.className = "cabin-scroll";
            scroll.style.flex = "1";
            scroll.style.overflowY = "auto";
            scroll.style.padding = "26px";
            const title = document.createElement("h2");
            title.className = "cabin-title";
            title.id = "cabin-title";
            title.textContent = "Каюта Летописца";
            const sub = document.createElement("p");
            sub.className = "cabin-sub";
            sub.id = "cabin-title-sub";
            const grid = document.createElement("div");
            grid.className = "hero-grid";
            grid.id = "hero-grid";
            scroll.appendChild(title);
            scroll.appendChild(sub);
            scroll.appendChild(grid);
            el.appendChild(scroll);

            const bar = document.createElement("footer");
            bar.className = "cabin-actionbar";
            const sail = document.createElement("button");
            sail.className = "btn btn-primary btn-sail";
            sail.id = "btn-sail";
            sail.type = "button";
            sail.textContent = "Начать плавание";
            bar.appendChild(sail);
            el.appendChild(bar);
        }
        return el;
    }

    /**
     * Находит сетку героев внутри каюты, при отсутствии создаёт.
     * @returns {HTMLElement}
     */
    function ensureHeroGrid() {
        let grid = firstEl(["#hero-grid", "#hub-grid", "#hero-cards", "#character-grid", ".hero-grid", ".hub-grid"]);
        if (grid) {
            return grid;
        }
        const host = screenEls.hub || ensureScreen("hub");
        grid = document.createElement("div");
        grid.className = "hero-grid";
        grid.id = "hero-grid";
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(295px, 1fr))";
        grid.style.gap = "22px";
        (host.querySelector(".cabin-scroll") || host).appendChild(grid);
        return grid;
    }

    /**
     * Собирает ссылки на DOM. Отсутствующие узлы заменяются призрачным элементом.
     * @returns {void}
     */
    function collectDom() {
        screenEls = {
            acts: ensureScreen("acts"),
            hub: ensureScreen("hub"),
            scene: ensureScreen("scene")
        };

        const map = {
            crumb: firstEl(["#crumb", ".crumb"]),
            btnHome: firstEl(["#btn-home", ".brand"]),
            btnTopJournal: firstEl(["#btn-top-journal"]),
            btnTopSettings: firstEl(["#btn-top-settings"]),
            btnMaster: firstEl(["#btn-master", ".sound-master"]),
            masterLabel: firstEl(["#master-label"]),
            act0Fill: firstEl(["#act0-progress-fill"]),
            act0Text: firstEl(["#act0-progress-text"]),
            act1Fill: firstEl(["#act1-progress-fill"]),
            act1Text: firstEl(["#act1-progress-text"]),
            cabinTitle: firstEl(["#cabin-title", ".cabin-title"]),
            cabinSub: firstEl(["#cabin-title-sub", ".cabin-sub"]),
            heroGrid: ensureHeroGrid(),
            selMono: firstEl(["#sel-mono"]),
            selName: firstEl(["#sel-name"]),
            selRole: firstEl(["#sel-role"]),
            sailHeroName: firstEl(["#sail-hero-name"]),
            btnSail: firstEl(["#btn-sail", "#btn-start-voyage", "#start-voyage", '[data-action="sail"]', ".btn-sail"]),
            btnJournal: firstEl(["#btn-journal"]),
            btnSettings: firstEl(["#btn-settings"]),
            btnCabinBack: firstEl(["#btn-cabin-back"]),
            scene: screenEls.scene,
            sceneBg: firstEl(["#scene-bg", ".scene-bg"]),
            bgStamp: firstEl(["#bg-stamp"]),
            interlocutor: firstEl(["#interlocutor", ".scene-interlocutor"]),
            interlocutorArt: firstEl(["#interlocutor-art", ".interlocutor-art"]),
            interlocutorName: firstEl(["#interlocutor-name"]),
            interlocutorStamp: firstEl(["#interlocutor-stamp"]),
            heroSlot: firstEl(["#hero-slot", ".scene-hero"]),
            heroSlotArt: firstEl(["#hero-slot-art", ".hero-slot-art"]),
            heroSlotMono: firstEl(["#hero-slot-mono"]),
            heroSlotName: firstEl(["#hero-slot-name"]),
            sceneCg: firstEl(["#scene-cg", ".scene-cg"]),
            cgCaption: firstEl(["#cg-caption"]),
            cgStamp: firstEl(["#cg-stamp"]),
            hudAct: firstEl(["#scene-hud-act"]),
            hudLocation: firstEl(["#scene-hud-location"]),
            btnSceneExit: firstEl(["#btn-scene-exit"]),
            dialogueZone: firstEl(["#dialogue-zone", ".dialogue-zone"]),
            dialogueBox: firstEl(["#dialogue-box", ".dialogue-box"]),
            speaker: firstEl(["#speaker-plate", ".speaker-plate"]),
            dialogueText: firstEl(["#dialogue-text"]),
            typeCaret: firstEl(["#type-caret"]),
            choiceList: firstEl(["#choice-list", ".choice-list"]),
            continueInd: firstEl(["#continue-ind"]),
            btnSkip: firstEl(["#btn-skip"]),
            btnFast: firstEl(["#btn-fast"]),
            btnNext: firstEl(["#btn-next"]),
            endingBanner: firstEl(["#ending-banner", ".ending-banner"]),
            endingType: firstEl(["#ending-type"]),
            endingName: firstEl(["#ending-name"]),
            endingNote: firstEl(["#ending-note"]),
            btnEndingRetry: firstEl(["#btn-ending-retry"]),
            btnEndingJournal: firstEl(["#btn-ending-journal"]),
            btnEndingCabin: firstEl(["#btn-ending-cabin"]),
            modalJournal: firstEl(["#modal-journal"]),
            btnJournalClose: firstEl(["#btn-journal-close"]),
            journalProgressFill: firstEl(["#journal-progress-fill"]),
            journalProgressText: firstEl(["#journal-progress-text"]),
            endingsGrid: firstEl(["#endings-grid", ".endings-grid"]),
            modalSettings: firstEl(["#modal-settings"]),
            btnSettingsClose: firstEl(["#btn-settings-close"]),
            tabGame: firstEl(["#tab-game"]),
            tabAssets: firstEl(["#tab-assets"]),
            swHints: firstEl(["#sw-hints"]),
            hintsState: firstEl(["#hints-state"]),
            swMusic: firstEl(["#sw-music"]),
            musicState: firstEl(["#music-state"]),
            volMusic: firstEl(["#vol-music"]),
            volMusicVal: firstEl(["#vol-music-val"]),
            swSfx: firstEl(["#sw-sfx"]),
            sfxState: firstEl(["#sfx-state"]),
            volSfx: firstEl(["#vol-sfx"]),
            volSfxVal: firstEl(["#vol-sfx-val"]),
            btnReset: firstEl(["#btn-reset"]),
            resetConfirm: firstEl(["#reset-confirm"]),
            btnResetYes: firstEl(["#btn-reset-yes"]),
            btnResetNo: firstEl(["#btn-reset-no"]),
            assetSearch: firstEl(["#asset-search"]),
            assetFilter: firstEl(["#asset-filter"]),
            assetsTbody: firstEl(["#assets-tbody", ".assets-table tbody"]),
            assetsCount: firstEl(["#assets-count"]),
            assetsSummary: firstEl(["#assets-summary"]),
            btnCopyAssets: firstEl(["#btn-copy-assets"]),
            toasts: firstEl(["#toasts", ".toasts"])
        };

        if (!map.toasts || map.toasts === ghostEl) {
            const box = document.createElement("div");
            box.className = "toasts";
            box.id = "toasts";
            document.body.appendChild(box);
            map.toasts = box;
        }

        dom = new Proxy(map, {
            get: function (target, key) {
                if (key in target && target[key]) {
                    return target[key];
                }
                return ghostEl;
            }
        });
    }

    /* ====================================================================== */
    /* 5. СТИЛИ ДВИЖКА                                                         */
    /* ====================================================================== */

    function injectEngineStyles() {
        if (document.getElementById("lg-engine-style")) {
            return;
        }
        const style = document.createElement("style");
        style.id = "lg-engine-style";
        style.textContent = [
            ".lg-asset-img{display:block;width:100%;height:100%;}",
            ".lg-asset-img.ratio-portrait{object-fit:contain;}",
            ".lg-asset-img.ratio-wide{object-fit:cover;}",
            ".lg-asset-img.ratio-cg{object-fit:cover;width:100%;height:100%;position:absolute;inset:0;}",
            ".lg-bg-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .8s var(--ease-sea,ease);}",
            ".lg-bg-img.is-loaded{opacity:1;}",
            ".lg-ph{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:14px;text-align:center;background:radial-gradient(90% 70% at 50% 20%,color-mix(in srgb,var(--char-accent,#c9973f) 22%,transparent) 0%,transparent 62%),linear-gradient(168deg,#12222e 0%,#0b1620 55%,#120c08 100%);overflow:hidden;z-index:0;}",
            ".lg-ph::after{content:'';position:absolute;inset:10px;border:1px dashed color-mix(in srgb,var(--char-accent,#c9973f) 45%,transparent);border-radius:7px;pointer-events:none;}",
            ".lg-ph-icon{width:46%;max-height:52%;color:color-mix(in srgb,var(--char-accent,#c9973f) 38%,#060d14);position:relative;z-index:1;}",
            ".lg-ph-file{position:relative;z-index:1;font-family:'Consolas','Menlo',monospace;font-size:10px;color:#46d6ae;word-break:break-all;max-width:92%;}",
            ".lg-ph-desc{position:relative;z-index:1;font-size:11px;font-style:italic;color:#93a7b4;max-width:92%;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}",
            ".lg-ph-stamp{position:absolute;top:10px;left:10px;z-index:1;padding:3px 9px;border-radius:4px;font-size:9.5px;font-weight:800;letter-spacing:.14em;color:#cdb98d;background:rgba(6,13,20,.72);border:1px solid rgba(183,162,122,.35);}",
            ".lg-ph-status{position:absolute;bottom:8px;left:10px;z-index:1;padding:2px 8px;border-radius:4px;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#e0a63a;background:rgba(224,166,58,.12);border:1px solid rgba(224,166,58,.4);}",
            ".lg-ph-mono{position:relative;z-index:1;font-size:clamp(40px,5vw,64px);color:color-mix(in srgb,var(--char-accent,#e8b54d) 78%,white);opacity:.35;}",
            ".lg-toggle-counter{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#93a7b4;margin-bottom:7px;}",
            ".lg-toggle-counter b{color:#e8b54d;font-size:13px;letter-spacing:.06em;}",
            ".lg-unlock-flash{animation:lgUnlockFlash .9s cubic-bezier(.34,1.4,.44,1);}",
            "@keyframes lgUnlockFlash{0%{box-shadow:0 0 0 0 rgba(70,214,174,.7);}45%{box-shadow:0 0 26px 6px rgba(70,214,174,.55);}100%{box-shadow:0 0 0 0 rgba(70,214,174,0);}}",
            ".choice-btn.lg-choice-locked{opacity:.55;cursor:not-allowed;filter:grayscale(.5);}",
            ".lg-req-note{display:flex;align-items:center;gap:6px;font-size:11.5px;font-style:italic;color:#a31621;margin-top:3px;}",
            ".lg-unlock-note{display:none;align-items:center;gap:6px;font-size:11px;color:#2ea88c;margin-top:3px;}",
            "body.hints-on .lg-unlock-note{display:inline-flex;}",
            ".lg-journal-section{grid-column:1/-1;display:flex;align-items:center;gap:12px;margin:18px 0 4px;padding:10px 14px;border-radius:9px;background:linear-gradient(170deg,rgba(58,42,28,.5),rgba(11,22,32,.7));border:1px solid rgba(201,151,63,.35);}",
            ".lg-journal-section-title{font-size:17px;color:#f4e8c8;}",
            ".lg-journal-section-count{margin-left:auto;font-size:12px;font-weight:700;color:#c9973f;}",
            ".lg-journal-hero-head{grid-column:1/-1;display:flex;align-items:baseline;gap:10px;margin:10px 0 2px;padding-left:6px;border-left:3px solid var(--char-accent,#c9973f);}",
            ".lg-journal-hero-name{font-size:13.5px;font-weight:800;color:#e8d9b5;}",
            ".lg-journal-hero-role{font-size:11px;font-style:italic;color:#5f7482;}",
            ".ending-card .lg-ending-cg{position:relative;width:100%;aspect-ratio:16/9;border-radius:7px;overflow:hidden;border:1px solid rgba(42,31,20,.3);margin:4px 0;background:#12222e;}",
            ".ending-card .lg-ending-desc{font-size:12px;line-height:1.45;color:#4a3a26;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;}",
            ".ending-card .lg-ending-quote{font-size:11.5px;font-style:italic;color:#4a3a26;}",
            ".lg-ending-hint{display:none;margin-top:auto;padding-top:6px;font-size:11px;font-style:italic;color:#3f7fd9;border-top:1px dashed rgba(147,167,180,.3);}",
            "body.hints-on .lg-ending-hint{display:block;}",
            ".lg-personal-note{margin-top:8px;padding:9px 12px;border-radius:8px;background:rgba(46,168,140,.1);border:1px solid rgba(70,214,174,.35);font-size:12.5px;color:#46d6ae;}",
            ".lg-epilogue-btn{margin-top:10px;}",
            ".lg-hero-card .fate-toggles{max-height:none;}",
            ".lg-hero-card .hero-quote{min-height:0;}",
            ".lg-assets-thumb-cell{width:64px;position:relative;}",
            ".lg-assets-thumb{width:60px;height:40px;object-fit:cover;border-radius:4px;border:1px solid rgba(183,162,122,.3);display:block;}",
            ".lg-assets-thumb-ph{width:60px;height:40px;border-radius:4px;border:1px dashed rgba(183,162,122,.4);background:rgba(18,34,46,.5);display:flex;align-items:center;justify-content:center;font-size:8px;color:#5f7482;}",
            ".lg-assets-count-badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:800;}",
            ".lg-assets-count-badge.is-loaded{color:#3fae6a;background:rgba(63,174,106,.12);border:1px solid rgba(63,174,106,.45);}",
            ".lg-assets-count-badge.is-stub{color:#e0a63a;background:rgba(224,166,58,.12);border:1px solid rgba(224,166,58,.4);}",
            ".lg-assets-count-badge.is-checking{color:#93a7b4;background:rgba(147,167,180,.1);border:1px solid rgba(147,167,180,.35);}",
            ".ph.portrait-3x4{position:relative;overflow:hidden;}",
            ".hero-slot-art,.interlocutor-art{position:relative;}",
            ".hero-slot-art .lg-slot-wrap{position:absolute;inset:0;z-index:1;}",
            ".ph-mono{z-index:4;}",
            ".hero-slot-stamp,.interlocutor-stamp{z-index:5;}",
            ".cg-art{position:relative;}",
            ".cg-art .lg-cg-wrap{position:absolute;inset:0;z-index:2;}",
            ".lg-act-badge{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:800;letter-spacing:.1em;color:#46d6ae;background:rgba(46,168,140,.12);border:1px solid rgba(70,214,174,.4);}",
            "@media (prefers-reduced-motion:reduce){.lg-unlock-flash{animation:none;}.lg-bg-img{transition:none;}}"
        ].join("\n");
        document.head.appendChild(style);
    }

    /* ====================================================================== */
    /* 6. ИЗОБРАЖЕНИЯ: РЕАЛЬНЫЕ <img> + АВТОПОДМЕНА                            */
    /* ====================================================================== */

    const assetStatus = {};
    const assetFileStatus = {};

    /**
     * Путь автоподмены для отсутствующего файла.
     * @param {string} key Ключ ассета.
     * @returns {string|null}
     */
    function fallbackPathForKey(key) {
        if (key.indexOf("cg_") === 0) {
            return "img/cg_constitution.png";
        }
        if (key.indexOf("bg_") === 0) {
            return "img/bg_libertalia_bay.png";
        }
        if (key.indexOf("npc_") === 0) {
            return "img/npc_crowd_port.png";
        }
        const portraitMatch = key.match(/^(hero_\d+|tut_\d+)_(angry|fear|triumph)$/);
        if (portraitMatch) {
            return "img/" + portraitMatch[1] + "_neutral.png";
        }
        return null;
    }

    /**
     * Строит заглушку (видна только если и подмена не удалась).
     */
    function buildPlaceholder(key, options) {
        const entry = assets[key];
        const opts = options || {};
        const wrap = document.createElement("div");
        wrap.className = "lg-ph";
        if (opts.accent) {
            wrap.style.setProperty("--char-accent", opts.accent);
        }
        const ratio = entry ? entry.ratio : RATIO_WIDE;

        const stamp = document.createElement("span");
        stamp.className = "lg-ph-stamp";
        stamp.textContent = ratio + " · ЗАГЛУШКА";
        wrap.appendChild(stamp);

        if (opts.mono) {
            const mono = document.createElement("span");
            mono.className = "lg-ph-mono";
            mono.textContent = opts.mono;
            wrap.appendChild(mono);
        }

        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("class", "lg-ph-icon");
        icon.setAttribute("aria-hidden", "true");
        const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
        use.setAttribute("href", opts.icon || (ratio === RATIO_PORTRAIT ? "#i-bust" : "#i-compass"));
        icon.appendChild(use);
        wrap.appendChild(icon);

        const file = document.createElement("span");
        file.className = "lg-ph-file";
        file.textContent = entry ? entry.path : "img/" + key + ".png";
        wrap.appendChild(file);

        if (opts.showDesc !== false && entry && entry.desc) {
            const desc = document.createElement("span");
            desc.className = "lg-ph-desc";
            desc.textContent = entry.desc;
            wrap.appendChild(desc);
        }

        const status = document.createElement("span");
        status.className = "lg-ph-status";
        status.textContent = "файл не найден";
        wrap.appendChild(status);
        return wrap;
    }

    /**
     * Рисует <img src="..."> поверх заглушки; onerror пробуем подмену.
     * @param {string} key Ключ ассета.
     * @param {HTMLElement} container Контейнер.
     * @param {Object} [options] Опции.
     * @returns {void}
     */
    function loadAssetInto(key, container, options) {
        if (!container || container === ghostEl) {
            return;
        }
        container.innerHTML = "";
        const opts = options || {};
        const entry = assets[key];
        const placeholder = buildPlaceholder(key, opts);
        container.appendChild(placeholder);
        if (!entry) {
            return;
        }

        const img = document.createElement("img");
        const ratioClass = opts.ratioClass || (entry.ratio === RATIO_PORTRAIT ? "ratio-portrait" : "ratio-wide");
        img.className = "lg-asset-img " + ratioClass;
        img.alt = opts.alt || entry.desc || key;
        img.draggable = false;
        img.style.position = "absolute";
        img.style.inset = "0";
        img.style.zIndex = "2";

        let usedFallback = false;

        img.onload = function () {
            assetStatus[key] = usedFallback ? "substituted" : "loaded";
            if (!usedFallback) {
                assetFileStatus[entry.path] = "loaded";
            }
            placeholder.style.display = "none";
            refreshAssetStatuses();
        };

        img.onerror = function () {
            const fallback = fallbackPathForKey(key);
            if (!usedFallback && fallback && fallback !== entry.path) {
                usedFallback = true;
                img.src = fallback;
                return;
            }
            assetStatus[key] = "stub";
            assetFileStatus[entry.path] = "stub";
            if (img.parentNode) {
                img.parentNode.removeChild(img);
            }
            placeholder.style.display = "";
            refreshAssetStatuses();
        };

        img.src = entry.path;
        container.appendChild(img);
    }

    function loadSceneBackground(key) {
        const art = dom.sceneBg.querySelector(".scene-bg-art");
        const entry = assets[key];
        dom.sceneBg.setAttribute("data-bg", BG_MOOD_MAP[key] || "deck_night");
        dom.bgStamp.textContent = "ФОН 16:9 · " + (entry ? entry.path : key);
        if (!art || !entry) {
            return;
        }
        art.innerHTML = "";
        const img = document.createElement("img");
        img.className = "lg-bg-img";
        img.alt = entry.desc;
        img.draggable = false;
        let usedFallback = false;
        img.onload = function () {
            assetStatus[key] = usedFallback ? "substituted" : "loaded";
            if (!usedFallback) {
                assetFileStatus[entry.path] = "loaded";
            }
            img.classList.add("is-loaded");
            refreshAssetStatuses();
        };
        img.onerror = function () {
            const fallback = fallbackPathForKey(key);
            if (!usedFallback && fallback && fallback !== entry.path) {
                usedFallback = true;
                img.src = fallback;
                return;
            }
            assetStatus[key] = "stub";
            assetFileStatus[entry.path] = "stub";
            if (img.parentNode) {
                img.parentNode.removeChild(img);
            }
            refreshAssetStatuses();
        };
        img.src = entry.path;
        art.appendChild(img);
    }

    function loadCg(key, tone) {
        dom.sceneCg.setAttribute("data-tone", tone || "good");
        const art = dom.sceneCg.querySelector(".cg-art");
        const entry = assets[key];
        dom.cgStamp.textContent = "CG 16:9 · " + (entry ? entry.path : key);
        if (!art) {
            return;
        }
        art.innerHTML = "";
        if (!entry) {
            art.appendChild(buildPlaceholder(key, { icon: "#i-compass" }));
            return;
        }
        const wrap = document.createElement("div");
        wrap.className = "lg-cg-wrap";
        const ph = buildPlaceholder(key, { icon: "#i-compass" });
        wrap.appendChild(ph);
        const img = document.createElement("img");
        img.className = "lg-asset-img ratio-cg";
        img.alt = entry.desc;
        img.draggable = false;
        img.style.position = "absolute";
        img.style.inset = "0";
        img.style.zIndex = "2";
        let usedFallback = false;
        img.onload = function () {
            assetStatus[key] = usedFallback ? "substituted" : "loaded";
            if (!usedFallback) {
                assetFileStatus[entry.path] = "loaded";
            }
            ph.style.display = "none";
            refreshAssetStatuses();
        };
        img.onerror = function () {
            const fallback = fallbackPathForKey(key);
            if (!usedFallback && fallback && fallback !== entry.path) {
                usedFallback = true;
                img.src = fallback;
                return;
            }
            assetStatus[key] = "stub";
            assetFileStatus[entry.path] = "stub";
            if (img.parentNode) {
                img.parentNode.removeChild(img);
            }
            ph.style.display = "";
            refreshAssetStatuses();
        };
        img.src = entry.path;
        wrap.appendChild(img);
        art.appendChild(wrap);
    }

    /* ====================================================================== */
    /* 7. ЗВУК: ДВА НЕЗАВИСИМЫХ КАНАЛА + АНТИ-СПАМ                             */
    /* ====================================================================== */

    const Audio = {
        ctx: null, master: null, musicGain: null, sfxGain: null,
        started: false, lastSfx: {}, clickVoices: 0, noteTimer: 0, noteIndex: 0, creakTimer: 0
    };

    const ORGAN_MELODY = [220, 261.63, 293.66, 329.63, 293.66, 261.63, 220, 196,
        220, 261.63, 329.63, 293.66, 261.63, 220, 196, 174.61];

    function audioInit() {
        if (Audio.started || !RealAudioContext) {
            return;
        }
        Audio.ctx = new RealAudioContext();
        Audio.master = Audio.ctx.createGain();
        Audio.master.connect(Audio.ctx.destination);
        Audio.musicGain = Audio.ctx.createGain();
        Audio.musicGain.connect(Audio.master);
        Audio.sfxGain = Audio.ctx.createGain();
        Audio.sfxGain.connect(Audio.master);
        Audio.started = true;
        audioApplySettings();
        startOcean();
        startOrgan();
        scheduleCreak();
    }

    function audioApplySettings() {
        if (!Audio.started) {
            return;
        }
        const s = State.settings;
        const now = Audio.ctx.currentTime;
        Audio.master.gain.setTargetAtTime(s.muted ? 0 : 1, now, 0.08);
        Audio.musicGain.gain.setTargetAtTime(s.music ? (s.musicVol / 100) * MUSIC_BUS_LEVEL : 0, now, 0.25);
        Audio.sfxGain.gain.setTargetAtTime(s.sfx ? (s.sfxVol / 100) * SFX_BUS_LEVEL : 0, now, 0.05);
    }

    function startOcean() {
        const ctx = Audio.ctx;
        const length = Math.floor(ctx.sampleRate * 3);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.02 * white) / 1.02;
            data[i] = last * 3.2;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.value = 420;
        const swell = ctx.createGain();
        swell.gain.value = 0.55;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.07;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.25;
        lfo.connect(lfoGain);
        lfoGain.connect(swell.gain);
        src.connect(lowpass);
        lowpass.connect(swell);
        swell.connect(Audio.musicGain);
        src.start();
        lfo.start();
    }

    function startOrgan() {
        Audio.noteTimer = window.setInterval(function () {
            if (!Audio.started || State.settings.muted || !State.settings.music) {
                return;
            }
            const ctx = Audio.ctx;
            const now = ctx.currentTime;
            const freq = ORGAN_MELODY[Audio.noteIndex % ORGAN_MELODY.length];
            Audio.noteIndex++;
            const osc = ctx.createOscillator();
            osc.type = "triangle";
            osc.frequency.value = freq;
            const filter = ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 1400;
            const env = ctx.createGain();
            env.gain.setValueAtTime(0.0001, now);
            env.gain.exponentialRampToValueAtTime(0.09, now + 0.08);
            env.gain.exponentialRampToValueAtTime(0.0001, now + NOTE_INTERVAL_SEC * 0.95);
            osc.connect(filter);
            filter.connect(env);
            env.connect(Audio.musicGain);
            osc.start(now);
            osc.stop(now + NOTE_INTERVAL_SEC);
        }, NOTE_INTERVAL_SEC * 1000);
    }

    function scheduleCreak() {
        const delay = CREAK_MIN_MS + Math.random() * (CREAK_MAX_MS - CREAK_MIN_MS);
        Audio.creakTimer = window.setTimeout(function () {
            playCreak();
            scheduleCreak();
        }, delay);
    }

    function playCreak() {
        if (!Audio.started || State.settings.muted || !State.settings.music) {
            return;
        }
        const ctx = Audio.ctx;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(170 + Math.random() * 60, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.5);
        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.frequency.value = 240;
        band.Q.value = 6;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.12, now + 0.12);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
        osc.connect(band);
        band.connect(env);
        env.connect(Audio.musicGain);
        osc.start(now);
        osc.stop(now + 0.7);
    }

    function sfxAllowed(kind) {
        const now = performance.now();
        if (now - (Audio.lastSfx[kind] || 0) < ANTI_SPAM_MS) {
            return false;
        }
        Audio.lastSfx[kind] = now;
        return true;
    }

    function playClick() {
        if (!Audio.started || State.settings.muted || !State.settings.sfx) {
            return;
        }
        if (!sfxAllowed("click") || Audio.clickVoices >= MAX_CLICK_VOICES) {
            return;
        }
        Audio.clickVoices++;
        const ctx = Audio.ctx;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1600, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.2, now + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        osc.connect(env);
        env.connect(Audio.sfxGain);
        osc.start(now);
        osc.stop(now + 0.08);
        osc.onended = function () {
            Audio.clickVoices = Math.max(0, Audio.clickVoices - 1);
        };
    }

    function playPage() {
        if (!Audio.started || State.settings.muted || !State.settings.sfx || !sfxAllowed("page")) {
            return;
        }
        const ctx = Audio.ctx;
        const now = ctx.currentTime;
        const length = Math.floor(ctx.sampleRate * 0.09);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / length);
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 2400;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.1, now + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        src.connect(hp);
        hp.connect(env);
        env.connect(Audio.sfxGain);
        src.start(now);
    }

    function playBell() {
        if (!Audio.started || State.settings.muted || !State.settings.sfx || !sfxAllowed("bell")) {
            return;
        }
        const ctx = Audio.ctx;
        const base = ctx.currentTime;
        for (let strike = 0; strike < 2; strike++) {
            const at = base + strike * 0.42;
            const partials = [660, 1320, 1980];
            const levels = [0.45, 0.2, 0.09];
            for (let p = 0; p < partials.length; p++) {
                const osc = ctx.createOscillator();
                osc.type = "sine";
                osc.frequency.value = partials[p] * (1 + (Math.random() - 0.5) * 0.004);
                const env = ctx.createGain();
                env.gain.setValueAtTime(0.0001, at);
                env.gain.exponentialRampToValueAtTime(levels[p], at + 0.012);
                env.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
                osc.connect(env);
                env.connect(Audio.sfxGain);
                osc.start(at);
                osc.stop(at + 1.2);
            }
        }
    }

    /* ====================================================================== */
    /* 8. ТОСТЫ И НАВИГАЦИЯ                                                    */
    /* ====================================================================== */

    function toast(text, kind) {
        const el = document.createElement("div");
        el.className = "toast toast-" + (kind || "info");
        const icon = kind === "success" ? "#i-check" : (kind === "warn" ? "#i-skull" : "#i-quill");
        el.innerHTML = '<svg class="icon" aria-hidden="true"><use href="' + icon + '"></use></svg><span></span>';
        el.querySelector("span").textContent = text;
        dom.toasts.appendChild(el);
        window.setTimeout(function () {
            el.classList.add("is-leaving");
            window.setTimeout(function () {
                if (el.parentNode) {
                    el.parentNode.removeChild(el);
                }
            }, 350);
        }, TOAST_LIFE_MS);
    }

    /**
     * Показывает экран, надёжно скрывая остальные (класс + hidden + inline).
     * @param {string} kind acts | hub | scene.
     * @returns {void}
     */
    function showScreen(kind) {
        if (currentScreen === "scene" && kind !== "scene") {
            Scene.stop();
        }
        currentScreen = kind;
        document.body.setAttribute("data-screen", kind === "hub" ? "cabin" : kind);

        const kinds = ["acts", "hub", "scene"];
        for (let i = 0; i < kinds.length; i++) {
            const el = screenEls[kinds[i]];
            if (!el) {
                continue;
            }
            const active = kinds[i] === kind;
            el.classList.toggle("is-active", active);
            el.hidden = !active;
            if (active) {
                el.style.display = "";
                if (window.getComputedStyle(el).display === "none") {
                    el.style.display = "flex";
                    el.style.flexDirection = "column";
                }
            } else {
                el.style.display = "none";
            }
        }
        updateCrumb();
    }

    function updateCrumb() {
        if (currentScreen === "acts") {
            dom.crumb.textContent = "Выбор акта";
        } else if (currentScreen === "hub") {
            dom.crumb.textContent = "Каюта Летописца · " + (State.selectedAct === ACT_TUTORIAL ? "Акт 0 · Обучение" : "Акт 1 · Сага");
        } else {
            dom.crumb.textContent = "Сцена · " + (Scene.location || "");
        }
    }

    function openModal(name) {
        const modal = name === "journal" ? dom.modalJournal : dom.modalSettings;
        modal.setAttribute("data-open", "true");
        openModalName = name;
        if (name === "journal") {
            renderJournal();
        } else {
            renderAssets();
        }
        playClick();
    }

    function closeModal() {
        if (!openModalName) {
            return;
        }
        const modal = openModalName === "journal" ? dom.modalJournal : dom.modalSettings;
        modal.setAttribute("data-open", "false");
        openModalName = null;
    }

    /* ====================================================================== */
    /* 9. МЕХАНИКА ТУМБЛЕРОВ (БЕЗ СПОЙЛЕРОВ)                                   */
    /* ====================================================================== */

    function buildChoiceMap(heroId) {
        const hero = allHeroes[heroId];
        if (!hero) {
            return;
        }
        const manifest = manifests[hero.act];
        const reachable = {};
        const queue = [hero.startScene];
        if (hero.act === ACT_SAGA && manifest && manifest.scenes && manifest.scenes.global_finale_gather) {
            queue.push("global_finale_gather");
        }
        while (queue.length) {
            const id = queue.shift();
            let scene = manifest && manifest.scenes ? manifest.scenes[id] : null;
            if (!scene) {
                scene = allScenes[id];
            }
            if (!scene || reachable[scene.id || id]) {
                continue;
            }
            reachable[scene.id || id] = true;
            if (scene.next) {
                queue.push(scene.next);
            }
            if (scene.choices) {
                for (let c = 0; c < scene.choices.length; c++) {
                    queue.push(scene.choices[c].next);
                }
            }
            if (scene.branches) {
                for (let b = 0; b < scene.branches.length; b++) {
                    queue.push(scene.branches[b].next);
                }
            }
        }
        const choiceScenes = Object.keys(reachable).filter(function (id) {
            const sc = (manifest && manifest.scenes && manifest.scenes[id]) || allScenes[id];
            return sc && sc.choices && sc.choices.length > 0;
        }).sort();

        const map = {};
        const toggleCount = Math.max(1, hero.toggles.length);
        for (let i = 0; i < choiceScenes.length; i++) {
            map[choiceScenes[i]] = i % toggleCount;
        }
        choiceToggleMap[heroId] = map;
    }

    function unlockAndForcePosition(heroId, toggleIndex, positionIndex, announce) {
        const hero = allHeroes[heroId];
        if (!hero || !hero.toggles[toggleIndex]) {
            return;
        }
        const toggle = hero.toggles[toggleIndex];
        const record = heroState(heroId).toggles[toggle.id];
        const wasRevealed = toggleHasAlternative(record);

        if (positionIndex === 0) {
            if (!wasRevealed) {
                return;
            }
            record.current = 0;
            saveState();
            renderHeroCard(heroId);
            if (announce) {
                toast("Тумблер «" + toggle.label + "» возвращён к основе «" + toggle.options[0] + "»", "info");
            }
            return;
        }

        const isNewPosition = !record.unlocked[positionIndex];
        record.unlocked[positionIndex] = true;
        record.unlocked[0] = true;
        record.revealed = true;
        record.current = positionIndex;
        saveState();
        renderHeroCard(heroId);

        if (announce) {
            const card = dom.heroGrid.querySelector('.hero-card[data-hero="' + heroId + '"]');
            if (card) {
                const row = card.querySelector('.fate-toggle[data-toggle="' + toggle.id + '"]');
                if (row) {
                    row.classList.remove("lg-unlock-flash");
                    void row.offsetWidth;
                    row.classList.add("lg-unlock-flash");
                }
            }
            const message = !wasRevealed
                ? "Тумблер «" + toggle.label + "» открыт: «" + toggle.options[positionIndex] + "»"
                : (isNewPosition
                    ? "Открыта позиция «" + toggle.options[positionIndex] + "» тумблера «" + toggle.label + "»"
                    : "Тумблер «" + toggle.label + "» переключён на «" + toggle.options[positionIndex] + "»");
            toast(message + " — " + hero.name, "success");
        }
    }

    function applyChoiceUnlock(heroId, sceneId, choiceIndex) {
        const hero = allHeroes[heroId];
        if (!hero || !hero.toggles.length) {
            return;
        }
        const map = choiceToggleMap[heroId] || {};
        let toggleIndex = map[sceneId];
        if (typeof toggleIndex !== "number") {
            let hash = 0;
            for (let i = 0; i < sceneId.length; i++) {
                hash = (hash * 31 + sceneId.charCodeAt(i)) >>> 0;
            }
            toggleIndex = hash % hero.toggles.length;
        }
        const toggle = hero.toggles[toggleIndex];
        const positionIndex = Math.min(choiceIndex, toggle.options.length - 1);
        unlockAndForcePosition(heroId, toggleIndex, positionIndex, true);
    }

    function manualSwitch(heroId, toggleId, positionIndex) {
        const record = heroState(heroId).toggles[toggleId];
        if (!record || !record.revealed || !record.unlocked[positionIndex]) {
            return;
        }
        record.current = positionIndex;
        saveState();
        renderHeroCard(heroId);
        playClick();
    }

    function checkRequires(requires) {
        if (!requires) {
            return true;
        }
        const list = Array.isArray(requires) ? requires : [requires];
        for (let i = 0; i < list.length; i++) {
            const req = list[i];
            if (!req || !req.hero) {
                continue;
            }
            if (currentToggleValue(req.hero, req.toggleIndex) !== req.value) {
                return false;
            }
        }
        return true;
    }

    function describeRequires(requires) {
        const list = Array.isArray(requires) ? requires : [requires];
        const parts = [];
        for (let i = 0; i < list.length; i++) {
            const req = list[i];
            const hero = allHeroes[req.hero];
            if (!hero || !hero.toggles[req.toggleIndex]) {
                continue;
            }
            parts.push(hero.name + " · " + hero.toggles[req.toggleIndex].label + " = «" + req.value + "»");
        }
        return parts.join("; ");
    }

    function checkWhen(when, activeHero) {
        if (!when) {
            return true;
        }
        const heroId = when.hero || activeHero;
        const hero = allHeroes[heroId];
        if (!hero) {
            return false;
        }
        let index = -1;
        for (let i = 0; i < hero.toggles.length; i++) {
            if (hero.toggles[i].id === when.toggle) {
                index = i;
            }
        }
        if (index < 0) {
            return false;
        }
        const value = currentToggleValue(heroId, index);
        if (when.values) {
            return when.values.indexOf(value) !== -1;
        }
        return value === when.value;
    }

    function pickBranch(scene, activeHero) {
        const branches = scene.branches || [];
        const withRequires = [];
        const withWhen = [];
        const fallback = [];
        for (let i = 0; i < branches.length; i++) {
            if (branches[i].requires) {
                withRequires.push(branches[i]);
            } else if (branches[i].when) {
                withWhen.push(branches[i]);
            } else {
                fallback.push(branches[i]);
            }
        }
        for (let r = 0; r < withRequires.length; r++) {
            if (checkRequires(withRequires[r].requires) && checkWhen(withRequires[r].when, activeHero)) {
                return withRequires[r];
            }
        }
        for (let w = 0; w < withWhen.length; w++) {
            if (checkWhen(withWhen[w].when, activeHero)) {
                return withWhen[w];
            }
        }
        return fallback.length ? fallback[0] : null;
    }

    /* ====================================================================== */
    /* 10. ФИНАЛЬНЫЕ ПРАВИЛА                                                   */
    /* ====================================================================== */

    const GLOBAL_ENDING_RULES = [
        {
            ending: "end_global_company_war",
            conditions: [
                { hero: "hero_03", toggleIndex: 6, value: "Слепой" },
                { hero: "hero_06", toggleIndex: 6, value: "Шпион" }
            ]
        },
        {
            ending: "end_global_pirate_kings",
            conditions: [
                { hero: "hero_01", toggleIndex: 0, value: "Властный" },
                { hero: "hero_03", toggleIndex: 0, value: "Безжалостный" },
                { hero: "hero_04", toggleIndex: 0, value: "Алчный" }
            ]
        },
        {
            ending: "end_global_ocean_grave",
            conditions: [
                { hero: "hero_01", toggleIndex: 5, value: "Агрессивный" },
                { hero: "hero_03", toggleIndex: 6, value: "Слепой" },
                { hero: "hero_07", toggleIndex: 0, value: "Безрассудная" }
            ]
        }
    ];

    function heroHasGoodEnding(heroId) {
        for (let i = 0; i < endingOrder.length; i++) {
            const ending = allEndings[endingOrder[i]];
            if (endingHeroId(ending) !== heroId) {
                continue;
            }
            if ((ending.type === "good" || ending.type === "true") && State.endings.indexOf(endingOrder[i]) !== -1) {
                return true;
            }
        }
        return false;
    }

    function goodEndingHeroCount() {
        let count = 0;
        for (let i = 0; i < heroOrder[ACT_SAGA].length; i++) {
            if (heroHasGoodEnding(heroOrder[ACT_SAGA][i])) {
                count++;
            }
        }
        return count;
    }

    function trueEndingGate() {
        if (!allHeroes.hero_01 || currentToggleValue("hero_01", 6) !== "Идеалист") {
            return false;
        }
        for (let i = 0; i < heroOrder[ACT_SAGA].length; i++) {
            if (!heroHasGoodEnding(heroOrder[ACT_SAGA][i])) {
                return false;
            }
        }
        return true;
    }

    function resolvePersonalEnding(heroId) {
        const hero = allHeroes[heroId];
        if (!hero || !hero.endings.length) {
            return null;
        }
        let score = 0;
        let maxScore = 0;
        for (let i = 0; i < hero.toggles.length; i++) {
            const record = heroState(heroId).toggles[hero.toggles[i].id];
            score += record ? record.current : 0;
            maxScore += hero.toggles[i].options.length - 1;
        }
        const count = hero.endings.length;
        const index = Math.min(count - 1, Math.floor(score * count / (maxScore + 1)));
        return hero.endings[index];
    }

    function resolveFinale(heroId) {
        const hero = allHeroes[heroId];
        if (hero && hero.act === ACT_SAGA) {
            if (trueEndingGate() && allEndings.end_true_dawn_libertalia) {
                return "end_true_dawn_libertalia";
            }
            for (let i = 0; i < GLOBAL_ENDING_RULES.length; i++) {
                const rule = GLOBAL_ENDING_RULES[i];
                if (!allEndings[rule.ending]) {
                    continue;
                }
                let all = true;
                for (let c = 0; c < rule.conditions.length; c++) {
                    const cond = rule.conditions[c];
                    if (currentToggleValue(cond.hero, cond.toggleIndex) !== cond.value ||
                        !isPositionUnlocked(cond.hero, cond.toggleIndex, cond.value)) {
                        all = false;
                        break;
                    }
                }
                if (all) {
                    return rule.ending;
                }
            }
            if (goodEndingHeroCount() >= 5 && allEndings.end_global_empire_fall) {
                return "end_global_empire_fall";
            }
        }
        return resolvePersonalEnding(heroId);
    }

    /* ====================================================================== */
    /* 11. КАЮТА: КАРТОЧКИ ГЕРОЕВ                                              */
    /* ====================================================================== */

    function buildToggleRow(toggle) {
        const row = document.createElement("div");
        row.className = "fate-toggle is-hidden";
        row.setAttribute("data-toggle", toggle.id);
        const label = document.createElement("div");
        label.className = "fate-toggle-label";
        const text = document.createElement("span");
        text.textContent = toggle.label;
        const badge = document.createElement("span");
        badge.className = "fate-pos-badge";
        badge.setAttribute("data-role", "pos-badge");
        label.appendChild(text);
        label.appendChild(badge);
        row.appendChild(label);
        const track = document.createElement("div");
        track.className = "fate-track";
        track.setAttribute("role", "radiogroup");
        track.setAttribute("aria-label", toggle.label);
        const thumb = document.createElement("span");
        thumb.className = "fate-thumb";
        thumb.setAttribute("aria-hidden", "true");
        track.appendChild(thumb);
        row.appendChild(track);
        return row;
    }

    function buildHeroCard(heroId) {
        const hero = allHeroes[heroId];
        const card = document.createElement("article");
        card.className = "hero-card lg-hero-card";
        card.setAttribute("data-hero", heroId);
        card.setAttribute("data-act", String(hero.act));
        card.style.setProperty("--char-accent", hero.accent);

        const seal = document.createElement("div");
        seal.className = "hero-select-seal";
        seal.setAttribute("aria-hidden", "true");
        seal.innerHTML = "<span>ВЫБРАН</span>";
        card.appendChild(seal);

        const portrait = document.createElement("div");
        portrait.className = "ph portrait-3x4";
        card.appendChild(portrait);
        loadAssetInto(heroId + "_neutral", portrait, {
            accent: hero.accent,
            icon: "#i-bust",
            mono: hero.name.charAt(0),
            ratioClass: "ratio-portrait"
        });

        const body = document.createElement("div");
        body.className = "hero-body";

        const name = document.createElement("h3");
        name.className = "hero-name";
        name.textContent = hero.name;
        body.appendChild(name);

        const role = document.createElement("p");
        role.className = "hero-role";
        role.textContent = hero.role || (hero.act === ACT_TUTORIAL ? "Герой обучения" : "Герой саги");
        body.appendChild(role);

        if (hero.quote) {
            const quote = document.createElement("p");
            quote.className = "hero-quote";
            quote.textContent = "«" + hero.quote + "»";
            body.appendChild(quote);
        }

        const toggleBlock = document.createElement("div");
        toggleBlock.className = "fate-toggles is-hidden";
        toggleBlock.setAttribute("data-role", "toggles");
        const head = document.createElement("div");
        head.className = "fate-toggles-head";
        head.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-wheel"></use></svg>Тумблеры судьбы';
        toggleBlock.appendChild(head);
        const counter = document.createElement("div");
        counter.className = "lg-toggle-counter";
        counter.setAttribute("data-role", "toggle-counter");
        toggleBlock.appendChild(counter);
        for (let i = 0; i < hero.toggles.length; i++) {
            toggleBlock.appendChild(buildToggleRow(hero.toggles[i]));
        }
        body.appendChild(toggleBlock);

        const foot = document.createElement("div");
        foot.className = "hero-foot";
        const mini = document.createElement("span");
        mini.className = "hero-endings-mini";
        mini.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg><span data-role="mini-endings">0 / 0</span>';
        foot.appendChild(mini);
        const selectBtn = document.createElement("button");
        selectBtn.className = "btn btn-select-hero";
        selectBtn.type = "button";
        selectBtn.textContent = "Выбрать";
        foot.appendChild(selectBtn);
        body.appendChild(foot);

        card.appendChild(body);
        return card;
    }

    function renderHeroCard(heroId) {
        const card = dom.heroGrid.querySelector('.hero-card[data-hero="' + heroId + '"]');
        if (!card) {
            return;
        }
        const hero = allHeroes[heroId];
        const hs = heroState(heroId);
        let revealedCount = 0;

        for (let i = 0; i < hero.toggles.length; i++) {
            const toggle = hero.toggles[i];
            const record = hs.toggles[toggle.id];
            if (!record) {
                continue;
            }
            normalizeToggleRecord(record);
            const row = card.querySelector('.fate-toggle[data-toggle="' + toggle.id + '"]');
            if (!row) {
                continue;
            }
            if (!toggleHasAlternative(record)) {
                row.classList.add("is-hidden");
                continue;
            }
            revealedCount++;
            row.classList.remove("is-hidden");

            const visible = [];
            for (let p = 0; p < toggle.options.length; p++) {
                if (p === 0 || record.unlocked[p]) {
                    visible.push(p);
                }
            }
            row.setAttribute("data-count", String(visible.length));
            let visibleIndex = visible.indexOf(record.current);
            if (visibleIndex < 0) {
                visibleIndex = 0;
            }
            row.style.setProperty("--pos", String(visibleIndex));
            const badge = row.querySelector('[data-role="pos-badge"]');
            if (badge) {
                badge.textContent = visible.length + " поз.";
            }

            const track = row.querySelector(".fate-track");
            const old = track.querySelectorAll(".fate-pos");
            for (let b = 0; b < old.length; b++) {
                track.removeChild(old[b]);
            }
            for (let v = 0; v < visible.length; v++) {
                const p = visible[v];
                const btn = document.createElement("button");
                btn.className = "fate-pos";
                btn.type = "button";
                btn.setAttribute("role", "radio");
                btn.setAttribute("data-pos", String(p));
                btn.textContent = toggle.options[p];
                const active = p === record.current;
                btn.classList.toggle("is-active", active);
                btn.setAttribute("aria-checked", active ? "true" : "false");
                track.appendChild(btn);
            }
        }

        const block = card.querySelector('[data-role="toggles"]');
        if (block) {
            block.classList.toggle("is-hidden", revealedCount === 0);
        }
        const counter = card.querySelector('[data-role="toggle-counter"]');
        if (counter) {
            counter.innerHTML = "<span>Открыто тумблеров</span><b>" + revealedCount + " / " + hero.toggles.length + "</b>";
        }

        let openEndings = 0;
        for (let e = 0; e < hero.endings.length; e++) {
            if (State.endings.indexOf(hero.endings[e]) !== -1) {
                openEndings++;
            }
        }
        const mini = card.querySelector('[data-role="mini-endings"]');
        if (mini) {
            mini.textContent = openEndings + " / " + hero.endings.length;
        }
        card.classList.toggle("is-selected", State.selectedHero[hero.act] === heroId);
    }

    /**
     * Строит сетку героев. В обучении — ровно 3 карточки, в саге — 10.
     * @returns {void}
     */
    function buildCabin() {
        dom.heroGrid.innerHTML = "";
        const order = heroOrder[ACT_TUTORIAL].concat(heroOrder[ACT_SAGA]);
        for (let i = 0; i < order.length; i++) {
            dom.heroGrid.appendChild(buildHeroCard(order[i]));
        }
        for (let i = 0; i < order.length; i++) {
            renderHeroCard(order[i]);
        }
        renderCabinAct();
    }

    function renderCabinAct() {
        validateSelections();
        const act = State.selectedAct;
        dom.cabinSub.textContent = ACT_TITLES[act] || "";

        const tabs = allEls([".act-tab", "[data-act-tab]"]);
        for (let i = 0; i < tabs.length; i++) {
            const raw = tabs[i].getAttribute("data-act") || tabs[i].getAttribute("data-act-tab");
            const isCurrent = String(raw) === String(act) || (raw === "tutorial" && act === ACT_TUTORIAL) || (raw === "saga" && act === ACT_SAGA);
            tabs[i].classList.toggle("is-active", isCurrent);
            tabs[i].setAttribute("aria-selected", isCurrent ? "true" : "false");
        }

        const cards = dom.heroGrid.querySelectorAll(".hero-card");
        let visibleCount = 0;
        for (let c = 0; c < cards.length; c++) {
            const cardAct = parseInt(cards[c].getAttribute("data-act"), 10);
            const show = cardAct === act;
            cards[c].classList.toggle("is-hidden", !show);
            cards[c].style.display = show ? "" : "none";
            if (show) {
                visibleCount++;
            }
        }

        if (dom.cabinTitle) {
            const oldBadge = dom.cabinTitle.querySelector(".lg-act-badge");
            if (oldBadge) {
                oldBadge.parentNode.removeChild(oldBadge);
            }
            const badge = document.createElement("span");
            badge.className = "lg-act-badge";
            badge.textContent = act === ACT_TUTORIAL ? "ОБУЧЕНИЕ · " + visibleCount + " ГЕРОЯ" : "САГА · " + visibleCount + " ГЕРОЕВ";
            dom.cabinTitle.appendChild(badge);
        }
        renderSelectedPlate();
    }

    function renderSelectedPlate() {
        validateSelections();
        const heroId = State.selectedHero[State.selectedAct];
        const hero = allHeroes[heroId];
        if (!hero) {
            return;
        }
        dom.selMono.textContent = hero.name.charAt(0);
        dom.selMono.style.setProperty("--char-accent", hero.accent);
        dom.selName.textContent = hero.name;
        dom.selRole.textContent = (hero.role || "герой") + " · готов к рейсу";
        dom.sailHeroName.textContent = "за " + hero.name;
    }

    function selectHero(heroId) {
        const hero = allHeroes[heroId];
        if (!hero) {
            return;
        }
        State.selectedHero[hero.act] = heroId;
        const cards = dom.heroGrid.querySelectorAll('.hero-card[data-act="' + hero.act + '"]');
        for (let i = 0; i < cards.length; i++) {
            renderHeroCard(cards[i].getAttribute("data-hero"));
        }
        renderSelectedPlate();
        saveState();
        playClick();
    }

    function renderActProgress() {
        const counts = { 0: { open: 0, total: 0 }, 1: { open: 0, total: 0 } };
        for (let i = 0; i < endingOrder.length; i++) {
            const act = endingAct[endingOrder[i]];
            if (!counts[act]) {
                continue;
            }
            counts[act].total++;
            if (State.endings.indexOf(endingOrder[i]) !== -1) {
                counts[act].open++;
            }
        }
        dom.act0Text.textContent = counts[0].open + " / " + counts[0].total;
        dom.act0Fill.style.width = (counts[0].total ? counts[0].open / counts[0].total * 100 : 0) + "%";
        dom.act1Text.textContent = counts[1].open + " / " + counts[1].total;
        dom.act1Fill.style.width = (counts[1].total ? counts[1].open / counts[1].total * 100 : 0) + "%";
    }

    /* ====================================================================== */
    /* 12. СЦЕНА                                                               */
    /* ====================================================================== */

    const Scene = {
        act: ACT_TUTORIAL,
        heroId: null,
        scene: null,
        lineIndex: 0,
        location: "",
        typing: false,
        fullText: "",
        seenKey: "",
        typePos: 0,
        typeAcc: 0,
        typeLast: 0,
        raf: 0,
        skipOn: false,
        fastOn: false,
        skipTimer: 0,
        active: false,
        phase: "lines",
        pendingContinuation: null
    };

    /**
     * Запускает рейс строго по манифесту текущего акта.
     * @returns {void}
     */
    function startVoyage() {
        refreshManifests();
        const act = State.selectedAct;
        const manifest = manifests[act];
        if (!manifest) {
            reportMissingManifest(act);
            return;
        }
        validateSelections();
        let heroId = State.selectedHero[act];
        if (!manifest.heroes[heroId]) {
            heroId = heroOrder[act][0];
            State.selectedHero[act] = heroId;
        }
        const hero = manifest.heroes[heroId];
        if (!hero || !hero.startScene) {
            console.error("[Хроники Либерталии] У героя " + heroId + " нет startScene.", hero);
            toast("У героя нет стартовой сцены (см. консоль)", "warn");
            return;
        }

        Scene.act = act;
        Scene.heroId = heroId;
        Scene.active = true;
        Scene.skipOn = false;
        dom.btnSkip.classList.remove("is-on");
        dom.btnSkip.setAttribute("aria-pressed", "false");
        dom.scene.classList.remove("cg-active");
        dom.endingBanner.classList.add("is-hidden");
        dom.dialogueBox.classList.remove("is-hidden");
        dom.choiceList.innerHTML = "";
        removeEndingExtras();

        dom.hudAct.textContent = act === ACT_TUTORIAL ? "Акт 0 · Первый рейс (обучение)" : "Акт 1 · Хроники Либерталии";
        dom.heroSlotName.textContent = hero.name;
        dom.heroSlotMono.textContent = hero.name.charAt(0);
        dom.heroSlotArt.style.setProperty("--char-accent", hero.accent);

        showScreen("scene");
        playBell();
        enterScene(hero.startScene);
    }

    function enterScene(target) {
        const scene = resolveScene(target);
        if (!scene) {
            finishWithFinale();
            return;
        }
        Scene.scene = scene;
        Scene.lineIndex = 0;
        Scene.phase = "lines";
        Scene.pendingContinuation = null;
        Scene.location = scene.location || "";
        dom.hudLocation.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-map"></use></svg>' + Scene.location;
        updateCrumb();
        dom.choiceList.innerHTML = "";
        dom.endingBanner.classList.add("is-hidden");
        dom.dialogueBox.classList.remove("is-hidden");
        removeEndingExtras();
        dom.scene.classList.remove("cg-active");

        loadSceneBackground(scene.bg);
        applyLeftSlot(scene.left);
        applyHeroEmotion(scene.emotion || "neutral");
        if (scene.cg) {
            loadCg(scene.cg, "good");
            dom.cgCaption.textContent = "";
            dom.scene.classList.add("cg-active");
        }
        playLine((scene.lines && scene.lines[0]) || { who: "Летописец", text: "…" });
    }

    function applyLeftSlot(left) {
        if (!left || left.kind === "none") {
            dom.interlocutor.classList.add("is-gone");
            return;
        }
        dom.interlocutor.classList.remove("is-gone");
        dom.interlocutor.setAttribute("data-format", left.kind === "crowd" ? "crowd" : "single");
        dom.interlocutorName.textContent = left.name || "";
        dom.interlocutorStamp.textContent = left.kind === "crowd" ? "16:9 · ОТРЯД NPC" : "3:4 · СОБЕСЕДНИК";
        loadAssetInto(left.asset, dom.interlocutorArt, {
            icon: left.kind === "crowd" ? "#i-crowd" : "#i-bust",
            ratioClass: left.kind === "crowd" ? "ratio-wide" : "ratio-portrait"
        });
    }

    function applyHeroEmotion(emotion) {
        const safe = EMOTIONS.indexOf(emotion) !== -1 ? emotion : "neutral";
        const hero = allHeroes[Scene.heroId];
        if (!hero) return;
        dom.heroSlotMono.textContent = hero.name.charAt(0);
        loadAssetInto(Scene.heroId + "_" + safe, dom.heroSlotArt, {
            accent: hero.accent,
            icon: "#i-bust",
            mono: hero.name.charAt(0),
            ratioClass: "ratio-portrait"
        });
    }
    function playLine(line) {
        if (line.bg) {
            loadSceneBackground(line.bg);
        }
        if (line.left) {
            applyLeftSlot(line.left);
        }
        if (line.emotion) {
            applyHeroEmotion(line.emotion);
        }
        if (typeof line.cg === "string") {
            if (line.cg === "") {
                dom.scene.classList.remove("cg-active");
            } else {
                loadCg(line.cg, "good");
                dom.scene.classList.add("cg-active");
            }
        }
        dom.speaker.textContent = line.who || "Рассказчик";
        typeText(line.text || "", Scene.heroId + ":" + Scene.scene.id + ":" + Scene.lineIndex);
    }

    function typeText(text, seenKey) {
        window.cancelAnimationFrame(Scene.raf);
        window.clearTimeout(Scene.skipTimer);
        Scene.fullText = text;
        Scene.seenKey = seenKey;
        Scene.typePos = 0;
        Scene.typeAcc = 0;
        Scene.typeLast = 0;
        Scene.typing = true;
        dom.dialogueText.textContent = "";
        dom.typeCaret.classList.add("is-typing");
        dom.continueInd.classList.remove("is-ready");

        const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) {
            finishTyping();
            return;
        }

        function frame(ts) {
            if (!Scene.typing || !Scene.active) {
                return;
            }
            if (!Scene.typeLast) {
                Scene.typeLast = ts;
            }
            const dt = (ts - Scene.typeLast) / 1000;
            Scene.typeLast = ts;
            Scene.typeAcc += dt * TYPE_SPEED_CPS * (Scene.fastOn ? FAST_MULTIPLIER : 1);
            const target = Math.min(Scene.fullText.length, Math.floor(Scene.typeAcc));
            if (target > Scene.typePos) {
                Scene.typePos = target;
                dom.dialogueText.textContent = Scene.fullText.slice(0, Scene.typePos);
            }
            if (Scene.typePos >= Scene.fullText.length) {
                finishTyping();
                return;
            }
            Scene.raf = window.requestAnimationFrame(frame);
        }
        Scene.raf = window.requestAnimationFrame(frame);
    }

    function finishTyping() {
        Scene.typing = false;
        dom.dialogueText.textContent = Scene.fullText;
        dom.typeCaret.classList.remove("is-typing");
        dom.continueInd.classList.add("is-ready");
        markSeen(Scene.seenKey);

        const lines = Scene.scene.lines || [];
        if (Scene.lineIndex < lines.length - 1) {
            if (Scene.skipOn && wasSeen(Scene.seenKey)) {
                Scene.skipTimer = window.setTimeout(advance, SKIP_DELAY_MS);
            }
            return;
        }
        prepareContinuation();
    }

    function prepareContinuation() {
        const scene = Scene.scene;
        if (scene.ending) {
            Scene.pendingContinuation = { type: "ending", ending: scene.ending };
            return;
        }
        if (scene.choices && scene.choices.length) {
            Scene.phase = "choice";
            Scene.skipOn = false;
            dom.btnSkip.classList.remove("is-on");
            dom.btnSkip.setAttribute("aria-pressed", "false");
            renderChoices(scene);
            return;
        }
        if (scene.branches && scene.branches.length) {
            const branch = pickBranch(scene, Scene.heroId);
            Scene.pendingContinuation = branch ? { type: "goto", target: branch.next } : { type: "finale" };
            if (Scene.skipOn) {
                Scene.skipTimer = window.setTimeout(advance, BRANCH_DELAY_MS);
            }
            return;
        }
        if (scene.next) {
            Scene.pendingContinuation = { type: "goto", target: scene.next };
            if (Scene.skipOn && wasSeen(Scene.seenKey)) {
                Scene.skipTimer = window.setTimeout(advance, SKIP_DELAY_MS);
            }
            return;
        }
        Scene.pendingContinuation = { type: "finale" };
    }

    function advance() {
        if (!Scene.active || openModalName) {
            return;
        }
        if (Scene.typing) {
            finishTyping();
            return;
        }
        if (Scene.phase === "choice" || Scene.phase === "ending") {
            return;
        }
        const lines = Scene.scene.lines || [];
        if (Scene.lineIndex < lines.length - 1) {
            Scene.lineIndex++;
            playPage();
            playLine(lines[Scene.lineIndex]);
            return;
        }
        const continuation = Scene.pendingContinuation;
        if (!continuation) {
            return;
        }
        Scene.pendingContinuation = null;
        if (continuation.type === "ending") {
            revealEnding(continuation.ending);
        } else if (continuation.type === "goto") {
            playPage();
            enterScene(continuation.target);
        } else {
            finishWithFinale();
        }
    }

    function renderChoices(scene) {
        dom.choiceList.innerHTML = "";
        dom.speaker.textContent = "Развилка судьбы";
        for (let i = 0; i < scene.choices.length; i++) {
            const choice = scene.choices[i];
            const allowed = checkRequires(choice.requires);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn" + (allowed ? "" : " lg-choice-locked");
            btn.setAttribute("data-choice", String(i));
            btn.disabled = !allowed;
            btn.style.setProperty("--stagger", String(i));

            const key = document.createElement("span");
            key.className = "choice-key";
            key.textContent = String(i + 1);
            const body = document.createElement("span");
            body.className = "choice-body";
            const text = document.createElement("span");
            text.className = "choice-text";
            text.textContent = choice.text;
            body.appendChild(text);

            const hint = document.createElement("span");
            hint.className = "choice-hint";
            hint.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-quill"></use></svg><span class="choice-hint-text"></span>';
            hint.querySelector(".choice-hint-text").textContent = choice.hint || "";
            body.appendChild(hint);

            if (choice.requires) {
                const req = document.createElement("span");
                req.className = "lg-req-note";
                req.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg><span></span>';
                req.querySelector("span").textContent = allowed
                    ? "Условие выполнено: " + describeRequires(choice.requires)
                    : (State.settings.hints ? "Закрыто. Нужно: " + describeRequires(choice.requires) : "Путь закрыт: другой герой ещё не создал условий");
                body.appendChild(req);
            }

            const unlock = document.createElement("span");
            unlock.className = "lg-unlock-note";
            unlock.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-wheel"></use></svg><span></span>';
            unlock.querySelector("span").textContent = describeUnlock(scene.id, i);
            body.appendChild(unlock);

            btn.appendChild(key);
            btn.appendChild(body);
            dom.choiceList.appendChild(btn);
        }
    }

    function describeUnlock(sceneId, choiceIndex) {
        const hero = allHeroes[Scene.heroId];
        if (!hero || !hero.toggles.length) {
            return "";
        }
        const map = choiceToggleMap[Scene.heroId] || {};
        const toggleIndex = typeof map[sceneId] === "number" ? map[sceneId] : 0;
        const toggle = hero.toggles[toggleIndex];
        const positionIndex = Math.min(choiceIndex, toggle.options.length - 1);
        if (positionIndex === 0) {
            return "Тумблер «" + toggle.label + "»: базовая позиция (без нового открытия)";
        }
        return "Откроет: " + toggle.label + " → «" + toggle.options[positionIndex] + "»";
    }

    function pickChoice(choiceIndex) {
        if (Scene.phase !== "choice") {
            return;
        }
        const choice = Scene.scene.choices[choiceIndex];
        if (!choice || !checkRequires(choice.requires)) {
            return;
        }
        applyChoiceUnlock(Scene.heroId, Scene.scene.id, choiceIndex);
        Scene.phase = "lines";
        dom.choiceList.innerHTML = "";
        playClick();
        enterScene(choice.next);
    }

    function markSeen(key) {
        const hs = heroState(Scene.heroId);
        if (hs.seen.indexOf(key) === -1) {
            hs.seen.push(key);
            saveState();
        }
    }

    function wasSeen(key) {
        return heroState(Scene.heroId).seen.indexOf(key) !== -1;
    }

    function finishWithFinale() {
        const endingId = resolveFinale(Scene.heroId);
        if (!endingId) {
            Scene.stop();
            showScreen("hub");
            return;
        }
        enterScene(endingId);
    }

    function removeEndingExtras() {
        const note = dom.endingBanner.querySelector('[data-role="personal-note"]');
        if (note) {
            note.parentNode.removeChild(note);
        }
        const epi = dom.endingBanner.querySelector('[data-role="epilogue"]');
        if (epi) {
            epi.parentNode.removeChild(epi);
        }
    }

    function revealEnding(endingId) {
        const ending = allEndings[endingId];
        if (!ending) {
            Scene.stop();
            showScreen("hub");
            return;
        }
        Scene.phase = "ending";
        loadCg(ending.cg, ending.type);
        dom.cgCaption.textContent = "«" + ending.title + "»";
        dom.scene.classList.add("cg-active");

        const isNew = State.endings.indexOf(endingId) === -1;
        if (isNew) {
            State.endings.push(endingId);
        }
        const hs = heroState(Scene.heroId);
        if (endingHeroId(ending) === Scene.heroId && hs.endings.indexOf(endingId) === -1) {
            hs.endings.push(endingId);
        }
        hs.voyages++;
        State.voyageCount++;

        let personalId = null;
        if (endingHeroId(ending) === Scene.heroId) {
            personalId = resolvePersonalEnding(Scene.heroId);
            if (personalId && personalId !== endingId && State.endings.indexOf(personalId) === -1) {
                State.endings.push(personalId);
                if (hs.endings.indexOf(personalId) === -1) {
                    hs.endings.push(personalId);
                }
            }
        }

        saveState();
        renderHeroCard(Scene.heroId);
        renderActProgress();

        dom.endingType.textContent = (ENDING_TYPE_LABELS[ending.type] || "Печать").toUpperCase();
        dom.endingType.setAttribute("data-type", ending.type);
        dom.endingName.textContent = "«" + ending.title + "»";
        dom.endingNote.textContent = (isNew ? "Новая печать сломана!" : "Эта печать уже была сломана.") + " Рейсов за героя: " + hs.voyages + ".";

        removeEndingExtras();
        if (personalId && personalId !== endingId && allEndings[personalId]) {
            const note = document.createElement("div");
            note.className = "lg-personal-note";
            note.setAttribute("data-role", "personal-note");
            note.textContent = "Личная печать рейса: «" + allEndings[personalId].title + "». Тумблеры героя определили его собственную судьбу.";
            dom.endingBanner.appendChild(note);
        }
        if (Scene.act === ACT_SAGA && endingId !== "end_true_dawn_libertalia" && resolveScene("global_finale_gather")) {
            const epi = document.createElement("button");
            epi.className = "btn btn-parchment lg-epilogue-btn";
            epi.type = "button";
            epi.setAttribute("data-role", "epilogue");
            epi.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-flag"></use></svg>К общему финалу Либерталии';
            dom.endingBanner.appendChild(epi);
        }

        dom.endingBanner.classList.remove("is-hidden");
        dom.dialogueBox.classList.add("is-hidden");
        playBell();
        if (isNew) {
            toast("Открыта концовка «" + ending.title + "»", "success");
        }
    }

    Scene.stop = function () {
        Scene.active = false;
        Scene.typing = false;
        window.cancelAnimationFrame(Scene.raf);
        window.clearTimeout(Scene.skipTimer);
        dom.scene.classList.remove("cg-active");
        dom.choiceList.innerHTML = "";
    };

    /* ====================================================================== */
    /* 13. СУДОВОЙ ЖУРНАЛ                                                      */
    /* ====================================================================== */

    function renderJournal() {
        let openCount = 0;
        for (let i = 0; i < endingOrder.length; i++) {
            if (State.endings.indexOf(endingOrder[i]) !== -1) {
                openCount++;
            }
        }
        dom.journalProgressText.textContent = openCount + " / " + endingOrder.length;
        dom.journalProgressFill.style.width = (endingOrder.length ? openCount / endingOrder.length * 100 : 0) + "%";
        dom.endingsGrid.innerHTML = "";

        appendJournalSection(ACT_TUTORIAL, "Акт 0 · Первый рейс (обучение)");
        for (let h = 0; h < heroOrder[ACT_TUTORIAL].length; h++) {
            appendJournalHero(heroOrder[ACT_TUTORIAL][h], ACT_TUTORIAL);
        }
        appendJournalSection(ACT_SAGA, "Акт 1 · Хроники Либерталии");
        for (let h = 0; h < heroOrder[ACT_SAGA].length; h++) {
            appendJournalHero(heroOrder[ACT_SAGA][h], ACT_SAGA);
        }
        appendJournalGlobal();
    }

    function appendJournalSection(act, title) {
        if (journalFilter === "act0" && act !== ACT_TUTORIAL) {
            return;
        }
        if (journalFilter === "act1" && act !== ACT_SAGA) {
            return;
        }
        let total = 0;
        let open = 0;
        for (let i = 0; i < endingOrder.length; i++) {
            if (endingAct[endingOrder[i]] !== act) {
                continue;
            }
            total++;
            if (State.endings.indexOf(endingOrder[i]) !== -1) {
                open++;
            }
        }
        if (total === 0) {
            return;
        }
        const section = document.createElement("div");
        section.className = "lg-journal-section";
        section.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg><span class="lg-journal-section-title"></span><span class="lg-journal-section-count"></span>';
        section.querySelector(".lg-journal-section-title").textContent = title;
        section.querySelector(".lg-journal-section-count").textContent = open + " / " + total;
        dom.endingsGrid.appendChild(section);
    }

    function appendJournalHero(heroId, act) {
        if (journalFilter === "act0" && act !== ACT_TUTORIAL) {
            return;
        }
        if (journalFilter === "act1" && act !== ACT_SAGA) {
            return;
        }
        const hero = allHeroes[heroId];
        const list = hero.endings.filter(function (id) {
            return journalFilter !== "open" || State.endings.indexOf(id) !== -1;
        });
        if (journalFilter === "open" && !list.length) {
            return;
        }
        const head = document.createElement("div");
        head.className = "lg-journal-hero-head";
        head.style.setProperty("--char-accent", hero.accent);
        head.innerHTML = '<span class="lg-journal-hero-name"></span><span class="lg-journal-hero-role"></span>';
        head.querySelector(".lg-journal-hero-name").textContent = hero.name;
        head.querySelector(".lg-journal-hero-role").textContent = hero.role || "";
        dom.endingsGrid.appendChild(head);
        for (let i = 0; i < list.length; i++) {
            dom.endingsGrid.appendChild(buildEndingCard(list[i]));
        }
    }

    function appendJournalGlobal() {
        if (journalFilter === "act0") {
            return;
        }
        const list = endingOrder.filter(function (id) {
            if (endingHeroId(allEndings[id]) !== "global") {
                return false;
            }
            return journalFilter !== "open" || State.endings.indexOf(id) !== -1;
        });
        if (!list.length) {
            return;
        }
        const head = document.createElement("div");
        head.className = "lg-journal-hero-head";
        head.style.setProperty("--char-accent", "#e8b54d");
        head.innerHTML = '<span class="lg-journal-hero-name">Судьба Либерталии</span><span class="lg-journal-hero-role">общие финалы и истинная концовка</span>';
        dom.endingsGrid.appendChild(head);
        for (let i = 0; i < list.length; i++) {
            dom.endingsGrid.appendChild(buildEndingCard(list[i]));
        }
    }

    function buildEndingCard(endingId) {
        const ending = allEndings[endingId];
        const open = State.endings.indexOf(endingId) !== -1;
        const card = document.createElement("div");
        card.className = "ending-card" + (open ? " is-open" : " is-locked");
        const num = ("00" + (endingOrder.indexOf(endingId) + 1)).slice(-3);

        if (open) {
            card.innerHTML =
                '<span class="ending-num">№ ' + num + '</span>' +
                '<span class="ending-card-type" data-type="' + ending.type + '">' + (ENDING_TYPE_LABELS[ending.type] || "Печать") + '</span>' +
                '<div class="lg-ending-cg" data-role="cg"></div>' +
                '<span class="ending-card-name"></span>' +
                '<span class="lg-ending-desc"></span>' +
                '<span class="lg-ending-quote"></span>' +
                '<span class="ending-card-stamp"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>Печать сломана</span>';
            card.querySelector(".ending-card-name").textContent = "«" + ending.title + "»";
            card.querySelector(".lg-ending-desc").textContent = ending.text || "";
            card.querySelector(".lg-ending-quote").textContent = ending.quote ? "«" + ending.quote + "»" : "";
            loadAssetInto(ending.cg, card.querySelector('[data-role="cg"]'), { icon: "#i-compass", ratioClass: "ratio-wide", showDesc: false });
        } else {
            card.innerHTML =
                '<span class="ending-num">№ ' + num + '</span>' +
                '<span class="ending-q">?</span>' +
                '<span class="ending-card-hero"></span>' +
                '<span class="ending-card-stamp is-sealed"><svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg>Под сургучом</span>' +
                '<span class="lg-ending-hint"></span>';
            const heroId = endingHeroId(ending);
            const heroName = heroId === "global" ? "Либерталия" : (allHeroes[heroId] ? allHeroes[heroId].name : heroId);
            card.querySelector(".ending-card-hero").textContent = heroName + " · Акт " + endingAct[endingId];
            card.querySelector(".lg-ending-hint").textContent = ending.hint || ending.quote || "Подсказка скрыта в тумане.";
        }
        return card;
    }

    /* ====================================================================== */
    /* 14. НАСТРОЙКИ И АССЕТЫ                                                  */
    /* ====================================================================== */

    function applySettings() {
        const s = State.settings;
        document.body.classList.toggle("hints-off", !s.hints);
        document.body.classList.toggle("hints-on", s.hints);
        dom.swHints.checked = s.hints;
        dom.hintsState.textContent = s.hints ? "ВКЛ" : "ВЫКЛ";
        dom.swMusic.checked = s.music;
        dom.musicState.textContent = s.music ? "ВКЛ" : "ВЫКЛ";
        dom.swSfx.checked = s.sfx;
        dom.sfxState.textContent = s.sfx ? "ВКЛ" : "ВЫКЛ";
        dom.volMusic.value = String(s.musicVol);
        dom.volMusicVal.textContent = s.musicVol + "%";
        dom.volMusic.style.setProperty("--val", s.musicVol + "%");
        dom.volSfx.value = String(s.sfxVol);
        dom.volSfxVal.textContent = s.sfxVol + "%";
        dom.volSfx.style.setProperty("--val", s.sfxVol + "%");
        dom.btnMaster.classList.toggle("is-muted", s.muted);
        dom.masterLabel.textContent = s.muted ? "Звук: ВЫКЛ" : "Звук: ВКЛ";
        audioApplySettings();
        if (openModalName === "journal") {
            renderJournal();
        }
        if (Scene.phase === "choice" && Scene.scene) {
            renderChoices(Scene.scene);
        }
    }

    function rebuildAssetFilter() {
        if (dom.assetFilter === ghostEl) {
            return;
        }
        dom.assetFilter.innerHTML = "";
        const all = document.createElement("option");
        all.value = "all";
        all.textContent = "Все категории";
        dom.assetFilter.appendChild(all);
        const cats = Object.keys(CATEGORY_LABELS);
        for (let i = 0; i < cats.length; i++) {
            const option = document.createElement("option");
            option.value = cats[i];
            option.textContent = CATEGORY_LABELS[cats[i]];
            dom.assetFilter.appendChild(option);
        }
    }

    function renderAssets() {
        const keys = Object.keys(assets);
        const counts = {};
        for (let i = 0; i < keys.length; i++) {
            const cat = assets[keys[i]].category;
            counts[cat] = (counts[cat] || 0) + 1;
        }

        dom.assetsSummary.innerHTML = "";
        const total = document.createElement("span");
        total.className = "asset-chip asset-chip-total";
        total.textContent = "Всего: " + keys.length + " файлов";
        dom.assetsSummary.appendChild(total);
        const cats = Object.keys(CATEGORY_LABELS);
        for (let c = 0; c < cats.length; c++) {
            const chip = document.createElement("span");
            chip.className = "asset-chip";
            chip.textContent = CATEGORY_LABELS[cats[c]] + ": " + (counts[cats[c]] || 0);
            dom.assetsSummary.appendChild(chip);
        }

        const query = (dom.assetSearch.value || "").trim().toLowerCase();
        const filter = dom.assetFilter.value || "all";
        dom.assetsTbody.innerHTML = "";
        let shown = 0;

        for (let a = 0; a < keys.length; a++) {
            const key = keys[a];
            const entry = assets[key];
            if (!entry) {
                continue;
            }
            if (filter !== "all" && entry.category !== filter) {
                continue;
            }
            if (query && entry.path.toLowerCase().indexOf(query) === -1 && (entry.desc || "").toLowerCase().indexOf(query) === -1) {
                continue;
            }
            shown++;

            const tr = document.createElement("tr");
            const tdThumb = document.createElement("td");
            tdThumb.className = "col-file lg-assets-thumb-cell";
            const thumbWrap = document.createElement("div");
            tdThumb.appendChild(thumbWrap);
            const code = document.createElement("code");
            code.textContent = entry.path;
            tdThumb.appendChild(code);

            const tdFormat = document.createElement("td");
            tdFormat.className = "col-format";
            tdFormat.innerHTML = '<span class="format-badge" data-format="' + (entry.ratio === RATIO_PORTRAIT ? "portrait" : "wide") + '">' + entry.ratio + '</span>';

            const tdDesc = document.createElement("td");
            tdDesc.className = "col-desc";
            tdDesc.textContent = entry.desc || "";

            const tdStatus = document.createElement("td");
            tdStatus.className = "col-status";
            const badge = document.createElement("span");
            badge.className = "lg-assets-count-badge is-checking";
            badge.setAttribute("data-path", entry.path);
            badge.textContent = "Проверка…";
            tdStatus.appendChild(badge);

            tr.appendChild(tdThumb);
            tr.appendChild(tdFormat);
            tr.appendChild(tdDesc);
            tr.appendChild(tdStatus);
            dom.assetsTbody.appendChild(tr);
            probeAssetThumb(entry.path, thumbWrap, entry.ratio, badge);
        }
        dom.assetsCount.textContent = "Показано " + shown + " из " + keys.length + ".";
    }

    function probeAssetThumb(path, container, ratio, badge) {
        container.innerHTML = "";
        const img = new Image();
        img.className = "lg-assets-thumb";
        img.alt = "";
        img.onload = function () {
            assetFileStatus[path] = "loaded";
            if (container.isConnected) {
                container.innerHTML = "";
                container.appendChild(img);
            }
            if (badge && badge.isConnected) {
                badge.className = "lg-assets-count-badge is-loaded";
                badge.textContent = "Загружено";
            }
        };
        img.onerror = function () {
            assetFileStatus[path] = "stub";
            if (container.isConnected) {
                container.innerHTML = "";
                const ph = document.createElement("div");
                ph.className = "lg-assets-thumb-ph";
                ph.textContent = ratio || "?";
                container.appendChild(ph);
            }
            if (badge && badge.isConnected) {
                badge.className = "lg-assets-count-badge is-stub";
                badge.textContent = "Заглушка";
            }
        };
        img.src = path;
    }

    function refreshAssetStatuses() {
        if (openModalName !== "settings" || !dom.tabAssets.classList.contains("is-active")) {
            return;
        }
        const badges = dom.assetsTbody.querySelectorAll(".lg-assets-count-badge");
        for (let i = 0; i < badges.length; i++) {
            const status = assetFileStatus[badges[i].getAttribute("data-path")];
            if (status === "loaded") {
                badges[i].className = "lg-assets-count-badge is-loaded";
                badges[i].textContent = "Загружено";
            } else if (status === "stub") {
                badges[i].className = "lg-assets-count-badge is-stub";
                badges[i].textContent = "Заглушка";
            }
        }
    }

    function buildAssetListText() {
        const keys = Object.keys(assets);
        const lines = [];
        lines.push("ХРОНИКИ ЛИБЕРТАЛИИ — ПОЛНЫЙ ПЕРЕЧЕНЬ ИЗОБРАЖЕНИЙ (" + keys.length + " файлов)");
        lines.push("Портреты 3:4 (прозрачные PNG), фоны/толпа/CG 16:9. Папка img/ рядом с index.html.");
        lines.push("");
        const cats = Object.keys(CATEGORY_LABELS);
        for (let c = 0; c < cats.length; c++) {
            lines.push("[" + CATEGORY_LABELS[cats[c]].toUpperCase() + "]");
            for (let i = 0; i < keys.length; i++) {
                const entry = assets[keys[i]];
                if (entry && entry.category === cats[c]) {
                    lines.push(entry.path + "  —  " + entry.ratio + "  —  " + entry.desc);
                }
            }
            lines.push("");
        }
        return lines.join("\n");
    }

    function fallbackCopy(text) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand("copy");
        } catch (err) {
            toast("Не удалось скопировать: браузер запретил доступ", "warn");
        }
        document.body.removeChild(ta);
    }

    function copyAssetList() {
        const text = buildAssetListText();
        const btn = dom.btnCopyAssets;
        function done() {
            btn.classList.add("is-copied");
            toast("Перечень скопирован: " + Object.keys(assets).length + " файлов", "success");
            playClick();
            window.setTimeout(function () {
                btn.classList.remove("is-copied");
            }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () {
                fallbackCopy(text);
                done();
            });
        } else {
            fallbackCopy(text);
            done();
        }
    }

    function resetProgress() {
        const settings = State.settings;
        State = freshState();
        State.settings = settings;
        validateSelections();
        saveState();
        buildCabin();
        renderActProgress();
        renderJournal();
        dom.resetConfirm.classList.add("is-hidden");
        Scene.stop();
        showScreen("acts");
        closeModal();
        toast("Прогресс сброшен. Все печати снова под сургучом.", "warn");
        playBell();
    }

    /* ====================================================================== */
    /* 15. ВЫБОР АКТА: НАДЁЖНЫЙ ПЕРЕХВАТ ЛЮБОЙ КНОПКИ                          */
    /* ====================================================================== */

    /**
     * Открывает акт: скрывает выбор акта, показывает каюту, рисует героев.
     * @param {number} act Номер акта.
     * @returns {boolean}
     */
    function selectAct(act) {
        const changed = refreshManifests();
        if (changed) {
            const heroIds = Object.keys(allHeroes);
            for (let i = 0; i < heroIds.length; i++) {
                heroState(heroIds[i]);
                buildChoiceMap(heroIds[i]);
            }
        }

        const manifest = manifests[act];
        if (!manifest) {
            reportMissingManifest(act);
            return false;
        }

        State.selectedAct = act;
        validateSelections();
        saveState();

        collectDom();
        buildCabin();
        renderCabinAct();
        renderActProgress();
        showScreen("hub");
        playBell();

        console.info(
            "[Хроники Либерталии] Открыт " + (act === ACT_TUTORIAL ? "Акт 0 «Первый рейс»" : "Акт 1 «Хроники Либерталии»") +
            " из " + manifestSource[act] + "; героев в каюте: " + heroOrder[act].length +
            " (" + heroOrder[act].join(", ") + ")."
        );
        return true;
    }

    /**
     * Опознаёт триггер выбора акта в цепочке предков клика.
     * @param {EventTarget} target Цель клика.
     * @returns {{act:number, el:Element}|null}
     */
    function findActTrigger(target) {
        if (!target || target.nodeType !== 1) {
            return null;
        }
        const el = target.closest('button, a, [role="button"], .act-card, [data-act], [data-action], .act-tab, .btn-enter-act');
        if (!el) {
            return null;
        }
        if (el.closest(".hero-card") || el.closest("#hero-grid, #hub-grid, .hero-grid")) {
            return null;
        }
        if (el.closest(".modal") || el.closest(".topbar") || el.closest(".brand")) {
            return null;
        }
        if (el.closest("#screen-scene, #scene-screen, .screen-scene")) {
            return null;
        }

        const action = (el.getAttribute("data-action") || "").toLowerCase();
        if (action === "act0" || action === "tutorial" || action === "enter-tutorial") {
            return { act: ACT_TUTORIAL, el: el };
        }
        if (action === "act1" || action === "saga" || action === "enter-saga") {
            return { act: ACT_SAGA, el: el };
        }

        const raw = el.getAttribute("data-act");
        if (raw !== null) {
            const value = String(raw).toLowerCase();
            if (value === "0" || value === "tutorial" || value === "act0" || value === "act_0") {
                return { act: ACT_TUTORIAL, el: el };
            }
            if (value === "1" || value === "saga" || value === "act1" || value === "act_1" || value === "main") {
                return { act: ACT_SAGA, el: el };
            }
        }

        const id = (el.id || "").toLowerCase();
        if (/(act[-_]?0|tutorial|first[-_]?voyage|pervy[-_]?reys)/.test(id)) {
            return { act: ACT_TUTORIAL, el: el };
        }
        if (/(act[-_]?1|saga|main[-_]?story)/.test(id)) {
            return { act: ACT_SAGA, el: el };
        }

        const text = nodeText(el);
        if (text.length < 220) {
            if (/первый рейс|обучение|акт\s*0/.test(text)) {
                return { act: ACT_TUTORIAL, el: el };
            }
            if (/войти в сагу|основная сага|акт\s*1/.test(text)) {
                return { act: ACT_SAGA, el: el };
            }
        } else {
            if (/акт\s*0/.test(text) && /первый рейс/.test(text)) {
                return { act: ACT_TUTORIAL, el: el };
            }
            if (/акт\s*1/.test(text) && /хроники либерталии/.test(text)) {
                return { act: ACT_SAGA, el: el };
            }
        }
        return null;
    }

    /**
     * Опознаёт кнопку «Начать плавание».
     * @param {EventTarget} target Цель клика.
     * @returns {Element|null}
     */
    function findSailTrigger(target) {
        if (!target || target.nodeType !== 1) {
            return null;
        }
        const el = target.closest('button, a, [role="button"], [data-action]');
        if (!el) {
            return null;
        }
        if (el.closest(".modal") || el.closest(".hero-card")) {
            return null;
        }
        const action = (el.getAttribute("data-action") || "").toLowerCase();
        if (action === "sail" || action === "start-voyage") {
            return el;
        }
        const id = (el.id || "").toLowerCase();
        if (/sail|start[-_]?voyage|begin[-_]?voyage/.test(id)) {
            return el;
        }
        if (/начать плавание/.test(nodeText(el))) {
            return el;
        }
        return null;
    }

    /**
     * Навешивает прямые слушатели на все найденные кнопки Акта 0 и Акта 1.
     * @returns {number} Количество привязанных узлов.
     */
    function bindActButtonsDirectly() {
        const nodes = allEls([
            ".btn-enter-act", "[data-act]", "[data-action]", ".act-tab",
            "#btn-act0", "#btn-act-0", "#act0-btn", "#btn-tutorial", "#enter-tutorial",
            "#btn-act1", "#btn-act-1", "#act1-btn", "#btn-saga"
        ]);
        let bound = 0;
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            if (node.__lgActBound) {
                continue;
            }
            const trigger = findActTrigger(node);
            if (!trigger) {
                continue;
            }
            node.__lgActBound = true;
            node.addEventListener("click", function (ev) {
                if (ev.__lgActHandled) {
                    return;
                }
                ev.__lgActHandled = true;
                ev.preventDefault();
                selectAct(trigger.act);
            });
            bound++;
        }
        return bound;
    }

    /* ====================================================================== */
    /* 16. СОБЫТИЯ                                                             */
    /* ====================================================================== */

    function bindEvents() {
        /* Делегированный перехват в capture — работает даже если DOM заменён. */
        document.addEventListener("click", function (ev) {
            if (ev.__lgActHandled) {
                return;
            }
            const now = Date.now();
            const actTrigger = findActTrigger(ev.target);
            if (actTrigger) {
                if (now - actClickGuard < 120) {
                    return;
                }
                actClickGuard = now;
                ev.__lgActHandled = true;
                ev.preventDefault();
                ev.stopPropagation();
                selectAct(actTrigger.act);
                return;
            }
            const sailTrigger = findSailTrigger(ev.target);
            if (sailTrigger && currentScreen === "hub") {
                ev.__lgActHandled = true;
                ev.preventDefault();
                ev.stopPropagation();
                startVoyage();
            }
        }, true);

        bindActButtonsDirectly();

        dom.btnHome.addEventListener("click", function () {
            playClick();
            showScreen("acts");
        });
        dom.btnTopJournal.addEventListener("click", function () {
            openModal("journal");
        });
        dom.btnTopSettings.addEventListener("click", function () {
            openModal("settings");
        });
        dom.btnMaster.addEventListener("click", function () {
            State.settings.muted = !State.settings.muted;
            saveState();
            applySettings();
            if (!State.settings.muted) {
                playClick();
            }
        });
        dom.btnCabinBack.addEventListener("click", function () {
            playClick();
            showScreen("acts");
        });
        dom.btnJournal.addEventListener("click", function () {
            openModal("journal");
        });
        dom.btnSettings.addEventListener("click", function () {
            openModal("settings");
        });

        dom.heroGrid.addEventListener("click", function (ev) {
            const posBtn = ev.target.closest(".fate-pos");
            if (posBtn) {
                if (!posBtn.disabled) {
                    manualSwitch(
                        posBtn.closest(".hero-card").getAttribute("data-hero"),
                        posBtn.closest(".fate-toggle").getAttribute("data-toggle"),
                        parseInt(posBtn.getAttribute("data-pos"), 10)
                    );
                }
                ev.stopPropagation();
                return;
            }
            const card = ev.target.closest(".hero-card");
            if (card) {
                selectHero(card.getAttribute("data-hero"));
            }
        });

        dom.btnSceneExit.addEventListener("click", function () {
            playClick();
            Scene.stop();
            showScreen("hub");
        });
        dom.dialogueBox.addEventListener("click", function (ev) {
            if (ev.target.closest(".read-btn") || ev.target.closest(".btn-next")) {
                return;
            }
            advance();
        });
        dom.btnNext.addEventListener("click", advance);
        dom.btnSkip.addEventListener("click", function () {
            Scene.skipOn = !Scene.skipOn;
            dom.btnSkip.classList.toggle("is-on", Scene.skipOn);
            dom.btnSkip.setAttribute("aria-pressed", Scene.skipOn ? "true" : "false");
            playClick();
            if (Scene.skipOn && !Scene.typing && Scene.phase === "lines") {
                if (wasSeen(Scene.seenKey)) {
                    advance();
                } else {
                    toast("Пропуск остановится на непрочитанной реплике", "info");
                }
            }
        });
        dom.btnFast.addEventListener("click", function () {
            Scene.fastOn = !Scene.fastOn;
            dom.btnFast.classList.toggle("is-on", Scene.fastOn);
            dom.btnFast.setAttribute("aria-pressed", Scene.fastOn ? "true" : "false");
            playClick();
        });
        dom.choiceList.addEventListener("click", function (ev) {
            const btn = ev.target.closest(".choice-btn");
            if (btn && !btn.disabled) {
                pickChoice(parseInt(btn.getAttribute("data-choice"), 10));
            }
        });
        dom.btnEndingRetry.addEventListener("click", function () {
            playClick();
            startVoyage();
        });
        dom.btnEndingCabin.addEventListener("click", function () {
            playClick();
            Scene.stop();
            showScreen("hub");
        });
        dom.btnEndingJournal.addEventListener("click", function () {
            openModal("journal");
        });
        dom.endingBanner.addEventListener("click", function (ev) {
            if (ev.target.closest('[data-role="epilogue"]')) {
                playClick();
                dom.endingBanner.classList.add("is-hidden");
                dom.dialogueBox.classList.remove("is-hidden");
                dom.scene.classList.remove("cg-active");
                Scene.phase = "lines";
                enterScene("global_finale_gather");
            }
        });

        const scrims = allEls([".modal-scrim"]);
        for (let s = 0; s < scrims.length; s++) {
            scrims[s].addEventListener("click", closeModal);
        }
        dom.btnJournalClose.addEventListener("click", closeModal);
        dom.btnSettingsClose.addEventListener("click", closeModal);

        const jFilters = allEls([".journal-filter"]);
        for (let jf = 0; jf < jFilters.length; jf++) {
            jFilters[jf].addEventListener("click", function () {
                journalFilter = this.getAttribute("data-filter");
                for (let x = 0; x < jFilters.length; x++) {
                    const on = jFilters[x] === this;
                    jFilters[x].classList.toggle("is-active", on);
                    jFilters[x].setAttribute("aria-selected", on ? "true" : "false");
                }
                renderJournal();
                playClick();
            });
        }

        const sTabs = allEls([".settings-tab"]);
        for (let st = 0; st < sTabs.length; st++) {
            sTabs[st].addEventListener("click", function () {
                const tab = this.getAttribute("data-tab");
                for (let x = 0; x < sTabs.length; x++) {
                    const on = sTabs[x] === this;
                    sTabs[x].classList.toggle("is-active", on);
                    sTabs[x].setAttribute("aria-selected", on ? "true" : "false");
                }
                dom.tabGame.classList.toggle("is-active", tab === "game");
                dom.tabAssets.classList.toggle("is-active", tab === "assets");
                if (tab === "assets") {
                    renderAssets();
                }
                playClick();
            });
        }

        dom.swHints.addEventListener("change", function () {
            State.settings.hints = this.checked;
            saveState();
            applySettings();
            playClick();
        });
        dom.swMusic.addEventListener("change", function () {
            State.settings.music = this.checked;
            saveState();
            applySettings();
            playClick();
        });
        dom.swSfx.addEventListener("change", function () {
            State.settings.sfx = this.checked;
            saveState();
            applySettings();
            playClick();
        });
        dom.volMusic.addEventListener("input", function () {
            State.settings.musicVol = parseInt(this.value, 10);
            saveState();
            applySettings();
        });
        dom.volSfx.addEventListener("input", function () {
            State.settings.sfxVol = parseInt(this.value, 10);
            saveState();
            applySettings();
        });
        dom.volSfx.addEventListener("change", playClick);
        dom.btnReset.addEventListener("click", function () {
            dom.resetConfirm.classList.remove("is-hidden");
            playClick();
        });
        dom.btnResetNo.addEventListener("click", function () {
            dom.resetConfirm.classList.add("is-hidden");
            playClick();
        });
        dom.btnResetYes.addEventListener("click", resetProgress);
        dom.assetSearch.addEventListener("input", renderAssets);
        dom.assetFilter.addEventListener("change", renderAssets);
        dom.btnCopyAssets.addEventListener("click", copyAssetList);

        document.addEventListener("keydown", function (ev) {
            const tag = ev.target ? ev.target.tagName : "";
            if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
                if (ev.key !== "Escape") {
                    return;
                }
            }
            if (ev.key === "Escape") {
                if (openModalName) {
                    closeModal();
                } else if (currentScreen === "scene") {
                    Scene.stop();
                    showScreen("hub");
                } else if (currentScreen === "hub") {
                    showScreen("acts");
                }
                return;
            }
            if (ev.key === "m" || ev.key === "M" || ev.key === "ь" || ev.key === "Ь") {
                State.settings.muted = !State.settings.muted;
                saveState();
                applySettings();
                return;
            }
            if (currentScreen === "scene" && !openModalName) {
                if (ev.key === " " || ev.key === "Enter") {
                    ev.preventDefault();
                    advance();
                    return;
                }
                const num = parseInt(ev.key, 10);
                if (num >= 1 && num <= 4 && Scene.phase === "choice") {
                    pickChoice(num - 1);
                }
            }
        });

        const unlockAudio = function () {
            audioInit();
            if (Audio.ctx && Audio.ctx.state === "suspended") {
                Audio.ctx.resume();
            }
            document.removeEventListener("pointerdown", unlockAudio);
            document.removeEventListener("keydown", unlockAudio);
        };
        document.addEventListener("pointerdown", unlockAudio);
        document.addEventListener("keydown", unlockAudio);

        if (typeof window.ResizeObserver === "function" && dom.dialogueZone !== ghostEl) {
            const ro = new window.ResizeObserver(function (entries) {
                for (let i = 0; i < entries.length; i++) {
                    dom.scene.style.setProperty("--dlg-h", Math.ceil(entries[i].contentRect.height) + "px");
                }
            });
            ro.observe(dom.dialogueZone);
        }
    }

    /* ====================================================================== */
    /* 17. ИНИЦИАЛИЗАЦИЯ                                                       */
    /* ====================================================================== */

    function init() {
        if (initialized) {
            return;
        }
        initialized = true;

        installLegacyAudioSandbox();
        refreshManifests();
        loadState();

        const heroIds = Object.keys(allHeroes);
        for (let i = 0; i < heroIds.length; i++) {
            heroState(heroIds[i]);
            buildChoiceMap(heroIds[i]);
        }

        takeOverDom();
        collectDom();
        injectEngineStyles();
        rebuildAssetFilter();
        bindEvents();
        applySettings();
        buildCabin();
        renderActProgress();
        renderJournal();
        renderAssets();
        showScreen("acts");

        const bound = bindActButtonsDirectly();

        console.info(
            "[Хроники Либерталии] Движок активен.\n" +
            "  Акт 0 (обучение): " + (manifests[ACT_TUTORIAL] ? manifestSource[ACT_TUTORIAL] + " · героев " + heroOrder[ACT_TUTORIAL].length : "НЕ НАЙДЕН") + "\n" +
            "  Акт 1 (сага):     " + (manifests[ACT_SAGA] ? manifestSource[ACT_SAGA] + " · героев " + heroOrder[ACT_SAGA].length : "НЕ НАЙДЕН") + "\n" +
            "  Сцен: " + Object.keys(allScenes).length + " · концовок: " + endingOrder.length + " · ассетов: " + Object.keys(assets).length + "\n" +
            "  Кнопок выбора акта привязано напрямую: " + bound + " (плюс делегированный перехват по id / data-act / тексту)."
        );

        if (!manifests[ACT_TUTORIAL]) {
            console.warn(
                "[Хроники Либерталии] Обучение пока не загружено. Ключи window.LibertaliaGame: [" +
                Object.keys(window.LibertaliaGame).join(", ") +
                "]. Данные могут подгрузиться позже — движок перечитает их при клике."
            );
        }
    }

    LG.engine = {
        init: init,
        selectAct: selectAct,
        startTutorial: function () { return selectAct(ACT_TUTORIAL); },
        startSaga: function () { return selectAct(ACT_SAGA); },
        showScreen: showScreen,
        openModal: openModal,
        closeModal: closeModal,
        toast: toast,
        selectHero: selectHero,
        startVoyage: startVoyage,
        renderJournal: renderJournal,
        renderAssets: renderAssets,
        loadAssetInto: loadAssetInto,
        refreshManifests: refreshManifests,
        getState: function () { return State; },
        heroes: allHeroes,
        endings: allEndings,
        scenes: allScenes,
        manifests: manifests
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
            if (!initialized) {
                init();
            }
        });
    } else if (!LG.ui) {
        init();
    }
})();