/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  ХРОНИКИ ЛИБЕРТАЛИИ · ШАГ 2
 *  Файл: data_assets_tutorial.js
 * ═══════════════════════════════════════════════════════════════════════════
 *  Содержимое:
 *    1. window.LibertaliaGame.assets   — словарь ровно на 108 графических
 *       файлов-заглушек: ключ -> { path, ratio, category, desc }.
 *       ratio: "3:4" (портреты) или "16:9" (всё широкое).
 *       desc всегда начинается с формата в квадратных скобках: "[3:4] …".
 *    2. window.LibertaliaGame.tutorial — Акт 0 «Первый рейс» (Сен-Мало, 1690):
 *       три героя, строго по ДВА многопозиционных тумблера на каждого,
 *       полные деревья сцен с развилками на ОБА тумблера и 12 уникальных
 *       мини-концовок, привязанных к фонам, портретам и CG-иллюстрациям.
 *
 *  Схема сцены (SceneNode), которую читает движок (Шаг 4):
 *    {
 *      id:       string,               — уникальный ключ сцены
 *      location: string,               — подпись для HUD сцены
 *      bg:       string,               — ключ ассета фона (16:9, слой на 100%)
 *      left:     { kind, asset, name },— слот собеседника слева:
 *                                        kind "crowd"  -> 16:9, левые 60%;
 *                                        kind "single" -> 3:4;
 *                                        kind "none"   -> слот скрыт
 *      emotion:  string,               — эмоция активного героя справа (3:4):
 *                                        "neutral" | "angry" | "fear" | "triumph"
 *      cg:       string|null,          — ключ CG 16:9 поверх всего (или null)
 *      lines:    [ { who, text, emotion?, left?, bg?, cg? } ],
 *                                      — реплики; поля с ? переопределяют
 *                                        оформление прямо по ходу сцены
 *      choices:  [ { text, hint, next, when? } ],   — развилка на 2–4 варианта
 *      branches: [ { when?, next } ],  — авторазвилка по тумблерам героя;
 *                                        when: { toggle: "t1"|"t2",
 *                                                value: "…" } либо
 *                                                { toggle, values: [...] };
 *                                        ветка без when — запасная
 *      next:     string,               — переход, если нет choices/branches
 *      ending:   string                — ключ мини-концовки (терминальная сцена)
 *    }
 *
 *  Тумблеры героя: toggles[0] = "t1", toggles[1] = "t2".
 *  Первая позиция каждого тумблера — по умолчанию (defaultIndex: 0).
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function () {
    "use strict";

    /* ====================================================================== */
    /* 0. ПРОСТРАНСТВО ИМЁН И ИМЕНОВАННЫЕ КОНСТАНТЫ                            */
    /* ====================================================================== */

    window.LibertaliaGame = window.LibertaliaGame || {};

    /** @type {Object} Единый глобальный объект игры. */
    const LG = window.LibertaliaGame;

    const RATIO_PORTRAIT = "3:4";
    const RATIO_WIDE = "16:9";

    const CATEGORY_HERO = "hero";
    const CATEGORY_NPC_SINGLE = "npc_single";
    const CATEGORY_NPC_CROWD = "npc_crowd";
    const CATEGORY_BACKGROUND = "background";
    const CATEGORY_CG = "cg";

    const EMOTION_NEUTRAL = "neutral";
    const EMOTION_ANGRY = "angry";
    const EMOTION_FEAR = "fear";
    const EMOTION_TRIUMPH = "triumph";

    const EXPECTED_ASSET_COUNT = 108;
    const EXPECTED_HERO_PORTRAIT_COUNT = 52;
    const EXPECTED_NPC_SINGLE_COUNT = 4;
    const EXPECTED_NPC_CROWD_COUNT = 12;
    const EXPECTED_BACKGROUND_COUNT = 20;
    const EXPECTED_CG_COUNT = 20;
    const EXPECTED_TUTORIAL_ENDING_COUNT = 12;
    const TOGGLES_PER_HERO = 2;

    /* ====================================================================== */
    /* 1. СЛОВАРЬ АССЕТОВ — РОВНО 108 ФАЙЛОВ                                   */
    /*    52 портрета героев + 4 одиночных NPC + 12 толп/отрядов               */
    /*    + 20 фонов + 20 CG = 108                                             */
    /* ====================================================================== */

    /**
     * @typedef {Object} AssetEntry
     * @property {string} path     Путь файла относительно корня игры.
     * @property {string} ratio    "3:4" или "16:9".
     * @property {string} category Одна из категорий CATEGORY_*.
     * @property {string} desc     Описание, начинается с "[формат] ".
     */

    /** @type {Object.<string, AssetEntry>} */
    const assets = {

        /* ──────────────────────────────────────────────────────────────── */
        /* 1.1 ГЕРОИ ОСНОВНОЙ САГИ: hero_01 … hero_10, по 4 эмоции (40 файлов) */
        /* ──────────────────────────────────────────────────────────────── */

        hero_01_neutral: {
            path: "img/hero_01_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Джеймса Миссона (спокойствие): тёмные волосы до плеч, синий камзол без знаков различия, открытый задумчивый взгляд утописта."
        },
        hero_01_angry: {
            path: "img/hero_01_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Джеймса Миссона (гнев): тот же синий камзол, сжатые челюсти, потемневшие глаза, рука стискивает отворот плаща."
        },
        hero_01_fear: {
            path: "img/hero_01_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Джеймса Миссона (страх): бледное лицо, расширенные зрачки, прядь волос прилипла к виску, взгляд ищет выход."
        },
        hero_01_triumph: {
            path: "img/hero_01_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Джеймса Миссона (триумф): распахнутый синий камзол, поднятый подбородок, глаза горят верой в республику."
        },

        hero_02_neutral: {
            path: "img/hero_02_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет аббата Караччоли (спокойствие): худое лицо, тонзура, чёрная сутана, латинский крест на груди, тихие горящие глаза."
        },
        hero_02_angry: {
            path: "img/hero_02_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет аббата Караччоли (гнев): сжатые тонкие губы, крест зажат в кулаке, взгляд проповедника перед анафемой."
        },
        hero_02_fear: {
            path: "img/hero_02_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет аббата Караччоли (страх): тень от решётки на сутане, дрожащие пальцы на чётках, шёпот молитвы."
        },
        hero_02_triumph: {
            path: "img/hero_02_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет аббата Караччоли (триумф): поднятая рука с раскрытой ладонью, просветлённое лицо, ветер треплет сутану."
        },

        hero_03_neutral: {
            path: "img/hero_03_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Томаса Тью (спокойствие): румяный джентльмен в треуголке, кружевные манжеты, королевский патент за отворотом камзола."
        },
        hero_03_angry: {
            path: "img/hero_03_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Томаса Тью (гнев): треуголка сдвинута, патент выхвачен из-за отворота, красное лицо оскорблённого джентльмена."
        },
        hero_03_fear: {
            path: "img/hero_03_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Томаса Тью (страх): побелевшие губы, рука прижата к животу, кружевной манжет в тёмном пятне."
        },
        hero_03_triumph: {
            path: "img/hero_03_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Томаса Тью (триумф): довольный прищур, патент поднят двумя пальцами, золото на весах удачи."
        },

        hero_04_neutral: {
            path: "img/hero_04_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Генри Эвери (спокойствие): широкоплечий, чёрная борода с проседью, алый шарф, тяжёлый немигающий взгляд короля пиратов."
        },
        hero_04_angry: {
            path: "img/hero_04_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Генри Эвери (гнев): оскал в чёрной бороде, алый шарф хлещет по ветру, ладонь на рукояти сабли."
        },
        hero_04_fear: {
            path: "img/hero_04_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Генри Эвери (страх): редкая тень тревоги на каменном лице, взгляд через плечо — ищет погоню."
        },
        hero_04_triumph: {
            path: "img/hero_04_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Генри Эвери (триумф): голова запрокинута в беззвучном хохоте, на кулаке блестит могольский перстень."
        },

        hero_05_neutral: {
            path: "img/hero_05_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Уильяма Кидда (спокойствие): поджарый, седеющие виски, строгий чёрный кафтан законника, усталые внимательные глаза."
        },
        hero_05_angry: {
            path: "img/hero_05_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Уильяма Кидда (гнев): смятый в руке патент, вздувшаяся жилка на виске, крик человека, которого предали."
        },
        hero_05_fear: {
            path: "img/hero_05_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Уильяма Кидда (страх): взгляд снизу вверх на невидимую петлю, пальцы разжимают письмо, которого не прочтут."
        },
        hero_05_triumph: {
            path: "img/hero_05_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Уильяма Кидда (триумф): расправленные плечи, поднятый документ с печатью, впервые за годы — улыбка."
        },

        hero_06_neutral: {
            path: "img/hero_06_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Эдварда Инглэнда (спокойствие): добродушное обветренное лицо, рыжеватая борода, потёртый синий камзол доброго пирата."
        },
        hero_06_angry: {
            path: "img/hero_06_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Эдварда Инглэнда (гнев): редкая ярость добряка — сдвинутые брови, кулак на столе кодекса, рыжая борода дыбом."
        },
        hero_06_fear: {
            path: "img/hero_06_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Эдварда Инглэнда (страх): усталый взгляд на собственный экипаж, ладонь пустая — саблю отняли свои."
        },
        hero_06_triumph: {
            path: "img/hero_06_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Эдварда Инглэнда (триумф): широкая улыбка в рыжей бороде, протянутая рука освобождённому пленнику."
        },

        hero_07_neutral: {
            path: "img/hero_07_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Оливье Левассёра «Ля Бюз» (спокойствие): смуглое лицо, тонкие усы, шрам через бровь, зелёный шарф, насмешливый прищур."
        },
        hero_07_angry: {
            path: "img/hero_07_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Оливье Левассёра (гнев): прищур превратился в щели, шрам побелел, зелёный шарф сорван с шеи."
        },
        hero_07_fear: {
            path: "img/hero_07_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Оливье Левассёра (страх): взгляд на верёвку в чужих руках, пальцы прячут лист шифра за пазуху."
        },
        hero_07_triumph: {
            path: "img/hero_07_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Оливье Левассёра (триумф): корсар кланяется толпе, лист шифра поднят над головой, улыбка острее сабли."
        },

        hero_08_neutral: {
            path: "img/hero_08_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Кристофера Кондента (спокойствие): гладко выбрит, камзол цвета вина, перстни игрока на пальцах, лёгкая улыбка."
        },
        hero_08_angry: {
            path: "img/hero_08_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Кристофера Кондента (гнев): улыбка сорвана, кости зажаты в кулаке, винный камзол расстёгнут для удара."
        },
        hero_08_fear: {
            path: "img/hero_08_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Кристофера Кондента (страх): впервые не улыбается — взгляд на катящуюся кость, которая ещё не легла."
        },
        hero_08_triumph: {
            path: "img/hero_08_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Кристофера Кондента (триумф): подбрасывает золотой в ладони, улыбка человека, у которого выпало зеро его цвета."
        },

        hero_09_neutral: {
            path: "img/hero_09_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Хауэлла Дэвиса (спокойствие): статный, актёрская осанка, парадный мундир не по чину, рука в театральном полужесте."
        },
        hero_09_angry: {
            path: "img/hero_09_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Хауэлла Дэвиса (гнев): маска сорвана, мундир распахнут, ярость актёра, которому испортили премьеру."
        },
        hero_09_fear: {
            path: "img/hero_09_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Хауэлла Дэвиса (страх): взгляд в заросли берега, где ждёт засада, рука замерла на полпути жеста."
        },
        hero_09_triumph: {
            path: "img/hero_09_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Хауэлла Дэвиса (триумф): глубокий поклон невидимому партеру, форт взят без единого выстрела."
        },

        hero_10_neutral: {
            path: "img/hero_10_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Бартоломью Робертса (спокойствие): высокий, малиновый шёлковый камзол, чёрная шляпа с красным пером, шпага и чай вместо рома."
        },
        hero_10_angry: {
            path: "img/hero_10_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Бартоломью Робертса (гнев): чашка разбита о палубу, малиновый шёлк натянут на плечах, кодекс нарушен — и это лично."
        },
        hero_10_fear: {
            path: "img/hero_10_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Бартоломью Робертса (страх): единственный раз без шляпы, взгляд на картечный дым, белый платок алеет."
        },
        hero_10_triumph: {
            path: "img/hero_10_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет Бартоломью Робертса (триумф): шпага салютует флагу, малиновый камзол горит на солнце, пятьсот призов позади."
        },

        /* ──────────────────────────────────────────────────────────────── */
        /* 1.2 ГЕРОИ ОБУЧЕНИЯ: tut_01 … tut_03, по 4 эмоции (12 файлов)        */
        /* ──────────────────────────────────────────────────────────────── */

        tut_01_neutral: {
            path: "img/tut_01_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет юнги Тоби (спокойствие): четырнадцать лет, веснушки, рыжий вихор, холщовая рубаха не по росту, глаза любопытные и доверчивые."
        },
        tut_01_angry: {
            path: "img/tut_01_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет юнги Тоби (гнев): веснушчатый нос сморщен, рыжий вихор торчит, кулаки сжаты — мальчишка впервые спорит со взрослым миром."
        },
        tut_01_fear: {
            path: "img/tut_01_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет юнги Тоби (страх): огромные глаза, фонарь дрожит в руке, рубаха прилипла к спине, тень люка падает на лицо."
        },
        tut_01_triumph: {
            path: "img/tut_01_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет юнги Тоби (триумф): сияющая улыбка через все веснушки, фонарь поднят как маяк, первый рейс — его победа."
        },

        tut_02_neutral: {
            path: "img/tut_02_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет капитана Дюваля (спокойствие): седой, обветренное лицо, синяя куртка корсара Сен-Мало, серебряная серьга, погасшая трубка."
        },
        tut_02_angry: {
            path: "img/tut_02_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет капитана Дюваля (гнев): седые брови сдвинуты, трубка сломана пополам, серьга качается от резкого поворота головы."
        },
        tut_02_fear: {
            path: "img/tut_02_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет капитана Дюваля (страх): побледневшее лицо старого волка, взгляд на рейд, где уже стоит королевский катер."
        },
        tut_02_triumph: {
            path: "img/tut_02_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет капитана Дюваля (триумф): трубка дымит, синяя куртка распахнута ветру, ладонь лежит на плече юнги."
        },

        tut_03_neutral: {
            path: "img/tut_03_neutral.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет инспектора Моро (спокойствие): сухой человек в чёрном мундире, напудренный парик, лорнет на ленте, папка с королевскими печатями."
        },
        tut_03_angry: {
            path: "img/tut_03_angry.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет инспектора Моро (гнев): лорнет зажат в кулаке, парик сбился, печати на папке звенят как кандалы."
        },
        tut_03_fear: {
            path: "img/tut_03_fear.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет инспектора Моро (страх): впервые потерянная осанка, взгляд на подброшенный в бумаги кошель, лорнет запотел."
        },
        tut_03_triumph: {
            path: "img/tut_03_triumph.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_HERO,
            desc: "[3:4] Портрет инспектора Моро (триумф): протокол подписан, печать прижата большим пальцем, тень улыбки под лорнетом."
        },

        /* ──────────────────────────────────────────────────────────────── */
        /* 1.3 ОДИНОЧНЫЕ ВТОРОСТЕПЕННЫЕ NPC — 4 файла, 3:4                     */
        /* ──────────────────────────────────────────────────────────────── */

        npc_tavern_keeper: {
            path: "img/npc_tavern_keeper.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_NPC_SINGLE,
            desc: "[3:4] Старый трактирщик Гастон из «Слепого пью»: лысина, засаленный фартук, подсвечник в руке, глаза видели всё и молчат."
        },
        npc_judge: {
            path: "img/npc_judge.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_NPC_SINGLE,
            desc: "[3:4] Судья-вешатель: чёрная мантия, длинный белый парик, песочные часы на цепи — отмеряет не время, а шеи."
        },
        npc_surgeon: {
            path: "img/npc_surgeon.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_NPC_SINGLE,
            desc: "[3:4] Корабельный врач Пик: закатанные рукава, круглые очки, пила и чистые тряпки, усталость человека, который шьёт людей."
        },
        npc_governor: {
            path: "img/npc_governor.png",
            ratio: RATIO_PORTRAIT,
            category: CATEGORY_NPC_SINGLE,
            desc: "[3:4] Колониальный губернатор: золотой камзол, цепь должности поверх кружев, на столе карта колоний и чужие подписи."
        },

        /* ──────────────────────────────────────────────────────────────── */
        /* 1.4 ТОЛПА И ОТРЯДЫ NPC — 12 файлов, 16:9                            */
        /* ──────────────────────────────────────────────────────────────── */

        npc_crowd_port: {
            path: "img/npc_crowd_port.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Портовая толпа Сен-Мало: грузчики, торговки рыбой, канатчики и зеваки у мола, крики чаек над мачтами."
        },
        npc_crowd_riot: {
            path: "img/npc_crowd_riot.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Бунтующие матросы: полукруг злых лиц с баграми и кольями, порванная сеть жалованья, искры факелов."
        },
        npc_merchants: {
            path: "img/npc_merchants.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Купцы и ростовщики: тучные камзолы, перстни, гроссбухи и весы, улыбки тоньше лезвия."
        },
        npc_inquisitors: {
            path: "img/npc_inquisitors.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Монахи-инквизиторы: ряд чёрных капюшонов, свечи и протоколы ересей, лица скрыты, перья наготове."
        },
        npc_navy_soldiers: {
            path: "img/npc_navy_soldiers.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Королевские гвардейцы: строй синих мундиров с белыми перевязями, мушкеты наизготовку, барабанщик слева."
        },
        npc_pirate_crew: {
            path: "img/npc_pirate_crew.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Пиратская ватага: смоляные куртки, ножи в зубах, татуированные руки на бочках, ухмылки людей без портов приписки."
        },
        npc_company_guards: {
            path: "img/npc_company_guards.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Наёмники Ост-Индской компании: одинаковые красные куртки с монограммой, платные пики, дисциплина без присяги."
        },
        npc_wounded: {
            path: "img/npc_wounded.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Раненые в лазарете: койки в два яруса, бинты в тёмных пятнах, свечи и лица, которым ещё есть что рассказать."
        },
        npc_madagascar_tribe: {
            path: "img/npc_madagascar_tribe.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Воины Мадагаскара: копья с широким жалом, узоры на щитах, старейшина впереди, взгляд хранителей земли."
        },
        npc_slaves: {
            path: "img/npc_slaves.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Невольники в трюме: цепи на запястьях, полумрак через решётку люка, глаза, в которых ещё не погас огонь."
        },
        npc_captains_council: {
            path: "img/npc_captains_council.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Совет капитанов Либерталии: круглый стол из корабельной доски, флаги за спинами, голоса равных среди равных."
        },
        npc_settlers: {
            path: "img/npc_settlers.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_NPC_CROWD,
            desc: "[16:9] Вольные поселенцы: бывшие пираты с молотками и пилами, женщины с саженцами, дети у недостроенных хижин."
        },

        /* ──────────────────────────────────────────────────────────────── */
        /* 1.5 ФОНЫ ОТКРЫТОГО МИРА — 20 файлов, 16:9                           */
        /* ──────────────────────────────────────────────────────────────── */

        bg_saint_malo: {
            path: "img/bg_saint_malo.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Сен-Мало, 1690: granite-стены города корсаров, лес мачт за бастионом, закат над рейдом и цепь поперёк гавани."
        },
        bg_london_docks: {
            path: "img/bg_london_docks.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Доки Лондона: туман над Темзой, краны-журавли, штабеля тюков, вывески контор Ост-Индской компании."
        },
        bg_tavern: {
            path: "img/bg_tavern.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Портовая таверна «Слепой пью»: низкие балки, свечи в бутылках, дым трубок, столы, помнящие все заговоры порта."
        },
        bg_ship_hold: {
            path: "img/bg_ship_hold.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Трюм брига «Ласточка»: бочки в два яруса, фонарь качается на балке, крысиные глаза между ящиками."
        },
        bg_deck_calm: {
            path: "img/bg_deck_calm.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Палуба в штиль: паруса висят тряпками, зеркальная вода, полуденное солнце и вахтенный у штурвала."
        },
        bg_ocean_storm: {
            path: "img/bg_ocean_storm.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Океанский ураган: водяные горы, рваные молнии, бриг кренится до реями в воду, пена кипит по палубе."
        },
        bg_plantation: {
            path: "img/bg_plantation.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Карибская плантация: ряды сахарного тростника, дом хозяина на холме, кнут надзирающего и далёкий дым сахарни."
        },
        bg_port_royal: {
            path: "img/bg_port_royal.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Порт-Ройял: белый песок, ромовые вывески, губернаторский флаг, фрегаты на рейде — жемчужина, обречённая уйти под воду."
        },
        bg_cape_hope: {
            path: "img/bg_cape_hope.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Мыс Доброй Надежды: чёрные скалы, вечный ветер, стол облаков над столовой горой, волны двух океанов спорят у камней."
        },
        bg_calcutta: {
            path: "img/bg_calcutta.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Фактория в Калькутте: белые колонны компании, тюки индиго и шёлка, веера писцов, решётки на окнах склада."
        },
        bg_coral_reefs: {
            path: "img/bg_coral_reefs.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Коралловые рифы: бирюзовая вода над зубьями, обломки чьего-то киля, рыбы как живые самоцветы."
        },
        bg_madagascar_jungle: {
            path: "img/bg_madagascar_jungle.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Джунгли Мадагаскара: стены лиан, красная земля, крики невиданных птиц, тропа, которую знают только свои."
        },
        bg_sacred_cave: {
            path: "img/bg_sacred_cave.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Священная пещера: сталактиты, охра древних рисунков, дым очага предков, тишина, в которой слышно сердце."
        },
        bg_libertalia_bay: {
            path: "img/bg_libertalia_bay.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Бухта Либерталии: полукруг белого берега, мачты братства, недостроенный мол, флаг без короля над водой."
        },
        bg_libertalia_square: {
            path: "img/bg_libertalia_square.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Площадь Либерталии: помост из корабельных досок, стол устава, круг голосующих — республика размером с ладонь."
        },
        bg_shipyard_fort: {
            path: "img/bg_shipyard_fort.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Верфь и форт: стапель с килем нового корабля, смоляные котлы, пушечные порты форта смотрят в море."
        },
        bg_prison: {
            path: "img/bg_prison.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Королевская тюрьма: мокрый камень, решётки в пол-аршина, свеча надзирателя, цепи, считающие дни лучше календаря."
        },
        bg_captain_cabin: {
            path: "img/bg_captain_cabin.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Капитанская каюта: карта на столе под секстантом, качающаяся лампада, койка в нише, окно в кормовой воде."
        },
        bg_armory: {
            path: "img/bg_armory.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Пороховой арсенал на моле: бочки до стропил, запрещающие фонари знаки, сухой воздух, который боится искры."
        },
        bg_night_beach: {
            path: "img/bg_night_beach.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_BACKGROUND,
            desc: "[16:9] Ночной берег у костра: искры вверх к звёздам, чёрная вода дышит, силуэты тех, кому не спится в порту."
        },

        /* ──────────────────────────────────────────────────────────────── */
        /* 1.6 CG-ИЛЛЮСТРАЦИИ СЦЕН И КОНЦОВОК — 20 файлов, 16:9                */
        /* ──────────────────────────────────────────────────────────────── */

        cg_boarding: {
            path: "img/cg_boarding.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Абордаж в тумане: крючья летят сквозь молоко тумана, сабли скрещиваются над бортом, лица видны только в вспышках."
        },
        cg_fort_volley: {
            path: "img/cg_fort_volley.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Залп береговых батарей: огненная гребёнка из пушечных портов, вода вскипает столбами, фок-мачта складывается."
        },
        cg_shipwreck: {
            path: "img/cg_shipwreck.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Кораблекрушение на рифах: киль на зубах коралла, волны перекатываются через палубу, обломки плывут как щепки судьбы."
        },
        cg_naval_duel: {
            path: "img/cg_naval_duel.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Морская дуэль флагманов: два борта в дыму, реи перепутаны снастями, капитаны салютуют друг другу перед залпом."
        },
        cg_warehouse_fire: {
            path: "img/cg_warehouse_fire.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Пожар на пороховом складе: оранжевое зарево над молом, бочки катятся из ворот, небо цвета расплавленной меди."
        },
        cg_conspiracy: {
            path: "img/cg_conspiracy.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Тайный заговор в кабаке: круг голов над одной свечой, кошель на столе, кинжал прикалывает список имён."
        },
        cg_poison: {
            path: "img/cg_poison.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Отравленный кубок: серебряный кубок на боку, тёмная струя по скатерти, рука ещё тянется — и уже не дотянется."
        },
        cg_secret_map: {
            path: "img/cg_secret_map.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Передача секретной карты: свёрнутый лист из руки в руку под столом, крестик у безымянной бухты, свечи горят неровно."
        },
        cg_slave_revolt: {
            path: "img/cg_slave_revolt.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Бунт на невольничьем судне: разорванные цепи, люк выбит изнутри, восставшие силуэты против закатного неба."
        },
        cg_gallows: {
            path: "img/cg_gallows.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Виселица на площади: помост, петля качается на ветру, толпа замерла, барабанщик ждёт знака судьи."
        },
        cg_sword_duel: {
            path: "img/cg_sword_duel.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Дуэль на шпагах: два клинка в лунном перекрестье, мокрые камни мола, секунданты с фонарями отступили."
        },
        cg_prison_break: {
            path: "img/cg_prison_break.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Побег из тюрьмы: открытая решётка, плащ надзирателя на плечах беглеца, лестница в окно, где ждёт лодка."
        },
        cg_ritual: {
            path: "img/cg_ritual.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Ритуал у костра: круг воинов и моряков, дым поднимается спиралью, ладони над огнём — договор старше бумаги."
        },
        cg_harbor_chain: {
            path: "img/cg_harbor_chain.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Подводная цепь в бухте: звенья толщиной в руку уходят в воду, ворот на моле, цепь либо запирает порт, либо отпускает."
        },
        cg_treasure: {
            path: "img/cg_treasure.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Затонувший клад: сундук в песке на дне, монеты как чешуя, луч солнца сверху и тень ныряльщика."
        },
        cg_sunset_sail: {
            path: "img/cg_sunset_sail.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Отплытие в закат: бриг под полными парусами уходит в медную дорожку солнца, берег тает, впереди — весь океан."
        },
        cg_constitution: {
            path: "img/cg_constitution.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Подписание устава Либерталии: перо над листом, круг рук с мозолями и перстнями, первый закон без короля."
        },
        cg_city_fall: {
            path: "img/cg_city_fall.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Падение и пожар города: рухнувший флаг, дым над площадью, фигуры уходят в джунгли, унося устав в свёртке."
        },
        cg_fleet_truce: {
            path: "img/cg_fleet_truce.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Союз флотов в бухте: мачты разных флагов стоят рядом, шлюпки сходятся к одному молу, вчерашние враги делят воду."
        },
        cg_true_ending: {
            path: "img/cg_true_ending.png",
            ratio: RATIO_WIDE,
            category: CATEGORY_CG,
            desc: "[16:9] Истинная концовка — рассвет Либерталии: розовое небо над бухтой, дети на моле, флаг республики поднят без единой цепи."
        }
    };

    /* ====================================================================== */
    /* 2. АКТ 0 «ПЕРВЫЙ РЕЙС» — СЕН-МАЛО, 1690                                 */
    /* ====================================================================== */

    /**
     * @typedef {Object} ToggleDef
     * @property {string}   id           "t1" или "t2".
     * @property {string}   label        Название тумблера.
     * @property {string[]} options      2–3 позиции; первая — по умолчанию.
     * @property {number}   defaultIndex Всегда 0.
     * @property {string}   hint         Пояснение для режима подсказок.
     */

    /**
     * @typedef {Object} TutorialHero
     * @property {string}      id            tut_01 | tut_02 | tut_03.
     * @property {string}      name          Имя героя.
     * @property {string}      role          Роль в Акте 0.
     * @property {string}      accent        Цвет героя для интерфейса.
     * @property {string}      quote         Реплика-визитка.
     * @property {string}      bio           Краткая биография.
     * @property {string}      startScene    Ключ стартовой сцены.
     * @property {ToggleDef[]} toggles       Ровно два тумблера.
     * @property {string[]}    endings       Ключи его мини-концовок.
     */

    /** @type {Object.<string, TutorialHero>} */
    const tutorialHeroes = {

        tut_01: {
            id: "tut_01",
            name: "Тоби",
            role: "Юнга брига «Ласточка»",
            accent: "#46d6ae",
            quote: "Я ещё ни разу не тонул. Значит, пока везёт?",
            bio: "Четырнадцать лет, рыжий вихор и карман, полный чужих секретов. Сын портовой прачки, нанятый на «Ласточку» за миску похлёбки и обещание моря. Завтра — его первый рейс, если ночь допустит.",
            startScene: "t01_start",
            toggles: [
                {
                    id: "t1",
                    label: "Характер",
                    options: ["Наивный", "Осторожный", "Дерзкий"],
                    defaultIndex: 0,
                    hint: "Характер решает, кому Тоби поверит и куда шагнёт первым."
                },
                {
                    id: "t2",
                    label: "Смекалка",
                    options: ["Прямолинейный", "Хитрый", "Изворотливый"],
                    defaultIndex: 0,
                    hint: "Смекалка решает, что Тоби сделает с тем, что узнал."
                }
            ],
            endings: ["end_toby_powder", "end_toby_overboard", "end_toby_map", "end_toby_voyage"]
        },

        tut_02: {
            id: "tut_02",
            name: "Капитан Дюваль",
            role: "Капитан брига «Ласточка», корсар Сен-Мало",
            accent: "#c96f3a",
            quote: "Устав прост: слушай море, но не верь ему.",
            bio: "Седой волк сен-мальских стен, тридцать лет под каперским патентом. Война с Лигой Аугсбурга опустошила рейд: фрахтов нет, команда голодает, а купцы предлагают груз, который пахнет не воском.",
            startScene: "t02_start",
            toggles: [
                {
                    id: "t1",
                    label: "Отношение к людям",
                    options: ["Черствый", "Великодушный", "Наставник"],
                    defaultIndex: 0,
                    hint: "Отношение к людям решает, кто встанет за капитана в трудный час."
                },
                {
                    id: "t2",
                    label: "Подход к делу",
                    options: ["Законопослушный", "Жадный", "Авантюрный"],
                    defaultIndex: 0,
                    hint: "Подход к делу решает, чем капитан рискнёт ради рейса."
                }
            ],
            endings: ["end_duval_gallows", "end_duval_poison", "end_duval_lockdown", "end_duval_mentor"]
        },

        tut_03: {
            id: "tut_03",
            name: "Инспектор Моро",
            role: "Королевский инспектор порта Сен-Мало",
            accent: "#6aa8ff",
            quote: "Закон — это цепь. Вопрос лишь в том, кого она держит.",
            bio: "Сухой человек с лорнетом и папкой печатей. Служит королю двадцать лет и знает: в порту каждый второй бочонок лжёт. Сегодня ему пришёл донос на «Ласточку» — и на его собственное сердце.",
            startScene: "t03_start",
            toggles: [
                {
                    id: "t1",
                    label: "Служба",
                    options: ["Фанатичный", "Продажный", "Дальновидный"],
                    defaultIndex: 0,
                    hint: "Служба решает, чем для Моро является закон: богом, товаром или инструментом."
                },
                {
                    id: "t2",
                    label: "Сердце",
                    options: ["Бездушный", "Сострадательный"],
                    defaultIndex: 0,
                    hint: "Сердце решает, кого Моро заметит в своих протоколах: статьи или людей."
                }
            ],
            endings: ["end_moreau_ash", "end_moreau_blade", "end_moreau_chair", "end_moreau_door"]
        }
    };

    /* ====================================================================== */
    /* 3. МИНИ-КОНЦОВКИ АКТА 0 — РОВНО 12                                      */
    /* ====================================================================== */

    /**
     * @typedef {Object} TutorialEnding
     * @property {string} id      Ключ концовки.
     * @property {string} hero    Ключ героя.
     * @property {string} title   Название печати.
     * @property {string} type    "bad" | "gray" | "good".
     * @property {string} bg      Ключ финального фона.
     * @property {string} cg      Ключ CG-иллюстрации 16:9.
     * @property {string} emotion Финальная эмоция портрета героя.
     * @property {string} quote   Эпиграф для судового журнала.
     * @property {string} text    Финальный текст летописца.
     */

    /** @type {Object.<string, TutorialEnding>} */
    const tutorialEndings = {

        end_toby_powder: {
            id: "end_toby_powder",
            hero: "tut_01",
            title: "Пороховой мальчик",
            type: "bad",
            bg: "bg_armory",
            cg: "cg_warehouse_fire",
            emotion: EMOTION_FEAR,
            quote: "Свечи для алтаря горят ярче всего, когда они — порох.",
            text: "Тоби заперли в арсенале среди бочек, которым не нужен алтарь. Ночью ватага подожгла склад, заметая следы, и зарево над молом стало единственным маяком, который он видел. Летопись Сен-Мало记下нула лишь: «пропал юнга, мальчик на побегушках»."
        },
        end_toby_overboard: {
            id: "end_toby_overboard",
            hero: "tut_01",
            title: "За бортом до рассвета",
            type: "bad",
            bg: "bg_deck_calm",
            cg: "cg_boarding",
            emotion: EMOTION_FEAR,
            quote: "Дерзость — парус без балласта.",
            text: "Тоби вышел на свет фонаря против целой ватаги, и туман сомкнулся над палубой, как вода. Утром вахтенный нашёл только фонарь у планширя. Море приняло мальчика раньше, чем «Ласточка» снялась с якоря."
        },
        end_toby_map: {
            id: "end_toby_map",
            hero: "tut_01",
            title: "Чужая карта",
            type: "gray",
            bg: "bg_night_beach",
            cg: "cg_secret_map",
            emotion: EMOTION_NEUTRAL,
            quote: "Секрет, который ты оставил себе, начинает владеть тобой.",
            text: "Карта с крестиком у безымянной бухты осталась у Тоби — за пазухой, у сердца, как второй, тяжёлый пульс. Рейс состоялся или сорвался, но мальчик уже знал то, чего не знал капитан, и молчание оказалось первым грузом, который он повёз сам."
        },
        end_toby_voyage: {
            id: "end_toby_voyage",
            hero: "tut_01",
            title: "Первый рейс",
            type: "good",
            bg: "bg_saint_malo",
            cg: "cg_sunset_sail",
            emotion: EMOTION_TRIUMPH,
            quote: "Море любит тех, кто думает, прежде чем ступать.",
            text: "Заговор раскрыт без крови, трюм чист, патент на столе, а капитан впервые назвал Тоби по имени, а не «эй, мальчик». «Ласточка» вышла в медную дорожку заката, и юнга стоял на баке — впереди всего корабля, впереди всей своей жизни."
        },

        end_duval_gallows: {
            id: "end_duval_gallows",
            hero: "tut_02",
            title: "Петля вместо патента",
            type: "bad",
            bg: "bg_saint_malo",
            cg: "cg_gallows",
            emotion: EMOTION_FEAR,
            quote: "Жадность подписывает быстрее, чем читает.",
            text: "Порох без патента — это не груз, это приговор с отложенной датой. Судья-вешатель отмерил Дювалю ровно столько песка, сколько весила одна бочка «свечей». Бриг конфискован, команда распущена, а серьгу капитана сняли до петли — она досталась палачу."
        },
        end_duval_poison: {
            id: "end_duval_poison",
            hero: "tut_02",
            title: "Кубок за короля",
            type: "bad",
            bg: "bg_tavern",
            cg: "cg_poison",
            emotion: EMOTION_FEAR,
            quote: "Ростовщик не прощает долгов. Он их закрывает.",
            text: "Заём под кабалу праздновали в «Слепом пью», и кубок поднесли с поклоном — за короля, за рейс, за удачу. Гастон потянулся предупредить, но опоздал на один вдох. Расписка пережила капитана: долг перешёл к короне, а «Ласточка» — к ростовщикам."
        },
        end_duval_lockdown: {
            id: "end_duval_lockdown",
            hero: "tut_02",
            title: "Гавань на замке",
            type: "gray",
            bg: "bg_saint_malo",
            cg: "cg_harbor_chain",
            emotion: EMOTION_NEUTRAL,
            quote: "Чистая совесть — якорь, который не даёт уйти.",
            text: "Дюваль сделал всё по закону: донёс, опечатал, дождался протоколов. Заговор вскрыт, купцы под следствием, но цепь поперёк гавани поднята до конца дознания. Рейс отложен на год; команда жива, совесть чиста, а паруса meanwhile гниют в сырости — у честности тоже есть цена."
        },
        end_duval_mentor: {
            id: "end_duval_mentor",
            hero: "tut_02",
            title: "Наставник «Ласточки»",
            type: "good",
            bg: "bg_saint_malo",
            cg: "cg_sunset_sail",
            emotion: EMOTION_TRIUMPH,
            quote: "Капитан перевозит грузы. Наставник перевозит людей — в тех, кем они могут стать.",
            text: "Дюваль отказался от грязного груза, выгородил мальчишку и объяснил команде каждое своё «нет». Тоби свидетельствовал за капитана, Моро подписал чистый патент, и город опустил цепь. На закате «Ласточка» вышла в море, и седой волк учил рыжего юнгу читать звёзды."
        },

        end_moreau_ash: {
            id: "end_moreau_ash",
            hero: "tut_03",
            title: "Пепел правосудия",
            type: "bad",
            bg: "bg_armory",
            cg: "cg_warehouse_fire",
            emotion: EMOTION_FEAR,
            quote: "Закон без сердца — факел в пороховом складе.",
            text: "Моро приказал выжечь «заражённый» арсенал для острастки — или просто опоздал к огню, который сам допустил. Ветер с рейда сделал остальное: полыхнуло полпорта. В его протоколе уцелела одна строка, и та обгорела: «меры приняты»."
        },
        end_moreau_blade: {
            id: "end_moreau_blade",
            hero: "tut_03",
            title: "Последняя честь",
            type: "bad",
            bg: "bg_saint_malo",
            cg: "cg_sword_duel",
            emotion: EMOTION_FEAR,
            quote: "Купцы не спорят с законом. Они его вызывают на дуэль.",
            text: "Ростовщики, которых Моро прижал, наняли бретёра и устроили так, что оскорбление пришлось принять. На мокром моле лорнет упал в воду первым. Инспектор дрался по правилам, бретёр — на результат, и протокол о дуэли остался неподписанным."
        },
        end_moreau_chair: {
            id: "end_moreau_chair",
            hero: "tut_03",
            title: "Кресло губернатора",
            type: "gray",
            bg: "bg_port_royal",
            cg: "cg_conspiracy",
            emotion: EMOTION_NEUTRAL,
            quote: "Он не продался. Он купил — себя, в кредит, у собственного молчания.",
            text: "Моро сыграл вдолгую: доля ростовщиков, переведённые стрелки протоколов, рекомендация в колонии. Годы спустя он сидел в губернаторском кресле Порт-Ройяла, и карта на стене была вся в его крестиках. Порт гнил, карьера росла — лорнет по-прежнему видел только то, что хотел."
        },
        end_moreau_door: {
            id: "end_moreau_door",
            hero: "tut_03",
            title: "Дверь без замка",
            type: "good",
            bg: "bg_prison",
            cg: "cg_prison_break",
            emotion: EMOTION_TRIUMPH,
            quote: "Иногда высшая служба закону — один раз его нарушить.",
            text: "Ночью Моро открыл камеру невиновному, подделал протокол освобождения и сам вывел мальчишку к лодке «Ласточки». Утром в бумагах всё было чисто, как никогда. Инспектор впервые смотрел на уходящие паруса не как ревизор — и лорнет не запотел."
        }
    };

    /* ====================================================================== */
    /* 4. ДЕРЕВЬЯ СЦЕН                                                         */
    /* ====================================================================== */

    /**
     * @typedef {Object} DialogueLine
     * @property {string}  who     Имя говорящего для таблички.
     * @property {string}  text    Реплика.
     * @property {string}  [emotion] Переопределение эмоции героя справа.
     * @property {Object}  [left]    Переопределение слота собеседника слева.
     * @property {string}  [bg]      Переопределение фона.
     * @property {string}  [cg]      Переопределение CG ("" — снять CG).
     */

    /** @type {Object.<string, Object>} */
    const tutorialScenes = {

        /* ════════════════════════════════════════════════════════════════ */
        /* 4.1 ТОБИ (tut_01): ночь перед первым рейсом — 23 сцены            */
        /* ════════════════════════════════════════════════════════════════ */

        t01_start: {
            id: "t01_start",
            location: "Сен-Мало • набережная",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_crowd_port", name: "Портовая толпа Сен-Мало" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Сен-Мало, год 1690. Война с Лигой Аугсбурга выпила рейд до дна: каперы стоят без фрахта, а купцы богатеют на чужой нужде. На моле пахнет смолой, рыбой и чем-то ещё — тем, о чём не говорят при фонарях."
                },
                {
                    who: "Тоби",
                    text: "Завтра — мой первый рейс! Капитан Дюваль велел найти фонарь и его самого. Фонарь, говорят, в трюме. А капитан… капитан где-то, где наливают."
                }
            ],
            choices: [
                {
                    text: "Заглянуть в «Слепого пью» за капитаном",
                    hint: "В таверне говорят лишнее — и слышат лишнее.",
                    next: "t01_tavern"
                },
                {
                    text: "Сначала спуститься в трюм за фонарём",
                    hint: "Трюм хранит то, что не вписано в манифест.",
                    next: "t01_hold"
                },
                {
                    text: "Остаться на палубе и дождаться вахты",
                    hint: "Терпение — тоже выбор. Ночь сама придёт к тебе.",
                    next: "t01_deck"
                }
            ]
        },

        t01_tavern: {
            id: "t01_tavern",
            location: "Сен-Мало • таверна «Слепой пью»",
            bg: "bg_tavern",
            left: { kind: "single", asset: "npc_tavern_keeper", name: "Трактирщик Гастон" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Гастон",
                    text: "Капитан? Был. Ушёл час назад с купцами — вон к тому столу, где свечи горят ровнее, чем совесть. Иди отсюда, малёк. Сегодняшний вечер не для юнг."
                },
                {
                    who: "Гастон",
                    text: "И ещё: если услышишь про «свечи для алтарей Вест-Индии» — ты ничего не слышал. Алтари, малёк, nowadays горят без нашего воска.",
                    emotion: EMOTION_FEAR
                }
            ],
            choices: [
                {
                    text: "Расспросить про «свечи» напрямик",
                    hint: "Прямой вопрос в кабаке слышат все, включая не тех.",
                    next: "t01_ask_direct"
                },
                {
                    text: "Сделать вид, что ищешь капитана, и подслушать купцов",
                    hint: "Мальчишка с фонарём — мебель. Мебели не боятся.",
                    next: "t01_eavesdrop"
                },
                {
                    text: "Уйти на корабль: ночь длинная, ещё успеешь",
                    hint: "Палуба безопаснее. Пока.",
                    next: "t01_deck"
                }
            ]
        },

        t01_ask_direct: {
            id: "t01_ask_direct",
            location: "Сен-Мало • таверна «Слепой пью»",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Дяденька, а почему ваши свечи для алтарей пахнут порохом? Я в трюме нюхал, я знаю порох, у нас на «Ласточке»…"
                },
                {
                    who: "Купец в plum-камзоле",
                    text: "Какой смышлёный мальчик. Слишком. У нас как раз есть работа для смышлёных: фонарь носить, рот держать. Пойдём, покажем тебе настоящий фонарь — в арсенале на моле.",
                    left: { kind: "crowd", asset: "npc_pirate_crew", name: "Люди купцов: смоляные куртки" }
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Наивный" },
                    next: "t01_arsenal"
                },
                {
                    when: { toggle: "t1", value: "Осторожный" },
                    next: "t01_deck"
                },
                {
                    when: { toggle: "t1", value: "Дерзкий" },
                    next: "t01_deck_night"
                }
            ]
        },

        t01_arsenal: {
            id: "t01_arsenal",
            location: "Сен-Мало • пороховой арсенал на моле",
            bg: "bg_armory",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ватага контрабандистов" },
            emotion: EMOTION_FEAR,
            cg: "cg_warehouse_fire",
            lines: [
                {
                    who: "Смоляная куртка",
                    text: "Вот он, фонарь, малёк. Целый склад фонарей — бочка к бочке. Только наружу мы тебя пока не выпустим: ночь длинная, а языки короткие."
                },
                {
                    who: "Летописец",
                    text: "Засов лязгнул снаружи. Ночью склад вспыхнул — ватага заметала следы огнём, и ветер с рейда не стал разбираться, кто внутри. Зарево было видно с бастионов.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_toby_powder"
        },

        t01_eavesdrop: {
            id: "t01_eavesdrop",
            location: "Сен-Мало • дальний стол «Слепого пью»",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Купец (шёпотом)",
                    text: "«Свечи» — в трюме «Ласточки», двадцать бочек. Патент Дюваля прикрывает груз до Мыса, дальше карта ведёт к безымянной бухте. Инспектор Моро досматривает завтра на рассвете."
                },
                {
                    who: "Ростовщик (шёпотом)",
                    text: "А если Моро упрётся — у нас есть его цена. Или его петля. Карта, господа, лежит на столе. Пейте за алтари.",
                    cg: "cg_secret_map"
                }
            ],
            next: "t01_wit_fork"
        },

        t01_wit_fork: {
            id: "t01_wit_fork",
            location: "Сен-Мало • тень у очага",
            bg: "bg_tavern",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Тоби знает главное: порох, карта, рассветный досмотр. Знание — как горячая монета: не удержишь в ладони, надо решить, куда её положить."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Прямолинейный" },
                    next: "t01_report_captain"
                },
                {
                    when: { toggle: "t2", value: "Хитрый" },
                    next: "t01_steal_map"
                },
                {
                    when: { toggle: "t2", value: "Изворотливый" },
                    next: "t01_pit_sides"
                }
            ]
        },

        t01_hold: {
            id: "t01_hold",
            location: "Бриг «Ласточка» • трюм",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ватага грузчиков" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Трюм дышит крысами и смолой. Бочки в два яруса, на каждой — аккуратный церковный вензель: «свечи, Вест-Индия». Но нос Тоби не обманешь: из-под вензеля тянет серой."
                },
                {
                    who: "Грузчик (вполголоса)",
                    text: "…до рассвета управиться. Моро досматривает на заре, а к заре мы должны быть «чистыми». Мальчишка?! Эй, малёк, ты чей будешь?",
                    emotion: EMOTION_FEAR
                }
            ],
            choices: [
                {
                    text: "Спросить, почему свечи пахнут порохом",
                    hint: "Вопрос в лоб — как фонарь в лицо: ослепляет обеих.",
                    next: "t01_hold_naive"
                },
                {
                    text: "Схватить фонарь и уйти на палубу",
                    hint: "Уйти живым — уже добыча.",
                    next: "t01_deck"
                },
                {
                    text: "Спрятаться за ящиками и слушать",
                    hint: "За ящиками слышно больше, чем у стола.",
                    next: "t01_hold_listen"
                }
            ]
        },

        t01_hold_naive: {
            id: "t01_hold_naive",
            location: "Бриг «Ласточка» • трюм",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ватага грузчиков" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Я Тоби, юнга! А свечи ваши — порох, я же нюхал! Капитан Дюваль знает, что вы везёте? Он у нас честный, он под патентом ходит!"
                },
                {
                    who: "Старший грузчик",
                    text: "Какой громкий фонарик. Пойдём, малёк, у нас на моле есть склад для громких. Там тебе всё и объясним — про свечи, про капитана и про то, как тихо падает якорь.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Наивный" },
                    next: "t01_arsenal"
                },
                {
                    when: { toggle: "t1", value: "Осторожный" },
                    next: "t01_deck"
                },
                {
                    when: { toggle: "t1", value: "Дерзкий" },
                    next: "t01_deck_fight"
                }
            ]
        },

        t01_hold_listen: {
            id: "t01_hold_listen",
            location: "Бриг «Ласточка» • за ящиками",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ватага грузчиков" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Грузчик (шёпотом)",
                    text: "Капитан ни при чём — думает, воск. Купцы платят нам, Моро досматривает на заре. Карта у старшего: крестик у безымянной бухты, там перегруз на компанию."
                },
                {
                    who: "Летописец",
                    text: "Тоби зажал себе рот ладонью. Теперь он знает про порох, про карту и про рассвет. Осталось решить, что делает с этим знанием юнга, у которого дрожат колени.",
                    emotion: EMOTION_NEUTRAL
                }
            ],
            next: "t01_wit_fork"
        },

        t01_deck: {
            id: "t01_deck",
            location: "Бриг «Ласточка» • палуба, штиль",
            bg: "bg_deck_calm",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Палуба в штиль похожа на спящего зверя. Паруса висят, вода зеркальна, вахтенный дремлет у штурвала. Из трюма доносится скрип — кто-то перекатывает бочки, которых нет в манифесте."
                },
                {
                    who: "Тоби",
                    text: "Капитана нет, фонарь есть, а в трюме работают чужие руки. До рассвета — часы. Что делает юнга, когда корабль ему доверил только палубу?"
                }
            ],
            choices: [
                {
                    text: "Разбудить вахтенного и доложить прямо сейчас",
                    hint: "Слово, сказанное вовремя, стоит целого трюма.",
                    next: "t01_report_captain"
                },
                {
                    text: "Пойти в «Слепого пью» — искать капитана",
                    hint: "Капитан должен узнать первым. Если успеешь.",
                    next: "t01_tavern"
                },
                {
                    text: "Дождаться темноты и проверить трюм самому",
                    hint: "Ночь покажет, кто грузит бочки без манифеста.",
                    next: "t01_deck_night"
                }
            ]
        },

        t01_deck_night: {
            id: "t01_deck_night",
            location: "Бриг «Ласточка» • палуба, полночь",
            bg: "bg_deck_calm",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ночная ватага" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "За полночь с мола пришли шлюпки. Смоляные куртки грузят бочки молча, как грузят гробы. Туман лёг на воду, и в тумане каждый силуэт — вопрос.",
                    emotion: EMOTION_FEAR
                },
                {
                    who: "Смоляная куртка",
                    text: "Ш-ш… малёк на палубе. Спит? Не спит? Эй, ты. Иди сюда, если не трус. Или сиди, если не дурак."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Дерзкий" },
                    next: "t01_deck_fight"
                },
                {
                    when: { toggle: "t1", value: "Осторожный" },
                    next: "t01_wit_fork"
                },
                {
                    when: { toggle: "t1", value: "Наивный" },
                    next: "t01_moreau_gate"
                }
            ]
        },

        t01_deck_fight: {
            id: "t01_deck_fight",
            location: "Бриг «Ласточка» • палуба в тумане",
            bg: "bg_deck_calm",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ночная ватага" },
            emotion: EMOTION_FEAR,
            cg: "cg_boarding",
            lines: [
                {
                    who: "Тоби",
                    text: "Я юнга «Ласточки», и это МОЯ палуба! Уходите с моего корабля, воры! Я вас всех… я вас…"
                },
                {
                    who: "Летописец",
                    text: "Против ватаги у юнги есть только голос. Туман сомкнулся, фонарь погас, и вода приняла мальчика без единого круга — море не любит свидетелей до рассвета.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_toby_overboard"
        },

        t01_report_captain: {
            id: "t01_report_captain",
            location: "Сен-Мало • капитанская каюта «Ласточки»",
            bg: "bg_captain_cabin",
            left: { kind: "single", asset: "tut_02_neutral", name: "Капитан Дюваль" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Капитан! В трюме бочки под вензелем свечей, а пахнут порохом! Чужие люди грузят ночью, у старшего карта с крестиком, а инспектор Моро досматривает на рассвете!"
                },
                {
                    who: "Дюваль",
                    text: "Тихо, малёк. Слово «порох» на ветер не бросают. Ты либо спас мне шею, либо утопил нас обоих — зависит от того, что ты сделаешь дальше. Слушай меня внимательно.",
                    left: { kind: "single", asset: "tut_02_angry", name: "Капитан Дюваль" },
                    emotion: EMOTION_NEUTRAL
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Прямолинейный" },
                    next: "t01_captain_check"
                },
                {
                    when: { toggle: "t2", values: ["Хитрый", "Изворотливый"] },
                    next: "t01_need_proof"
                }
            ]
        },

        t01_need_proof: {
            id: "t01_need_proof",
            location: "Сен-Мало • капитанская каюта «Ласточки»",
            bg: "bg_captain_cabin",
            left: { kind: "single", asset: "tut_02_neutral", name: "Капитан Дюваль" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Слова юнги против купеческих перстней — песок против ядра. Добудь доказательство: карту, бочку, свидетеля. Или найди того, чья печать тяжелее перстня, — Моро. Решай, малёк, ночь коротка."
                }
            ],
            choices: [
                {
                    text: "Вернуться в таверну и выкрасть карту со стола",
                    hint: "Карта — ядро против перстней. Если руки не дрогнут.",
                    next: "t01_steal_map"
                },
                {
                    text: "Идти к инспектору Моро — его печать тяжелее",
                    hint: "Закон поможет. Или закончит всё по-своему.",
                    next: "t01_moreau_gate"
                },
                {
                    text: "Вернуться на палубу и выследить грузчиков ночью",
                    hint: "Ночная ватага сама приведёт к доказательствам.",
                    next: "t01_deck_night"
                }
            ]
        },

        t01_captain_check: {
            id: "t01_captain_check",
            location: "Бриг «Ласточка» • трюм, до рассвета",
            bg: "bg_ship_hold",
            left: { kind: "single", asset: "tut_02_angry", name: "Капитан Дюваль" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Вскрыть! Так… воск сверху, порох снизу. Купцы продали мне алтарь, который взорвёт меня на первом же досмотре. Ватага — за борт, груз — на мол, под протокол. Тоби, ты держал фонарь ровно."
                },
                {
                    who: "Летописец",
                    text: "На рассвете трюм чист, а на столе капитана лежит карта с крестиком у безымянной бухты — доказательство, которое может утопить купцов… или обогатить того, кто его припрячет.",
                    emotion: EMOTION_NEUTRAL
                }
            ],
            choices: [
                {
                    text: "Отдать карту капитану под протокол",
                    hint: "Чистый трюм, чистый патент, чистый рейс.",
                    next: "t01_voyage_clean"
                },
                {
                    text: "Припрятать карту себе — на всякий случай",
                    hint: "Секрет в кармане тяжелее золота в трюме.",
                    next: "t01_keep_map"
                }
            ]
        },

        t01_steal_map: {
            id: "t01_steal_map",
            location: "Сен-Мало • дальний стол «Слепого пью»",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_FEAR,
            cg: "cg_secret_map",
            lines: [
                {
                    who: "Летописец",
                    text: "Тоби пролил кружку эля на край стола — и пока купцы спасали манжеты, свёрнутая карта перекочевала за пазуху юнги. Сердце колотилось громче кабацкого хора."
                },
                {
                    who: "Тоби",
                    text: "Есть! Крестик, бухта, подписи… Теперь у меня в руках их шея. Только чья рука должна её сжать — капитана, инспектора или моя?"
                }
            ],
            choices: [
                {
                    text: "Нести карту капитану Дювалю",
                    hint: "Капитан спасёт рейс, если успеет до рассвета.",
                    next: "t01_captain_check"
                },
                {
                    text: "Нести карту инспектору Моро",
                    hint: "Печать закона. Но у закона свои тумблеры.",
                    next: "t01_moreau_gate"
                },
                {
                    text: "Оставить карту себе и уйти к ночному костру",
                    hint: "Молчание — груз, который везёшь один.",
                    next: "t01_keep_map"
                }
            ]
        },

        t01_pit_sides: {
            id: "t01_pit_sides",
            location: "Сен-Мало • между столом и конторой",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Тоби (шёпотом писцу Моро)",
                    text: "Передайте инспектору: купцы из «Слепого пью» грузят на «Ласточку» порог… тьфу, порох под видом свечей. Досмотр на рассвете. А я тут ни при чём, я фонарь носил."
                },
                {
                    who: "Летописец",
                    text: "Изворотливый юнга стравил две силы и спрятался за третьей. Писец ушёл к Моро, купцы занервничали, ватага на палубе заслышала шаги закона. Ночь треснула по шву.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Дерзкий" },
                    next: "t01_deck_fight"
                },
                {
                    when: { toggle: "t1", values: ["Наивный", "Осторожный"] },
                    next: "t01_moreau_gate"
                }
            ]
        },

        t01_moreau_gate: {
            id: "t01_moreau_gate",
            location: "Сен-Мало • портовая контора инспектора",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_neutral", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Юнга «Ласточки». Ночью. С вестью о порохе. Interesting… Закон велит мне дослушать тебя и записать каждое слово. Говори, мальчик. И помни: протокол не умеет жалеть."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Наивный" },
                    next: "t01_moreau_press"
                },
                {
                    when: { toggle: "t1", value: "Осторожный" },
                    next: "t01_captain_check"
                },
                {
                    when: { toggle: "t1", value: "Дерзкий" },
                    next: "t01_moreau_challenge"
                }
            ]
        },

        t01_moreau_press: {
            id: "t01_moreau_press",
            location: "Сен-Мало • контора, свет одной свечи",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_angry", name: "Инспектор Моро" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Значит, порох на «Ласточке». Значит, КАПИТАН везёт порог без патента! Имя! Печать! Протокол! Мальчик, ты понимаешь, что ты только что сделал со своим капитаном?"
                },
                {
                    who: "Тоби",
                    text: "Капитан не знал! Это купцы! Я… я могу всё объяснить, только не пишите про капитана, он честный, он меня научил звёзды читать…",
                    emotion: EMOTION_FEAR
                }
            ],
            choices: [
                {
                    text: "Выгородить капитана: свалить всё на купцов и ватагу",
                    hint: "Слово юнги может стать щитом. Или якорем.",
                    next: "t01_voyage_clean"
                },
                {
                    text: "Стоять на протоколе: пусть закон разберётся сам",
                    hint: "Закон разберётся. По-своему. С петлёй.",
                    next: "t01_captain_arrested"
                }
            ]
        },

        t01_moreau_challenge: {
            id: "t01_moreau_challenge",
            location: "Сен-Мало • контора инспектора",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_angry", name: "Инспектор Моро" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "А вы чего сидите, господин инспектор? Порох грузят, а вы печати перекладываете! Может, вам купцы уже заплатили, чтобы вы досматривали только пустые бочки?"
                },
                {
                    who: "Моро",
                    text: "Дерзкий мальчишка. Либо ты очень смел, либо очень глуп, либо кто-то очень хитёр твоими устами. Такие, как ты, либо спасают порты, либо горят в них. Посмотрим, кто ты.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Изворотливый" },
                    next: "t01_captain_check"
                },
                {
                    when: { toggle: "t2", values: ["Прямолинейный", "Хитрый"] },
                    next: "t01_arsenal"
                }
            ]
        },

        t01_captain_arrested: {
            id: "t01_captain_arrested",
            location: "Сен-Мало • рассветный рейд",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_navy_soldiers", name: "Королевские гвардейцы" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "На рассвете гвардейцы увели Дюваля под белыми перевязями. Купцы успели вывернуть протокол: порог «принадлежал капитану». «Ласточку» опечатали, команду распустили."
                },
                {
                    who: "Летописец",
                    text: "Тоби остался на берегу — с фонарём, с картой за пазухой и с первым взрослым знанием: закон не всегда справедлив, а правда не всегда свободна.",
                    emotion: EMOTION_NEUTRAL
                }
            ],
            ending: "end_toby_map"
        },

        t01_keep_map: {
            id: "t01_keep_map",
            location: "Сен-Мало • ночной берег у костра",
            bg: "bg_night_beach",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: "cg_secret_map",
            lines: [
                {
                    who: "Летописец",
                    text: "Тоби ушёл к костру на берегу, где искры поднимаются к звёздам. Карта лежала за пазухой, у сердца, и каждый удар отзывался в крестике безымянной бухты."
                },
                {
                    who: "Тоби",
                    text: "Никому. Ни капитану, ни инспектору. Это мой секрет — первый в жизни. Только почему он такой тяжёлый, будто я уже плыву с ним в трюме?"
                }
            ],
            ending: "end_toby_map"
        },

        t01_voyage_clean: {
            id: "t01_voyage_clean",
            location: "Сен-Мало • закатный рейд",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_02_triumph", name: "Капитан Дюваль" },
            emotion: EMOTION_TRIUMPH,
            cg: "cg_sunset_sail",
            lines: [
                {
                    who: "Дюваль",
                    text: "Трюм чист, патент подписан, купцы под протоколом. Ты держал фонарь ровно, Тоби. Не «эй, мальчик» — Тоби. Запомни это имя, оно теперь в судовой роли."
                },
                {
                    who: "Летописец",
                    text: "Цепь гавани ушла под воду, и «Ласточка» легла на медную дорожку заката. Юнга стоял на баке — впереди всего корабля. Первый рейс начался так, как начинаются хорошие летописи.",
                    emotion: EMOTION_TRIUMPH
                }
            ],
            ending: "end_toby_voyage"
        },

        /* ════════════════════════════════════════════════════════════════ */
        /* 4.2 КАПИТАН ДЮВАЛЬ (tut_02): цена рейса — 25 сцен                  */
        /* ════════════════════════════════════════════════════════════════ */

        t02_start: {
            id: "t02_start",
            location: "Сен-Мало • набережная, вечер",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_crowd_port", name: "Портовая толпа Сен-Мало" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Капитан Дюваль стоит на моле тридцать лет, но этот вечер — первый, когда рейд пуст, как тарелка юнги. Война съела фрахты. «Ласточка» готова, команда голодна, а патент ждёт утренней печати Моро."
                },
                {
                    who: "Дюваль",
                    text: "Море не ждёт, а корона не платит. Купцы обещают тройной фрахт за «свечи», ростовщики — заём под подпись, Моро — патент под досмотр. Каждая дверь берёт свою монету. В которую постучать?"
                }
            ],
            choices: [
                {
                    text: "В «Слепого пью» — к купцам за фрахтом",
                    hint: "Тройной фрахт. У тройной цены всегда три дна.",
                    next: "t02_tavern"
                },
                {
                    text: "В контору Моро — выбивать патент законно",
                    hint: "Печать закона медленна, но не гниёт.",
                    next: "t02_moreau_office"
                },
                {
                    text: "На корабль — проверить трюм собственными руками",
                    hint: "Капитан, который не нюхал свой груз, — пассажир.",
                    next: "t02_hold"
                }
            ]
        },

        t02_tavern: {
            id: "t02_tavern",
            location: "Сен-Мало • стол купцов в «Слепом пью»",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Купец в plum-камзоле",
                    text: "Капитан! Тройной фрахт, наличными, до Мыса. Груз скромный: свечи для алтарей Вест-Индии. Двадцать бочек, вензель церкви, все бумаги. Подпись — и рейс ваш."
                },
                {
                    who: "Ростовщик",
                    text: "А если совесть жмёт — возьмите заём. Проценты скромные: ваш бриг в залог. Тоже подпись, тоже рейс. Выбор, капитан, как в церкви: свеча или расписка."
                }
            ],
            choices: [
                {
                    text: "Согласиться на груз не глядя — рейс дороже вопросов",
                    hint: "Подпись вслепую — самая дорогая чернила.",
                    next: "t02_sign_blind"
                },
                {
                    text: "Потребовать вскрыть бочку при свидетелях",
                    hint: "Вскрытая бочка не взорвётся на досмотре.",
                    next: "t02_open_barrel"
                },
                {
                    text: "Отказаться от груза и взять заём у ростовщиков",
                    hint: "Кабала — тоже цепь, только с процентами.",
                    next: "t02_loan"
                }
            ]
        },

        t02_sign_blind: {
            id: "t02_sign_blind",
            location: "Сен-Мало • стол купцов, подпись",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Свечи так свечи. Тройной фрахт не пахнет серой… хотя нос у меня старый. Подписываю. Погрузка ночью, выход после досмотра Моро. И чтобы без сюрпризов, господа."
                },
                {
                    who: "Купец (про себя)",
                    text: "Сюрприз уже в трюме, капитан. Воск сверху, порох снизу, а ваша подпись — сверху всего. Утренний досмотр решит, кто из нас повиснет.",
                    emotion: EMOTION_FEAR
                }
            ],
            next: "t02_inspection"
        },

        t02_open_barrel: {
            id: "t02_open_barrel",
            location: "Сен-Мало • двор таверны, вскрытая бочка",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Вскрыть!.. Воск на палец, а под ним — серая смерть. Порох, господа. Без патента на порох это не груз, это петля с отложенной датой. Вы хотели повесить меня моими же реями?"
                },
                {
                    who: "Купец",
                    text: "Тише! Это для колоний, патент мы прикроем, доля ваша — тройная. Откажетесь — завтра весь порт узнает, что Дюваль нищает. Решайте, капитан: честь или рейс.",
                    emotion: EMOTION_FEAR
                }
            ],
            choices: [
                {
                    text: "Отказаться и выгнать купцов от своего стола",
                    hint: "Честь дороже рейса. Но рейс всё ещё нужен.",
                    next: "t02_refuse"
                },
                {
                    text: "Взять груз, но спрятать порох под балласт",
                    hint: "Спрятанное найдут. Вопрос — чьи руки раньше.",
                    next: "t02_hide_cargo"
                },
                {
                    text: "Сдать купцов Моро под протокол",
                    hint: "Закон защитит. Или закопает всех вместе.",
                    next: "t02_denounce"
                }
            ]
        },

        t02_loan: {
            id: "t02_loan",
            location: "Сен-Мало • конторка ростовщиков",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Ростовщик",
                    text: "Заём под залог брига, проценты — как прилив: дважды в день. Подпись здесь, кровью не обязательно, но желательно для скорости. И кубок за удачу, капитан, за наш счёт."
                },
                {
                    who: "Летописец",
                    text: "Перо скрипнуло. Дюваль смотрел на подпись и впервые за тридцать лет думал не о море, а о том, кто останется на палубе, если море его не отпустит."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Черствый" },
                    next: "t02_toast"
                },
                {
                    when: { toggle: "t1", values: ["Великодушный", "Наставник"] },
                    next: "t02_return_ship"
                }
            ]
        },

        t02_toast: {
            id: "t02_toast",
            location: "Сен-Мало • отдельный стол, кубок",
            bg: "bg_tavern",
            left: { kind: "single", asset: "npc_tavern_keeper", name: "Трактирщик Гастон" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Ростовщик",
                    text: "За короля! За рейс! За то, чтобы долги закрывались сами! Пейте до дна, капитан, кубок серебряный, честь купеческая."
                },
                {
                    who: "Гастон (шёпотом)",
                    text: "Капитан… не пейте из чужого кубка. У них «до дна» означает «до дна». Я видел, как закрывали прошлый заём. Пожалуйста.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Жадный" },
                    next: "t02_poison_end"
                },
                {
                    when: { toggle: "t2", values: ["Законопослушный", "Авантюрный"] },
                    next: "t02_return_ship"
                }
            ]
        },

        t02_poison_end: {
            id: "t02_poison_end",
            location: "Сен-Мало • кубок на боку",
            bg: "bg_tavern",
            left: { kind: "single", asset: "npc_tavern_keeper", name: "Трактирщик Гастон" },
            emotion: EMOTION_FEAR,
            cg: "cg_poison",
            lines: [
                {
                    who: "Дюваль",
                    text: "За… рейс… Гастон, почему стол накренился? Почему свечи стали такими длинными? Передай мальчишке… фонарь… я обещал ему море…"
                },
                {
                    who: "Летописец",
                    text: "Кубок докатился до края и упал. Расписка пережила капитана: долг перешёл короне, бриг — ростовщикам, а Тоби так и не узнал, почему капитан не вернулся на палубу.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_duval_poison"
        },

        t02_moreau_office: {
            id: "t02_moreau_office",
            location: "Сен-Мало • контора инспектора",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_neutral", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Капитан Дюваль. Патент на каперство, продление. По закону — досмотр трюма на рассвете, затем печать. Закон не торопится, капитан. Закон проверяет."
                },
                {
                    who: "Дюваль",
                    text: "Моро, у меня команда голодает, а паруса гниют. Рейд пуст. Дай патент сегодня — и «Ласточка» уйдёт с вечерним отливом. Тридцать лет я ходил под честной печатью."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Жадный" },
                    next: "t02_bribe_offer"
                },
                {
                    when: { toggle: "t2", values: ["Законопослушный", "Авантюрный"] },
                    next: "t02_patent_wait"
                }
            ]
        },

        t02_bribe_offer: {
            id: "t02_bribe_offer",
            location: "Сен-Мало • контора, кошель на столе",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_angry", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Моро… тут двадцать ливров. За скорость. За то, чтобы досмотр был… формальным. Все так делают, я знаю. Война, все хотят есть."
                },
                {
                    who: "Моро",
                    text: "Уберите. Немедленно. Я служу закону, а не вашим голодным матросам. За оскорбление печатью я назначу внеочередной досмотр — с гвардейцами и вскрытием каждой бочки. Идите.",
                    left: { kind: "single", asset: "tut_03_angry", name: "Инспектор Моро" },
                    emotion: EMOTION_FEAR
                }
            ],
            next: "t02_inspection"
        },

        t02_patent_wait: {
            id: "t02_patent_wait",
            location: "Сен-Мало • контора, песочные часы",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_neutral", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Рассвет, досмотр, печать. Таков порядок. И совет, капитан, вне протокола: нюхайте свой груз. Нынче в порту свечи пахнут не воском, а чужими петлями."
                },
                {
                    who: "Дюваль",
                    text: "Свечи… Купцы предлагали свечи. Спасибо, Моро. Пойду нюхать. Если чую правильно — у меня в трюме чужая смерть, а не фрахт."
                }
            ],
            next: "t02_hold"
        },

        t02_hold: {
            id: "t02_hold",
            location: "Бриг «Ласточка» • трюм",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Нанятые грузчики" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "В трюме двадцать бочек с церковным вензелем. Дюваль провёл ножом по обручу: воск, а под воском — серая крупа. Купеческий алтарь, который взорвёт капитана на первом досмотре."
                },
                {
                    who: "Грузчик",
                    text: "Нам велено грузить, капитан, не спрашивать. Платят купцы. Юнга вашего мы не трогали, он фонарь искал. Решайте сами, что делать до рассвета."
                }
            ],
            choices: [
                {
                    text: "Вскрыть бочку при вахте и составить акт",
                    hint: "Свидетели — броня против купеческих перстней.",
                    next: "t02_open_barrel"
                },
                {
                    text: "Вызвать Тоби и расспросить, что он видел ночью",
                    hint: "Юнга видел больше, чем думает капитан.",
                    next: "t02_toby_talk"
                },
                {
                    text: "Закрыть трюм до утра — пусть решает досмотр",
                    hint: "Закрытый трюм — закрытый вопрос. До рассвета.",
                    next: "t02_seal_hold"
                }
            ]
        },

        t02_toby_talk: {
            id: "t02_toby_talk",
            location: "Бриг «Ласточка» • палуба, разговор",
            bg: "bg_deck_calm",
            left: { kind: "single", asset: "tut_01_fear", name: "Юнга Тоби" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Капитан, я нюхал! Порох! И у старшего карта с крестиком, и купцы в кабаке шептались про алтари, и Моро досматривает на заре! Я не знал, кому сказать…"
                },
                {
                    who: "Дюваль",
                    text: "Мальчишка принёс мне целую ночь в одном дыхании. Вопрос не в том, что он видел. Вопрос в том, что я сделаю с тем, кто мне это принёс."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Черствый" },
                    next: "t02_inspection"
                },
                {
                    when: { toggle: "t1", values: ["Великодушный", "Наставник"] },
                    next: "t02_open_barrel"
                }
            ]
        },

        t02_seal_hold: {
            id: "t02_seal_hold",
            location: "Бриг «Ласточка» • люк закрыт",
            bg: "bg_ship_hold",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Закрыть. Печать на люк. До рассвета никто не спускается. Либо закон найдёт то, что я не хочу находить, либо… либо я сам решу, что мне дороже: патент или море."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Законопослушный" },
                    next: "t02_inspection"
                },
                {
                    when: { toggle: "t2", values: ["Жадный", "Авантюрный"] },
                    next: "t02_night_escape"
                }
            ]
        },

        t02_night_escape: {
            id: "t02_night_escape",
            location: "Открытый рейд • ночной шторм",
            bg: "bg_ocean_storm",
            left: { kind: "crowd", asset: "npc_navy_soldiers", name: "Сторожевой катер" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Отдать швартовы! Уйдём без патента, в шторм, ночью! Море не досматривает трюмы! Поднять фока-… что значит «команда не идёт»?! Я капитан!"
                },
                {
                    who: "Вахтенный",
                    text: "Капитан, без патента мы не каперы, мы пираты. А пиратов вешают. Шторм нас не спросит, но и не спасёт от петли. Решайте, кого вы ведёте: команду или себя.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Черствый" },
                    next: "t02_gallows_end"
                },
                {
                    when: { toggle: "t1", values: ["Великодушный", "Наставник"] },
                    next: "t02_inspection"
                }
            ]
        },

        t02_refuse: {
            id: "t02_refuse",
            location: "Сен-Мало • двор таверны",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Вон от моего стола. И от моего трюма. Я тридцать лет ходил под честной печатью и не стану гробом для ваших алтарей. Рейс найду. Честь — нет."
                },
                {
                    who: "Купец",
                    text: "Гордый нищий. Завтра весь порт узнает, что Дюваль отказался от тройного фрахта. Посмотрим, кто даст вам груз, капитан. Посмотрим.",
                    emotion: EMOTION_NEUTRAL
                }
            ],
            next: "t02_return_ship"
        },

        t02_hide_cargo: {
            id: "t02_hide_cargo",
            location: "Бриг «Ласточка» • трюм, балласт",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Нанятые грузчики" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Под балласт, в двойное дно. Тройной фрахт стоит риска… так я думал двадцать лет назад, когда был глупее. Грузчики, молчите. Вахта, вы ничего не видели."
                },
                {
                    who: "Летописец",
                    text: "Порох ушёл под камни. Но у рассвета есть привычка находить двойные дна, а у Моро — привычка стучать по бочкам и слушать, как они лгут.",
                    emotion: EMOTION_FEAR
                }
            ],
            next: "t02_inspection"
        },

        t02_denounce: {
            id: "t02_denounce",
            location: "Сен-Мало • контора Моро, донос",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_neutral", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Пишите протокол, Моро. Купцы грузят порог под видом свечей на мой бриг без моего согласия. Вот вскрытая бочка, вот свидетели. Я — заявитель, не соучастник."
                },
                {
                    who: "Моро",
                    text: "Принято. Закон разберётся. Но помните, капитан: когда закон начинает разбираться в порту, он закрывает гавань для всех. Включая вас."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Жадный" },
                    next: "t02_gallows_end"
                },
                {
                    when: { toggle: "t2", values: ["Законопослушный", "Авантюрный"] },
                    next: "t02_lockdown_end"
                }
            ]
        },

        t02_return_ship: {
            id: "t02_return_ship",
            location: "Бриг «Ласточка» • палуба, звёзды",
            bg: "bg_deck_calm",
            left: { kind: "single", asset: "tut_01_neutral", name: "Юнга Тоби" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Капитан, вы отказались от груза? От тройного? Мы же… мы же голодные. Но вы улыбаетесь. Почему вы улыбаетесь, когда мы голодные?"
                },
                {
                    who: "Дюваль",
                    text: "Потому что голод проходит, малёк, а петля — нет. Смотри: Большая Медведица. По ней ходили до патентов и будут ходить после. Я научу тебя. Это дороже фрахта."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Черствый" },
                    next: "t02_inspection"
                },
                {
                    when: { toggle: "t1", values: ["Великодушный", "Наставник"] },
                    next: "t02_mentor_end"
                }
            ]
        },

        t02_inspection: {
            id: "t02_inspection",
            location: "Сен-Мало • рассветный досмотр",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_navy_soldiers", name: "Королевские гвардейцы" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Вскрыть каждую бочку. Так… воск сверху, порох снизу. Двадцать бочек, капитан. По военному времени — расстрел или петля. Что вы скажете суду?",
                    left: { kind: "single", asset: "tut_03_angry", name: "Инспектор Моро" }
                },
                {
                    who: "Летописец",
                    text: "Гвардейцы сомкнули строй. Купцов в порту уже не было — уплыли с ночным отливом, оставив капитану их груз и их вину. Дюваль стоял у грот-мачты и решал, чем он был все эти годы.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Жадный" },
                    next: "t02_gallows_end"
                },
                {
                    when: { toggle: "t2", value: "Законопослушный" },
                    next: "t02_confess"
                },
                {
                    when: { toggle: "t2", value: "Авантюрный" },
                    next: "t02_talk_way_out"
                }
            ]
        },

        t02_confess: {
            id: "t02_confess",
            location: "Сен-Мало • досмотр, протокол",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_neutral", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Я не знал, Моро. Купцы подложили. Я готов ответить за то, что подписал вслепую, но не за то, чего не ведал. Спросите команду. Спросите юнгу. Он видел ночь."
                },
                {
                    who: "Моро",
                    text: "Свидетели… Закон любит свидетелей, если они говорят не то, что удобно капитану. Кто за вас, Дюваль? Кто встанет и скажет: «он не знал»?",
                    emotion: EMOTION_NEUTRAL
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Черствый" },
                    next: "t02_gallows_end"
                },
                {
                    when: { toggle: "t1", values: ["Великодушный", "Наставник"] },
                    next: "t02_saved_by_boy"
                }
            ]
        },

        t02_talk_way_out: {
            id: "t02_talk_way_out",
            location: "Сен-Мало • досмотр, торг с законом",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_03_neutral", name: "Инспектор Моро" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Дюваль",
                    text: "Моро, слушай: у меня карта купцов, крестик у безымянной бухты, перегруз на компанию. Я — приманка, не грузчик. Возьми карту, возьми схему, а меня отпусти под протокол. Авантюра, но честная."
                },
                {
                    who: "Моро",
                    text: "Приманка… Закон примет карту. Но гавань закроется на всё дознание, капитан. Ваш рейс отложен. Вы выиграли шею и проиграли море. Такова цена авантюры с законом."
                }
            ],
            next: "t02_lockdown_end"
        },

        t02_saved_by_boy: {
            id: "t02_saved_by_boy",
            location: "Сен-Мало • досмотр, голос юнги",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_01_triumph", name: "Юнга Тоби" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Он не знал! Капитан нюхал бочки и ругался! Он меня научил звёзды читать и фонарь держать! Это купцы! Я видел их стол, я слышал карту! Запишите МОИ слова, господин инспектор!"
                },
                {
                    who: "Моро",
                    text: "Мальчишка против купеческих перстней… Но закон слышит и мальчишек. Протокол: капитан — свидетель, не соучастник. Груз конфисковать. Патент — выдать. Гавань — открыть.",
                    left: { kind: "single", asset: "tut_03_triumph", name: "Инспектор Моро" },
                    emotion: EMOTION_TRIUMPH
                }
            ],
            next: "t02_mentor_end"
        },

        t02_gallows_end: {
            id: "t02_gallows_end",
            location: "Сен-Мало • площадь, помост",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "npc_judge", name: "Судья-вешатель" },
            emotion: EMOTION_FEAR,
            cg: "cg_gallows",
            lines: [
                {
                    who: "Судья",
                    text: "Порох без патента, военное время. Песок отмерен. Имя — Дюваль, капитан брига «Ласточка». Приговор окончательный. Да хранит король вашу душу, ибо море вас более не примет."
                },
                {
                    who: "Летописец",
                    text: "Серьгу сняли до петли — она досталась палачу. Бриг конфискован, команда распущена, Тоби стоял в толпе и не понимал, почему капитан не улыбается. Урок был последним и бесплатным.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_duval_gallows"
        },

        t02_lockdown_end: {
            id: "t02_lockdown_end",
            location: "Сен-Мало • цепь поперёк гавани",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_crowd_port", name: "Запертая толпа порта" },
            emotion: EMOTION_NEUTRAL,
            cg: "cg_harbor_chain",
            lines: [
                {
                    who: "Летописец",
                    text: "Цепь подняли поперёк гавани. Купцы под следствием, порох конфискован, протоколы пухнут. «Ласточка» стоит у мола с чистым трюмом и мёртвым рейсом: дознание — на год."
                },
                {
                    who: "Дюваль",
                    text: "Все живы. Совесть чиста. А паруса гниют. Тоби, запомни: у честности тоже есть цена, и платят её не золотом, а временем. Будем чинить снасти. Дознание когда-нибудь кончится."
                }
            ],
            ending: "end_duval_lockdown"
        },

        t02_mentor_end: {
            id: "t02_mentor_end",
            location: "Сен-Мало • закатный выход",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "tut_01_triumph", name: "Юнга Тоби" },
            emotion: EMOTION_TRIUMPH,
            cg: "cg_sunset_sail",
            lines: [
                {
                    who: "Дюваль",
                    text: "Цепь опущена. Патент на столе, трюм чист, команда сыта — не фрахтом, так моей честью. Тоби, к штурвалу. Учу раз и навсегда: море любит тех, кто думает, прежде чем ступать."
                },
                {
                    who: "Летописец",
                    text: "«Ласточка» легла на медную дорожку заката. Седой волк и рыжий юнга стояли у штурвала вместе — капитан и ученик, наставник и наследник. Так начинаются летописи, которые доживают до рассвета.",
                    emotion: EMOTION_TRIUMPH
                }
            ],
            ending: "end_duval_mentor"
        },

        /* ════════════════════════════════════════════════════════════════ */
        /* 4.3 ИНСПЕКТОР МОРО (tut_03): закон и сердце — 29 сцен              */
        /* ════════════════════════════════════════════════════════════════ */

        t03_start: {
            id: "t03_start",
            location: "Сен-Мало • контора инспектора",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_crowd_port", name: "Порт за окном конторы" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Инспектор Моро читает донос при одной свече: «На „Ласточке„ повезут порох без патента. Купцы платят, капитан слеп, юнга видел». Подпись — «свой». Моро знает: в порту каждый второй бочонок лжёт."
                },
                {
                    who: "Моро",
                    text: "Донос на «Ласточку» — и на моё собственное сердце. Закон велит проверить. Служба велит наказать. А что велит то, что у меня вместо сердца? Пойдём узнаем."
                }
            ],
            choices: [
                {
                    text: "В «Слепого пью» — проверить слух самому",
                    hint: "Кабак — исповедальня порта. Без отпущения грехов.",
                    next: "t03_tavern"
                },
                {
                    text: "Вызвать капитана Дюваля на допрос",
                    hint: "Капитан под лорнетом — как бочка под ножом.",
                    next: "t03_summon"
                },
                {
                    text: "Осмотреть «Ласточку» ночью, без ордера",
                    hint: "Ночной досмотр — вне закона. Но и вне свидетелей.",
                    next: "t03_night_search"
                }
            ]
        },

        t03_tavern: {
            id: "t03_tavern",
            location: "Сен-Мало • стол купцов",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Купец",
                    text: "Господин инспектор! Какая честь. Кубок? За короля. И… за слепоту закона в удачный час. У нас есть доля для тех, кто досматривает только пустые бочки. Скромная. Годовая."
                },
                {
                    who: "Ростовщик",
                    text: "Доля — не взятка, господин Моро. Доля — это уважение. Закон у вас в папке, а уважение — в кошеле. Оба тяжелы, но кошель теплее."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Фанатичный" },
                    next: "t03_refuse_seat"
                },
                {
                    when: { toggle: "t1", value: "Продажный" },
                    next: "t03_take_seat"
                },
                {
                    when: { toggle: "t1", value: "Дальновидный" },
                    next: "t03_play_along"
                }
            ]
        },

        t03_refuse_seat: {
            id: "t03_refuse_seat",
            location: "Сен-Мало • стол купцов, отказ",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Уберите кошель. Закон не имеет доли, закон имеет статьи. За предложение взятки — протокол. За «свечи» — досмотр. Вы сами принесли мне улику, господа. Благодарю за службу короне."
                },
                {
                    who: "Гастон (шёпотом)",
                    text: "Господин инспектор… юнга с «Ласточки» был тут. Видел бочки, слышал карту. Мальчишка дрожал, как лист. Он может рассказать всё. Если его не найдут раньше вас.",
                    left: { kind: "single", asset: "npc_tavern_keeper", name: "Трактирщик Гастон" },
                    emotion: EMOTION_NEUTRAL
                }
            ],
            next: "t03_witness"
        },

        t03_take_seat: {
            id: "t03_take_seat",
            location: "Сен-Мало • стол купцов, сделка",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Доля так доля. Но цена растёт с риском: юнга видел бочки. Свидетель — это статья, а статья — это петля или кошель побольше. Что делаем с мальчишкой, господа?"
                },
                {
                    who: "Купец",
                    text: "Мальчишка — наш. Ватага заберёт его в арсенал, ночь длинная. А вы, господин инспектор, досмотрите пустые бочки и получите рекомендацию в колонии. Губернаторское кресло, не меньше."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_chair_end"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_soft_plan"
                }
            ]
        },

        t03_play_along: {
            id: "t03_play_along",
            location: "Сен-Мало • стол купцов, игра",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Доля — это уважение, согласен. Но уважение должно быть документальным. Покажите карту: куда идёт груз, кто принимает. Без карты я слеп, а слепому закону платят меньше."
                },
                {
                    who: "Купец",
                    text: "Карта… у старшего ватаги. Крестик у безымянной бухты, перегруз на компанию. Возьмите копию. И помните, господин инспектор: кто держит карту, держит и шею того, кто её нарисовал.",
                    cg: "cg_secret_map"
                }
            ],
            next: "t03_map_offer"
        },

        t03_map_offer: {
            id: "t03_map_offer",
            location: "Сен-Мало • карта на столе",
            bg: "bg_tavern",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_NEUTRAL,
            cg: "cg_secret_map",
            lines: [
                {
                    who: "Летописец",
                    text: "Копия карты легла перед Моро: крестик, бухта, подписи компании. Один лист — и три дороги: арестовать всех сейчас, отпустить и выследить главных, или отнести лист судье и умыть руки."
                }
            ],
            choices: [
                {
                    text: "Взять карту и арестовать всех этой же ночью",
                    hint: "Массовый арест — грубая сеть. Рвётся по живому.",
                    next: "t03_mass_arrest"
                },
                {
                    text: "Отпустить купцов — пусть карта выведет на главных",
                    hint: "Долгая игра. Ставка — годы и чужие жизни.",
                    next: "t03_long_game"
                },
                {
                    text: "Отнести карту судье-вешателю и умыть руки",
                    hint: "Судья любит быстрые петли. И быстрые кошельки.",
                    next: "t03_judge"
                }
            ]
        },

        t03_summon: {
            id: "t03_summon",
            location: "Сен-Мало • контора, допрос",
            bg: "bg_captain_cabin",
            left: { kind: "single", asset: "tut_02_neutral", name: "Капитан Дюваль" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Капитан. Донос: порох на «Ласточке» без патента. Двадцать бочек «свечей». Отвечайте под протокол: что в вашем трюме и чья рука его грузила?"
                },
                {
                    who: "Дюваль",
                    text: "В моём трюме — то, что я нюхал сам, Моро. Купцы предлагали свечи, я ещё не подписал. Если там порох — он не мой. Но доказывать это мне или вам? Вот в чём вопрос протокола."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Фанатичный" },
                    next: "t03_press_hard"
                },
                {
                    when: { toggle: "t1", value: "Продажный" },
                    next: "t03_hint_price"
                },
                {
                    when: { toggle: "t1", value: "Дальновидный" },
                    next: "t03_test_captain"
                }
            ]
        },

        t03_press_hard: {
            id: "t03_press_hard",
            location: "Сен-Мало • контора, давление",
            bg: "bg_captain_cabin",
            left: { kind: "single", asset: "tut_02_angry", name: "Капитан Дюваль" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Не мне доказывать — вам отвечать! Военное время, порох без патента — петля! Трюм вскрыть сейчас, команду под замок, юнгу — в свидетели или в соучастники! Закон не нюхает бочки, закон вешает!"
                },
                {
                    who: "Дюваль",
                    text: "Ты疯… ты фанатик, Моро. Тридцать лет я ходил под печатью, а ты… Ладно. Вскрывай. Но если там воск — ты ответишь за оскорбление патента. И за мальчишку, которого ты втянул.",
                    emotion: EMOTION_FEAR
                }
            ],
            next: "t03_witness"
        },

        t03_hint_price: {
            id: "t03_hint_price",
            location: "Сен-Мало • контора, намёк",
            bg: "bg_captain_cabin",
            left: { kind: "single", asset: "tut_02_neutral", name: "Капитан Дюваль" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Донос — бумага. Бумага горит, капитан. Или… теряется. За скромную годовую долю я могу потерять донос и досматривать пустые бочки. Закон слеп, когда его ведут за руку с кошельком."
                },
                {
                    who: "Дюваль",
                    text: "Я не плачу за слепоту, Моро. Я плачу за патент — по тарифу. Если хочешь долю — иди к купцам, они платят за грехи. Я плачу за право. Решай, кто ты: закон или касса."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_merchants_revenge"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_soft_plan"
                }
            ]
        },

        t03_test_captain: {
            id: "t03_test_captain",
            location: "Сен-Мало • контора, проверка",
            bg: "bg_captain_cabin",
            left: { kind: "single", asset: "tut_02_neutral", name: "Капитан Дюваль" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Интересно… Вы не отрицаете груз, вы отрицаете ЗНАНИЕ о грузе. Либо вы лжёте как дышите, либо купцы используют вас вслепую. Скажите, капитан: вы нюхали свои бочки?"
                },
                {
                    who: "Дюваль",
                    text: "Нюхал. И потому ещё не подписал. Воск сверху, сера снизу — я чую за три шага. Если ты дальновиден, Моро, ты поймёшь: я не преступник, я приманка. Лови тех, кто ставит капканы."
                }
            ],
            next: "t03_witness"
        },

        t03_night_search: {
            id: "t03_night_search",
            location: "Бриг «Ласточка» • трюм, ночь",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ночная ватага" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Без ордера, без гвардейцев. Фонарь под плащом. Так… вензель церкви, воск… а под воском — порох. Донос не лгал. Но кто-то в трюме дышит, и это не крысы."
                },
                {
                    who: "Смоляная куртка",
                    text: "Инспектор? Один? Ночью? Смело. Или глупо. Мы тут грузим «свечи», а ты нюхаешь чужие петли. Что делаешь, закон: кричишь или договариваешься?",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_standoff"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_soft_plan"
                }
            ]
        },

        t03_standoff: {
            id: "t03_standoff",
            location: "Бриг «Ласточка» • трюм, противостояние",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_pirate_crew", name: "Ночная ватага" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Я — закон. Именем короля, груз конфискован, вы — задержаны. Крикну — придёт патруль. Но патруль далеко, а вы близко, и в ваших глазах я вижу арифметику: один инспектор против шести ножей."
                },
                {
                    who: "Старший грузчик",
                    text: "Арифметика простая, закон. Свидетелей не бывает много. Бывает мало. Решай: зовёшь патруль, жжёшь склад «для острастки» или зовёшь врача — вон, малёк с носа упал, рассёк бровь."
                }
            ],
            choices: [
                {
                    text: "Приказать выжечь арсенал «для острастки»",
                    hint: "Огонь не различает статей. И людей.",
                    next: "t03_burn_order"
                },
                {
                    text: "Отступить и вызвать королевских гвардейцев",
                    hint: "Закон силён строем. Но купцы уже предупреждены.",
                    next: "t03_soldiers"
                },
                {
                    text: "Позвать врача раненому грузчику",
                    hint: "Милосердие — тоже допрос. Без протокола.",
                    next: "t03_lazaret"
                }
            ]
        },

        t03_burn_order: {
            id: "t03_burn_order",
            location: "Сен-Мало • мол, приказ",
            bg: "bg_armory",
            left: { kind: "crowd", asset: "npc_inquisitors", name: "Монахи-инквизиторы" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Заражённый груз — выжечь. Арсенал — опечатать и предать огню для острастки. Монахи засвидетельствуют: закон очищает порт. Именем короля и ради спасения душ — факелы!"
                },
                {
                    who: "Монах",
                    text: "Мы засвидетельствуем, инспектор. Но ветер с рейда, и бочки полны. Огонь не читает ваших статей. Он читает только направление ветра. И он уже читает.",
                    emotion: EMOTION_FEAR
                }
            ],
            next: "t03_ash_end"
        },

        t03_soldiers: {
            id: "t03_soldiers",
            location: "Сен-Мало • рассвет, строй",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_navy_soldiers", name: "Королевские гвардейцы" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Гвардейцы взяли ватагу на палубе без единого выстрела. Порох конфискован, бочки вскрыты, протокол пухнет. Но купцы уплыли с ночным отливом — их предупредили свои же в порту."
                },
                {
                    who: "Моро",
                    text: "Ватага — мелкая рыба. Купцы — сеть. Закон взял мелочь и упустил сеть. Остался судья: он любит быстрые петли и быстрые кошельки. Пойдём к нему, пока сеть не порвала и нас."
                }
            ],
            next: "t03_judge"
        },

        t03_witness: {
            id: "t03_witness",
            location: "Бриг «Ласточка» • палуба, свидетель",
            bg: "bg_deck_calm",
            left: { kind: "single", asset: "tut_01_fear", name: "Юнга Тоби" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Тоби",
                    text: "Я видел бочки! Порох под воском! И карту у старшего! И купцы шептались! Капитан не знал, он нюхал и ругался! Я не знаю, кому верить, господин инспектор, все говорят разное…"
                },
                {
                    who: "Моро",
                    text: "Мальчишка — как фонарь: светит туда, куда повернёшь. Вопрос не в том, что он видел. Вопрос в том, куда я поверну его свет: на купцов, на капитана… или обратно в трюм, как приманку."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_boy_bait"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_soft_plan"
                }
            ]
        },

        t03_boy_bait: {
            id: "t03_boy_bait",
            location: "Сен-Мало • трюм, приманка",
            bg: "bg_ship_hold",
            left: { kind: "single", asset: "tut_01_fear", name: "Юнга Тоби" },
            emotion: EMOTION_FEAR,
            cg: "cg_warehouse_fire",
            lines: [
                {
                    who: "Моро",
                    text: "Мальчик, вернись в трюм. Спроси у старшего про карту. Скажи, что ничего не видел. Ты — фонарь, а фонарь не отвечает за то, что освещает. Иди. Это служба короне."
                },
                {
                    who: "Летописец",
                    text: "Тоби вернулся. Ватага поняла. Ночью арсенал вспыхнул — заметали следы огнём, и мальчик был внутри. Моро опоздал к зареву на один протокол. Закон не умеет плакать, но пепел умеет.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_moreau_ash"
        },

        t03_mass_arrest: {
            id: "t03_mass_arrest",
            location: "Сен-Мало • ночная облава",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_crowd_riot", name: "Бунтующие матросы" },
            emotion: EMOTION_ANGRY,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Всех! Купцов, грузчиков, капитана, юнгу — всех под протокол! Закон не сортирует в ночной облаве, закон сортирует в суде. Вяжите! Порт должен знать: у закона длинные руки."
                },
                {
                    who: "Летописец",
                    text: "Матросы взбунтовались: жалованья нет, а облава есть. Полукруг злых лиц с баграми сомкнулся у мола. В толпе мелькнул наёмный бретёр — купцы уже наняли ответ на длинные руки закона.",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_blade_end"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_door_end"
                }
            ]
        },

        t03_long_game: {
            id: "t03_long_game",
            location: "Сен-Мало • тень у конторы",
            bg: "bg_captain_cabin",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Отпустить. Пусть карта ведёт их к безымянной бухте, к компании, к главным. Я буду смотреть, записывать и ждать. Долгая игра: ставка — годы, выигрыш — вся сеть. Или моё кресло. Или моя шея."
                },
                {
                    who: "Летописец",
                    text: "Моро спрятал копию карты в папку с печатями. Купцы уплыли, не зная, что их шея уже в петле из чернил. Осталось решить, чья рука дёрнет за конец: служба, касса или совесть."
                }
            ],
            next: "t03_chair_path"
        },

        t03_chair_path: {
            id: "t03_chair_path",
            location: "Сен-Мало • развилка службы",
            bg: "bg_captain_cabin",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Карта у меня. Сеть — на крючке из чернил. Теперь главное: кто я, когда дёргаю за конец? Фанатик — тащу всех в суд. Продажный — продаю конец тому, кто платит. Дальновидный — играю на кресло или на порт."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Продажный" },
                    next: "t03_chair_end"
                },
                {
                    when: { toggle: "t1", value: "Дальновидный" },
                    next: "t03_governor_letter"
                },
                {
                    when: { toggle: "t1", value: "Фанатичный" },
                    next: "t03_judge"
                }
            ]
        },

        t03_judge: {
            id: "t03_judge",
            location: "Сен-Мало • палата судьи",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "npc_judge", name: "Судья-вешатель" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Судья",
                    text: "Инспектор. Карта, донос, свидетели… Много бумаги. Бумага горит, а петли — нет. Дайте мне двоих-троих, я отмерю песок, и порт успокоится. Остальных… остальные купят оправдание. Таков порядок."
                },
                {
                    who: "Моро",
                    text: "Порядок… Ты вешаешь мелочь и отпускаешь сеть, судья. Вопрос в том, кто я в твоём порядке: тот, кто подаёт петли, тот, кто их продаёт, или тот, кто ломает песочные часы."
                }
            ],
            branches: [
                {
                    when: { toggle: "t1", value: "Фанатичный" },
                    next: "t03_blade_end"
                },
                {
                    when: { toggle: "t1", value: "Продажный" },
                    next: "t03_chair_end"
                },
                {
                    when: { toggle: "t1", value: "Дальновидный" },
                    next: "t03_governor_letter"
                }
            ]
        },

        t03_merchants_revenge: {
            id: "t03_merchants_revenge",
            location: "Сен-Мало • кошель в бумагах",
            bg: "bg_captain_cabin",
            left: { kind: "crowd", asset: "npc_merchants", name: "Купцы и ростовщики" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Купец",
                    text: "Вымогатель, господин инспектор? Мы платим за слепоту, а не за жадность. В ваших бумагах уже лежит кошель с вашей печатью — мы позаботились. Донос на ВАС уже у судьи. Закон съедает своих."
                },
                {
                    who: "Моро",
                    text: "Подбросили… Лорнет запотел. Я двадцать лет читал чужие лжи, а свою не увидел. Судья ждёт. Купцы наняли бретёра — на случай, если я откажусь идти в суд добровольно.",
                    emotion: EMOTION_FEAR
                }
            ],
            next: "t03_judge"
        },

        t03_soft_plan: {
            id: "t03_soft_plan",
            location: "Сен-Мало • тихий план",
            bg: "bg_captain_cabin",
            left: { kind: "none", asset: null, name: "" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Невиновных — не трону. Мальчишку — спрятать. Капитана — если чист — выпустить. Купцов — взять, но без дыма и петель. Закон может быть тихим. Закон может быть дверью, а не цепью. Попробуем."
                },
                {
                    who: "Летописец",
                    text: "Моро спрятал Тоби за папкой с печатями и пошёл к соседнему причалу: там стояло невольничье судно, и оттуда, из-под решётки люка, доносился звук, который не впишешь в протокол."
                }
            ],
            next: "t03_slave_ship"
        },

        t03_slave_ship: {
            id: "t03_slave_ship",
            location: "Сен-Мало • невольничье судно",
            bg: "bg_ship_hold",
            left: { kind: "crowd", asset: "npc_slaves", name: "Невольники в трюме" },
            emotion: EMOTION_FEAR,
            cg: null,
            lines: [
                {
                    who: "Летописец",
                    text: "Под решёткой люка — цепи и глаза. Мальчик-невольник, ровесник Тоби, смотрел на лорнет инспектора без страха: ему уже нечего было терять. Моро стоял с папкой, в которой не было статьи для этого взгляда."
                },
                {
                    who: "Моро",
                    text: "Это… не моё ведомство. Невольничье судно под флагом компании, бумаги в порядке, цепи — по описи. Закон не видит цепей, закон видит опись. Но я-то вижу. И что мне делать с тем, что я вижу?"
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_judge"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_door_end"
                }
            ]
        },

        t03_lazaret: {
            id: "t03_lazaret",
            location: "Сен-Мало • лазарет при тюрьме",
            bg: "bg_prison",
            left: { kind: "crowd", asset: "npc_wounded", name: "Раненые грузчики" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Врач Пик",
                    text: "Рассёк бровь, сломал два пальца — не о чем шить, господин инспектор. Но вы послушайте, что он говорит. Они не пираты. Они матросы без жалованья, которых купцы наняли за похлёбку. Как вашего юнгу.",
                    left: { kind: "single", asset: "npc_surgeon", name: "Корабельный врач Пик" }
                },
                {
                    who: "Раненый грузчик",
                    text: "Мы не знали, что порох, господин. Нам сказали — свечи. Мы голодные, как юнга ваш. Купцы платят за грехи, а вешают тех, кто носит бочки. Разве это закон?",
                    emotion: EMOTION_FEAR
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_judge"
                },
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_soft_plan"
                }
            ]
        },

        t03_governor_letter: {
            id: "t03_governor_letter",
            location: "Сен-Мало • письмо через океан",
            bg: "bg_saint_malo",
            left: { kind: "single", asset: "npc_governor", name: "Колониальный губернатор (в ответном письме)" },
            emotion: EMOTION_NEUTRAL,
            cg: null,
            lines: [
                {
                    who: "Моро",
                    text: "Пишу губернатору колоний: карта, схема, имена компании. Пусть ломает сеть сверху, а я прикрою порт снизу. Без петель для мелочи, без доли для себя. Долгая игра на порт, не на кресло. Если сердце позволит."
                },
                {
                    who: "Губернатор (письмо)",
                    text: "Инспектор Моро. Сеть принята к делопроизводству. Компания лишена патента, купцы вызваны. Ваша рекомендация… зависит от того, что вы сделаете с невиновными в вашем порту. Кресло или дверь — выбирайте."
                }
            ],
            branches: [
                {
                    when: { toggle: "t2", value: "Сострадательный" },
                    next: "t03_door_end"
                },
                {
                    when: { toggle: "t2", value: "Бездушный" },
                    next: "t03_chair_end"
                }
            ]
        },

        t03_door_end: {
            id: "t03_door_end",
            location: "Сен-Мало • тюрьма, ночная дверь",
            bg: "bg_prison",
            left: { kind: "single", asset: "tut_01_triumph", name: "Юнга Тоби" },
            emotion: EMOTION_TRIUMPH,
            cg: "cg_prison_break",
            lines: [
                {
                    who: "Моро",
                    text: "Ночью. Без ордера. Ключ повернулся, решётка открылась. Мальчик — и тот, из трюма невольничьего судна — вышли к лодке «Ласточки». Протокол освобождения я подпишу утром. Задним числом. Закон подождёт."
                },
                {
                    who: "Летописец",
                    text: "Утром в бумагах всё было чисто, как никогда. Моро смотрел на уходящие паруса не как ревизор — и лорнет не запотел. Иногда высшая служба закону — один раз его нарушить. Дверь без замка — тоже статья.",
                    emotion: EMOTION_TRIUMPH
                }
            ],
            ending: "end_moreau_door"
        },

        t03_blade_end: {
            id: "t03_blade_end",
            location: "Сен-Мало • мокрый мол, луна",
            bg: "bg_saint_malo",
            left: { kind: "crowd", asset: "npc_merchants", name: "Секунданты купцов" },
            emotion: EMOTION_FEAR,
            cg: "cg_sword_duel",
            lines: [
                {
                    who: "Бретёр",
                    text: "Господин инспектор оскорблён купеческим намёком на кошель. Честь требует сатисфакции. Шпаги, мол, луна. Отказаться — значит признать кошель. Принять — значит… принять."
                },
                {
                    who: "Летописец",
                    text: "Лорнет упал в воду первым. Моро дрался по правилам, бретёр — на результат. Протокол о дуэли остался неподписанным, а купцы уплыли с отливом, оставив закону его мокрую честь.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_moreau_blade"
        },

        t03_ash_end: {
            id: "t03_ash_end",
            location: "Сен-Мало • зарево над молом",
            bg: "bg_armory",
            left: { kind: "crowd", asset: "npc_crowd_port", name: "Толпа у пожара" },
            emotion: EMOTION_FEAR,
            cg: "cg_warehouse_fire",
            lines: [
                {
                    who: "Летописец",
                    text: "Ветер с рейда сделал остальное: полыхнуло полпорта. Бочки катились из ворот, как горящие головы. Моро стоял с папкой, в которой уцелела одна строка, и та обгорела: «меры приняты»."
                },
                {
                    who: "Моро",
                    text: "Я приказал… или я опоздал… Какая разница, если пепел не читает протоколов? Закон без сердца — факел в пороховом складе. Я служил закону. Закон сгорел. И мальчик. И полпорта.",
                    emotion: EMOTION_FEAR
                }
            ],
            ending: "end_moreau_ash"
        },

        t03_chair_end: {
            id: "t03_chair_end",
            location: "Порт-Ройял • годы спустя",
            bg: "bg_port_royal",
            left: { kind: "single", asset: "npc_governor", name: "Губернатор (сосед по креслу)" },
            emotion: EMOTION_NEUTRAL,
            cg: "cg_conspiracy",
            lines: [
                {
                    who: "Летописец",
                    text: "Годы спустя Моро сидел в губернаторском кресле Порт-Ройяла. Карта на стене была вся в его крестиках, доля ростовщиков капала исправно, а протоколы давно научились смотреть в другую сторону."
                },
                {
                    who: "Моро",
                    text: "Я не продался. Я купил — себя, в кредит, у собственного молчания. Порт гнил, карьера росла. Лорнет по-прежнему видел только то, что хотел. Иногда ночью я слышал мальчика. Но кресло мягче совести.",
                    emotion: EMOTION_NEUTRAL
                }
            ],
            ending: "end_moreau_chair"
        }
    };

    /* ====================================================================== */
    /* 5. СБОРКА ОБЪЕКТА АКТА 0                                                */
    /* ====================================================================== */

    /** Порядок героев в интерфейсе каюты. */
    const tutorialHeroOrder = ["tut_01", "tut_02", "tut_03"];

    /** Порядок печатей в судовом журнале. */
    const tutorialEndingOrder = [
        "end_toby_powder",
        "end_toby_overboard",
        "end_toby_map",
        "end_toby_voyage",
        "end_duval_gallows",
        "end_duval_poison",
        "end_duval_lockdown",
        "end_duval_mentor",
        "end_moreau_ash",
        "end_moreau_blade",
        "end_moreau_chair",
        "end_moreau_door"
    ];

    /** Стартовые сцены по героям. */
    const tutorialStartScenes = {
        tut_01: "t01_start",
        tut_02: "t02_start",
        tut_03: "t03_start"
    };

    /**
     * Полный объект Акта 0 для движка.
     * @type {Object}
     */
    const tutorial = {
        id: "act_0",
        act: 0,
        title: "Первый рейс",
        subtitle: "Обучение",
        year: 1690,
        port: "Сен-Мало",
        ship: "Ласточка",
        description: "Ночь перед первым рейсом брига «Ласточка»: порох под видом свечей, купеческий заговор, рассветный досмотр и три сердца, каждое из которых решает, чем для него является закон, честь и море.",
        prologue: [
            "Сен-Мало, 1690 год. Война с Лигой Аугсбурга выпила рейд до дна.",
            "Каперы стоят без фрахта, купцы богатеют на чужой нужде, а закон продаётся оптом и в розницу.",
            "На бриге «Ласточка» завтра — первый рейс. Если ночь допустит.",
            "Выбери героя. Настрой его тумблеры. И помни: большинство печатей ломаются плохо."
        ],
        mechanics: {
            toggles: "У каждого героя ровно ДВА тумблера судьбы. Первая позиция — по умолчанию. Тумблеры меняют авторазвилки (branches) и доступность реплик.",
            choices: "Развилки предлагают от 2 до 4 вариантов. В режиме подсказок у вариантов видны знаки судьбы.",
            leftSlot: "Слева — собеседник: толпа/отряд (16:9, левые 60%) или одиночный NPC (3:4). Справа — активный герой (3:4) с текущей эмоцией.",
            endings: "12 уникальных мини-концовок: по 4 на героя (2 дурных, 1 серая, 1 светлая). Каждая привязана к фону, эмоции портрета и CG 16:9."
        },
        heroOrder: tutorialHeroOrder,
        heroes: tutorialHeroes,
        endingOrder: tutorialEndingOrder,
        endings: tutorialEndings,
        startScenes: tutorialStartScenes,
        scenes: tutorialScenes
    };

    /* ====================================================================== */
    /* 6. ЗАПИСЬ В ЕДИНЫЙ ГЛОБАЛЬНЫЙ ОБЪЕКТ                                    */
    /* ====================================================================== */

    LG.assets = assets;
    LG.tutorial = tutorial;
    LG.tutorialReady = true;

    /* ====================================================================== */
    /* 7. САМОПРОВЕРКА ДАННЫХ (не вмешивается в UI, только отчёт в консоль)    */
    /* ====================================================================== */

    /**
     * Проверяет словарь ассетов: количество, форматы, префиксы описаний.
     * @returns {string[]} Список найденных проблем (пустой — всё чисто).
     */
    function validateAssets() {
        const problems = [];
        const keys = Object.keys(assets);
        if (keys.length !== EXPECTED_ASSET_COUNT) {
            problems.push("Ассетов " + keys.length + ", ожидалось " + EXPECTED_ASSET_COUNT + ".");
        }
        const counts = {};
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const entry = assets[key];
            counts[entry.category] = (counts[entry.category] || 0) + 1;
            if (entry.ratio !== RATIO_PORTRAIT && entry.ratio !== RATIO_WIDE) {
                problems.push("Неверный ratio у " + key + ".");
            }
            if (entry.desc.indexOf("[" + entry.ratio + "] ") !== 0) {
                problems.push("desc без префикса формата у " + key + ".");
            }
            if (entry.path !== "img/" + key + ".png") {
                problems.push("path не совпадает с ключом у " + key + ".");
            }
        }
        if (counts[CATEGORY_HERO] !== EXPECTED_HERO_PORTRAIT_COUNT) {
            problems.push("Портретов героев " + counts[CATEGORY_HERO] + ", ожидалось 52.");
        }
        if (counts[CATEGORY_NPC_SINGLE] !== EXPECTED_NPC_SINGLE_COUNT) {
            problems.push("Одиночных NPC " + counts[CATEGORY_NPC_SINGLE] + ", ожидалось 4.");
        }
        if (counts[CATEGORY_NPC_CROWD] !== EXPECTED_NPC_CROWD_COUNT) {
            problems.push("Толп/отрядов " + counts[CATEGORY_NPC_CROWD] + ", ожидалось 12.");
        }
        if (counts[CATEGORY_BACKGROUND] !== EXPECTED_BACKGROUND_COUNT) {
            problems.push("Фонов " + counts[CATEGORY_BACKGROUND] + ", ожидалось 20.");
        }
        if (counts[CATEGORY_CG] !== EXPECTED_CG_COUNT) {
            problems.push("CG " + counts[CATEGORY_CG] + ", ожидалось 20.");
        }
        return problems;
    }

    /**
     * Проверяет, что ключ ассета существует и имеет нужный формат.
     * @param {string} key Ключ ассета.
     * @param {string} expectedRatio Ожидаемый формат.
     * @param {string} where Контекст ошибки.
     * @param {string[]} problems Накопитель проблем.
     * @returns {void}
     */
    function checkAssetRef(key, expectedRatio, where, problems) {
        if (!assets[key]) {
            problems.push("Нет ассета «" + key + "» (" + where + ").");
            return;
        }
        if (assets[key].ratio !== expectedRatio) {
            problems.push("Формат «" + key + "» не " + expectedRatio + " (" + where + ").");
        }
    }

    /**
     * Проверяет условие when на корректность тумблера и позиций.
     * @param {Object} when Условие ветки/выбора.
     * @param {Object} hero Герой, к чьему дереву относится сцена.
     * @param {string} where Контекст ошибки.
     * @param {string[]} problems Накопитель проблем.
     * @returns {void}
     */
    function checkWhen(when, hero, where, problems) {
        const toggle = hero.toggles.find(function (t) {
            return t.id === when.toggle;
        });
        if (!toggle) {
            problems.push("Неизвестный тумблер " + when.toggle + " (" + where + ").");
            return;
        }
        const values = when.values || [when.value];
        for (let i = 0; i < values.length; i++) {
            if (toggle.options.indexOf(values[i]) === -1) {
                problems.push("Позиция «" + values[i] + "» не в тумблере " + toggle.id + " (" + where + ").");
            }
        }
    }

    /**
     * Полная проверка дерева сцен, тумблеров, концовок и достижимости.
     * @returns {string[]} Список найденных проблем.
     */
    function validateTutorial() {
        const problems = [];
        const sceneKeys = Object.keys(tutorialScenes);
        const endingKeys = Object.keys(tutorialEndings);

        if (endingKeys.length !== EXPECTED_TUTORIAL_ENDING_COUNT) {
            problems.push("Концовок " + endingKeys.length + ", ожидалось 12.");
        }

        for (let h = 0; h < tutorialHeroOrder.length; h++) {
            const heroId = tutorialHeroOrder[h];
            const hero = tutorialHeroes[heroId];
            if (hero.toggles.length !== TOGGLES_PER_HERO) {
                problems.push("У " + heroId + " не 2 тумблера.");
            }
            for (let t = 0; t < hero.toggles.length; t++) {
                const toggle = hero.toggles[t];
                if (toggle.options.length < 2 || toggle.options.length > 3) {
                    problems.push("Тумблер " + toggle.id + " у " + heroId + ": позиций вне 2–3.");
                }
                if (toggle.defaultIndex !== 0) {
                    problems.push("defaultIndex не 0 у " + heroId + "/" + toggle.id + ".");
                }
            }
            if (!tutorialScenes[hero.startScene]) {
                problems.push("Нет стартовой сцены " + hero.startScene + ".");
            }
            for (let e = 0; e < hero.endings.length; e++) {
                if (!tutorialEndings[hero.endings[e]]) {
                    problems.push("Нет концовки " + hero.endings[e] + ".");
                }
            }
        }

        for (let e = 0; e < endingKeys.length; e++) {
            const ending = tutorialEndings[endingKeys[e]];
            checkAssetRef(ending.bg, RATIO_WIDE, "концовка " + ending.id, problems);
            checkAssetRef(ending.cg, RATIO_WIDE, "концовка " + ending.id, problems);
        }

        for (let s = 0; s < sceneKeys.length; s++) {
            const scene = tutorialScenes[sceneKeys[s]];
            const heroId = "tut_0" + scene.id.charAt(2);
            const hero = tutorialHeroes[heroId];
            const where = "сцена " + scene.id;

            checkAssetRef(scene.bg, RATIO_WIDE, where + " bg", problems);
            if (scene.cg) {
                checkAssetRef(scene.cg, RATIO_WIDE, where + " cg", problems);
            }
            if (scene.left && scene.left.kind !== "none") {
                const ratio = scene.left.kind === "crowd" ? RATIO_WIDE : RATIO_PORTRAIT;
                checkAssetRef(scene.left.asset, ratio, where + " left", problems);
            }
            if ([EMOTION_NEUTRAL, EMOTION_ANGRY, EMOTION_FEAR, EMOTION_TRIUMPH].indexOf(scene.emotion) === -1) {
                problems.push("Неверная эмоция (" + where + ").");
            }
            if (!scene.lines || scene.lines.length === 0) {
                problems.push("Нет реплик (" + where + ").");
            }
            if (scene.choices) {
                if (scene.choices.length < 2 || scene.choices.length > 4) {
                    problems.push("Выборов вне 2–4 (" + where + ").");
                }
                for (let c = 0; c < scene.choices.length; c++) {
                    const choice = scene.choices[c];
                    if (!tutorialScenes[choice.next]) {
                        problems.push("next «" + choice.next + "» не найден (" + where + ").");
                    }
                    if (choice.when) {
                        checkWhen(choice.when, hero, where, problems);
                    }
                }
            }
            if (scene.branches) {
                for (let b = 0; b < scene.branches.length; b++) {
                    const branch = scene.branches[b];
                    if (!tutorialScenes[branch.next]) {
                        problems.push("branch next «" + branch.next + "» не найден (" + where + ").");
                    }
                    if (branch.when) {
                        checkWhen(branch.when, hero, where, problems);
                    }
                }
            }
            if (scene.next && !tutorialScenes[scene.next]) {
                problems.push("next «" + scene.next + "» не найден (" + where + ").");
            }
            if (scene.ending && !tutorialEndings[scene.ending]) {
                problems.push("ending «" + scene.ending + "» не найден (" + where + ").");
            }
        }

        const reachable = {};
        const queue = [];
        for (let h = 0; h < tutorialHeroOrder.length; h++) {
            queue.push(tutorialHeroes[tutorialHeroOrder[h]].startScene);
        }
        while (queue.length > 0) {
            const id = queue.shift();
            if (reachable[id] || !tutorialScenes[id]) {
                continue;
            }
            reachable[id] = true;
            const scene = tutorialScenes[id];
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
        for (let s = 0; s < sceneKeys.length; s++) {
            if (!reachable[sceneKeys[s]]) {
                problems.push("Сцена недостижима: " + sceneKeys[s] + ".");
            }
        }

        const usedEndings = {};
        for (let s = 0; s < sceneKeys.length; s++) {
            if (tutorialScenes[sceneKeys[s]].ending) {
                usedEndings[tutorialScenes[sceneKeys[s]].ending] = true;
            }
        }
        for (let e = 0; e < endingKeys.length; e++) {
            if (!usedEndings[endingKeys[e]]) {
                problems.push("Концовка не используется: " + endingKeys[e] + ".");
            }
        }

        return problems;
    }

    /**
     * Запускает самопроверку и публикует отчёт в LG.dataReport.
     * @returns {void}
     */
    function runSelfCheck() {
        const assetProblems = validateAssets();
        const tutorialProblems = validateTutorial();
        const report = {
            assets: Object.keys(assets).length,
            scenes: Object.keys(tutorialScenes).length,
            endings: Object.keys(tutorialEndings).length,
            heroes: tutorialHeroOrder.length,
            problems: assetProblems.concat(tutorialProblems)
        };
        LG.dataReport = report;
        if (report.problems.length === 0) {
            console.info(
                "[Хроники Либерталии · Шаг 2] Данные чисты: " +
                report.assets + " ассетов, " +
                report.scenes + " сцен, " +
                report.endings + " концовок, " +
                report.heroes + " героя."
            );
        } else {
            console.warn("[Хроники Либерталии · Шаг 2] Проблемы данных:", report.problems);
        }
    }

    runSelfCheck();
})();