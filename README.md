# Nairi Country Club — v2

Это ваш сайт из архива, плюс **слой улучшений**. Исходная разметка не тронута:
всё новое добавляется поверх двумя файлами и снимается двумя строками.

```bash
cd "/Users/narek/Downloads/Web Sites/Nairi 2.0/v2" && python3 -m http.server 4498
```

Затем http://localhost:4498

## Что добавлено

### 1. «Час в Наири» — сайт живёт по времени усадьбы
Скрипт берёт реальное время в Дзорахбюре (Asia/Yerevan) и ставит на `<html>`
атрибут `data-nc-daypart`: `dawn` / `day` / `dusk` / `night`. От него зависят:

- общая световая вуаль поверх страницы (тёплая на рассвете и закате, холодная ночью);
- цветокоррекция видео в герое — ночью оно темнее и холоднее, на закате янтарное;
- точка-индикатор в строке момента, которая «дышит» цветом текущего часа.

Утром и днём сайт светлый и ясный, вечером тёплый, ночью глубокий. Один и тот же
сайт выглядит по-разному — и это настоящие данные, а не декорация.

### 2. Строка момента в герое
Под кнопками: `● ДЗОРАХБЮР · 40°11′N 44°38′E · 1500 М · 02:10 · НОЧЬ`
Место, координаты, высота, время и состояние светового дня. Часы идут.
Переводится на AM / EN / RU вместе с остальным сайтом.

### 3. Герб в герое
`crest-cream.png` поставлен над заголовком. У вас отличный герб в 920×700,
а он использовался только иконкой 26 px в шапке.

### 4. Конь-попутчик: настоящий галоп
В исходной сборке кадры бега были привязаны к прокрутке — один кадр на 1/50 высоты
страницы, то есть примерно раз в 300 px. Из-за этого бега не было видно: конь просто
менял позу раз в пол-экрана.

Теперь кадры крутятся **по времени**, а их частота берётся от скорости прокрутки:
быстрее листаете — быстрее бежит (до ~18 кадров в секунду); остановились — конь
доигрывает шаг и встаёт примерно за секунду. Используются те же `uploads/1–10.jpg`.

Кроме того конь **едет по странице вместе с вами**: положение привязано к прогрессу
чтения, при листании вверх он разворачивается, под ним тонкая дорожка, которая
заполняется золотом по мере прочтения. На тёмно-зелёных полосах конь и дорожка
перекрашиваются в светлые. Края оставлены свободными под кнопки «Ambient» и «Concierge».

Под конём едет мягкое световое пятно — без него над фотографиями режим `multiply`
почти полностью съедал рисунок.

Кадры разного размера (от 142×121 до 171×163), поэтому бокс зафиксирован
(`aspect-ratio: 5/4`, `object-position: bottom center`) — копыта не прыгают по высоте.

На узких экранах конь остаётся на своём месте в углу, но ногами бежит так же.

### 5. Герб водяным знаком
Крупный полупрозрачный герб в тёмной полосе «Meet Our Horses».

### 6. Засечки кадра и разделители
Метки по углам героя, как на типографском отпечатке. Тонкие линейки с ромбом
между крупными полосами — стыки цветов перестали выглядеть случайными.

### 7. Просмотр снимков (лайтбокс)
Плитка галереи раньше была некликабельной. Теперь любой снимок открывается
на весь экран: тёмно-зелёная подложка с размытием, подпись из `alt`, счётчик «03 / 12»,
стрелки, клавиши ← → и Esc, свайп на тач-экранах, предзагрузка соседнего кадра.
Прокрутка страницы под окном блокируется. Плитки инстаграм-сетки не затронуты —
они по-прежнему ведут в профиль.

### 8. Каскад в галерее
Вся плитка появлялась одним блоком (у неё один общий `data-reveal`).
Теперь снимки выезжают по очереди с задержкой 70 мс — до 640 мс на всю сетку.
Есть страховка: если наблюдатель не сработает, через 4 секунды показываются все.

### 9. Счётчики
Цифры в «A Sanctuary Between Earth and Sky» (14 лошадей, 9 га) набегают от нуля
за 1,3 секунды, когда блок попадает в кадр. Знак ∞ остаётся как есть.

