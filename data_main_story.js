(function () {
    "use strict";

    window.LibertaliaGame = window.LibertaliaGame || {};
    var LG = window.LibertaliaGame;

    var NEU = "neutral", ANG = "angry", FEA = "fear", TRI = "triumph";
    var NONE = { kind: "none", asset: null, name: "" };

    function crowd(asset, name) { return { kind: "crowd", asset: asset, name: name }; }
    function single(asset, name) { return { kind: "single", asset: asset, name: name }; }
    function N(loc, bg, left, emo, lines, cg) { return { t: "n", loc: loc, bg: bg, left: left, emo: emo, lines: lines, cg: cg || null }; }
    function C(loc, bg, left, emo, lines, opts, exit, req) { return { t: "c", loc: loc, bg: bg, left: left, emo: emo, lines: lines, opts: opts, exit: exit, req: req || null }; }
    function G(loc, bg, left, emo, lines, cond, fail) { return { t: "g", loc: loc, bg: bg, left: left, emo: emo, lines: lines, cond: cond, fail: fail }; }
    function T(loc, bg, left, emo, lines, ending, cg) { return { t: "e", loc: loc, bg: bg, left: left, emo: emo, lines: lines, ending: ending, cg: cg || null }; }
    function pad(n) { return n < 10 ? "0" + n : String(n); }

    var heroes = {
        hero_01: {
            id: "hero_01", name: "Капитан Оливье Миссон", role: "Основатель Либерталии, утопист-капер", accent: "#e8b54d",
            quote: "Мы построим республику, где никто не рождается рабом.",
            bio: "Провансальский дворянин, бежавший с королевского флота ради идеи. Пока Рани враждебна, его республика гибнет на берегу.",
            toggles: [
                { id: "t1", label: "Власть", options: ["Доверчивый", "Строгий", "Властный"], defaultIndex: 0, hint: "Кого Миссон слушает." },
                { id: "t2", label: "Милосердие", options: ["Наивный", "Милосердный", "Непримиримый"], defaultIndex: 0, hint: "Кого капитан прощает." },
                { id: "t3", label: "Дипломатия", options: ["Прямолинейный", "Дипломатичный", "Хитроумный"], defaultIndex: 0, hint: "Как он говорит с вождями." },
                { id: "t4", label: "Казна", options: ["Расточительный", "Расчетливый", "Скрытный"], defaultIndex: 0, hint: "На что уходят призы." },
                { id: "t5", label: "Закон", options: ["Мягкий", "Справедливый", "Беспощадный"], defaultIndex: 0, hint: "Как он судит своих." },
                { id: "t6", label: "Флот", options: ["Осторожный", "Агрессивный", "Неуловимый"], defaultIndex: 0, hint: "Принимает ли он бой." },
                { id: "t7", label: "Судьба", options: ["Идеалист", "Прагматик", "Отрешенный"], defaultIndex: 0, hint: "Чем для него является Либерталия." }
            ]
        },
        hero_02: {
            id: "hero_02", name: "Брат Анджело Караччиоли", role: "Опальный аббат, проповедник свободы", accent: "#d8cdb4",
            quote: "Deus est libertas — Бог есть свобода, и он не носит цепей.",
            bio: "Доминиканец, изгнанный за проповеди. Безжалостный Вейн ведёт его на костёр раньше, чем он напишет Евангелие волн.",
            toggles: [
                { id: "t1", label: "Вера", options: ["Пацифист", "Воинственный", "Фанатичный"], defaultIndex: 0, hint: "Возьмёт ли аббат оружие." },
                { id: "t2", label: "Суд", options: ["Всепрощающий", "Справедливый", "Беспощадный"], defaultIndex: 0, hint: "Кого он отпустит с исповедью." },
                { id: "t3", label: "Знания", options: ["Замкнутый", "Просветитель", "Летописец"], defaultIndex: 0, hint: "Пишет ли он устав." },
                { id: "t4", label: "Опасность", options: ["Беспечный", "Осторожный", "Жертвенный"], defaultIndex: 0, hint: "Идёт ли он первым под пули." },
                { id: "t5", label: "Враги", options: ["Непримиримый", "Миротворец", "Проповедник"], defaultIndex: 0, hint: "Проповедует ли инквизиторам." },
                { id: "t6", label: "Орден", options: ["Покорный", "Мятежный", "Еретик"], defaultIndex: 0, hint: "Помнит ли он обет." },
                { id: "t7", label: "Наследие", options: ["Аскет", "Хранитель", "Мудрец"], defaultIndex: 0, hint: "Что останется после него." }
            ]
        },
        hero_03: {
            id: "hero_03", name: "Адмирал Ричард Вейн", role: "Охотник на пиратов, командующий эскадрой", accent: "#3f7fd9",
            quote: "Я пришёл не вешать. Я пришёл понять, кого вешать не стоит.",
            bio: "Отец беглянки. Вероломный Пендлтон ведёт его эскадру в засаду, а его собственная безжалостность губит четверых.",
            toggles: [
                { id: "t1", label: "Тактика", options: ["Безжалостный", "Расчетливый", "Терпеливый"], defaultIndex: 0, hint: "Стреляет ли он первым." },
                { id: "t2", label: "Пленные", options: ["Каратель", "Дознаватель", "Великодушный"], defaultIndex: 0, hint: "Что он делает с взятыми." },
                { id: "t3", label: "Методы", options: ["Уставной", "Беспринципный", "Коварный"], defaultIndex: 0, hint: "Как он читает приказы." },
                { id: "t4", label: "Приказ", options: ["Исполнительный", "Непокорный", "Мятежный"], defaultIndex: 0, hint: "Подчинится ли адмиралтейству." },
                { id: "t5", label: "Семья", options: ["Холодный", "Любящий", "Сломленный"], defaultIndex: 0, hint: "Что он выберет, когда на кону дочь." },
                { id: "t6", label: "Честь", options: ["Высокомерный", "Благородный", "Безупречный"], defaultIndex: 0, hint: "Готов ли он снять мундир." },
                { id: "t7", label: "Истина", options: ["Слепой", "Сомневающийся", "Прозревший"], defaultIndex: 0, hint: "Кем он уйдёт в отставку." }
            ]
        },
        hero_04: {
            id: "hero_04", name: "Себастьян Кросс", role: "Шулер и картёжник, тайный информатор", accent: "#a31621",
            quote: "В колоде нет честных карт. Есть только честные руки.",
            bio: "Француз с меняющимися именами. Вероломный Пендлтон травит его в первой же сцене — ни одного выбора.",
            toggles: [
                { id: "t1", label: "Деньги", options: ["Алчный", "Бескорыстный", "Продажный"], defaultIndex: 0, hint: "За что он берётся." },
                { id: "t2", label: "Карты", options: ["Болтливый", "Коварный", "Скрытный"], defaultIndex: 0, hint: "Сдаёт ли он чужие карты." },
                { id: "t3", label: "Слово", options: ["Лживый", "Честный", "Двуличный"], defaultIndex: 0, hint: "Держит ли он язык за зубами." },
                { id: "t4", label: "Море", options: ["Осторожный", "Безрассудный", "Первооткрыватель"], defaultIndex: 0, hint: "Плывёт ли он в пустоту карты." },
                { id: "t5", label: "Обиды", options: ["Терпеливый", "Мстительный", "Злопамятный"], defaultIndex: 0, hint: "Помнит ли он предателя." },
                { id: "t6", label: "Команда", options: ["Одиночка", "Верный", "Предатель"], defaultIndex: 0, hint: "Продаст ли он своих." },
                { id: "t7", label: "Финал", options: ["Искатель", "Отшельник", "Хранитель"], defaultIndex: 0, hint: "Чем кончается его партия." }
            ]
        },
        hero_05: {
            id: "hero_05", name: "Кваме", role: "Беглый раб, вождь восставших", accent: "#8b5a2b",
            quote: "Цепь, которую ты снял с другого, падает на тебя — но уже как оружие.",
            bio: "Бывший невольник. Безжалостный Вейн возвращает его в цепи в первой же сцене — ни одного выбора.",
            toggles: [
                { id: "t1", label: "Люди", options: ["Недоверчивый", "Доверчивый", "Проницательный"], defaultIndex: 0, hint: "Впускает ли он чужих в круг." },
                { id: "t2", label: "Бой", options: ["Яростный", "Свирепый", "Тактичный"], defaultIndex: 0, hint: "Бьёт ли он первым." },
                { id: "t3", label: "Враги", options: ["Мстительный", "Великодушный", "Милосердный"], defaultIndex: 0, hint: "Казнит ли он надсмотрщика." },
                { id: "t4", label: "Свобода", options: ["Осторожный", "Неукротимый", "Неуловимый"], defaultIndex: 0, hint: "Прячется ли он или стоит на виду." },
                { id: "t5", label: "Бунт", options: ["Стихийный", "Организованный", "Беспощадный"], defaultIndex: 0, hint: "Как вспыхивает пламя." },
                { id: "t6", label: "Власть", options: ["Бунтарь", "Вождь", "Мудрый"], defaultIndex: 0, hint: "Ведёт ли он толпу или советуется." },
                { id: "t7", label: "Союз", options: ["Непримиримый", "Дипломат", "Братский"], defaultIndex: 0, hint: "Жмёт ли он руку пирату или вождю." }
            ]
        },
        hero_06: {
            id: "hero_06", name: "Артур Пендлтон", role: "Шпион Адмиралтейства, двойной агент", accent: "#6b5b95",
            quote: "Предательство — это не ложь. Это слишком много правды одновременно.",
            bio: "Англичанин с тремя именами. Сломленный Хендрик выдаёт его огнём, а его вероломство губит Кросса, Ворона и Вейна.",
            toggles: [
                { id: "t1", label: "Интриги", options: ["Вероломный", "Изворотливый", "Гениальный"], defaultIndex: 0, hint: "Плетёт ли он одну сеть или несколько." },
                { id: "t2", label: "Методы", options: ["Жестокий", "Хладнокровный", "Безжалостный"], defaultIndex: 0, hint: "Как он убирает свидетелей." },
                { id: "t3", label: "Выгода", options: ["Жадный", "Расчетливый", "Щедрый"], defaultIndex: 0, hint: "Тратит ли он золото на себя." },
                { id: "t4", label: "Сердце", options: ["Циничный", "Влюбленный", "Преданный"], defaultIndex: 0, hint: "Есть ли у него привязанность." },
                { id: "t5", label: "Совесть", options: ["Беспринципный", "Колеблющийся", "Раскаявшийся"], defaultIndex: 0, hint: "Слышит ли он голоса сданных." },
                { id: "t6", label: "Маска", options: ["Высокомерный", "Хитрый", "Незаметный"], defaultIndex: 0, hint: "Как он входит в комнату." },
                { id: "t7", label: "Конец", options: ["Шпион", "Перебежчик", "Благодетель"], defaultIndex: 0, hint: "Чью сторону он выберет в час." }
            ]
        },
        hero_07: {
            id: "hero_07", name: "Элеонора Вейн", role: "Дочь адмирала, беглянка и штурман", accent: "#c2417e",
            quote: "Отец учил меня звёздам, но не учил, как по ним идти туда, куда он не хочет.",
            bio: "Сбежала из отцовского дома. Безжалостный отец запирает её в первой же сцене — ни одного выбора.",
            toggles: [
                { id: "t1", label: "Поведение", options: ["Безрассудная", "Осторожная", "Скрытная"], defaultIndex: 0, hint: "Как она появляется в порту." },
                { id: "t2", label: "Действие", options: ["Неуклюжая", "Ловкая", "Стремительная"], defaultIndex: 0, hint: "Успевает ли она на шлюп." },
                { id: "t3", label: "Речь", options: ["Дерзкая", "Красноречивая", "Убедительная"], defaultIndex: 0, hint: "Спорит ли она или переубеждает." },
                { id: "t4", label: "Риск", options: ["Робкая", "Отчаянная", "Бесстрашная"], defaultIndex: 0, hint: "Идёт ли она на абордаж первой." },
                { id: "t5", label: "Друзья", options: ["Эгоистичная", "Преданная", "Самоотверженная"], defaultIndex: 0, hint: "Прыгает ли она в воду за упавшим." },
                { id: "t6", label: "Штурвал", options: ["Пассажирка", "Решительная", "Капитан"], defaultIndex: 0, hint: "Кто ведёт корабль." },
                { id: "t7", label: "Отец", options: ["Беглянка", "Непреклонная", "Примирительница"], defaultIndex: 0, hint: "Вернётся ли она или позовёт отца." }
            ]
        },
        hero_08: {
            id: "hero_08", name: "Рани Махафалы", role: "Знахарка и провидица антаймуру", accent: "#2ea88c",
            quote: "Океан говорит с теми, кто слушает берег. Я — его переводчик.",
            bio: "Дочь старейшины. Сломленный Хендрик сжигает её рощу, а её враждебность убивает Миссона на берегу.",
            toggles: [
                { id: "t1", label: "Чужаки", options: ["Враждебная", "Настороженная", "Миролюбивая"], defaultIndex: 0, hint: "Встречает ли она гостей с копьём." },
                { id: "t2", label: "Травы", options: ["Отравительница", "Целительница", "Знахарка"], defaultIndex: 0, hint: "Что она подливает в кубок." },
                { id: "t3", label: "Духи", options: ["Слепая", "Прозорливая", "Прорицательница"], defaultIndex: 0, hint: "Слышит ли она предков." },
                { id: "t4", label: "Обида", options: ["Снисходительная", "Мстительная", "Карающая"], defaultIndex: 0, hint: "Помнит ли она обидчиков." },
                { id: "t5", label: "Остров", options: ["Замкнутая", "Защитница", "Воинственная"], defaultIndex: 0, hint: "Обороняет ли она берег." },
                { id: "t6", label: "Тайны", options: ["Молчаливая", "Проводница", "Хранительница"], defaultIndex: 0, hint: "Ведёт ли она чужих к святыням." },
                { id: "t7", label: "Союз", options: ["Неприступная", "Мудрая", "Сестра"], defaultIndex: 0, hint: "Зовёт ли она чужака сестрой." }
            ]
        },
        hero_09: {
            id: "hero_09", name: "Мастер Хендрик", role: "Голландский корабел и изобретатель", accent: "#7da33f",
            quote: "Дерево помнит лес. Я помню дерево. Корабль помнит всё.",
            bio: "Бежал из амстердамской верфи. Безжалостный Вейн жжёт его стапель, а его сломленность губит Рани и Пендлтона.",
            toggles: [
                { id: "t1", label: "Разум", options: ["Сломленный", "Собранный", "Ясный"], defaultIndex: 0, hint: "Думает ли он о пожаре или о чертеже." },
                { id: "t2", label: "Оборона", options: ["Беспечный", "Дальновидный", "Неприступный"], defaultIndex: 0, hint: "Укрепляет ли он верфь." },
                { id: "t3", label: "Ремесло", options: ["Небрежный", "Изобретательный", "Гениальный"], defaultIndex: 0, hint: "Делает ли он то, что никто." },
                { id: "t4", label: "Враг", options: ["Пассивный", "Диверсант", "Разрушитель"], defaultIndex: 0, hint: "Строит ли он врагу корабли." },
                { id: "t5", label: "Темп", options: ["Медлительный", "Стремительный", "Неутомимый"], defaultIndex: 0, hint: "Успевает ли он до прилива." },
                { id: "t6", label: "Огонь", options: ["Осторожный", "Отчаянный", "Подрывник"], defaultIndex: 0, hint: "Боится ли он пламени." },
                { id: "t7", label: "Корабли", options: ["Плотник", "Корабел", "Спаситель"], defaultIndex: 0, hint: "Чьи жизни зависят от его досок." }
            ]
        },
        hero_10: {
            id: "hero_10", name: "Гектор «Ворон»", role: "Наёмный убийца и дуэлянт", accent: "#2c2c2c",
            quote: "Я убиваю за золото. Но умираю только за то, что считаю своим.",
            bio: "Человек без прошлого. Вероломный Пендлтон закрывает контракт на него в первой же сцене — ни одного выбора.",
            toggles: [
                { id: "t1", label: "Контракт", options: ["Хладнокровный", "Продажный", "Неподкупный"], defaultIndex: 0, hint: "Берёт ли он заказ на уважаемого." },
                { id: "t2", label: "Жертва", options: ["Безжалостный", "Милосердный", "Спаситель"], defaultIndex: 0, hint: "Оставляет ли он цель в живых." },
                { id: "t3", label: "Игра", options: ["Прямолинейный", "Двуличный", "Неуловимый"], defaultIndex: 0, hint: "Открывает ли он лицо." },
                { id: "t4", label: "Кодекс", options: ["Циничный", "Благородный", "Честный"], defaultIndex: 0, hint: "Есть ли у него черта." },
                { id: "t5", label: "Клинок", options: ["Убийца", "Беспощадный", "Дуэлянт"], defaultIndex: 0, hint: "Бьёт ли он в спину." },
                { id: "t6", label: "Служба", options: ["Ищейка", "Предатель", "Бунтарь"], defaultIndex: 0, hint: "Кому он отдаёт клинок." },
                { id: "t7", label: "Итог", options: ["Наемник", "Свободный", "Защитник"], defaultIndex: 0, hint: "За что он умирает." }
            ]
        }
    };

    var heroOrder = ["hero_01", "hero_02", "hero_03", "hero_04", "hero_05", "hero_06", "hero_07", "hero_08", "hero_09", "hero_10"];

    var roles = {
        hero_01: { bad1: "end_misson_1_burned_utopia", bad2: "end_misson_2_red_flag", gray: "end_misson_3_empty_shore", good1: "end_misson_4_republic_year", good2: "end_misson_5_constitution", alt: "end_misson_6_sunset_sail" },
        hero_02: { bad1: "end_caraccioli_1_inquisition", bad2: "end_caraccioli_2_silent_pastor", gray: "end_caraccioli_3_heresy_hold", good1: "end_caraccioli_4_gospel_waves", good2: "end_caraccioli_5_saint_no_church", alt: "end_caraccioli_6_last_sermon" },
        hero_03: { bad1: "end_vayne_1_gallows_hand", bad2: "end_vayne_2_drowned_honor", gray: "end_vayne_3_court_paper", good1: "end_vayne_4_broken_sword", good2: "end_vayne_5_deserter_crown", alt: "end_vayne_6_father_port" },
        hero_04: { bad1: "end_cross_1_deck_cards", bad2: "end_cross_2_poison_cup", gray: "end_cross_3_whisperer", good1: "end_cross_5_portrait_gentleman", good2: "end_cross_6_secret_map", alt: "end_cross_4_lost_deck" },
        hero_05: { bad1: "end_kwame_1_hanging_tree", bad2: "end_kwame_2_chained_again", gray: "end_kwame_3_maroon_king", good1: "end_kwame_4_revolt_ship", good2: "end_kwame_5_free_shore", alt: "end_kwame_6_brother_circle" },
        hero_06: { bad1: "end_pendleton_1_dagger_back", bad2: "end_pendleton_2_unmarked_grave", gray: "end_pendleton_3_double_agent", good1: "end_pendleton_5_crown_pardon", good2: "end_pendleton_6_benefactor", alt: "end_pendleton_4_love_letter" },
        hero_07: { bad1: "end_eleanor_1_captured_return", bad2: "end_eleanor_2_lost_at_reef", gray: "end_eleanor_3_hidden_name", good1: "end_eleanor_4_captain_eleanor", good2: "end_eleanor_5_reconciled", alt: "end_eleanor_6_new_horizon" },
        hero_08: { bad1: "end_rani_1_burned_grove", bad2: "end_rani_2_silent_shore", gray: "end_rani_3_poisoned_chief", good1: "end_rani_4_healer_port", good2: "end_rani_5_guardian_flame", alt: "end_rani_6_sister_circle" },
        hero_09: { bad1: "end_hendrik_1_shipyard_fire", bad2: "end_hendrik_2_broken_hull", gray: "end_hendrik_3_saboteur", good1: "end_hendrik_4_master_builder", good2: "end_hendrik_5_unsinkable", alt: "end_hendrik_6_harbor_chain" },
        hero_10: { bad1: "end_hector_2_stabbed_back", bad2: "end_hector_1_contract_fulfilled", gray: "end_hector_3_duelist_honor", good1: "end_hector_5_free_man", good2: "end_hector_6_guardian_gate", alt: "end_hector_4_broken_blade" }
    };

    var endings = {
        end_misson_1_burned_utopia: { id: "end_misson_1_burned_utopia", heroId: "hero_01", title: "Сожжённая утопия", type: "bad", bg: "bg_libertalia_square", cg: "cg_city_fall", emotion: FEA, quote: "Утопия горит быстрее, чем строится.", text: "Враждебная Рани встретила Миссона копьями. Республика сгорела вместе с первым колом.", hint: "Смените Рани: Чужаки → Миролюбивая." },
        end_misson_2_red_flag: { id: "end_misson_2_red_flag", heroId: "hero_01", title: "Красный флаг", type: "bad", bg: "bg_libertalia_bay", cg: "cg_boarding", emotion: ANG, quote: "Кровь на белом флаге — самый стойкий краситель.", text: "Вероломный Пендлтон превратил республику в тиранию равных: красный флаг вместо белого.", hint: "Смените Пендлтона: Конец → Благодетель (тумблер 7)." },
        end_misson_3_empty_shore: { id: "end_misson_3_empty_shore", heroId: "hero_01", title: "Пустой берег", type: "gray", bg: "bg_libertalia_bay", cg: "cg_sunset_sail", emotion: NEU, quote: "Остров, который видят только те, кто потерял берег.", text: "Миссон уплыл один. Республика осталась картой, по которой никто не пойдёт.", hint: "Третий выбор в третьей развилке Миссона." },
        end_misson_4_republic_year: { id: "end_misson_4_republic_year", heroId: "hero_01", title: "Республика на год", type: "good", bg: "bg_libertalia_square", cg: "cg_constitution", emotion: TRI, quote: "Год свободы стоит десятилетий короны.", text: "Миссон правил год и ушёл сам, без боя. Республика пережила основателя.", hint: "Третий выбор в шестой развилке Миссона." },
        end_misson_5_constitution: { id: "end_misson_5_constitution", heroId: "hero_01", title: "Устав без подписи", type: "good", bg: "bg_libertalia_square", cg: "cg_constitution", emotion: TRI, quote: "Закон, который пишут все, не нуждается в подписи одного.", text: "Перо легло в круг рук с мозолями и перстнями. Каждый подписал своей рукой.", hint: "Пройдите засаду Пендлтона: его тумблер 7 → Благодетель." },
        end_misson_6_sunset_sail: { id: "end_misson_6_sunset_sail", heroId: "hero_01", title: "Закатный капитан", type: "good", bg: "bg_libertalia_bay", cg: "cg_sunset_sail", emotion: TRI, quote: "Море любит тех, кто умеет уходить вовремя.", text: "Штурвал — Элеоноре, устав — аббату, верфь — Хендрику. Миссон ушёл на закат.", hint: "Третий выбор в седьмой развилке Миссона." },

        end_caraccioli_1_inquisition: { id: "end_caraccioli_1_inquisition", heroId: "hero_02", title: "Костёр инквизиции", type: "bad", bg: "bg_port_royal", cg: "cg_gallows", emotion: FEA, quote: "Ересь горит ярче, чем правда.", text: "Безжалостный Вейн выдал аббата трибуналу. Латинскую молитву палач запомнил до смерти.", hint: "Смените Вейна: Тактика → Терпеливый." },
        end_caraccioli_2_silent_pastor: { id: "end_caraccioli_2_silent_pastor", heroId: "hero_02", title: "Немой пастырь", type: "bad", bg: "bg_libertalia_square", cg: "cg_conspiracy", emotion: FEA, quote: "Пастырь без голоса — только тень на стене.", text: "Неприступная Рани не дала ему алтаря. Аббат замолчал до старости.", hint: "Смените Рани: Союз → Сестра (тумблер 7)." },
        end_caraccioli_3_heresy_hold: { id: "end_caraccioli_3_heresy_hold", heroId: "hero_02", title: "Ересь в трюме", type: "gray", bg: "bg_ship_hold", cg: "cg_conspiracy", emotion: NEU, quote: "Иногда церковь помещается в одном трюме.", text: "Мессы в трюме, крещения в бочках. Паства мала, но жива.", hint: "Третий выбор в третьей развилке аббата." },
        end_caraccioli_4_gospel_waves: { id: "end_caraccioli_4_gospel_waves", heroId: "hero_02", title: "Евангелие волн", type: "good", bg: "bg_libertalia_bay", cg: "cg_constitution", emotion: TRI, quote: "Deus est libertas.", text: "Книга о море, равенстве и свободе от корон. Её читали в трюмах и на площадях.", hint: "Третий выбор в шестой развилке аббата." },
        end_caraccioli_5_saint_no_church: { id: "end_caraccioli_5_saint_no_church", heroId: "hero_02", title: "Святой без церкви", type: "good", bg: "bg_sacred_cave", cg: "cg_ritual", emotion: TRI, quote: "Святым становятся в пещерах у костра.", text: "Сутана сложена у входа. Он стал просто Анджело — братом воинов острова.", hint: "Пройдите засаду Рани: её тумблер 7 → Сестра." },
        end_caraccioli_6_last_sermon: { id: "end_caraccioli_6_last_sermon", heroId: "hero_02", title: "Последняя проповедь", type: "good", bg: "bg_libertalia_square", cg: "cg_true_ending", emotion: TRI, quote: "Слово переживает того, кто его сказал.", text: "Проповедь не о Боге, а о людях. Толпа стала тише и внимательнее друг к другу.", hint: "Третий выбор в седьмой развилке аббата." },

        end_vayne_1_gallows_hand: { id: "end_vayne_1_gallows_hand", heroId: "hero_03", title: "Рука на рычаге виселицы", type: "bad", bg: "bg_port_royal", cg: "cg_gallows", emotion: FEA, quote: "Судья слышит только себя.", text: "Вероломный Пендлтон завёл эскадру в засаду. Вейн подписал приговоры всем.", hint: "Смените Пендлтона: Интриги → Гениальный." },
        end_vayne_2_drowned_honor: { id: "end_vayne_2_drowned_honor", heroId: "hero_03", title: "Утопленная честь", type: "bad", bg: "bg_ocean_storm", cg: "cg_naval_duel", emotion: FEA, quote: "Честь, которую нечем защитить, тонет первой.", text: "Дочь-беглянка не вернулась. Мундир и шпага ушли за борт.", hint: "Смените Элеонору: Отец → Примирительница (тумблер 7)." },
        end_vayne_3_court_paper: { id: "end_vayne_3_court_paper", heroId: "hero_03", title: "Бумага военного суда", type: "gray", bg: "bg_london_docks", cg: "cg_conspiracy", emotion: NEU, quote: "Суд ищет не правду, а виноватого.", text: "Оправдан с формулировкой «впредь не доверять командования».", hint: "Третий выбор в третьей развилке Вейна." },
        end_vayne_4_broken_sword: { id: "end_vayne_4_broken_sword", heroId: "hero_03", title: "Сломанная шпага", type: "good", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: TRI, quote: "Шпага, сломанная о совесть, острее целой.", text: "«Я больше не охотник. Я свидетель.» Он остался учителем навигации.", hint: "Третий выбор в шестой развилке Вейна." },
        end_vayne_5_deserter_crown: { id: "end_vayne_5_deserter_crown", heroId: "hero_03", title: "Дезертир короны", type: "good", bg: "bg_libertalia_square", cg: "cg_constitution", emotion: TRI, quote: "Дезертир короны — патриот республики.", text: "Эскадра ушла в бухту Либерталии. Корона назвала изменником, республика — своим.", hint: "Пройдите засаду Элеоноры: её тумблер 7 → Примирительница." },
        end_vayne_6_father_port: { id: "end_vayne_6_father_port", heroId: "hero_03", title: "Отец в порту", type: "good", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: TRI, quote: "Отец, который нашёл дочь, нашёл и себя.", text: "Он снял шляпу перед дочерью у штурвала. Сломанное начало срастаться.", hint: "Третий выбор в седьмой развилке Вейна." },

        end_cross_1_deck_cards: { id: "end_cross_1_deck_cards", heroId: "hero_04", title: "Колода на палубе", type: "bad", bg: "bg_tavern", cg: "cg_poison", emotion: FEA, quote: "В колоде всегда лишняя карта.", text: "Вероломный Пендлтон подослал убийцу к столу. Шулер выпил, зная, что пьёт.", hint: "Смените Пендлтона: Интриги → Гениальный." },
        end_cross_2_poison_cup: { id: "end_cross_2_poison_cup", heroId: "hero_04", title: "Кубок за короля", type: "bad", bg: "bg_tavern", cg: "cg_poison", emotion: FEA, quote: "Тост за короля бывает последним.", text: "Ворон-убийца закрыл контракт. Яд был медленным, как его совесть.", hint: "Смените Ворона: Клинок → Дуэлянт (тумблер 5)." },
        end_cross_3_whisperer: { id: "end_cross_3_whisperer", heroId: "hero_04", title: "Шептун портов", type: "gray", bg: "bg_tavern", cg: "cg_conspiracy", emotion: NEU, quote: "Кто знает всё и молчит — живёт дольше.", text: "Он сводил, мирил, передавал. Имя забыли, руку узнавали в каждом порту.", hint: "Третий выбор в третьей развилке Кросса." },
        end_cross_4_lost_deck: { id: "end_cross_4_lost_deck", heroId: "hero_04", title: "Потерянная колода", type: "gray", bg: "bg_ocean_storm", cg: "cg_shipwreck", emotion: NEU, quote: "Карты не тонут, тонут руки.", text: "Он потерял меченую колоду и впервые не знал, что делать дальше.", hint: "Третий выбор в седьмой развилке Кросса." },
        end_cross_5_portrait_gentleman: { id: "end_cross_5_portrait_gentleman", heroId: "hero_04", title: "Портрет джентльмена", type: "good", bg: "bg_libertalia_square", cg: "cg_constitution", emotion: TRI, quote: "Джентльмен не показывает, чем был прежде.", text: "Нотариус Либерталии, не шулеривший ни разу. Портрет в ратуше.", hint: "Третий выбор в шестой развилке Кросса." },
        end_cross_6_secret_map: { id: "end_cross_6_secret_map", heroId: "hero_04", title: "Хранитель карты", type: "good", bg: "bg_libertalia_bay", cg: "cg_secret_map", emotion: TRI, quote: "Карта — это обещание.", text: "Шифр и карта сложены вместе и спрятаны в сердце нелгущего человека.", hint: "Пройдите засаду Миссона: его тумблер 4 → Расчетливый." },

        end_kwame_1_hanging_tree: { id: "end_kwame_1_hanging_tree", heroId: "hero_05", title: "Дерево виселиц", type: "bad", bg: "bg_plantation", cg: "cg_gallows", emotion: FEA, quote: "Цепь, сорванная с шеи, нашла другую.", text: "Безжалостный Вейн вернул его плантатору. Петля на дереве матери.", hint: "Смените Вейна: Тактика → Терпеливый." },
        end_kwame_2_chained_again: { id: "end_kwame_2_chained_again", heroId: "hero_05", title: "Снова в цепях", type: "bad", bg: "bg_ship_hold", cg: "cg_slave_revolt", emotion: FEA, quote: "Корабль, который везёт тебя, остаётся кораблём.", text: "Неприступная Рани не дала берега. Утро показало цепи и курс на плантации.", hint: "Смените Рани: Союз → Сестра (тумблер 7)." },
        end_kwame_3_maroon_king: { id: "end_kwame_3_maroon_king", heroId: "hero_05", title: "Король маронов", type: "gray", bg: "bg_madagascar_jungle", cg: "cg_ritual", emotion: NEU, quote: "Король без короны — тот, кого выбирают каждый день.", text: "Поселение беглых вне карт. Он звал себя просто Кваме.", hint: "Третий выбор в третьей развилке Кваме." },
        end_kwame_4_revolt_ship: { id: "end_kwame_4_revolt_ship", heroId: "hero_05", title: "Бунт на невольничьем", type: "good", bg: "bg_ocean_storm", cg: "cg_slave_revolt", emotion: TRI, quote: "Свобода из трюма чище той, что дают на палубе.", text: "Бунт в шторм. Над судном — флаг из парусины, нарисованный углём.", hint: "Третий выбор в шестой развилке Кваме." },
        end_kwame_5_free_shore: { id: "end_kwame_5_free_shore", heroId: "hero_05", title: "Свободный берег", type: "good", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: TRI, quote: "Берег свободен, когда на него ступает свободный.", text: "Он первым голосовал не как пират, а как гражданин.", hint: "Пройдите засаду Хендрика: его тумблер 7 → Спаситель." },
        end_kwame_6_brother_circle: { id: "end_kwame_6_brother_circle", heroId: "hero_05", title: "Круг братьев", type: "good", bg: "bg_sacred_cave", cg: "cg_ritual", emotion: TRI, quote: "Круг равных не имеет начала.", text: "Руки поверх огня. Договор в людях, а не на бумаге — его не сжечь.", hint: "Третий выбор в седьмой развилке Кваме." },

        end_pendleton_1_dagger_back: { id: "end_pendleton_1_dagger_back", heroId: "hero_06", title: "Кинжал в спину", type: "bad", bg: "bg_tavern", cg: "cg_conspiracy", emotion: FEA, quote: "Предавший всех встречает того, кто предаст его.", text: "Сломленный Хендрик выдал его огнём. Зарезали за три неоплаченных отчёта.", hint: "Смените Хендрика: Разум → Ясный." },
        end_pendleton_2_unmarked_grave: { id: "end_pendleton_2_unmarked_grave", heroId: "hero_06", title: "Могила без имени", type: "bad", bg: "bg_libertalia_bay", cg: "cg_city_fall", emotion: FEA, quote: "Человек с тремя именами умирает без единого.", text: "Искатель-Кросс не спрятал его. Лихорадка, чужое имя, безымянный холм.", hint: "Смените Кросса: Финал → Хранитель (тумблер 7)." },
        end_pendleton_3_double_agent: { id: "end_pendleton_3_double_agent", heroId: "hero_06", title: "Тройной агент", type: "gray", bg: "bg_london_docks", cg: "cg_conspiracy", emotion: NEU, quote: "Служишь всем — не служишь никому.", text: "Он сдал всех и умер клерком таможни. Последнее донесение — на себя.", hint: "Третий выбор в третьей развилке Пендлтона." },
        end_pendleton_4_love_letter: { id: "end_pendleton_4_love_letter", heroId: "hero_06", title: "Письмо, которое не отправили", type: "gray", bg: "bg_captain_cabin", cg: "cg_poison", emotion: NEU, quote: "Непризнанная любовь всё равно была любовью.", text: "Письма нашли в сундуке. Она прочла все и назвала его настоящим именем.", hint: "Третий выбор в седьмой развилке Пендлтона." },
        end_pendleton_5_crown_pardon: { id: "end_pendleton_5_crown_pardon", heroId: "hero_06", title: "Королевское помилование", type: "good", bg: "bg_london_docks", cg: "cg_prison_break", emotion: TRI, quote: "Помилование, которого не просил.", text: "Он сдал заговор компании. Впервые не нужно играть — и это тяжелее роли.", hint: "Третий выбор в шестой развилке Пендлтона." },
        end_pendleton_6_benefactor: { id: "end_pendleton_6_benefactor", heroId: "hero_06", title: "Благодетель", type: "good", bg: "bg_libertalia_square", cg: "cg_constitution", emotion: TRI, quote: "Благодетель платит за свободу своими тайнами.", text: "Все связи и документы — республике. Сам стал библиотекарем и замолчал.", hint: "Пройдите засаду Кросса: его тумблер 7 → Хранитель." },

        end_eleanor_1_captured_return: { id: "end_eleanor_1_captured_return", heroId: "hero_07", title: "Поймана и возвращена", type: "bad", bg: "bg_london_docks", cg: "cg_gallows", emotion: FEA, quote: "Убежавшая дочь возвращается в цепях.", text: "Безжалостный отец запер её в доме с видом на Темзу. Молчание громче бунта.", hint: "Смените Вейна: Тактика → Терпеливый." },
        end_eleanor_2_lost_at_reef: { id: "end_eleanor_2_lost_at_reef", heroId: "hero_07", title: "На рифах", type: "bad", bg: "bg_coral_reefs", cg: "cg_shipwreck", emotion: FEA, quote: "Карты не спасают, если рука дрожит.", text: "Шпион-Пендлтон не подстраховал курс. Рифы и правильная карта в руке.", hint: "Смените Пендлтона: Конец → Благодетель (тумблер 7)." },
        end_eleanor_3_hidden_name: { id: "end_eleanor_3_hidden_name", heroId: "hero_07", title: "Скрытое имя", type: "gray", bg: "bg_libertalia_bay", cg: "cg_sunset_sail", emotion: NEU, quote: "Спрятанное имя иногда становится настоящим.", text: "Двенадцать лет как Нора-штурман. Отец прошёл мимо, не узнав.", hint: "Третий выбор в третьей развилке Элеоноры." },
        end_eleanor_4_captain_eleanor: { id: "end_eleanor_4_captain_eleanor", heroId: "hero_07", title: "Капитан Элеонора", type: "good", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: TRI, quote: "Капитана слушают, даже когда он молчит.", text: "Свой бриг, своё имя в судовой роли. Отец снял шляпу.", hint: "Третий выбор в шестой развилке Элеоноры." },
        end_eleanor_5_reconciled: { id: "end_eleanor_5_reconciled", heroId: "hero_07", title: "Примирение", type: "good", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: TRI, quote: "Нашедшие друг друга нашли и себя.", text: "Разговор длиною в ночь. К утру адмиральский флаг снят.", hint: "Пройдите засаду аббата: его тумблер 7 → Мудрец." },
        end_eleanor_6_new_horizon: { id: "end_eleanor_6_new_horizon", heroId: "hero_07", title: "Новый горизонт", type: "good", bg: "bg_ocean_storm", cg: "cg_sunset_sail", emotion: TRI, quote: "Горизонт — продолжение карты.", text: "Курс за край известного. Каждый год кто-то идёт по нему.", hint: "Третий выбор в седьмой развилке Элеоноры." },

        end_rani_1_burned_grove: { id: "end_rani_1_burned_grove", heroId: "hero_08", title: "Сожжённая роща", type: "bad", bg: "bg_madagascar_jungle", cg: "cg_warehouse_fire", emotion: FEA, quote: "Роща, которую защищала одна, горит быстрее.", text: "Сломленный Хендрик пустил огонь по ветру. Духи замолчали на сто лет.", hint: "Смените Хендрика: Разум → Ясный." },
        end_rani_2_silent_shore: { id: "end_rani_2_silent_shore", heroId: "hero_08", title: "Молчащий берег", type: "bad", bg: "bg_night_beach", cg: "cg_ritual", emotion: FEA, quote: "Замолчавший берег больше не говорит.", text: "Непримиримый Кваме не пришёл на союз. Она ушла в горы и молчала.", hint: "Смените Кваме: Союз → Братский (тумблер 7)." },
        end_rani_3_poisoned_chief: { id: "end_rani_3_poisoned_chief", heroId: "hero_08", title: "Отравленный вождь", type: "gray", bg: "bg_sacred_cave", cg: "cg_poison", emotion: NEU, quote: "Яд с любовью всё равно яд.", text: "Она отравила продавшего остров. Земля приняла жертву без слов.", hint: "Третий выбор в третьей развилке Рани." },
        end_rani_4_healer_port: { id: "end_rani_4_healer_port", heroId: "hero_08", title: "Целительница порта", type: "good", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: TRI, quote: "Трава, лечащая врага, лечит и тебя.", text: "Лазарет для всех: пиратов, солдат, невольников. Её звали матерью порта.", hint: "Третий выбор в шестой развилке Рани." },
        end_rani_5_guardian_flame: { id: "end_rani_5_guardian_flame", heroId: "hero_08", title: "Хранительница огня", type: "good", bg: "bg_sacred_cave", cg: "cg_ritual", emotion: TRI, quote: "Огонь, который передают, не гаснет.", text: "Пламя передано троим. Они стали братьями, и огонь перестал быть только её.", hint: "Пройдите засаду Кваме: его тумблер 7 → Братский." },
        end_rani_6_sister_circle: { id: "end_rani_6_sister_circle", heroId: "hero_08", title: "Сестра круга", type: "good", bg: "bg_libertalia_square", cg: "cg_true_ending", emotion: TRI, quote: "Сестра — круг, в который позвали.", text: "Две женщины с разных концов света у одного костра без переводчика.", hint: "Третий выбор в седьмой развилке Рани." },

        end_hendrik_1_shipyard_fire: { id: "end_hendrik_1_shipyard_fire", heroId: "hero_09", title: "Пожар верфи", type: "bad", bg: "bg_shipyard_fort", cg: "cg_warehouse_fire", emotion: FEA, quote: "Прирученный огонь однажды приручит тебя.", text: "Безжалостный Вейн сжёг стапель. Он вышел из дыма пустым и не взял молот.", hint: "Смените Вейна: Тактика → Терпеливый." },
        end_hendrik_2_broken_hull: { id: "end_hendrik_2_broken_hull", heroId: "hero_09", title: "Разбитый корпус", type: "bad", bg: "bg_ocean_storm", cg: "cg_shipwreck", emotion: FEA, quote: "Собранный наспех тонет первым.", text: "Расточительный Миссон не оплатил двойное дно. Шторм нашёл щель.", hint: "Смените Миссона: Казна → Расчетливый (тумблер 4)." },
        end_hendrik_3_saboteur: { id: "end_hendrik_3_saboteur", heroId: "hero_09", title: "Диверсант", type: "gray", bg: "bg_shipyard_fort", cg: "cg_harbor_chain", emotion: NEU, quote: "Иногда корабль топят, чтобы не достался врагу.", text: "Он топил чужие корабли в чужих гаванях. Имя знали только адмиралы.", hint: "Третий выбор в третьей развилке Хендрика." },
        end_hendrik_4_master_builder: { id: "end_hendrik_4_master_builder", heroId: "hero_09", title: "Мастер-корабел", type: "good", bg: "bg_shipyard_fort", cg: "cg_fleet_truce", emotion: TRI, quote: "Мастер — тот, чьи корабли возвращаются.", text: "Двенадцать кораблей, ни одного потерянного. Имя выжгли на стапеле.", hint: "Третий выбор в шестой развилке Хендрика." },
        end_hendrik_5_unsinkable: { id: "end_hendrik_5_unsinkable", heroId: "hero_09", title: "Непотопляемый", type: "good", bg: "bg_ocean_storm", cg: "cg_naval_duel", emotion: TRI, quote: "Корабль, который не тонет, не боится шторма.", text: "Двойное дно прошло Мыс в шторм века. Он идёт по волнам, как человек.", hint: "Пройдите засаду Миссона: его тумблер 6 → Неуловимый." },
        end_hendrik_6_harbor_chain: { id: "end_hendrik_6_harbor_chain", heroId: "hero_09", title: "Цепь гавани", type: "good", bg: "bg_libertalia_bay", cg: "cg_harbor_chain", emotion: TRI, quote: "Цепь, которую куёшь сам, не держит тебя.", text: "Звенья под водой. Враги тонули, не видя её. Подпись защитника.", hint: "Третий выбор в седьмой развилке Хендрика." },

        end_hector_1_contract_fulfilled: { id: "end_hector_1_contract_fulfilled", heroId: "hero_10", title: "Контракт исполнен", type: "bad", bg: "bg_tavern", cg: "cg_conspiracy", emotion: NEU, quote: "Исполнивший контракт остаётся один.", text: "Каратель-Вейн не дал выйти из заказа. Через неделю Ворона нашли в канаве.", hint: "Смените Вейна: Пленные → Великодушный (тумблер 2)." },
        end_hector_2_stabbed_back: { id: "end_hector_2_stabbed_back", heroId: "hero_10", title: "Удар в спину", type: "bad", bg: "bg_tavern", cg: "cg_conspiracy", emotion: FEA, quote: "Смотрящий в глаза получает нож в спину.", text: "Вероломный Пендлтон закрыл контракт на него. Единственный заказ, где он жертва.", hint: "Смените Пендлтона: Интриги → Гениальный." },
        end_hector_3_duelist_honor: { id: "end_hector_3_duelist_honor", heroId: "hero_10", title: "Честь дуэлянта", type: "gray", bg: "bg_saint_malo", cg: "cg_sword_duel", emotion: NEU, quote: "Дуэлянт умирает лицом к лицу.", text: "Он вызвал вместо удара из-за угла и проиграл, желая выиграть красиво.", hint: "Третий выбор в третьей развилке Ворона." },
        end_hector_4_broken_blade: { id: "end_hector_4_broken_blade", heroId: "hero_10", title: "Сломанный клинок", type: "gray", bg: "bg_libertalia_bay", cg: "cg_sword_duel", emotion: NEU, quote: "Клинок, сломанный о совесть, острее целого.", text: "«Я больше не убийца.» Тишина оказалась страшнее лязга.", hint: "Третий выбор в седьмой развилке Ворона." },
        end_hector_5_free_man: { id: "end_hector_5_free_man", heroId: "hero_10", title: "Свободный человек", type: "good", bg: "bg_libertalia_bay", cg: "cg_sunset_sail", emotion: TRI, quote: "Свободный — тот, кому никто не платит.", text: "Он ушёл в рыбаки. Имя «рыбак» нравилось больше всех прежних.", hint: "Третий выбор в шестой развилке Ворона." },
        end_hector_6_guardian_gate: { id: "end_hector_6_guardian_gate", heroId: "hero_10", title: "Страж ворот", type: "good", bg: "bg_libertalia_bay", cg: "cg_true_ending", emotion: TRI, quote: "Страж решает, кого впустить.", text: "Он впускал беглых и не впускал солдат. Клинок чист: он защищал.", hint: "Пройдите засаду Рани: её тумблер 6 → Хранительница." },

        end_global_empire_fall: { id: "end_global_empire_fall", heroId: "global", title: "Падение империй", type: "secret", bg: "bg_libertalia_square", cg: "cg_city_fall", emotion: TRI, quote: "Империи падают от людей, переставших в них верить.", text: "Порты отказались от корон, плантации от цепей, флоты от адмиралтейств.", hint: "Откройте светлые концовки у пяти героев саги." },
        end_global_company_war: { id: "end_global_company_war", heroId: "global", title: "Война компаний", type: "secret", bg: "bg_ocean_storm", cg: "cg_naval_duel", emotion: FEA, quote: "Компании не носят масок.", text: "Флот компании стёр республику с карты. Остался шифр, который ищут все.", hint: "Оставьте Вейна слепым, а Пендлтона шпионом." },
        end_global_pirate_kings: { id: "end_global_pirate_kings", heroId: "global", title: "Короли пиратов", type: "secret", bg: "bg_libertalia_bay", cg: "cg_fleet_truce", emotion: NEU, quote: "Пираты без утопии — короли без корон.", text: "Миссона свергли, аббат ушёл, Кваме вернулся в джунгли. Флот стал реальностью.", hint: "Властный Миссон, безжалостный Вейн, алчный Кросс." },
        end_global_ocean_grave: { id: "end_global_ocean_grave", heroId: "global", title: "Могила океана", type: "secret", bg: "bg_ocean_storm", cg: "cg_shipwreck", emotion: FEA, quote: "Океан не различает флагов.", text: "Шторм у Мыса забрал всех в одну ночь. Строить республику стало некому.", hint: "Агрессивный флот, слепой Вейн, безрассудная Элеонора." },
        end_true_dawn_libertalia: { id: "end_true_dawn_libertalia", heroId: "global", title: "Рассвет Либерталии", type: "true", bg: "bg_libertalia_bay", cg: "cg_true_ending", emotion: TRI, quote: "Утопия — остров, где все нашли место.", text: "Дети на моле, флаг без цепи. Все десять нашли своё место в республике.", hint: "Светлая концовка у всех десяти и Миссон-Идеалист." }
    };

    var scripts = {};

    scripts.hero_01 = [
        C("Сен-Мало · палуба перед отходом", "bg_deck_calm", crowd("npc_pirate_crew", "Команда «Виктуар»"), NEU,
            [["Летописец", "Смола, солёный ветер и команда, которая ещё не знает, что станет республикой."], ["Миссон", "Курс на Мадагаскар. Я везу не золото — я везу идею."]],
            [["Довериться команде целиком", "Базовая черта: доверчивость."], ["Ввести строгую вахту", "Откроет Власть → Строгий."], ["Взять власть в одни руки", "Откроет Власть → Властный."]]),
        N("Сен-Мало · мол", "bg_saint_malo", crowd("npc_crowd_port", "Провожающая толпа"), NEU,
            [["Летописец", "Толпа на моле кричит вслед. Кто-то бросает в воду медяк — на возврат."], ["Миссон", "Они не верят, что мы вернёмся. И правильно делают."]]),
        N("Атлантика · палуба в штиль", "bg_deck_calm", single("hero_09_neutral", "Мастер Хендрик"), NEU,
            [["Хендрик", "Обшивка сырая, капитан. Дерево ещё помнит лес и не хочет помнить море."], ["Миссон", "Тогда научим его. Как и людей."]]),
        C("Карибы · плантация «Королевская пальма»", "bg_plantation", crowd("npc_slaves", "Невольники в цепях"), ANG,
            [["Летописец", "Дым сахарни, кнут надзирающего и человек, который не опустил глаз."], ["Кваме", "Ты пират или купец, белый? От этого зависит, что я сделаю с цепью."]],
            [["Поверить каждому слову", "Базовая черта: наивность."], ["Простить и отпустить всех", "Откроет Милосердие → Милосердный."], ["Не прощать никого", "Откроет Милосердие → Непримиримый."]]),
        N("Карибы · дом плантатора", "bg_plantation", single("npc_governor", "Плантатор"), FEA,
            [["Плантатор", "Вы увезли мою собственность, капитан. Корона узнает ваше имя до заката."], ["Миссон", "Пусть узнаёт. Я не везу собственность — я везу людей."]]),
        N("Карибы · ночной берег", "bg_night_beach", crowd("npc_slaves", "Беглецы у костра"), NEU,
            [["Летописец", "Двадцать человек у огня учатся заново называть себя по имени."], ["Кваме", "Имя — первое, что отнимают. И последнее, что возвращают."]]),
        C("Мыс Доброй Надежды · рейд", "bg_cape_hope", single("hero_03_neutral", "Адмирал Вейн"), NEU,
            [["Вейн", "Сдавайтесь, Миссон. Я обещаю честный суд, а не милость."], ["Миссон", "Как говорить с человеком, у которого палец на спуске?"]],
            [["Сказать правду в лоб", "Базовая черта: прямолинейность."], ["Говорить намёками", "Откроет Дипломатия → Дипломатичный."], ["Уйти в туман обманом", "Риск: пустой берег."], "end_misson_3_empty_shore"]),
        N("Мыс · штормовая ночь", "bg_ocean_storm", crowd("npc_pirate_crew", "Команда в шторм"), FEA,
            [["Летописец", "Волна перекатывается через палубу, реи стонут, фок-мачта складывается пополам."], ["Миссон", "Держать курс! Республика не начинается с трусов."]], "cg_shipwreck"),
        N("Мыс · лазарет", "bg_prison", single("npc_surgeon", "Судовой врач Пик"), NEU,
            [["Пик", "Шестеро со сломанными рёбрами. Море берёт плату вперёд, капитан."], ["Миссон", "Значит, мы уже заплатили за землю, которой ещё не видели."]]),
        G("Мадагаскар · кромка джунглей", "bg_madagascar_jungle", crowd("npc_madagascar_tribe", "Воины антаймуру"), FEA,
            [["Летописец", "Копья выходят из зелени раньше людей. Судьбу капитана держит чужой характер."], ["Рани", "Духи говорят: ты пришёл либо спасти, либо сжечь. Я ещё не решила."]],
            { hero: "hero_08", toggle: "t1", value: "Миролюбивая" }, "end_misson_1_burned_utopia"),
        C("Бухта Либерталии · первый склад", "bg_libertalia_bay", crowd("npc_settlers", "Первые поселенцы"), NEU,
            [["Летописец", "Берег открыт. Призовые монеты выложены на бочку — все видят каждую."], ["Миссон", "Казна республики — это доверие. Как я им распоржусь?"]],
            [["Раздать всё сразу", "Базовая черта: расточительность."], ["Считать каждую монету", "Откроет Казна → Расчетливый."], ["Прятать в тайник", "Откроет Казна → Скрытный."]],
            null, { hero: "hero_08", toggleIndex: 0, value: "Миролюбивая" }),
        N("Либерталия · верфь", "bg_shipyard_fort", single("hero_09_neutral", "Мастер Хендрик"), NEU,
            [["Хендрик", "На эти монеты я куплю смоляные котлы. Или гвозди. Или и то, и другое."], ["Миссон", "Купи то, что вернёт людей живыми."]]),
        N("Либерталия · площадь", "bg_libertalia_square", crowd("npc_captains_council", "Совет капитанов"), NEU,
            [["Летописец", "Круглый стол из корабельной доски. Голоса равных звучат непривычно громко."], ["Караччиоли", "Равенство — это когда никто не повышает голос первым."]]),
        C("Либерталия · первый суд", "bg_libertalia_square", crowd("npc_captains_council", "Совет капитанов"), NEU,
            [["Караччиоли", "Закон без милости — цепь. Милость без закона — хаос."], ["Миссон", "Каким будет мой закон?"]],
            [["Мягкий закон", "Базовая черта: мягкость."], ["Справедливый закон", "Откроет Закон → Справедливый."], ["Беспощадный закон", "Откроет Закон → Беспощадный."]],
            null, { hero: "hero_08", toggleIndex: 0, value: "Миролюбивая" }),
        N("Либерталия · тюрьма", "bg_prison", single("npc_judge", "Судья-вешатель"), FEA,
            [["Судья", "Ваш закон мягок, капитан. Мягкие законы пишут кровью соседей."], ["Миссон", "А жёсткие — кровью своих. Я выбрал меньшую кровь."]]),
        N("Либерталия · площадь вечером", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Приговор вывешен на доске. Люди читают его вслух, по слогам."], ["Кваме", "Первый закон, который я могу прочесть, не сняв шляпы."]]),
        C("Либерталия · рейд под флотом компании", "bg_libertalia_bay", crowd("npc_navy_soldiers", "Флот компании"), ANG,
            [["Летописец", "Восемь вымпелов на горизонте. Бухта ещё не знает цепи."], ["Миссон", "Принимать бой или уходить в туман?"]],
            [["Осторожная оборона", "Базовая черта: осторожность."], ["Агрессивный абордаж", "Откроет Флот → Агрессивный."], ["Уйти неуловимо", "Риск: республика на год."], "end_misson_4_republic_year"],
            null, { hero: "hero_08", toggleIndex: 0, value: "Миролюбивая" }),
        N("Либерталия · ночь боя", "bg_ocean_storm", crowd("npc_pirate_crew", "Абордажная партия"), FEA,
            [["Летописец", "Крючья летят сквозь дым, сабли скрещиваются над бортом."], ["Миссон", "Не за флаг! За тех, кто на берегу!"]], "cg_boarding"),
        N("Либерталия · утро после боя", "bg_deck_calm", single("hero_07_triumph", "Элеонора Вейн"), TRI,
            [["Элеонора", "Отец отступил. Он не понял, почему матросы не побежали к нему."], ["Миссон", "Потому что здесь им не за что бежать."]]),
        C("Либерталия · канун флага", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Миссон", "Чем для меня является сама Либерталия?"], ["Летописец", "Ответ определит, доживёт ли республика до рассвета."]],
            [["Остаться идеалистом", "Базовая черта: идеализм."], ["Стать прагматиком", "Откроет Судьба → Прагматик."], ["Уйти на закат", "Риск: закатный капитан."], "end_misson_6_sunset_sail"],
            null, { hero: "hero_08", toggleIndex: 0, value: "Миролюбивая" }),
        N("Либерталия · ночной берег", "bg_night_beach", crowd("npc_settlers", "Поселенцы у костра"), NEU,
            [["Летописец", "Искры уходят вверх, к звёздам. Кто-то впервые поёт на своей земле."], ["Миссон", "Вот это и есть республика. Не флаг, а песня без разрешения."]]),
        N("Либерталия · каюта основателя", "bg_captain_cabin", single("hero_06_neutral", "Артур Пендлтон"), FEA,
            [["Летописец", "На столе лежит донос. Перо занесено, чернила ещё влажные."], ["Пендлтон", "Я могу продать вас, капитан. Или спасти. Что я такое?"]]),
        G("Либерталия · засада Пендлтона", "bg_captain_cabin", single("hero_06_neutral", "Артур Пендлтон"), FEA,
            [["Летописец", "Судьбу устава держит седьмой тумблер шпиона."], ["Пендлтон", "Одно слово в письме — и завтра здесь будет красный флаг."]],
            { hero: "hero_06", toggle: "t7", value: "Благодетель" }, "end_misson_2_red_flag"),
        T("Либерталия · подписание устава", "bg_libertalia_square", crowd("npc_captains_council", "Совет капитанов"), TRI,
            [["Летописец", "Донос сожжён в лампе. Перо ложится в круг рук — каждый подписывает сам."], ["Миссон", "Устав подписан не основателем, а народом."]], "end_misson_5_constitution", "cg_constitution")
    ];

    scripts.hero_02 = [
        C("Неаполь · келья доминиканцев", "bg_prison", crowd("npc_inquisitors", "Инквизиция"), FEA,
            [["Инквизитор", "Вы проповедуете свободу как дар Божий. Это ересь, брат Анджело."], ["Караччиоли", "Deus est libertas. Как мне ответить?"]],
            [["Молчать и не брать оружия", "Базовая черта: пацифизм."], ["Ответить воинственно", "Откроет Вера → Воинственный."], ["Проповедовать фанатично", "Откроет Вера → Фанатичный."]]),
        N("Неаполь · двор монастыря", "bg_prison", crowd("npc_inquisitors", "Монахи у костра"), FEA,
            [["Летописец", "Свитки несут к огню. Пергамент горит быстро, слова — медленно."], ["Караччиоли", "Вы жжёте бумагу. Мысль вы не достанете."]]),
        N("Сен-Мало · набережная", "bg_saint_malo", crowd("npc_crowd_port", "Портовая толпа"), NEU,
            [["Летописец", "Изгнанник без гроша стоит у чужого корабля с латынью вместо груза."], ["Караччиоли", "У меня нет золота, капитан. Но идея весит больше якоря."]]),
        C("Сен-Мало · таверна «Слепой пью»", "bg_tavern", single("hero_04_neutral", "Себастьян Кросс"), NEU,
            [["Кросс", "Отче, я предал троих. Отпустите меня — за долю."], ["Караччиоли", "Каким будет мой суд?"]],
            [["Простить всех", "Базовая черта: всепрощение."], ["Судить справедливо", "Откроет Суд → Справедливый."], ["Не прощать никого", "Откроет Суд → Беспощадный."]]),
        N("Сен-Мало · исповедальня из бочек", "bg_ship_hold", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Летописец", "Вместо решётки — переборка, вместо свечи — фонарь в смоле."], ["Кросс", "Странно, отче. Здесь грехи считаются честнее."]]),
        N("Атлантика · палуба", "bg_deck_calm", single("hero_09_neutral", "Мастер Хендрик"), NEU,
            [["Хендрик", "Я строю доски, отче. Вы строите слова. И то и другое держит человека."], ["Караччиоли", "Только слова ещё и переживают доски."]]),
        C("Мальта · трюм под мессой", "bg_ship_hold", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Летописец", "Аббат решает, кому принадлежит его знание."], ["Караччиоли", "Писать устав или прятать его в себе?"]],
            [["Замкнуть знание в себе", "Базовая черта: замкнутость."], ["Просвещать команду", "Откроет Знания → Просветитель."], ["Уйти в подполье", "Риск: ересь в трюме."], "end_caraccioli_3_heresy_hold"]),
        N("Мальта · ночная пристань", "bg_night_beach", single("npc_tavern_keeper", "Трактирщик Гастон"), NEU,
            [["Гастон", "У меня в подвале молятся трое. Я не спрашиваю кому — платят одинаково."], ["Караччиоли", "Значит, у вас уже церковь. Только без стен."]]),
        N("Порт-Ройял · улица у трибунала", "bg_port_royal", crowd("npc_crowd_port", "Толпа у эшафота"), FEA,
            [["Летописец", "На площади ставят помост. Плотник проверяет ступени, как проверяют мачту."], ["Караччиоли", "Они строят кафедру. Просто последнюю."]]),
        G("Порт-Ройял · трибунал", "bg_port_royal", single("hero_03_neutral", "Адмирал Вейн"), FEA,
            [["Летописец", "Ордер на арест еретика лежит поверх Евангелия."], ["Вейн", "Закон есть закон, аббат. Хотя закон можно прочитать иначе."]],
            { hero: "hero_03", toggle: "t1", value: "Терпеливый" }, "end_caraccioli_1_inquisition"),
        C("Мадагаскар · тропа к пещере", "bg_madagascar_jungle", crowd("npc_madagascar_tribe", "Воины антаймуру"), NEU,
            [["Летописец", "Вейн терпелив — аббат жив и идёт под чужими копьями."], ["Караччиоли", "Опасность — тоже проповедь. Как мне идти?"]],
            [["Идти беспечно", "Базовая черта: беспечность."], ["Идти осторожно", "Откроет Опасность → Осторожный."], ["Идти жертвенно", "Откроет Опасность → Жертвенный."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Мадагаскар · священная пещера", "bg_sacred_cave", single("hero_08_neutral", "Рани Махафалы"), NEU,
            [["Рани", "Твой Бог говорит на латыни. Мои духи — на охре. Оба слышат дым."], ["Караччиоли", "Значит, дым — общий язык."]]),
        N("Либерталия · площадь", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Аббат ставит на стол две книги: устав и Псалтырь. Толпа выбирает глазами."], ["Кваме", "Читай ту, где написано про цепи."]]),
        C("Либерталия · спор с инквизиторами", "bg_libertalia_square", crowd("npc_inquisitors", "Инквизиторы"), ANG,
            [["Караччиоли", "Как мне говорить с врагами?"], ["Летописец", "Непримиримость, мир или проповедь — три двери."]],
            [["Не примиряться", "Базовая черта: непримиримость."], ["Миротворить", "Откроет Враги → Миротворец."], ["Проповедовать им", "Откроет Враги → Проповедник."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Либерталия · лазарет", "bg_prison", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Инквизитор со сломанной ключицей просит воды. Я подал. Вы?"] , ["Караччиоли", "Я тоже подам. Иначе чем я лучше костра?"]]),
        N("Либерталия · ночь у костра", "bg_night_beach", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Враг сидит по другую сторону огня и греет те же руки."], ["Караччиоли", "Костёр не спрашивает сана. Он спрашивает дров."]]),
        C("Либерталия · алтарь из корабельной доски", "bg_sacred_cave", single("hero_08_neutral", "Рани Махафалы"), NEU,
            [["Рани", "Твой Бог и мои духи могут сидеть у одного огня, аббат."], ["Караччиоли", "Покорность ордену или мятеж?"]],
            [["Остаться покорным", "Базовая черта: покорность."], ["Поднять мятеж", "Откроет Орден → Мятежный."], ["Стать еретиком", "Риск: Евангелие волн."], "end_caraccioli_4_gospel_waves"],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Либерталия · скрипторий", "bg_captain_cabin", crowd("npc_settlers", "Ученики"), NEU,
            [["Летописец", "Дети пишут углём на доске. Первая строка — про море, не про небо."], ["Караччиоли", "Значит, книга уже пишется без меня."]]),
        N("Либерталия · берег перед рассветом", "bg_night_beach", single("hero_05_neutral", "Кваме"), NEU,
            [["Кваме", "Ты пишешь устав для тех, кто не умеет читать, отче."], ["Караччиоли", "Я пишу его для тех, кто научится."]]),
        C("Либерталия · наследие", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Караччиоли", "Что останется после меня: кости, книги или слова?"], ["Летописец", "Наследие — последний выбор аббата."]],
            [["Остаться аскетом", "Базовая черта: аскеза."], ["Стать хранителем", "Откроет Наследие → Хранитель."], ["Произнести проповедь", "Риск: последняя проповедь."], "end_caraccioli_6_last_sermon"],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Мадагаскар · роща перед обрядом", "bg_madagascar_jungle", crowd("npc_madagascar_tribe", "Старейшины"), NEU,
            [["Летописец", "Старейшины кладут на камень охру и соль. Аббат кладёт латинский крест."], ["Рани", "Смотри, что решит моё сердце, а не мой страх."]]),
        N("Мадагаскар · вход в пещеру", "bg_sacred_cave", single("hero_08_neutral", "Рани Махафалы"), FEA,
            [["Рани", "Ты мне не брат, аббат. Пока я не назову тебя своим."], ["Караччиоли", "Я подожду. Я умею ждать дольше костра."]]),
        G("Мадагаскар · засада неприступности", "bg_sacred_cave", single("hero_08_neutral", "Рани Махафалы"), FEA,
            [["Летописец", "Седьмой тумблер знахарки решает, будет ли аббату алтарь."], ["Рани", "Слово «сестра» я говорю не всем."]],
            { hero: "hero_08", toggle: "t7", value: "Сестра" }, "end_caraccioli_2_silent_pastor"),
        T("Мадагаскар · общий огонь", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Воины и братья"), TRI,
            [["Летописец", "Рани кладёт руку аббата поверх огня. Сутана остаётся у входа."], ["Караччиоли", "Я стал просто Анджело. И это выше любого сана."]], "end_caraccioli_5_saint_no_church", "cg_ritual")
    ];

    scripts.hero_03 = [
        C("Лондон · Адмиралтейство", "bg_london_docks", single("npc_governor", "Лорд Адмиралтейства"), NEU,
            [["Лорд", "Уничтожьте пиратскую республику, адмирал. Корона не терпит примеров."], ["Вейн", "Как мне вести эту войну?"]],
            [["Безжалостная тактика", "Базовая черта: безжалостность."], ["Расчётливая тактика", "Откроет Тактика → Расчетливый."], ["Терпеливая тактика", "Откроет Тактика → Терпеливый."]]),
        N("Лондон · доки", "bg_london_docks", crowd("npc_navy_soldiers", "Экипажи эскадры"), NEU,
            [["Летописец", "Три фрегата грузят ядра. Барабанщик отбивает шаг, который знают все виселицы."], ["Вейн", "Я иду ловить людей, а не чудовищ. Но приказ не делает разницы."]]),
        N("Лондон · дом адмирала", "bg_captain_cabin", NONE, FEA,
            [["Летописец", "Комната дочери пуста. На столе записка: «Я иду туда, где звёзды не врут»."], ["Вейн", "Элли, если я найду тебя среди них — кем я войду в дверь?"]]),
        C("Мыс · пленный бриг", "bg_cape_hope", crowd("npc_pirate_crew", "Пленные пираты"), NEU,
            [["Летописец", "Сорок человек на палубе под мушкетами. Кто-то ещё держит саблю за клинок."], ["Вейн", "Они люди или чудовища? Мой ответ станет приказом."]],
            [["Карать всех", "Базовая черта: каратель."], ["Дознаваться", "Откроет Пленные → Дознаватель."], ["Проявить великодушие", "Откроет Пленные → Великодушный."]]),
        N("Мыс · трюм пленного брига", "bg_ship_hold", crowd("npc_wounded", "Раненые пираты"), FEA,
            [["Летописец", "Внизу стонут те, кого не спросили перед залпом."], ["Вейн", "Врач, штопайте всех. Счёт я оплачу из своего жалованья."]]),
        N("Мыс · палуба флагмана", "bg_deck_calm", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Один мальчишка просит передать матери кольцо. Он не пират, он юнга."], ["Вейн", "Передам. И запишу в журнал, что юнг вешать не за что."]]),
        C("Лондон · кабинет приказов", "bg_captain_cabin", single("npc_governor", "Куратор"), NEU,
            [["Куратор", "Приказ есть приказ, адмирал. Читайте буквально."], ["Вейн", "Как мне читать приказы?"]],
            [["По уставу", "Базовая черта: уставной."], ["Беспринципно", "Откроет Методы → Беспринципный."], ["Уйти в отставку", "Риск: бумага суда."], "end_vayne_3_court_paper"]),
        N("Лондон · архив Адмиралтейства", "bg_london_docks", crowd("npc_merchants", "Клерки и купцы"), NEU,
            [["Летописец", "Между строк приказа видна чужая рука: компания торгует теми, кого велено вешать."], ["Вейн", "Значит, я не судья. Я уборщик за их столом."]]),
        N("Мыс · курс на юг", "bg_ocean_storm", crowd("npc_navy_soldiers", "Вахта эскадры"), FEA,
            [["Летописец", "Барометр падает, вода становится чёрной. Лоцман предлагает короткий путь."], ["Вейн", "Короткий путь мне предложил человек с тремя именами."]]),
        G("Мыс · засада Пендлтона", "bg_ocean_storm", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Летописец", "Курс проложен чужой рукой. Базовая интрига шпиона ведёт в рифы."], ["Пендлтон", "Доверьтесь мне, адмирал. Я знаю короткую дорогу."]],
            { hero: "hero_06", toggle: "t1", value: "Гениальный" }, "end_vayne_1_gallows_hand"),
        C("Либерталия · рейд", "bg_libertalia_bay", crowd("npc_navy_soldiers", "Эскадра"), NEU,
            [["Летописец", "Эскадра вышла чисто. Теперь адмирал выбирает, кому подчиняться."], ["Вейн", "Корона или совесть?"]],
            [["Исполнить приказ", "Базовая черта: исполнительность."], ["Не покориться", "Откроет Приказ → Непокорный."], ["Поднять мятеж", "Откроет Приказ → Мятежный."]],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Либерталия · флагманская каюта", "bg_captain_cabin", crowd("npc_navy_soldiers", "Офицеры"), NEU,
            [["Летописец", "Офицеры ждут подписи. Перо тяжелеет от того, что под ним не бумага, а люди."], ["Вейн", "Я подпишу то, что смогу прочесть вслух дочери."]]),
        N("Либерталия · берег под флагом перемирия", "bg_libertalia_bay", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "Вы пришли вешать, адмирал. Посмотрите, кого вы повесите."], ["Вейн", "Я смотрю. Впервые за двадцать лет — смотрю."]]),
        C("Либерталия · письмо дочери", "bg_captain_cabin", NONE, FEA,
            [["Летописец", "Портрет дочери смотрит со стены. Ответ ещё не написан."], ["Вейн", "Элли… холод, любовь или слом?"]],
            [["Остаться холодным", "Базовая черта: холод."], ["Любить", "Откроет Семья → Любящий."], ["Сломаться", "Откроет Семья → Сломленный."]],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Либерталия · мол", "bg_libertalia_bay", single("hero_07_neutral", "Элеонора"), NEU,
            [["Элеонора", "Ты не обнял меня первым, папа. Ты снял шляпу. Этого хватило."], ["Вейн", "Шляпу снимают перед равным. Я наконец понял, кто ты."]]),
        N("Либерталия · лазарет", "bg_prison", crowd("npc_wounded", "Раненые обеих сторон"), NEU,
            [["Летописец", "Синий мундир и смоляная куртка лежат на соседних койках и делят одну кружку."], ["Вейн", "Врач, не сортируйте их. Я больше не умею сортировать."]]),
        C("Либерталия · честь на моле", "bg_libertalia_bay", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "Сними мундир, адмирал. Или надень его навсегда."], ["Вейн", "Что такое моя честь?"]],
            [["Высокомерие", "Базовая черта: высокомерие."], ["Благородство", "Откроет Честь → Благородный."], ["Сломать шпагу", "Риск: сломанная шпага."], "end_vayne_4_broken_sword"],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Либерталия · площадь", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Адмирал идёт через площадь без конвоя. Ему подают хлеб, а не прошение."], ["Вейн", "Меня двадцать лет боялись. Сегодня меня накормили."]]),
        N("Либерталия · ночь перед выбором", "bg_night_beach", crowd("npc_navy_soldiers", "Матросы у костра"), NEU,
            [["Летописец", "Матросы поют то, что пели на другой стороне рейда. Слова те же."], ["Вейн", "Значит, флаг был единственной разницей."]]),
        C("Либерталия · истина", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Вейн", "Слепота, сомнение или прозрение?"], ["Летописец", "Истина — последний выбор адмирала."]],
            [["Остаться слепым", "Базовая черта: слепота."], ["Сомневаться", "Откроет Истина → Сомневающийся."], ["Прозреть и остаться", "Риск: отец в порту."], "end_vayne_6_father_port"],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Либерталия · штурвал брига дочери", "bg_deck_calm", single("hero_07_neutral", "Элеонора"), NEU,
            [["Летописец", "Дочь стоит у штурвала чужого флага и ведёт корабль лучше отца."], ["Вейн", "Я учил тебя звёздам. Ты научила меня курсу."]]),
        N("Либерталия · флагманский борт", "bg_libertalia_bay", single("hero_07_neutral", "Элеонора"), FEA,
            [["Элеонора", "Папа, я беглянка. Или я могу быть примирительницей."], ["Вейн", "Второе слово я не знал. Ты его принесла."]]),
        G("Либерталия · засада беглянки", "bg_libertalia_bay", single("hero_07_neutral", "Элеонора"), FEA,
            [["Летописец", "Седьмой тумблер дочери решает, снимет ли отец флаг."], ["Элеонора", "Слово «примирительница» я скажу не всегда."]],
            { hero: "hero_07", toggle: "t7", value: "Примирительница" }, "end_vayne_2_drowned_honor"),
        T("Либерталия · эскадра меняет флаг", "bg_libertalia_square", crowd("npc_navy_soldiers", "Эскадра"), TRI,
            [["Летописец", "Адмиральский флаг спущен и сложен. Эскадра стоит в бухте республики."], ["Вейн", "Корона назовёт меня изменником. Либерталия назовёт своим."]], "end_vayne_5_deserter_crown", "cg_constitution")
    ];

    scripts.hero_04 = [
        N("Порт-Ройял · таверна перед сдачей", "bg_tavern", crowd("npc_merchants", "Купцы за столом"), NEU,
            [["Летописец", "Меченая колода лежит под манжетом. Шулер ещё не знает, что продан."], ["Кросс", "Ставки растут, господа. Сегодня я играю на секрет."]]),
        N("Порт-Ройял · задняя комната", "bg_tavern", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Пендлтон", "Кубок за короля, месье Кросс. Пейте до дна."], ["Летописец", "Вероломство базового шпиона уже подписало счёт. Выбора не будет."]]),
        G("Порт-Ройял · отравленный стол", "bg_tavern", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Летописец", "Серебро кубка холодит губы. Судьбу шулера держит чужая интрига."], ["Пендлтон", "Я могу продать вас или сыграть с вами. Что я такое?"]],
            { hero: "hero_06", toggle: "t1", value: "Гениальный" }, "end_cross_1_deck_cards"),
        C("Порт-Ройял · игровой стол", "bg_tavern", crowd("npc_merchants", "Купцы компании"), NEU,
            [["Летописец", "Пендлтон-гений не продал имя. Шулер получает первый выбор."], ["Кросс", "Чем я играю: деньгами или руками?"]],
            [["Алчность", "Базовая черта: алчность."], ["Бескорыстие", "Откроет Деньги → Бескорыстный."], ["Продажность", "Откроет Деньги → Продажный."]],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Порт-Ройял · ночь у кассы", "bg_tavern", single("npc_tavern_keeper", "Трактирщик Гастон"), NEU,
            [["Гастон", "Вы выиграли три кошелька и одну вражду, месье. Вражда дороже."], ["Кросс", "Вражду нельзя сдать в банк. Потому она и дороже."]]),
        N("Порт-Ройял · доки", "bg_london_docks", crowd("npc_company_guards", "Охрана компании"), FEA,
            [["Летописец", "Сундук с шифром компании стоит на палубе под брезентом."], ["Кросс", "Внутри не золото. Внутри имена — а имена не тонут."]]),
        C("Порт-Ройял · сундук с шифром", "bg_london_docks", crowd("npc_company_guards", "Охрана компании"), FEA,
            [["Кросс", "Как мне сыграть чужими картами?"], ["Летописец", "Болтливость, коварство или скрытность."]],
            [["Болтать лишнее", "Базовая черта: болтливость."], ["Играть коварно", "Откроет Карты → Коварный."], ["Молчать скрытно", "Откроет Карты → Скрытный."]],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Порт-Ройял · склад компании", "bg_armory", crowd("npc_company_guards", "Наёмники компании"), FEA,
            [["Летописец", "Между тюками индиго лежит список лордов, продавших флаг."], ["Кросс", "Двенадцать имён. Двенадцать шей. Один мой рот."]]),
        N("Порт-Ройял · переулок за таверной", "bg_night_beach", single("hero_10_neutral", "Ворон"), FEA,
            [["Летописец", "В тени стоит человек без имени и считает шаги до двери."], ["Ворон", "Ничего личного, месье. Контракт есть контракт."]]),
        C("Порт-Ройял · шантаж", "bg_tavern", crowd("npc_merchants", "Купцы"), ANG,
            [["Кросс", "Я знаю ваш секрет. Цена молчания — двойная."], ["Летописец", "Каким будет его слово?"]],
            [["Лгать", "Базовая черта: лживость."], ["Сказать честно", "Откроет Слово → Честный."], ["Уйти шептуном", "Риск: шептун портов."], "end_cross_3_whisperer"],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Порт-Ройял · утро после сделки", "bg_tavern", single("npc_tavern_keeper", "Гастон"), NEU,
            [["Гастон", "Купцы уехали ночью. Оставили кошель и записку с одним словом: «Помним»."], ["Кросс", "Помнят лица. Значит, лицо придётся сменить."]]),
        N("Порт-Ройял · палуба уходящего брига", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Летописец", "Шулер уходит в море с колодой, в которой не хватает одной карты."], ["Кросс", "Не хватает той, что убьёт меня. Я её ещё найду."]]),
        G("Порт-Ройял · клинок Ворона", "bg_tavern", single("hero_10_neutral", "Ворон"), FEA,
            [["Летописец", "Наёмник держит контракт. Базовый клинок — убийца."], ["Ворон", "Мне платят за спину, месье. Лицо стоит дороже."]],
            { hero: "hero_10", toggle: "t5", value: "Дуэлянт" }, "end_cross_2_poison_cup"),
        C("Открытое море · пустая карта", "bg_ocean_storm", NONE, NEU,
            [["Летописец", "Ворон-дуэлянт не бьёт в спину. Шулер выходит в воду без карты."], ["Кросс", "Куда плыть: в известное или в пустоту?"]],
            [["Осторожно", "Базовая черта: осторожность."], ["Безрассудно", "Откроет Море → Безрассудный."], ["Первооткрывателем", "Откроет Море → Первооткрыватель."]],
            null, { hero: "hero_10", toggleIndex: 4, value: "Дуэлянт" }),
        N("Мыс · шторм", "bg_ocean_storm", crowd("npc_pirate_crew", "Команда в шторм"), FEA,
            [["Летописец", "Компас врёт на две румбы. Шулер впервые считает не деньги, а волны."], ["Кросс", "Ставка — жизнь. Банк — вода."]], "cg_shipwreck"),
        N("Мадагаскар · рифы", "bg_coral_reefs", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Вы всплыли с колодой в зубах, месье. Это не талант, это упрямство."], ["Кросс", "Упрямство — единственная карта, которую не пометишь."]]),
        C("Либерталия · стол обид", "bg_libertalia_bay", single("hero_06_neutral", "Пендлтон"), NEU,
            [["Кросс", "Меня предали. Помнить или забыть?"], ["Летописец", "Терпение, месть или злопамятность."]],
            [["Терпеть", "Базовая черта: терпение."], ["Мстить", "Откроет Обиды → Мстительный."], ["Злопамятствовать", "Откроет Обиды → Злопамятный."]],
            null, { hero: "hero_10", toggleIndex: 4, value: "Дуэлянт" }),
        N("Либерталия · таверна республики", "bg_tavern", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Здесь играют без меченой колоды. Шулеру это кажется странным оскорблением."], ["Кросс", "Честная игра — это когда все знают правила. Скучно."]]),
        N("Либерталия · склад", "bg_armory", crowd("npc_merchants", "Купцы республики"), NEU,
            [["Летописец", "Купец предлагает долю за молчание. Впервые молчание стоит дешевле слова."], ["Кросс", "Значит, здесь слово — товар, а не улика."]]),
        C("Либерталия · команда", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Кросс", "Одиночка, верный или предатель?"], ["Летописец", "Команда решает, продаст ли он своих."]],
            [["Одиночка", "Базовая черта: одиночка."], ["Верный", "Откроет Команда → Верный."], ["Предатель", "Откроет Команда → Предатель."]],
            null, { hero: "hero_10", toggleIndex: 4, value: "Дуэлянт" }),
        N("Либерталия · ночная вахта", "bg_deck_calm", single("hero_09_neutral", "Хендрик"), NEU,
            [["Хендрик", "Ты стоишь вахту за двоих, шулер. Впервые не за себя."], ["Кросс", "Впервые мне есть что терять, кроме кошелька."]]),
        N("Либерталия · ратуша", "bg_libertalia_square", crowd("npc_captains_council", "Совет"), NEU,
            [["Летописец", "Совет просит нотариуса. Шулер умеет писать быстро и неразборчиво."], ["Кросс", "Неразборчиво — это тоже почерк. Главное — подпись."]]),
        C("Либерталия · финал партии", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Кросс", "Чем кончается моя партия?"], ["Летописец", "Искатель, отшельник или хранитель."]],
            [["Искатель", "Базовая черта: искатель."], ["Отшельник", "Откроет Финал → Отшельник."], ["Уйти в шторм", "Риск: потерянная колода."], "end_cross_4_lost_deck"],
            null, { hero: "hero_10", toggleIndex: 4, value: "Дуэлянт" }),
        N("Либерталия · контора нотариуса", "bg_captain_cabin", crowd("npc_settlers", "Просители"), NEU,
            [["Летописец", "Очередь из тех, кто прежде не имел права на подпись."], ["Кросс", "Я заверяю то, что прежде заверяли кнутом."]]),
        N("Либерталия · каюта основателя", "bg_captain_cabin", single("hero_01_neutral", "Миссон"), FEA,
            [["Миссон", "Я могу раздать всё сразу. Или посчитать каждую монету."], ["Летописец", "Четвёртый тумблер капитана решает, оплатят ли патент нотариуса."]]),
        G("Либерталия · засада казны", "bg_captain_cabin", single("hero_01_neutral", "Миссон"), FEA,
            [["Летописец", "Расточительная казна не оставит монеты на печать."], ["Миссон", "Считать или раздать — вот что решит твою судьбу."]],
            { hero: "hero_01", toggle: "t4", value: "Расчетливый" }, "end_cross_3_whisperer"),
        T("Либерталия · хранитель карты", "bg_libertalia_bay", crowd("npc_captains_council", "Совет"), TRI,
            [["Летописец", "Патент оплачен. Шифр и карта сложены вместе и спрятаны в надёжном сердце."], ["Кросс", "Карта — не путь. Карта — обещание. Я его держу."]], "end_cross_6_secret_map", "cg_secret_map")
    ];

    scripts.hero_05 = [
        N("Карибы · барак плантации", "bg_plantation", crowd("npc_slaves", "Невольники"), FEA,
            [["Летописец", "Ночь перед побегом. Цепь на щиколотке стёрта до крови, но ещё держит."], ["Кваме", "Завтра либо берег, либо дерево. Третьего нам не оставили."]]),
        N("Карибы · двор у сахарни", "bg_plantation", crowd("npc_navy_soldiers", "Гвардейцы Вейна"), FEA,
            [["Летописец", "Строй сомкнулся раньше, чем цепь упала. Безжалостная тактика адмирала не даёт выбора."], ["Вейн", "Беглый раб — собственность короны. Вернуть."]]),
        G("Карибы · облава", "bg_plantation", crowd("npc_navy_soldiers", "Гвардейцы Вейна"), FEA,
            [["Летописец", "Судьбу беглеца держит первый тумблер адмирала."], ["Вейн", "Я могу вернуть вас. Или могу подождать и подумать."]],
            { hero: "hero_03", toggle: "t1", value: "Терпеливый" }, "end_kwame_1_hanging_tree"),
        C("Карибы · барак после отложенной облавы", "bg_plantation", crowd("npc_slaves", "Невольники"), ANG,
            [["Летописец", "Вейн терпелив — облава отложена до утра. Появляется первый выбор."], ["Кваме", "Кому мне верить в эту ночь?"]],
            [["Не доверять никому", "Базовая черта: недоверчивость."], ["Довериться", "Откроет Люди → Доверчивый."], ["Быть проницательным", "Откроет Люди → Проницательный."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Карибы · тропа к берегу", "bg_night_beach", crowd("npc_slaves", "Беглецы"), FEA,
            [["Летописец", "Двадцать человек идут по кромке воды, чтобы собаки потеряли след."], ["Кваме", "Считайте шаги, не голоса. Голос выдаёт быстрее."]]),
        N("Карибы · шлюпка у рифа", "bg_coral_reefs", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "На моём борту нет рабов. Есть команда. Решай, брат."], ["Кваме", "Я решу. Но запомню, кто первым назвал меня братом."]]),
        C("Карибы · бой у сахарни", "bg_night_beach", crowd("npc_slaves", "Восставшие"), ANG,
            [["Кваме", "Как мне вести бой?"], ["Летописец", "Ярость, свирепость или такт."]],
            [["Яростно", "Базовая черта: ярость."], ["Свирепо", "Откроет Бой → Свирепый."], ["Тактично", "Откроет Бой → Тактичный."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Карибы · горящая сахарня", "bg_plantation", crowd("npc_crowd_riot", "Бунтующие матросы"), ANG,
            [["Летописец", "Огонь идёт по тростнику быстрее людей. Дым закрывает луну."], ["Кваме", "Пусть горит то, что считало нас имуществом."]], "cg_warehouse_fire"),
        N("Карибы · утро на берегу", "bg_night_beach", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Я шью тех, кого ещё вчера считали вещью. Впервые — по имени."], ["Кваме", "Запишите имена, врач. Это первый документ свободы."]]),
        C("Карибы · надсмотрщик в руках", "bg_plantation", single("npc_governor", "Плантатор"), ANG,
            [["Кваме", "Надсмотрщик в моих руках. Что с ним?"], ["Летописец", "Месть, великодушие или милосердие."]],
            [["Мстить", "Базовая черта: мстительность."], ["Великодушие", "Откроет Враги → Великодушный."], ["Уйти в джунгли", "Риск: король маронов."], "end_kwame_3_maroon_king"],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Карибы · трюм невольничьего судна", "bg_ship_hold", crowd("npc_slaves", "Невольники в трюме"), FEA,
            [["Летописец", "Под решёткой люка — цепи и глаза, в которых ещё не погас огонь."], ["Кваме", "Я знаю этот воздух. Я дышал им десять лет."]]),
        N("Индийский океан · палуба", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Летописец", "Впервые невольник стоит на палубе, а не под ней."], ["Кваме", "Палуба и трюм — одна доска. Разница только в замке."]]),
        G("Мадагаскар · берег отказа", "bg_libertalia_bay", single("hero_08_neutral", "Рани"), FEA,
            [["Летописец", "Базовая неприступность знахарки не даёт беглецам берега."], ["Рани", "Чужие не ступят на мой песок. Пока я не назову их своими."]],
            { hero: "hero_08", toggle: "t7", value: "Сестра" }, "end_kwame_2_chained_again"),
        C("Мадагаскар · джунгли", "bg_madagascar_jungle", crowd("npc_madagascar_tribe", "Воины"), NEU,
            [["Летописец", "Рани-сестра открыла берег. Беглецы выбирают, как нести свободу."], ["Кваме", "Прятаться или стоять на виду?"]],
            [["Осторожно", "Базовая черта: осторожность."], ["Неукротимо", "Откроет Свобода → Неукротимый."], ["Неуловимо", "Откроет Свобода → Неуловимый."]],
            null, { hero: "hero_08", toggleIndex: 6, value: "Сестра" }),
        N("Мадагаскар · тропа к пещере", "bg_madagascar_jungle", single("hero_08_neutral", "Рани"), NEU,
            [["Рани", "Ты принёс мне людей, которые умеют терпеть. Это редкий дар."], ["Кваме", "Терпение — не дар. Это то, что остаётся, когда отняли всё."]]),
        N("Либерталия · площадь", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Беглецы ставят хижины рядом с пиратскими. Впервые без забора."], ["Кваме", "Забор — это тоже цепь. Только длиннее."]]),
        C("Либерталия · совет о бунте", "bg_libertalia_square", crowd("npc_captains_council", "Совет"), ANG,
            [["Кваме", "Как вспыхивает моё пламя?"], ["Летописец", "Стихия, план или беспощадность."]],
            [["Стихийно", "Базовая черта: стихийность."], ["Организованно", "Откроет Бунт → Организованный."], ["Беспощадно", "Откроет Бунт → Беспощадный."]],
            null, { hero: "hero_08", toggleIndex: 6, value: "Сестра" }),
        N("Либерталия · лазарет", "bg_prison", crowd("npc_wounded", "Раненые"), NEU,
            [["Летописец", "Плантаторский надзиратель и беглый раб лежат рядом и молчат одинаково."], ["Кваме", "Молчание — единственное, что у них теперь общее."]]),
        N("Либерталия · верфь", "bg_shipyard_fort", single("hero_09_neutral", "Хендрик"), NEU,
            [["Хендрик", "Мне нужны руки, а не имена. Твои люди умеют держать молот?"], ["Кваме", "Они умеют держать цепь. Молот легче."]]),
        C("Либерталия · круг власти", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Совет"), NEU,
            [["Кваме", "Бунтарь, вождь или мудрый?"], ["Летописец", "Власть решает, ведёт ли он толпу."]],
            [["Бунтарь", "Базовая черта: бунтарь."], ["Вождь", "Откроет Власть → Вождь."], ["Поднять бунт в шторм", "Риск: бунт на невольничьем."], "end_kwame_4_revolt_ship"],
            null, { hero: "hero_08", toggleIndex: 6, value: "Сестра" }),
        N("Либерталия · ночь совета", "bg_night_beach", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Круг говорит по очереди. Впервые никто не перебивает бывшего раба."], ["Кваме", "Вот это и есть свобода: тебя дослушивают."]]),
        N("Либерталия · берег перед союзом", "bg_libertalia_bay", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "Я жму руку первым, брат. Дальше решает твоя память."], ["Кваме", "Моя память длинная. Но она умеет учиться."]]),
        C("Либерталия · союз", "bg_libertalia_bay", single("hero_01_neutral", "Миссон"), TRI,
            [["Кваме", "Жму ли я руку пирату?"], ["Летописец", "Непримиримость, дипломатия или братство."]],
            [["Не примиряться", "Базовая черта: непримиримость."], ["Дипломат", "Откроет Союз → Дипломат."], ["Братский круг", "Риск: круг братьев."], "end_kwame_6_brother_circle"],
            null, { hero: "hero_08", toggleIndex: 6, value: "Сестра" }),
        N("Либерталия · верфь перед спуском", "bg_shipyard_fort", single("hero_09_neutral", "Хендрик"), NEU,
            [["Хендрик", "Я плотник. Или я спаситель. Это решается не словами, а цепью."], ["Летописец", "Седьмой тумблер корабела держит судьбу беглецов."]]),
        N("Либерталия · цепь гавани", "bg_libertalia_bay", crowd("npc_settlers", "Поселенцы"), FEA,
            [["Летописец", "Звенья уходят в воду. Корабль компании на рейде ждёт прохода."], ["Кваме", "Цепь решает, кто ступит на берег. Пусть решит правильно."]], "cg_harbor_chain"),
        G("Либерталия · засада цепи", "bg_libertalia_bay", single("hero_09_neutral", "Хендрик"), FEA,
            [["Летописец", "Спаситель опускает цепь. Плотник — нет."], ["Хендрик", "Я могу построить. Или могу спасти."]],
            { hero: "hero_09", toggle: "t7", value: "Спаситель" }, "end_kwame_3_maroon_king"),
        T("Либерталия · свободный берег", "bg_libertalia_bay", crowd("npc_settlers", "Свободные"), TRI,
            [["Летописец", "Цепь ушла под воду. Кваме первым голосует не как пират, а как гражданин."], ["Кваме", "Берег свободен, когда на него ступает свободный."]], "end_kwame_5_free_shore", "cg_fleet_truce")
    ];

    scripts.hero_06 = [
        C("Лондон · контора Адмиралтейства", "bg_london_docks", single("npc_governor", "Куратор"), NEU,
            [["Куратор", "Проникните к Миссону, мистер Пендлтон. Три имени, три биографии."], ["Пендлтон", "Какую интригу мне плести?"]],
            [["Вероломную", "Базовая черта: вероломство."], ["Изворотливую", "Откроет Интриги → Изворотливый."], ["Гениальную", "Откроет Интриги → Гениальный."]]),
        N("Лондон · сейф куратора", "bg_captain_cabin", NONE, NEU,
            [["Летописец", "Настоящее имя остаётся в конверте. Шпион уносит три чужих."], ["Пендлтон", "Своё я оставлю здесь. Оно всё равно не пригодится."]]),
        N("Сен-Мало · таверна", "bg_tavern", crowd("npc_merchants", "Купцы и связные"), NEU,
            [["Летописец", "Первый отчёт написан лимонным соком. Второй — кровью чужой репутации."], ["Пендлтон", "Чернила дешевле крови. Потому я пишу чернилами."]]),
        C("Либерталия · тени у склада", "bg_tavern", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Пендлтон", "Свидетели мешают. Как мне их убирать?"], ["Летописец", "Жестокость, хладнокровие или безжалостность."]],
            [["Жестоко", "Базовая черта: жестокость."], ["Хладнокровно", "Откроет Методы → Хладнокровный."], ["Безжалостно", "Откроет Методы → Безжалостный."]],
            null, null),
        N("Либерталия · переулок", "bg_night_beach", single("hero_10_neutral", "Ворон"), FEA,
            [["Ворон", "Ты убираешь свидетелей словами. Я — железом. Кто из нас грязнее?"], ["Пендлтон", "Тот, кто платит. Мы оба — инструменты."]]),
        N("Либерталия · склад компании", "bg_armory", crowd("npc_company_guards", "Наёмники"), NEU,
            [["Летописец", "Список имён компании совпадает со списком его донесений."], ["Пендлтон", "Я торгую одним и тем же дважды. Это и называется профессия."]]),
        C("Либерталия · золото на столе", "bg_captain_cabin", crowd("npc_merchants", "Купцы"), NEU,
            [["Пендлтон", "Золото жжёт карман. На что его?"], ["Летописец", "Жадность, расчёт или щедрость."]],
            [["Жадно", "Базовая черта: жадность."], ["Расчётливо", "Откроет Выгода → Расчетливый."], ["Сдать всех и уйти", "Риск: тройной агент."], "end_pendleton_3_double_agent"]),
        N("Либерталия · лавка ростовщика", "bg_tavern", single("npc_tavern_keeper", "Гастон"), NEU,
            [["Гастон", "Вы платите за молчание больше, чем за вино. Это плохая диета."], ["Пендлтон", "Молчание — единственное блюдо, которое не портится."]]),
        N("Амстердам · верфь Хендрика", "bg_shipyard_fort", single("hero_09_neutral", "Хендрик"), FEA,
            [["Летописец", "Корабел роняет фонарь в смоляные котлы. Разум, помнящий пожар, дрожит."], ["Хендрик", "Я помню лес… но руки помнят огонь сильнее."]]),
        G("Амстердам · огонь выдаёт шпиона", "bg_shipyard_fort", single("hero_09_neutral", "Хендрик"), FEA,
            [["Летописец", "Сломленный разум поднимает зарево над верфью. Первый тумблер корабела решает."], ["Хендрик", "Я не хотел. Я строил, а не жёг."]],
            { hero: "hero_09", toggle: "t1", value: "Ясный" }, "end_pendleton_1_dagger_back"),
        C("Либерталия · сердце шпиона", "bg_captain_cabin", single("hero_07_neutral", "Элеонора"), NEU,
            [["Летописец", "Хендрик ясен — огонь не выдал. Шпион выбирает, чем быть сердцу."], ["Пендлтон", "Цинизм, любовь или преданность?"]],
            [["Цинично", "Базовая черта: цинизм."], ["Влюблённо", "Откроет Сердце → Влюбленный."], ["Преданно", "Откроет Сердце → Преданный."]],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Либерталия · окно штурмана", "bg_captain_cabin", single("hero_07_neutral", "Элеонора"), NEU,
            [["Элеонора", "Ты пишешь письма каждый вечер и не отправляешь. Я вижу свет."], ["Пендлтон", "Свет — это тоже донесение. Только честное."]]),
        N("Либерталия · ночная пристань", "bg_night_beach", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Впервые никто не спрашивает его имя. Впервые это не облегчение, а боль."], ["Пендлтон", "Я хотел быть никем. Оказалось, это одиночество."]]),
        C("Либерталия · совесть", "bg_prison", NONE, FEA,
            [["Пендлтон", "Ночью я слышу голоса сданных. Что мне с совестью?"], ["Летописец", "Беспринципность, колебание или раскаяние."]],
            [["Беспринципно", "Базовая черта: беспринципность."], ["Колебаться", "Откроет Совесть → Колеблющийся."], ["Раскаяться", "Откроет Совесть → Раскаявшийся."]],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Либерталия · тюрьма", "bg_prison", single("npc_judge", "Судья"), FEA,
            [["Судья", "Здесь сидят четверо по вашим донесениям. Хотите прочесть список?"], ["Пендлтон", "Я его помню. Это и есть наказание."]]),
        N("Либерталия · лазарет", "bg_prison", crowd("npc_wounded", "Раненые"), NEU,
            [["Летописец", "Один из сданных ещё жив и просит воды. Шпион подаёт сам."], ["Пендлтон", "Первое, что я сделал руками, а не пером."]]),
        C("Либерталия · маска", "bg_tavern", crowd("npc_merchants", "Гости"), NEU,
            [["Пендлтон", "Как мне входить в комнату?"], ["Летописец", "Высокомерие, хитрость или незаметность."]],
            [["Высокомерно", "Базовая черта: высокомерие."], ["Хитро", "Откроет Маска → Хитрый."], ["Писать письма", "Риск: письмо без адреса."], "end_pendleton_4_love_letter"],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Либерталия · бал у купцов", "bg_tavern", crowd("npc_merchants", "Купцы"), NEU,
            [["Летописец", "Шпион входит как мебель. Мебель слышит больше хозяев."], ["Пендлтон", "Меня не помнят. Это моя лучшая рекомендация."]]),
        N("Либерталия · библиотека", "bg_captain_cabin", single("hero_02_neutral", "Караччиоли"), NEU,
            [["Караччиоли", "Ты приносишь книги, но не читаешь. Зачем?"], ["Пендлтон", "Я прячу в них то, что нельзя отправить."]]),
        C("Либерталия · конец роли", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Пендлтон", "Шпион, перебежчик или благодетель?"], ["Летописец", "Конец — последний выбор человека с тремя именами."]],
            [["Шпион", "Базовая черта: шпион."], ["Перебежчик", "Откроет Конец → Перебежчик."], ["Благодетель", "Риск: благодетель."], "end_pendleton_6_benefactor"],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Либерталия · контора Кросса", "bg_captain_cabin", single("hero_04_neutral", "Кросс"), NEU,
            [["Кросс", "Я искатель. Или я хранитель. От этого зависит, где твои бумаги."], ["Летописец", "Седьмой тумблер шулера держит убежище шпиона."]]),
        N("Либерталия · ночь перед отправкой", "bg_night_beach", crowd("npc_settlers", "Поселенцы"), FEA,
            [["Летописец", "Пакет с документами лежит на бочке. Прилив через час."], ["Пендлтон", "Одно движение руки — и я снова никто."]]),
        G("Либерталия · засада хранителя", "bg_captain_cabin", single("hero_04_neutral", "Кросс"), FEA,
            [["Летописец", "Искатель продаст убежище. Хранитель спрячет."], ["Кросс", "Карта — это обещание. Я решаю, кому его дать."]],
            { hero: "hero_04", toggle: "t7", value: "Хранитель" }, "end_pendleton_2_unmarked_grave"),
        T("Лондон · помилование", "bg_london_docks", single("npc_governor", "Куратор"), TRI,
            [["Летописец", "Заговор компании сдан, бумаги спрятаны. Помилование приходит без просьбы."], ["Пендлтон", "Впервые мне не нужно играть. И это тяжелее любой роли."]], "end_pendleton_5_crown_pardon", "cg_prison_break")
    ];

    scripts.hero_07 = [
        N("Лондон · комната дочери", "bg_captain_cabin", NONE, ANG,
            [["Летописец", "Узелок собран, секстант завёрнут в платок. Дверь ещё не заперта."], ["Элеонора", "Папа учил меня звёздам. Он не учил, как идти против него."]]),
        N("Лондон · лестница дома", "bg_captain_cabin", single("hero_03_neutral", "Адмирал Вейн"), FEA,
            [["Летописец", "Отец стоит на нижней ступени. Безжалостная тактика адмирала не даёт выбора."], ["Вейн", "Дочь адмирала не бегает в бриджах. Вернуться в дом."]]),
        G("Лондон · запертая дверь", "bg_captain_cabin", single("hero_03_neutral", "Вейн"), FEA,
            [["Летописец", "Судьбу беглянки держит первый тумблер отца."], ["Вейн", "Я могу запереть. Или могу подождать и подумать."]],
            { hero: "hero_03", toggle: "t1", value: "Терпеливый" }, "end_eleanor_1_captured_return"),
        C("Лондон · окно на крышу", "bg_captain_cabin", NONE, NEU,
            [["Летописец", "Вейн терпелив — дверь не заперта. Появляется первый выбор."], ["Элеонора", "Как мне появиться в порту?"]],
            [["Безрассудно", "Базовая черта: безрассудство."], ["Осторожно", "Откроет Поведение → Осторожная."], ["Скрытно", "Откроет Поведение → Скрытная."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Лондон · доки", "bg_london_docks", crowd("npc_crowd_port", "Портовая толпа"), FEA,
            [["Летописец", "Она подписывает судовую роль как «Эдвард Норт». Чернила дрожат."], ["Элеонора", "Прощай, имя Вейн. Теперь я — штурман."]]),
        N("Лондон · борт уходящего брига", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Летописец", "Капитан не спросил имени — ему нужны руки, а не биографии."], ["Элеонора", "Впервые меня взяли за умение, а не за фамилию."]]),
        C("Атлантика · последний шлюп", "bg_london_docks", crowd("npc_crowd_port", "Толпа у сходней"), FEA,
            [["Элеонора", "Последний шлюп отходит. Как мне действовать?"], ["Летописец", "Неуклюжесть, ловкость или стремительность."]],
            [["Неуклюже", "Базовая черта: неуклюжесть."], ["Ловко", "Откроет Действие → Ловкая."], ["Стремительно", "Откроет Действие → Стремительная."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Атлантика · палуба", "bg_deck_calm", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "У вас мозоли от секстанта, не от каната. Штурман, значит."], ["Элеонора", "Штурман. И больше ничего, что вам нужно знать."]]),
        N("Атлантика · ночь у штурвала", "bg_deck_calm", crowd("npc_pirate_crew", "Вахта"), NEU,
            [["Летописец", "Она правит курс на две румбы точнее вахтенного. Никто не замечает."], ["Элеонора", "Пусть не замечают. Замеченная — пойманная."]]),
        C("Океан · спор с капитаном", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), NEU,
            [["Элеонора", "Капитан не слушает штурмана. Как мне говорить?"], ["Летописец", "Дерзость, красноречие или убедительность."]],
            [["Дерзко", "Базовая черта: дерзость."], ["Красноречиво", "Откроет Речь → Красноречивая."], ["Скрыть имя", "Риск: скрытое имя."], "end_eleanor_3_hidden_name"],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Океан · шторм", "bg_ocean_storm", crowd("npc_pirate_crew", "Команда в шторм"), FEA,
            [["Летописец", "Курс, который она отстояла, выводит бриг из полосы шторма."], ["Элеонора", "Звёзды не врут. Врут те, кто боится их прочесть."]], "cg_shipwreck"),
        N("Мадагаскар · подход к рифам", "bg_coral_reefs", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Летописец", "Человек с тремя именами держит карту прохода. Базовый шпион продаст курс."], ["Пендлтон", "Я могу продать ваш курс, мисс. Или спасти."]]),
        G("Мадагаскар · засада рифов", "bg_coral_reefs", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Летописец", "Седьмой тумблер шпиона решает, будет ли проход верным."], ["Пендлтон", "Благодетель подстрахует. Шпион продаст."]],
            { hero: "hero_06", toggle: "t7", value: "Благодетель" }, "end_eleanor_2_lost_at_reef"),
        C("Либерталия · абордаж", "bg_libertalia_bay", crowd("npc_navy_soldiers", "Абордажная партия"), ANG,
            [["Летописец", "Проход верен. Элеонора выбирает, чем быть риску."], ["Элеонора", "Робость, отчаяние или бесстрашие?"]],
            [["Робко", "Базовая черта: робость."], ["Отчаянно", "Откроет Риск → Отчаянная."], ["Бесстрашно", "Откроет Риск → Бесстрашная."]],
            null, { hero: "hero_06", toggleIndex: 6, value: "Благодетель" }),
        N("Либерталия · палуба после боя", "bg_deck_calm", crowd("npc_wounded", "Раненые"), NEU,
            [["Летописец", "Она перевязывает того, кто вчера стрелял в её борт."], ["Элеонора", "Рана не спрашивает флага. И я не спрашиваю."]]),
        N("Либерталия · берег", "bg_night_beach", single("hero_08_neutral", "Рани"), NEU,
            [["Рани", "Ты пахнешь домом, который сама сожгла, девочка."], ["Элеонора", "Я пахну курсом, который сама выбрала."]]),
        C("Либерталия · друг за бортом", "bg_night_beach", crowd("npc_settlers", "Поселенцы"), FEA,
            [["Элеонора", "Друг упал за борт. Прыгать ли мне?"], ["Летописец", "Эгоизм, преданность или самоотверженность."]],
            [["Эгоистично", "Базовая черта: эгоизм."], ["Преданно", "Откроет Друзья → Преданная."], ["Самоотверженно", "Откроет Друзья → Самоотверженная."]],
            null, { hero: "hero_06", toggleIndex: 6, value: "Благодетель" }),
        N("Либерталия · вода у мола", "bg_libertalia_bay", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Вы вытащили его и легли рядом отогревать. Это не по уставу."], ["Элеонора", "У меня больше нет устава. У меня есть люди."]]),
        N("Либерталия · штурвал", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), TRI,
            [["Летописец", "Команда смотрит на неё, а не на капитана. Так начинается власть."], ["Элеонора", "Я не просила штурвала. Он сам лёг мне в руки."]]),
        C("Либерталия · штурвал", "bg_deck_calm", crowd("npc_pirate_crew", "Команда"), TRI,
            [["Элеонора", "Пассажирка, решительная или капитан?"], ["Летописец", "Штурвал решает, кто ведёт корабль."]],
            [["Пассажирка", "Базовая черта: пассажирка."], ["Решительная", "Откроет Штурвал → Решительная."], ["Взять штурвал", "Риск: капитан Элеонора."], "end_eleanor_4_captain_eleanor"],
            null, { hero: "hero_06", toggleIndex: 6, value: "Благодетель" }),
        N("Либерталия · рейд под отцовским флагом", "bg_libertalia_bay", single("hero_03_neutral", "Вейн"), NEU,
            [["Летописец", "Фрегат отца входит в бухту. Дочь стоит у штурвала своего брига."], ["Вейн", "Я пришёл ловить пиратов. Я нашёл капитана."]]),
        N("Либерталия · мол", "bg_libertalia_bay", single("hero_03_neutral", "Вейн"), NEU,
            [["Элеонора", "Ты не обнял меня первым, папа. Ты снял шляпу."], ["Вейн", "Шляпу снимают перед равным. Я наконец понял."]]),
        C("Либерталия · отец", "bg_libertalia_bay", single("hero_03_neutral", "Вейн"), NEU,
            [["Элеонора", "Беглянка, непреклонная или примирительница?"], ["Летописец", "Отец — последний выбор дочери."]],
            [["Беглянка", "Базовая черта: беглянка."], ["Непреклонная", "Откроет Отец → Непреклонная."], ["Уйти за горизонт", "Риск: новый горизонт."], "end_eleanor_6_new_horizon"],
            null, { hero: "hero_06", toggleIndex: 6, value: "Благодетель" }),
        N("Мадагаскар · пещера примирения", "bg_sacred_cave", single("hero_02_neutral", "Караччиоли"), NEU,
            [["Караччиоли", "Я аскет. Или я мудрец. От этого зависит, соединю ли я вас."], ["Летописец", "Седьмой тумблер аббата держит слово примирения."]]),
        N("Либерталия · ночь разговора", "bg_night_beach", single("hero_03_neutral", "Вейн"), FEA,
            [["Летописец", "Отец и дочь говорят до рассвета. Между ними остывает третий чай."], ["Вейн", "Я двадцать лет отдавал приказы. Сегодня я слушал."]]),
        G("Либерталия · засада немого аббата", "bg_sacred_cave", single("hero_02_neutral", "Караччиоли"), FEA,
            [["Летописец", "Аскет промолчит. Мудрец скажет слово."], ["Караччиоли", "Слово примирения я говорю не всем."]],
            { hero: "hero_02", toggle: "t7", value: "Мудрец" }, "end_eleanor_3_hidden_name"),
        T("Либерталия · снятый флаг", "bg_libertalia_bay", single("hero_03_neutral", "Вейн"), TRI,
            [["Летописец", "Адмиральский флаг спущен и сложен. Отец стоит на моле без конвоя."], ["Вейн", "Я теперь просто Ричард."]], "end_eleanor_5_reconciled", "cg_fleet_truce")
    ];

    scripts.hero_08 = [
        C("Мадагаскар · священная роща", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Старейшины"), NEU,
            [["Старейшина", "Белые на подходе, дочь. Духи молчат — решай сама."], ["Рани", "Как мне встречать чужаков?"]],
            [["Враждебно", "Базовая черта: враждебность."], ["Настороженно", "Откроет Чужаки → Настороженная."], ["Миролюбиво", "Откроет Чужаки → Миролюбивая."]]),
        N("Мадагаскар · берег встречи", "bg_libertalia_bay", crowd("npc_madagascar_tribe", "Воины"), NEU,
            [["Летописец", "Копья опущены или подняты — остров запомнит это на поколения."], ["Рани", "Я решаю не за себя. Я решаю за тех, кто ещё не родился."]]),
        N("Мадагаскар · тропа", "bg_madagascar_jungle", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "Я пришёл строить, а не жечь. Дай мне землю у бухты."], ["Рани", "Земля не продаётся. Её можно только заслужить."]]),
        C("Мадагаскар · кубок гостя", "bg_night_beach", single("hero_01_neutral", "Миссон"), NEU,
            [["Рани", "Что мне подлить в кубок гостя?"], ["Летописец", "Яд, лекарство или знание."]],
            [["Яд", "Базовая черта: отравительница."], ["Лекарство", "Откроет Травы → Целительница."], ["Зелье знания", "Откроет Травы → Знахарка."]],
            null, null),
        N("Мадагаскар · очаг", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Женщины племени"), NEU,
            [["Летописец", "Травы сушат над огнём. Одни лечат, другие останавливают сердце."], ["Рани", "Разница между ними — доза и намерение."]]),
        N("Мадагаскар · лазарет из хижин", "bg_prison", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Ваши травы сделали то, чего не смогла моя пила."], ["Рани", "Ваша пила режет. Мои травы договариваются."]]),
        C("Мадагаскар · дым предков", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Воины"), NEU,
            [["Рани", "Слышу ли я предков в дыму?"], ["Летописец", "Слепота, прозорливость или прорицание."]],
            [["Слепота", "Базовая черта: слепота."], ["Прозорливость", "Откроет Духи → Прозорливая."], ["Отравить вождя", "Риск: отравленный вождь."], "end_rani_3_poisoned_chief"]),
        N("Мадагаскар · пещера рисунков", "bg_sacred_cave", NONE, NEU,
            [["Летописец", "Охра на камне изображает корабли, которых ещё не было."], ["Рани", "Предки видели их раньше меня. Я только перевожу."]]),
        N("Амстердам · верфь чужого горя", "bg_shipyard_fort", single("hero_09_neutral", "Хендрик"), FEA,
            [["Летописец", "Сломленный корабел роняет фонарь. Ветер понесёт огонь через океан решений."], ["Хендрик", "Я помню лес… руки дрожат."]]),
        G("Мадагаскар · огонь в роще", "bg_madagascar_jungle", single("hero_09_neutral", "Хендрик"), FEA,
            [["Летописец", "Первый тумблер корабела решает, догорит ли роща."], ["Хендрик", "Я строю, а не жгу. Но руки помнят иное."]],
            { hero: "hero_09", toggle: "t1", value: "Ясный" }, "end_rani_1_burned_grove"),
        C("Мадагаскар · совет об обиде", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Совет"), ANG,
            [["Летописец", "Роща цела. Рани выбирает, что делать с обидой."], ["Рани", "Снисходительность, месть или кара?"]],
            [["Снисходительно", "Базовая черта: снисходительность."], ["Мстительно", "Откроет Обида → Мстительная."], ["Карающе", "Откроет Обида → Карающая."]],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Мадагаскар · берег после набега", "bg_night_beach", crowd("npc_wounded", "Раненые"), NEU,
            [["Летописец", "Обидчик лежит с рассечённой головой и просит воды на чужом языке."], ["Рани", "Я подам. Но запомню имя."]]),
        N("Либерталия · лазарет республики", "bg_prison", crowd("npc_wounded", "Раненые всех флагов"), NEU,
            [["Летописец", "Пират, солдат и невольник лежат в одном ряду и дышат одинаково."], ["Рани", "Кровь не различает флагов. Значит, и я не буду."]]),
        C("Мадагаскар · оборона берега", "bg_libertalia_bay", crowd("npc_madagascar_tribe", "Воины"), NEU,
            [["Рани", "Как мне беречь остров?"], ["Летописец", "Замкнутость, защита или война."]],
            [["Замкнуто", "Базовая черта: замкнутость."], ["Защитницей", "Откроет Остров → Защитница."], ["Воинственно", "Откроет Остров → Воинственная."]],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Мадагаскар · дозор", "bg_madagascar_jungle", crowd("npc_madagascar_tribe", "Дозор"), NEU,
            [["Летописец", "Дозорные ставят знаки на тропе. Чужой прочтёт их как приглашение или как отказ."], ["Рани", "Знак — тоже слово. Я выбираю слово."]]),
        N("Либерталия · верфь", "bg_shipyard_fort", single("hero_09_neutral", "Хендрик"), NEU,
            [["Хендрик", "Ты дала мне смолу и людей. Я верну корабли."], ["Рани", "Верни тех, кто на них уйдёт. Это дороже."]]),
        C("Мадагаскар · тайны", "bg_sacred_cave", single("hero_02_neutral", "Караччиоли"), NEU,
            [["Рани", "Вести ли чужих к святыням?"], ["Летописец", "Молчание, проводничество или хранение."]],
            [["Молчать", "Базовая черта: молчание."], ["Проводницей", "Откроет Тайны → Проводница."], ["Открыть лазарет", "Риск: целительница порта."], "end_rani_4_healer_port"],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Мадагаскар · вход в пещеру", "bg_sacred_cave", single("hero_02_neutral", "Караччиоли"), NEU,
            [["Караччиоли", "Я снял обувь у входа. Твой Бог здесь не лишний."], ["Рани", "Здесь нет лишних. Есть непозванные."]]),
        N("Либерталия · площадь", "bg_libertalia_square", single("hero_07_neutral", "Элеонора"), NEU,
            [["Элеонора", "Ты назвала меня сестрой раньше, чем я попросила."], ["Рани", "Просить надо то, чего не дадут. Это я даю сама."]]),
        C("Мадагаскар · союз", "bg_libertalia_square", single("hero_07_neutral", "Элеонора"), TRI,
            [["Рани", "Неприступная, мудрая или сестра?"], ["Летописец", "Союз — последний выбор знахарки."]],
            [["Неприступная", "Базовая черта: неприступность."], ["Мудрая", "Откроет Союз → Мудрая."], ["Назвать сестрой", "Риск: сестра круга."], "end_rani_6_sister_circle"],
            null, { hero: "hero_09", toggleIndex: 0, value: "Ясный" }),
        N("Мадагаскар · круг у огня", "bg_sacred_cave", single("hero_05_neutral", "Кваме"), NEU,
            [["Кваме", "Я непримирим. Или я брат. От этого зависит твой огонь."], ["Летописец", "Седьмой тумблер вождя держит союз острова."]]),
        N("Мадагаскар · ночь перед обрядом", "bg_night_beach", crowd("npc_madagascar_tribe", "Племя"), FEA,
            [["Летописец", "Дрова сложены, но не зажжены. Ждут одного слова."], ["Рани", "Слово «брат» я скажу не каждому."]]),
        G("Мадагаскар · засада непримиримости", "bg_sacred_cave", single("hero_05_neutral", "Кваме"), FEA,
            [["Летописец", "Непримиримый уйдёт в джунгли. Братский положит руку на огонь."], ["Кваме", "Моя память длинная. Она решает за меня."]],
            { hero: "hero_05", toggle: "t7", value: "Братский" }, "end_rani_2_silent_shore"),
        T("Мадагаскар · переданный огонь", "bg_sacred_cave", crowd("npc_madagascar_tribe", "Братья круга"), TRI,
            [["Летописец", "Три ладони поверх пламени. Огонь перестал быть только её."], ["Рани", "Огонь, который передают, не гаснет."]], "end_rani_5_guardian_flame", "cg_ritual")
    ];

    scripts.hero_09 = [
        C("Амстердам · горящая верфь", "bg_shipyard_fort", crowd("npc_company_guards", "Стража верфи"), FEA,
            [["Летописец", "Смоляные котлы горят, обвинение готово раньше протокола."], ["Хендрик", "Пожар или чертёж? Что мне помнить?"]],
            [["Сломаться", "Базовая черта: сломленность."], ["Собраться", "Откроет Разум → Собранный."], ["Мыслить ясно", "Откроет Разум → Ясный."]]),
        N("Амстердам · суд верфи", "bg_prison", single("npc_judge", "Судья"), FEA,
            [["Судья", "Доказательств нет, но и невиновности нет. Уходите из города."], ["Хендрик", "Уйду. Но дерево помнит лес, а я помню эту верфь."]]),
        N("Амстердам · трюм уходящего корабля", "bg_ship_hold", NONE, NEU,
            [["Летописец", "Он прячется между бочками с молотком и памятью о лесе."], ["Хендрик", "Молоток — единственное, что не сгорело."]]),
        C("Сен-Мало · стапель", "bg_shipyard_fort", crowd("npc_settlers", "Плотники"), NEU,
            [["Хендрик", "Как мне беречь верфь?"], ["Летописец", "Беспечность, дальновидность или неприступность."]],
            [["Беспечно", "Базовая черта: беспечность."], ["Дальновидно", "Откроет Оборона → Дальновидный."], ["Неприступно", "Откроет Оборона → Неприступный."]],
            null, null),
        N("Сен-Мало · смоляные котлы", "bg_armory", crowd("npc_settlers", "Рабочие"), NEU,
            [["Летописец", "Смола кипит. Один фонарь решает, будет ли завтра верфь."], ["Хендрик", "Я вешаю фонари выше. Огонь не должен решать за меня."]]),
        N("Сен-Мало · палуба новостроя", "bg_deck_calm", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "Мне нужен корабль, который вернётся. Не тот, который быстрее."], ["Хендрик", "Тогда платите за двойное дно, капитан."]]),
        C("Сен-Мало · киль", "bg_deck_calm", single("hero_01_neutral", "Миссон"), NEU,
            [["Хендрик", "Как мне строить?"], ["Летописец", "Небрежность, изобретательность или гениальность."]],
            [["Небрежно", "Базовая черта: небрежность."], ["Изобретательно", "Откроет Ремесло → Изобретательный."], ["Уйти в диверсанты", "Риск: диверсант."], "end_hendrik_3_saboteur"]),
        N("Сен-Мало · ночь над чертежом", "bg_captain_cabin", NONE, NEU,
            [["Летописец", "Он рисует переборку, которой нет ни у одного флота мира."], ["Хендрик", "Дерево помнит лес. Я заставлю его помнить и воду."]]),
        N("Сен-Мало · рейд перед облавой", "bg_saint_malo", single("hero_03_neutral", "Вейн"), FEA,
            [["Летописец", "Адмирал держит факел над котлами. Безжалостная тактика не оставляет выбора."], ["Вейн", "Верфь пиратов — законная добыча короны."]]),
        G("Сен-Мало · облава на верфь", "bg_shipyard_fort", single("hero_03_neutral", "Вейн"), FEA,
            [["Летописец", "Первый тумблер адмирала решает, уцелеет ли стапель."], ["Вейн", "Я могу сжечь. Или могу подождать."]],
            { hero: "hero_03", toggle: "t1", value: "Терпеливый" }, "end_hendrik_1_shipyard_fire"),
        C("Либерталия · верфь республики", "bg_shipyard_fort", crowd("npc_company_guards", "Наёмники компании"), ANG,
            [["Летописец", "Вейн терпелив — верфь цела. Хендрик выбирает, что делать с врагом."], ["Хендрик", "Пассивность, диверсия или разрушение?"]],
            [["Пассивно", "Базовая черта: пассивность."], ["Диверсантом", "Откроет Враг → Диверсант."], ["Разрушителем", "Откроет Враг → Разрушитель."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Либерталия · склад компании", "bg_armory", crowd("npc_company_guards", "Охрана"), FEA,
            [["Летописец", "Он сверлит днище чужого корабля изнутри, тихо, как мышь."], ["Хендрик", "Я строю. Но я знаю, где у построенного слабое место."]]),
        N("Либерталия · лазарет", "bg_prison", crowd("npc_wounded", "Раненые"), NEU,
            [["Летописец", "Взрыв чужого склада принёс своих раненых. Мастер шьёт кофры для инструментов."], ["Хендрик", "Я не хотел крови. Я хотел, чтобы они не пришли."]]),
        C("Либерталия · прилив", "bg_libertalia_bay", crowd("npc_settlers", "Плотники"), NEU,
            [["Хендрик", "Успею ли я до прилива?"], ["Летописец", "Медлительность, стремительность или неутомимость."]],
            [["Медлительно", "Базовая черта: медлительность."], ["Стремительно", "Откроет Темп → Стремительный."], ["Неутомимо", "Откроет Темп → Неутомимый."]],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Либерталия · спуск на воду", "bg_shipyard_fort", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Летописец", "Киль входит в воду без скрипа. Толпа замирает, как на молитве."], ["Хендрик", "Она пошла. Значит, я ещё помню, как надо."]]),
        N("Либерталия · пороховой склад", "bg_armory", single("hero_08_neutral", "Рани"), NEU,
            [["Рани", "Ты боишься огня больше, чем врага. Это видно по рукам."], ["Хендрик", "Огонь однажды забрал у меня имя. Я не хочу отдавать ему ещё и людей."]]),
        C("Либерталия · огонь", "bg_armory", crowd("npc_settlers", "Плотники"), NEU,
            [["Хендрик", "Огонь — враг или союзник?"], ["Летописец", "Осторожность, отчаяние или подрыв."]],
            [["Осторожно", "Базовая черта: осторожность."], ["Отчаянно", "Откроет Огонь → Отчаянный."], ["Строить флот", "Риск: мастер-корабел."], "end_hendrik_4_master_builder"],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Либерталия · ночь у котлов", "bg_armory", NONE, NEU,
            [["Летописец", "Он ставит фонарь на камень и отходит на десять шагов. Так теперь всегда."], ["Хендрик", "Огонь на расстоянии — инструмент. В руках — приговор."]]),
        N("Либерталия · верфь на рассвете", "bg_shipyard_fort", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Летописец", "Двенадцать килей на стапелях. Каждый — как ребёнок, которого выпустят в шторм."], ["Хендрик", "Я не удержу их. Я могу только сделать их достойными шторма."]]),
        C("Либерталия · корабли", "bg_shipyard_fort", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Хендрик", "Плотник, корабел или спаситель?"], ["Летописец", "Корабли — последний выбор мастера."]],
            [["Плотник", "Базовая черта: плотник."], ["Корабел", "Откроет Корабли → Корабел."], ["Ковать цепь", "Риск: цепь гавани."], "end_hendrik_6_harbor_chain"],
            null, { hero: "hero_03", toggleIndex: 0, value: "Терпеливый" }),
        N("Либерталия · каюта основателя", "bg_captain_cabin", single("hero_01_neutral", "Миссон"), FEA,
            [["Миссон", "Я раздам всё сразу. Или посчитаю монеты."], ["Летописец", "Казна капитана решает, будет ли двойное дно."]]),
        N("Мыс · шторм впереди", "bg_ocean_storm", crowd("npc_pirate_crew", "Команда"), FEA,
            [["Летописец", "Барометр падает. Двойное дно ещё не оплачено, а вода уже чёрная."], ["Хендрик", "Корабль помнит всё. И он запомнит, кто сэкономил."]]),
        G("Мыс · засада казны", "bg_ocean_storm", single("hero_01_neutral", "Миссон"), FEA,
            [["Летописец", "Расчётливый оплатит переборку. Расточительный — нет."], ["Миссон", "Монеты или люди — вот что я решаю."]],
            { hero: "hero_01", toggle: "t6", value: "Неуловимый" }, "end_hendrik_2_broken_hull"),
        T("Мыс · непотопляемый", "bg_ocean_storm", crowd("npc_pirate_crew", "Команда"), TRI,
            [["Летописец", "Двойное дно держит. Корабль идёт по волнам, как человек по доскам."], ["Хендрик", "Корабль помнит всё. И он помнит меня."]], "end_hendrik_5_unsinkable", "cg_naval_duel")
    ];

    scripts.hero_10 = [
        N("Сен-Мало · таверна у окна", "bg_tavern", crowd("npc_merchants", "Гости"), NEU,
            [["Летописец", "Человек без имени берёт конверт и считает шаги до двери."], ["Ворон", "Контракт есть контракт. Я не спрашиваю, за что."]]),
        N("Сен-Мало · задняя комната", "bg_tavern", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Летописец", "Вероломный шпион уже закрыл второй контракт — на самого Ворона."], ["Пендлтон", "Свидетелей не бывает много, месье. Бывает мало."]]),
        G("Сен-Мало · нож за спиной", "bg_tavern", single("hero_06_neutral", "Пендлтон"), FEA,
            [["Летописец", "Судьбу клинка держит первый тумблер шпиона. Выбора нет."], ["Пендлтон", "Я могу продать вас или сыграть с вами."]],
            { hero: "hero_06", toggle: "t1", value: "Гениальный" }, "end_hector_2_stabbed_back"),
        C("Сен-Мало · стол заказчика", "bg_tavern", single("npc_governor", "Заказчик"), NEU,
            [["Летописец", "Пендлтон-гений не продал имя. Наёмник получает первый выбор."], ["Ворон", "Беру ли я заказ на того, кого уважаю?"]],
            [["Хладнокровно", "Базовая черта: хладнокровие."], ["Продажно", "Откроет Контракт → Продажный."], ["Неподкупно", "Откроет Контракт → Неподкупный."]],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Сен-Мало · мол ночью", "bg_saint_malo", NONE, NEU,
            [["Летописец", "Он идёт по мокрым камням без звука. Так ходят те, кого не ждут."], ["Ворон", "Я не убиваю спящих. Это единственное, что у меня осталось."]]),
        N("Сен-Мало · борт «Виктуар»", "bg_deck_calm", single("hero_01_neutral", "Миссон"), NEU,
            [["Миссон", "Я знаю, что ты здесь. Если пришёл убить — убивай. Но ты убьёшь и республику."], ["Ворон", "Республику нельзя убить ножом. Проверим."]]),
        C("Сен-Мало · цель на палубе", "bg_saint_malo", single("hero_01_neutral", "Миссон"), NEU,
            [["Ворон", "Оставляю ли я цель в живых?"], ["Летописец", "Безжалостность, милосердие или спасение."]],
            [["Безжалостно", "Базовая черта: безжалостность."], ["Милосердно", "Откроет Жертва → Милосердный."], ["Спасти", "Откроет Жертва → Спаситель."]],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Сен-Мало · утро без выстрела", "bg_saint_malo", crowd("npc_crowd_port", "Толпа"), NEU,
            [["Летописец", "Заказчик ждёт тела. Вместо тела приходит отказ и монеты обратно."], ["Ворон", "Впервые я вернул деньги. Это дороже, чем взять."]]),
        N("Сен-Мало · таверна после отказа", "bg_tavern", single("npc_tavern_keeper", "Гастон"), NEU,
            [["Гастон", "Вас больше не наймут в этом порту, месье."], ["Ворон", "Значит, в этом порту я впервые свободен."]]),
        C("Сен-Мало · мол под луной", "bg_saint_malo", single("hero_03_neutral", "Вейн"), NEU,
            [["Ворон", "Открываю ли я лицо перед заказчиком?"], ["Летописец", "Прямолинейность, двуличие или неуловимость."]],
            [["Прямо", "Базовая черта: прямолинейность."], ["Двулично", "Откроет Игра → Двуличный."], ["Вызвать на дуэль", "Риск: честь дуэлянта."], "end_hector_3_duelist_honor"],
            null, { hero: "hero_06", toggleIndex: 0, value: "Гениальный" }),
        N("Сен-Мало · секунданты", "bg_saint_malo", crowd("npc_navy_soldiers", "Офицеры"), NEU,
            [["Летописец", "Два клинка в лунном перекрестье. Секунданты отступили на три шага."], ["Ворон", "Я впервые хочу выиграть красиво, а не быстро."]], "cg_sword_duel"),
        N("Сен-Мало · лазарет", "bg_prison", single("npc_surgeon", "Врач Пик"), NEU,
            [["Пик", "Три дюйма левее — и вас бы не зашивали. Вы держали клинок нарочно?"], ["Ворон", "Я держал его так, чтобы он мог уйти."]]),
        G("Сен-Мало · приказ карателя", "bg_saint_malo", single("hero_03_neutral", "Вейн"), FEA,
            [["Летописец", "Адмирал держит контракт на Миссона. Базовые пленные — каратель."], ["Вейн", "Контракт есть контракт, наёмник."]],
            { hero: "hero_03", toggle: "t2", value: "Великодушный" }, "end_hector_1_contract_fulfilled"),
        C("Либерталия · кодекс", "bg_libertalia_bay", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Вейн великодушен — контракт расторгнут. Ворон выбирает кодекс."], ["Ворон", "Цинизм, благородство или честность?"]],
            [["Цинично", "Базовая черта: цинизм."], ["Благородно", "Откроет Кодекс → Благородный."], ["Честно", "Откроет Кодекс → Честный."]],
            null, { hero: "hero_03", toggleIndex: 1, value: "Великодушный" }),
        N("Либерталия · площадь", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Летописец", "Ему предлагают работу стража. Он впервые слышит слово «работа» вместо «заказ»."], ["Ворон", "Работа — это когда платят за то, что стоит."]]),
        N("Либерталия · таверна республики", "bg_tavern", single("hero_04_neutral", "Кросс"), NEU,
            [["Кросс", "Ты отказался от сотни пистолей. Я бы не смог."], ["Ворон", "Я тоже не мог. Пока не попробовал."]]),
        C("Либерталия · клинок", "bg_saint_malo", single("hero_04_neutral", "Кросс"), NEU,
            [["Ворон", "Бью ли я в спину или вызываю на дуэль?"], ["Летописец", "Убийца, беспощадный или дуэлянт."]],
            [["Убийца", "Базовая черта: убийца."], ["Беспощадный", "Откроет Клинок → Беспощадный."], ["Дуэлянт", "Откроет Клинок → Дуэлянт."]],
            null, { hero: "hero_03", toggleIndex: 1, value: "Великодушный" }),
        N("Либерталия · двор дуэлей", "bg_libertalia_square", crowd("npc_settlers", "Зеваки"), NEU,
            [["Летописец", "Здесь дерутся при свидетелях и не добивают лежачего. Новый закон."], ["Ворон", "Закон, который разрешает мне быть человеком."]]),
        N("Либерталия · берег", "bg_night_beach", single("hero_08_neutral", "Рани"), NEU,
            [["Рани", "У тебя руки, которые умеют только отнимать. Научи их другому."], ["Ворон", "Я не знаю другого. Но я могу стоять у ворот."]]),
        C("Либерталия · служба", "bg_libertalia_square", crowd("npc_settlers", "Поселенцы"), NEU,
            [["Ворон", "Кому я отдаю клинок?"], ["Летописец", "Ищейка, предатель или бунтарь."]],
            [["Ищейка", "Базовая черта: ищейка."], ["Предатель", "Откроет Служба → Предатель."], ["Уйти в рыбаки", "Риск: свободный человек."], "end_hector_5_free_man"],
            null, { hero: "hero_03", toggleIndex: 1, value: "Великодушный" }),
        N("Либерталия · лодка у мола", "bg_libertalia_bay", NONE, NEU,
            [["Летописец", "Он вяжет сеть узлом, который раньше вязал на горле."], ["Ворон", "Сеть держит рыбу. Раньше я держал иначе."]]),
        N("Либерталия · ворота республики", "bg_libertalia_bay", crowd("npc_settlers", "Беглые у ворот"), NEU,
            [["Летописец", "У ворот стоят те, кого прежде не впускали никуда."], ["Ворон", "Я знаю, как выглядит человек, которому некуда идти."]]),
        C("Либерталия · итог", "bg_libertalia_bay", crowd("npc_settlers", "Поселенцы"), TRI,
            [["Ворон", "Наемник, свободный или защитник?"], ["Летописец", "Итог — последний выбор клинка."]],
            [["Наемник", "Базовая черта: наемник."], ["Свободный", "Откроет Итог → Свободный."], ["Сломать клинок", "Риск: сломанный клинок."], "end_hector_4_broken_blade"],
            null, { hero: "hero_03", toggleIndex: 1, value: "Великодушный" }),
        N("Мадагаскар · пещера хранителей", "bg_sacred_cave", single("hero_08_neutral", "Рани"), NEU,
            [["Рани", "Я молчаливая. Или я хранительница. От этого зависит тайна ворот."], ["Летописец", "Шестой тумблер знахарки решает, доверят ли стражу."]]),
        N("Либерталия · ночь у ворот", "bg_night_beach", crowd("npc_settlers", "Беглые"), FEA,
            [["Летописец", "За воротами ждут солдаты. Внутри — те, кто уже поверил."], ["Ворон", "Я решаю, кого впустить. Впервые решаю не за деньги."]]),
        G("Либерталия · засада тайны", "bg_libertalia_bay", single("hero_08_neutral", "Рани"), FEA,
            [["Летописец", "Молчаливая не откроет тайну. Хранительница откроет."], ["Рани", "Тайну ворот я даю не каждому клинку."]],
            { hero: "hero_08", toggle: "t6", value: "Хранительница" }, "end_hector_3_duelist_honor"),
        T("Либерталия · страж ворот", "bg_libertalia_bay", crowd("npc_settlers", "Беглые и изгнанные"), TRI,
            [["Летописец", "Он впускает беглых и не впускает солдат. Клинок чист."], ["Ворон", "Я больше не убиваю. Я защищаю."]], "end_hector_6_guardian_gate", "cg_true_ending")
    ];

    var scenes = {};
    var startScenes = {};

    function buildHero(heroId, doomed) {
        var steps = scripts[heroId];
        var r = roles[heroId];
        var ids = [];
        var ci = 0, ni = 0, gi = 0;
        var i, s, id;

        for (i = 0; i < steps.length; i++) {
            s = steps[i];
            if (s.t === "c") { ci++; id = heroId + "_c" + pad(ci); }
            else if (s.t === "n") { ni++; id = heroId + "_n" + pad(ni); }
            else if (s.t === "g") { gi++; id = heroId + "_g" + gi; }
            else { id = heroId + "_fin"; }
            ids.push(id);
        }

        for (i = 0; i < steps.length; i++) {
            s = steps[i];
            id = ids[i];
            var nextId = ids[i + 1] || null;
            var lines = [];
            for (var j = 0; j < s.lines.length; j++) {
                lines.push({ who: s.lines[j][0], text: s.lines[j][1] });
            }
            var sc = {
                id: id,
                location: s.loc,
                bg: s.bg,
                left: s.left,
                emotion: s.emo,
                cg: s.cg || null,
                lines: lines
            };
            if (s.t === "c") {
                sc.choices = [];
                for (var k = 0; k < s.opts.length; k++) {
                    var opt = { text: s.opts[k][0], hint: s.opts[k][1], next: k === 2 ? s.exit : nextId };
                    if (s.req) { opt.requires = s.req; }
                    sc.choices.push(opt);
                }
            } else if (s.t === "g") {
                sc.branches = [
                    { when: { hero: s.cond.hero, toggle: s.cond.toggle, value: s.cond.value }, next: nextId },
                    { next: s.fail }
                ];
            } else if (s.t === "e") {
                sc.ending = s.ending;
            } else {
                sc.next = nextId;
            }
            scenes[id] = sc;
        }

        startScenes[heroId] = ids[0];
        heroes[heroId].startScene = ids[0];
        heroes[heroId].endings = [r.bad1, r.bad2, r.gray, r.good1, r.good2, r.alt];
        heroes[heroId].doomedAtStart = Boolean(doomed);
    }

    var doomedMap = { hero_04: true, hero_05: true, hero_07: true, hero_10: true };
    for (var h = 0; h < heroOrder.length; h++) {
        buildHero(heroOrder[h], doomedMap[heroOrder[h]]);
    }

    scenes.global_finale_gather = {
        id: "global_finale_gather",
        location: "Либерталия · рассвет над бухтой",
        bg: "bg_libertalia_bay",
        left: crowd("npc_settlers", "Все поселенцы республики"),
        emotion: TRI,
        cg: null,
        lines: [
            { who: "Летописец", text: "Клубок распутан: каждый сменил базовую черту и каждый спас другого." },
            { who: "Миссон", text: "Поднимаем флаг. Не основатель — народ." }
        ]
    };

    var endingOrder = Object.keys(endings);

    var mainSaga = {
        id: "act_1",
        act: 1,
        title: "Хроники Либерталии",
        subtitle: "Основная сага · домино спасений",
        yearStart: 1690,
        yearEnd: 1705,
        route: "Европа → Карибы → Мыс Доброй Надежды → Индийский океан → Мадагаскар",
        description: "Между развилками всегда идут сюжетные сцены. Четверо гибнут без выбора, шестеро обрываются после трёх развилок. Дальше — только поочерёдные спасения.",
        prologue: [
            "1690 год. При базовых характерах никто не доходит до конца.",
            "Четверо гибнут в первых сценах, не сделав ни одного выбора.",
            "Шестеро делают до трёх выборов и обрываются из-за чужой базовой черты.",
            "Меняйте героев по очереди — и клубок распутается до рассвета."
        ],
        mechanics: {
            pacing: "После каждого выбора идут две сюжетные сцены без кнопок: смена локаций, NPC, эмоции и последствия решения.",
            toggles: "Семь тумблеров на героя. Первые три открываются в первых развилках, четвёртый-седьмой — только после спасения другим героем.",
            requires: "Условные кнопки и ветки when.hero проверяют тумблеры других героев.",
            endings: "65 концовок: 60 персональных, 4 общих исторических и одна истинная."
        },
        heroOrder: heroOrder,
        heroes: heroes,
        endingOrder: endingOrder,
        endings: endings,
        startScenes: startScenes,
        scenes: scenes
    };

    LG.mainSaga = mainSaga;
    LG.mainSagaReady = true;

    (function verify() {
        var problems = [];
        var assets = LG.assets || {};
        var ids = Object.keys(scenes);
        var toggleTotal = 0;

        for (var i = 0; i < heroOrder.length; i++) {
            var hero = heroes[heroOrder[i]];
            toggleTotal += hero.toggles.length;
            if (hero.toggles.length !== 7) { problems.push(hero.id + ": тумблеров " + hero.toggles.length); }
            if (hero.endings.length !== 6) { problems.push(hero.id + ": концовок " + hero.endings.length); }
        }
        if (toggleTotal !== 70) { problems.push("Всего тумблеров " + toggleTotal); }
        if (endingOrder.length !== 65) { problems.push("Концовок " + endingOrder.length); }

        for (var s = 0; s < ids.length; s++) {
            var sc = scenes[ids[s]];
            if (sc.bg && !assets[sc.bg]) { problems.push(sc.id + ": bg " + sc.bg); }
            if (sc.cg && !assets[sc.cg]) { problems.push(sc.id + ": cg " + sc.cg); }
            if (sc.left && sc.left.asset && !assets[sc.left.asset]) { problems.push(sc.id + ": left " + sc.left.asset); }
            var targets = [];
            if (sc.next) { targets.push(sc.next); }
            if (sc.choices) {
                for (var c = 0; c < sc.choices.length; c++) { targets.push(sc.choices[c].next); }
            }
            if (sc.branches) {
                for (var b = 0; b < sc.branches.length; b++) { targets.push(sc.branches[b].next); }
            }
            for (var t = 0; t < targets.length; t++) {
                var target = targets[t];
                if (!target) { problems.push(sc.id + ": пустой переход"); continue; }
                if (!scenes[target] && !endings[target]) { problems.push(sc.id + ": нет цели " + target); continue; }
                if (sc.choices && scenes[target] && scenes[target].choices) {
                    problems.push(sc.id + ": выбор сразу после выбора -> " + target);
                }
            }
        }

        for (var e = 0; e < endingOrder.length; e++) {
            var en = endings[endingOrder[e]];
            if (!assets[en.bg]) { problems.push(en.id + ": bg " + en.bg); }
            if (!assets[en.cg]) { problems.push(en.id + ": cg " + en.cg); }
        }

        function defaults(req) {
            if (!req) { return true; }
            var hero = heroes[req.hero];
            if (!hero || !hero.toggles[req.toggleIndex]) { return false; }
            return hero.toggles[req.toggleIndex].options[0] === req.value;
        }

        function branchAtDefault(sc) {
            if (!sc.branches) { return null; }
            for (var i = 0; i < sc.branches.length; i++) {
                var br = sc.branches[i];
                if (!br.when) { return br; }
                var hero = heroes[br.when.hero];
                if (!hero) { continue; }
                var tg = null;
                for (var j = 0; j < hero.toggles.length; j++) {
                    if (hero.toggles[j].id === br.when.toggle) { tg = hero.toggles[j]; }
                }
                if (tg && tg.options[0] === br.when.value) { return br; }
            }
            return null;
        }

        var counts = {};
        for (var k = 0; k < heroOrder.length; k++) {
            var hid = heroOrder[k];
            var seen = {};
            var queue = [startScenes[hid]];
            var count = 0;
            while (queue.length) {
                var cur = queue.shift();
                var node = scenes[cur];
                if (!node || seen[cur]) { continue; }
                seen[cur] = true;
                if (node.choices) {
                    count++;
                    for (var q = 0; q < node.choices.length; q++) {
                        if (defaults(node.choices[q].requires)) { queue.push(node.choices[q].next); }
                    }
                } else if (node.branches) {
                    var picked = branchAtDefault(node);
                    if (picked) { queue.push(picked.next); }
                } else if (node.next) {
                    queue.push(node.next);
                }
            }
            counts[hid] = count;
            if (doomedMap[hid] && count !== 0) { problems.push(hid + ": на старте выборов " + count + ", ожидалось 0"); }
            if (!doomedMap[hid] && count > 3) { problems.push(hid + ": на старте выборов " + count + ", ожидалось <=3"); }
        }

        LG.mainSagaReport = {
            heroes: heroOrder.length,
            toggles: toggleTotal,
            endings: endingOrder.length,
            scenes: ids.length,
            defaultChoiceCounts: counts,
            problems: problems
        };

        if (problems.length) {
            console.warn("[Хроники Либерталии] Проблемы данных саги:", problems);
        } else {
            console.info("[Хроники Либерталии] Сага чиста: " + ids.length + " сцен, 70 тумблеров, 65 концовок. Выборов на старте:", counts);
        }
    })();
})();