### 10. Кнопка «наверх»
Появляется после полутора экранов, у правого края над «Concierge».

### 11. Лёгкое видео в герое
Исходный `arajinvd.mp4` — 1080×1920, 10 секунд, **17,3 Мбит/с, 21 МБ**. Для фона это
втрое-вчетверо выше нужного, а на мобильном интернете герой оставался пустым надолго.

Пережал в `arajinvd-web.mp4` — **1,7 МБ** (H.264, CRF 30, `faststart`, звук убран,
он всё равно отключён). Разницы на глаз нет, тем более под затемнением и цветокоррекцией.
Рядом лежит `hero-poster.jpg` (83 КБ) — стоп-кадр, он стоит фоном `#nc-herobg`
и виден мгновенно, а ролик проявляется поверх.

В разметке изменены **две строки**: `<link rel="preload">` теперь греет постер, а не
видео, и у `<video>` стоит `preload="metadata"`, `poster` и новый `src`.
Слой дополнительно подстрахует: если разметку переэкспортировать из конструктора,
он сам переключит источник на лёгкий файл.

Исходный `arajinvd.mp4` оставлен как мастер — **на сервер его заливать не нужно**.

WebM пробовал: VP9 при сопоставимом качестве дал 2,2 МБ, то есть тяжелее MP4. Не стал.

### 12. Лошадей листают стрелки клавиатуры
← и → переключают карусель, пока секция «Meet Our Horses» на экране.
В полях ввода и при открытом просмотре снимков стрелки не перехватываются.

### 13. Автолистание замирает под курсором
Карусели отзывов и лошадей останавливаются, когда на них наводят мышь или
ставят фокус с клавиатуры, и продолжают после ухода. Сделано перехватом таймеров
до монтирования конструктора.

### 14-15. Сетка галереи и лукбука — откатано к вашей
Я дважды пытался переделать кладку и оба раза сделал хуже:

1. Сетка с разными пропорциями и `align-items:start` — ряды поехали, между плитками
   появились дыры.
2. Сетка с общей высотой ряда — дыры ушли, но плитки стали обрезать фотографии
   по `object-fit:cover`. Вертикальные кадры 640×853 в широких ячейках теряли
   композицию: у людей срезало головы, у пергол — крышу.

**Вернул вашу исходную кладку** (`columns: 3`). Она ничего не обрезает: каждый снимок
показан целиком в своих пропорциях, а разная высота внутри колонок — это нормальное
поведение masonry, а не дефект.

Из моих правок в галерее остались только безопасные: появление по очереди и
полноэкранный просмотр по клику.

**Вывод на будущее:** геометрическая сетка здесь не работает, потому что кадры
разного формата и их нельзя кадрировать автоматически. Если захочется выразительной
раскладки — нужно вручную выбрать 3–4 «главных» снимка и задать кроп каждому отдельно,
а не гнать все двенадцать по общему шаблону.

### 14a. КОЛЛАЖ В «О КЛУБЕ»
Секция «A Sanctuary Between Earth and Sky» была самой обычной: одна фотография слева,
текст справа. Теперь это доска со снимками.

Ваш главный кадр остаётся на месте и получает кремовое паспарту (рамка 11 px).
Вокруг раскладываются три снимка под углами — `man-lead-bw` в чёрно-белом,
`hero-embrace` и `green-path`. Они приезжают по очереди с задержкой 140 мс,
поднимаясь и слегка доворачиваясь. При наведении карточка выпрямляется и приподнимается.

Чёрно-белый кадр стоит намеренно: он задаёт «архивную» ноту, иначе коллаж
читается просто как ещё одна галерея.

**Низ главного кадра не занят ничем.** Сначала я положил снимки внизу, и они закрыли
ваш бейдж «12 yrs · Caring for horses & guests». Теперь карточки стоят сверху и слева,
нижняя полоса фотографии свободна. **Будете двигать коллаж — не трогайте низ.**

Снимки **едут при прокрутке**: каждый со своей скоростью и в свою сторону
(−95, +75, −45 пикселей), поэтому коллаж расслаивается, а не сдвигается целиком.
Движение лежит на внешней обёртке `.nc-cl__w`, а поворот, появление и наведение —
на самой карточке: два разных `transform`, они не конфликтуют.

Ниже 1100 px остаётся два снимка, ниже 760 px коллаж выключается целиком
и возвращается ваша одиночная фотография.

### 15a. ГЕРОЙ — слово NAIRI вытирается из кадра
При прокрутке героя поверх ролика медленно наплывает чёрный слой с «вырезанным»
словом NAIRI: видео остаётся видно только внутри букв. Буквы выходят **по одной,
снизу вверх из-под маски**, с небольшим перехлёстом по времени. Текст героя
в это время уходит, чтобы не висеть поверх тёмного поля.

**В покое герой ваш, нетронутый** — слой имеет нулевую прозрачность, пока вы не начали
прокручивать. Родной указатель «Scroll» внизу героя скрыт (`#top > a[href="#about"]`):
его место занимает слово. Скрыт стилем слоя, разметка не тронута.

**Масштаб: 2.4 → 1.** Слово приходит крупным и оседает до обычного размера.
Первая версия схлопывала буквы из 16-кратного масштаба — на экране это выглядело так:
кадр резко гаснет, в нём болтается обрывок одной буквы. На 2.4 слово целиком помещается
в кадр, читается с первого мгновения, а уменьшение при этом видно и ощущается.
Тёмное поле наплывает вдвое медленнее, чем в первой версии.

**Как сделана прозрачность букв.** Не `background-clip: text` и не SVG-маска: первое
не работает с `<video>`, второе не умеет подгружать веб-шрифты, и Cormorant заменился бы
на системный. Здесь буквы — настоящий текст, а «дыркой» их делает `mix-blend-mode: multiply`
на чёрном слое: чёрное × видео = чёрное, белое × видео = видео. Точно и во всех браузерах.
Обязательное условие — `isolation: isolate` на `#nc-herobg`, иначе слой смешается
со всей страницей.

**Подсветка кадра.** У множения есть слабость: на тёмных планах ролика буквы проваливаются
в чёрное поле. Видео подсвечивается через `--nc-kin-b` и `--nc-kin-s`, причём тем сильнее,
чем меньше от героя осталось на экране: под конец видна верхушка кадра — небо и кроны,
почти чёрные. Пересветить картинку это не может: вне букв поле всё равно чёрное.

**Как слово держится до конца.** Оно стоит по центру **той полосы героя, что ещё видна
на экране**, и ужимается под её высоту: не улетает вверх, не режется нижним краем секции
(у неё `overflow:hidden`), а когда полоса тоньше 170 px — мягко гаснет.

Верх полосы считается не от края экрана, а **из-под шапки** (`#nc-header` фиксированная,
94 px, и накрывает герой сверху) плюс смещение на 5 % высоты полосы. Без этого слово
визуально сидело выше середины кадра.

Отключается при `prefers-reduced-motion`.

### 15b. ЛЕНТА — галерея как сцена под управлением прокрутки
Главный блок. Это не «появление при скролле», а scroll-driven motion: секция
закрепляется на экране, и колесо управляет сценой, а не листает страницу.

- Кадры едут вбок на `translate3d`, прогон ровно равен ширине ленты минус экран.
- У каждого кадра покадрово считается глубина: `rotateY`, `scale` и яркость
  зависят от расстояния до центра экрана, плюс `z-index` по близости.
  **`translateZ` здесь использовать нельзя:** перспектива отсчитывается от центра
  самой ленты, а она в несколько раз шире экрана, поэтому дальние кадры утягивало
  к центру и они наезжали друг на друга. Поворот и масштаб дают ту же глубину,
  ничего не смещая. Ближний крупный и яркий,
  дальние уходят в перспективу и притухают.
- Подпись проявляется только у центрального кадра, счётчик показывает его номер.
- Внизу линейка прогресса.
- Клик по кадру открывает тот же полноэкранный просмотр, индексы совпадают.
- Снимки показаны **целиком**: высота общая, ширина своя у каждого. Ничего не обрезается.

**Почему закрепление сделано вручную, а не через `position: sticky`.**
У вашей вёрстки есть обёртка `.nc-cursor-host` с `overflow: hidden auto`.
Любой предок с таким `overflow` ломает `sticky`: залипание привязывается к этой
обёртке, а не к экрану, и сцена просто уезжает вверх. Поэтому сцена переключается
между `absolute` → `fixed` → `absolute` вручную по положению трека.
**Если будете менять этот блок — помните об этом, `sticky` здесь не заработает.**

Лента включается от 900 px и выключается при `prefers-reduced-motion`.
Ниже 900 px остаётся ваша обычная кладка — на телефоне ничего не теряется.

### 15c. БЕЙДЖ ЗА КУРСОРОМ
На кликабельных кадрах — ленте и плитке галереи — за мышью едет круглая охряная метка
«Смотреть ↗». Движется с запаздыванием (интерполяция 0.18 за кадр), появляется
с лёгким доворотом. Пока бейдж на экране, родной курсор сайта скрывается, иначе
на кадре оказывались бы две метки сразу.

Слово переводится вместе с сайтом: Смотреть / View / Դիտել.
На тач-устройствах и уже ниже 860 px бейдж отключён.

Коллаж в «О клубе» бейджа намеренно не получил: его карточки некликабельны,
а метка «Смотреть» обещала бы действие, которого нет.

### 15d. СЦЕНА — многослойный параллакс
Отдельная полоса между «Конюшней» и «Explore the Estate». Три плана едут с разной
скоростью и в разные стороны, отсюда ощущение глубины, а не плоского сдвига:

| план | смещение | что это |
|---|---|---|
| фон | +70 | пейзаж `green-path`, увеличен на 14 % с запасом под сдвиг |
| левый снимок | −150 | `man-lead-bw`, чёрно-белый |
| правый снимок | +115 | `arena-rider` |
| строка | −45 | цитата из вашего же текста «О клубе» |

Смещение считается от положения секции относительно центра экрана и уходит
в противоположные стороны на входе и на выходе — поэтому слои расходятся.

Строка взята из вашей копии: «We believe luxury is quiet» / «Мы верим, что роскошь —
это тишина». Ничего не выдумано, переводится вместе с сайтом.

Отключается при `prefers-reduced-motion`.

### 15e. FAQ — «картотека» (и почему он не работал)

**Был сломан.** Родной аккордеон не раскрывался вообще. Причина: его обработчик
вешается в `componentDidMount` конструктора, а `dc-runtime` после этого перерисовывает
DOM — слушатели умирают вместе со старыми узлами, и кнопки становятся немыми.
Проверяется в консоли так: `document.querySelector('.nc-faq-q').click()` ничего не меняет.

**Чиним делегированием.** Слой слушает клик на `document` и ловит `#faq .nc-faq-q`
через `closest()`. Узлы можно заменять сколько угодно — обработчик на документе живёт.
Открытый пункт помечается классом `nc-faq-on`, высота ответа ставится из `scrollHeight`
и пересчитывается на `resize`. Если родной обработчик всё-таки сработает, наш идёт
последним (делегирование, фаза всплытия) и всё равно выставит правильное состояние.

**Новый вид.** Вместо центрованного списка на 880 px — асимметричная вёрстка:
слева залипающий заголовок со счётчиком открытого вопроса (`01 — 04`),
справа пронумерованная картотека. Нумерация через CSS-счётчик, у раскрытого пункта
слева вырастает золотая черта, строка подсвечивается тёплым градиентом, знак «+»
доворачивается в минус, а текст ответа всплывает с задержкой, а не просто выезжает.
Первый вопрос открыт сразу — пока посетитель сам не кликнул.

**Разметка не тронута:** только классы, стили слоя и поведение. Тексты остаются
с родными `data-i18n`, поэтому переключение языка работает как раньше.

### 16. Инстаграм
Раскладка ваша, без изменений. Добавлена только стрелка «открыть»,
проявляющаяся в углу плитки при наведении.

### 17. Подвал
- Крупная марка «Nairi Country Club» с линейкой — она закрыла пустоту слева.
- **Карта Google затонирована под фон** фильтром: была ярко-белым пятном на тёмно-зелёном,
  теперь тёмная и своя.
- Герб увеличен.
- Ссылки подчёркиваются на наведении.
- Колонки выезжают по очереди.

### 18. Появления
Плитки галереи, лукбука, инстаграма и колонки подвала проявляются по очереди
с задержкой. Внутри колоночной кладки используется только прозрачность —
сдвиг и `clip-path` ломают перенос элементов между колонками.
Везде есть страховка: если наблюдатель не сработает, через 4,5 секунды показывается всё.

### 19. Мелочи
`text-wrap: pretty` для абзацев, видимая рамка фокуса для клавиатуры (доступность),
полное уважение к `prefers-reduced-motion`.

## Файлы слоя

```
assets/nairi-enhance.css   — стили (154 строки)
assets/nairi-enhance.js    — логика (≈200 строк)
```

Подключены двумя строками перед `</body>` в `index.html`.

## Как перенести в конструктор

Сайт собран конструктором (`dc-runtime`), который перерисовывает DOM после загрузки.
Слой это учитывает: он идемпотентен и через `MutationObserver` сам восстанавливается
после каждой перерисовки. Поэтому его достаточно вставить один раз —
скопируйте содержимое обоих файлов в блок кода перед `</body>`, либо положите файлы
рядом и добавьте:

```html
<link rel="stylesheet" href="assets/nairi-enhance.css">
<script src="assets/nairi-enhance.js" defer></script>
```

## Важно: две ловушки конструктора

### 1. Не вставлять узлы до того, как конструктор доинициализируется
Я на этом обжёгся дважды. Инициализация компонентов зависит от состава детей обёртки
`.nc-cursor-host`, и если вставить свой блок рядом **до** неё, компонент молча
не собирается — без единой ошибки в консоли.

- Вставил `<section>` перед `#map` — **карта осталась без меток**
  (`#map .nc-map-pt`: 6 в оригинале, 0 у меня). Замена `<section>` на `<div>` не помогла:
  дело не в теге, а в самом факте вставки до инициализации.
- Решение: `buildScene()` ждёт, пока появится `#map .nc-map-pt`, и только потом вставляет
  сцену. `extras()` вызывается повторно, так что блок появляется сразу, как только можно.

**Проверяйте после любой вставки:** `document.querySelectorAll('#map .nc-map-pt').length`
должно быть 6, и карусель лошадей должна листаться.

### 2. Не вставлять элементы внутрь секции лошадей

Карусель «Meet Our Horses» тоже опирается на состав детей своей секции.
Я на этом обжёгся: водяной знак был вставлен первым потомком `#horses` — и карусель
переставала листаться (ни стрелками, ни автоматически), причём молча, без ошибок в консоли.

Сейчас герб рисуется псевдоэлементом `#horses.nc-wm::before`, в DOM секции ничего
не добавляется. **Если будете дорабатывать слой — не вставляйте элементы внутрь
`#horses`.** Для фоновой графики используйте только CSS.


### 3. Внутри `#nc-herobg` нельзя считать координаты «по формуле»

Слой со словом NAIRI лежит внутри `#nc-herobg`, а этот контейнер живёт своей жизнью:
параллакс оригинального сайта его и сдвигает, и **масштабирует** (`matrix(1.12, …)`).
Поэтому `inset: 0` внутри него — это не прямоугольник секции героя, а пиксель смещения
не равен пикселю на экране.

Вычислять положение арифметикой здесь бесполезно: обработчик параллакса иногда
отрабатывает уже после нашего, и последний кадр прокрутки оставляет элемент сдвинутым.

Решение в `kineticTick()`: смещение **правится по факту** — смотрим, где слово оказалось
в прошлом кадре, и двигаем ровно на разницу, переведя её в единицы контейнера делением
на его масштаб. Если ошибка больше полпикселя, досчитываем ещё один кадр. Так нам
вообще не нужно знать, что творит параллакс.

## Версии ресурсов

Браузер упорно кеширует `nairi-enhance.css` и `.js`, поэтому в `index.html` к ним
добавлен `?v=34`. **Меняете файлы слоя — увеличьте номер**, иначе правки не доедут.

## Как убрать

Удалите эти две строки — сайт вернётся ровно к исходному виду.
Ни один ваш файл слой не редактирует.

## Что ещё стоит сделать

1. **Фото 640×853** — для полноэкранных блоков маловато. Оригиналы дадут заметный скачок.
2. **Видео 21 МБ** грузится целиком. Стоит пережать в WebM + MP4 по ~4–6 МБ
   и добавить `poster`, иначе на мобильном интернете герой долго пустой.
3. **Канонический адрес** в `<head>` указывает на `admin.luphar.org` — заменить на рабочий домен.

## v3 — «Old money» layer

Files: `assets/nairi-oldmoney.css` + `assets/nairi-oldmoney.js` (+ Google Fonts link), loaded after the enhance layer in `index.html`. Remove those lines to undo.

- **"The Gallop" chapter** (`#om-gallop`, inserted before `#horses`, not inside it). A pinned scene, about 5 screens of scrolling. A large horse runs along a line near the bottom of the screen, and each stride is tied to how far you scroll. Above it, three parts go by in turn. In each one a photo opens as a tall arched window: a small arch at the base grows up and out to full size. The photo then stays almost still, with only a very slow drift and zoom, and has a numbered caption (I · The Arena …). Its large Caslon headline and a smaller italic line cross the screen from right to left; the italic line trails slightly behind. The headline passes behind the photo and the italic line in front of it. In the second half the horse moves to the right and the whole scene shifts gradually from cream to racing green (passing through a warm olive), while the horse goes from green to cream. It ends on "Now, meet the horses." in the same green as the section below. The pin is manual (absolute → fixed → absolute), because `sticky` doesn't work here. Text, photos and timing for each part are in `SECTIONS`. Horse size is `displayH()`, the ground line is `.om-g__ground` / `.om-g__horse` in the CSS, and the colour change is in `sceneLoop()`.
- **Hero: an opening arch**. The hero is pinned for an extra screen of scrolling (`#top` is 230vh tall). The video starts as a tall arched window centred on the cream page. As you scroll, the arch widens until the video fills the screen (`clip-path: inset(... round ...)`, with a slight zoom-out of the video). The headline stays centred, and the subline and buttons appear as the arch opens. A "scroll to discover" seal turns at the bottom. Across the whole hero the navbar has no background (`html.om-in-hero`). Its text is dark while cream shows around the arch, and turns cream (with the cream crest) once the video fills the screen. After the hero it goes back to the normal cream bar. The earlier NAIRI word mask, the corner ticks, the hero crest and the location/time line from `nairi-enhance` are hidden while this mode is on. The old hero gradients are hidden too. Code: `heroBuild()` / `heroTick()`; styles are under `html.om-hero`.
- **Loader**: only the crest, no text. It comes into focus with a soft fade as the blur clears and the scale settles slightly. At about 2.3 s the crest flies along a gentle arc to its spot in the centre of the navbar (FLIP, Web Animations API), fading from dark to cream if the bar is dark. Meanwhile the cream loader lifts away upward like a curtain. The builder's own 2.5 s fade is overridden by the `html.om-pre` class. Code: `loaderIntro()`.
- **Meet Our Horses: from green back to cream**. Like the horse section, the colour changes across the whole screen at once as you scroll, with no gradient. The section starts in the green the horse section ends on, and as it rises the background, text and controls return to cream together. The finished horse section above (`is-end`) takes the same colour in step, and its cream horse and line fade out, so the two read as one screen changing colour with no seam. The navbar follows. Code: `stableBgTick()` (CSS variables on `#horses` and on the horse section's stage). The arched opening that follows opens in cream.
- **Meet Our Horses: simple, typographic**. Rectangular photos with no ornament (no arch, numerals or watermark). When the slide changes, the photo opens sideways and settles slowly. Then the breed (small caps), the name (large Fell), a single thin line and the italic description each appear from behind a mask, one after another. The arrows are thin, with an "03 / 04" count, and a thin line under the carousel fills up to the current horse. Nothing is inserted inside `#horses` (that breaks the carousel); `stableTick()` only marks the active slide with the `om-on` class and writes the count to `data-om-count`.
- **From the stable to the estate: the gate opens**. The dark estate scene after Meet Our Horses (`.nc-scene`) first appears as an arched opening in the cream of the stable section. As you scroll, the arch widens and its top lifts until the photo fills the frame; the scene's text appears as it opens. It is drawn with a pseudo-element: an arch border-radius plus a huge green box-shadow that acts as the wall, so nothing is inserted. The scene's crest watermark is hidden and the photo darkening is lighter. Code: `gateTick()`.
- **Explore the Estate (map)**. The map has no box now. As it scrolls into view it fades in, rising slightly while the blur clears, then the markers appear one by one. Markers are cream circles with a number in Fell and a thin gold ring; the hovered or selected one fills green. The constant pulsing is gone. The map label is in Fell small caps. The hover card uses the house fonts. The list is styled as an index: the number on the left, the name in large Fell, and on hover the name shifts right while a gold line draws underneath. Rows appear one after another. The 6 map points are untouched (checked).
- **Estate scene text**: a dark wash on the left, where the text sits, and along the bottom behind the figures; the right side of the photo stays clear. The quote is in Fell, and the paragraph and labels are brighter.
- **"View" over the gallery**: there is no separate badge. The site's own circle cursor smoothly grows to 64 px over a photo, fills with green and shows "View" in small Fell italic; on leaving the photo it shrinks back to a plain circle. The word comes from the translations (`data-view` on `#nc-cursor`).
- **The Gift of Nairi**: each gift is an engraved invitation card. The card face is green with the photo faintly beneath, a thin gold inset line, the crest and "Gift Invitation" in small caps, the title in Fell (two lines at most), and "Nairi Country Club · price" on one line. Below the card: an italic description and "Select" in small caps with an underline that draws out on hover. On hover the card lifts slightly, its photo comes forward and the gold line warms. The grid goes to 2 columns at ≤980 px and 1 column at ≤640 px.
- **FAQ — Questions, Answered**: the questions are in Fell with a small gold number, with thin lines between them, and a thin gold plus that turns into a minus. The open answer simply unfolds in Garamond: no box and no vertical bar. The big "01 — 04" counter is removed. Under the heading is a short italic line, "Plainly put, for first visits and returning guests alike." It is new copy with no translations, so it shows on the English site only. Any remaining builder text still in Cormorant (English) now also uses Fell.
- **Header**: a lighter bar. Experiences, Horses and Gallery on the left, the crest alone in the centre (no wordmark), language and a slim Book Now button on the right. Weather, clock, About and Reviews are hidden with CSS; the markup is untouched. Over dark sections (Meet Our Horses, the footer, the green half of the horse section, the marquee) the bar turns racing green with cream text and switches to the cream crest. `headerTick()` checks what the bar is over.
- **Smooth scrolling**: Lenis 1.1.13 from unpkg, desktop only. It pauses on its own while the lightbox or the menu is open.
- **Type**: IM Fell English (17th-century English printing type) for headings and italics, IM Fell English SC (true small capitals) for labels and the menu, EB Garamond for body text. Russian and Armenian follow the same hierarchy (IM Fell has no Cyrillic or Armenian, and fonts fall back per glyph). **Russian**: EB Garamond for headings and body, with true small caps (`font-variant-caps: all-small-caps`) for labels and the menu. **Armenian**: Noto Serif Armenian (variable). In the "couture" style: headings are hairline weight and extra-condensed (weight 150, `wdth` 62.5, slightly larger); the menu and labels are light, widely spaced capitals (weight 300, `wdth` 75); body text is light 300. ArmCoronet was tried and rejected as too hard to read. The builder's handwritten SHK Dzeragir is overridden.
- **Look**: parchment colours with paper grain and a vignette, square corners instead of pills, buttons with a double outline, cards framed with a hairline, a brass rule with a diamond above section titles, and an oxblood drop cap in About.
- **Motion**: headings rise word by word from under a mask, a Roman chapter numeral over each section, card photos open like a curtain, a brass reading-progress line runs along the top, and a green small-caps strip scrolls along with the page.
