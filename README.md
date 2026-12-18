# База знаний PoE 2 · Фарм на Т15

[План фарма](https://krovorgen.github.io/poe2-loot/#t15) · [Атлас и мастера](https://krovorgen.github.io/poe2-loot/#atlas) · [Лут-фильтр](https://krovorgen.github.io/poe2-loot/#loot-filter)

## Переход на Uber Endgame

[План Снайпера](https://krovorgen.github.io/poe2-loot/#uber-endgame) открывается из шапки сайта по ссылке «Uber Endgame» и из оглавления. На главной второй кнопки нет. В основе — [Uber Endgame от Fubgun](https://mobalytics.gg/poe-2/builds/lightning-arrow-farmer-fubgun?weaponSet=set1&ws-ngf5-f7d82102-7e77-4a44-ad24-33b67e8ae7bf=activeVariantId%2C4). Версия с редким поясом рассчитана на два комплекта оружия.

[Покупки](https://krovorgen.github.io/poe2-loot/#uber-gear) и [дорогие улучшения](https://krovorgen.github.io/poe2-loot/#uber-late) расположены по порядку. В [камнях](https://krovorgen.github.io/poe2-loot/#uber-skills) каждая строка раскрывает итоговую связку. Иконки предметов и камней из [PoE2DB](https://poe2db.tw/ru/) хранятся в `assets/uber/`. Изображение шлема показывает пример базы.

При обновлении сверяй выбранную вкладку, дерево, экспорт связок, требования вещей и цены в текущей лиге. В `uber.js` список `sockets` задаёт связку, а `buy` — только недостающие камни. Умение от лука и перенесённые поддержки повторно не оплачиваются. Сверяй количество и стоимость расходников с [poe.ninja](https://poe.ninja/poe2/economy/conquerorsofwraeclast/uncut-gems) и текстом в `index.html`. Гнёзда учитывай отдельно.

В [калькуляторе](https://krovorgen.github.io/poe2-loot/#uber-refund) используй [стоимость возврата по уровням](https://poe2db.tw/ru/Gold) из таблицы Gold Respec. Цены вещей указаны на дату проверки. Ежедневная сборка лут-фильтра их не меняет.

Публикуй только общую схему. Профили, экспорты персонажей, их экипировку и персональные расчёты храни вне этого репозитория.

## T15 Expedition

У проекта есть собственный лут-фильтр **T15 Expedition** на базе [NeverSink 6 Uber Plus Strict](https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/releases/tag/1.0.1a). Он настроен для Больших экспедиций, Бездны, Разлома и верховных боссов.

1. Войди на официальный сайт и открой [T15 Expedition в PoE 2](https://ru.pathofexile.com/item-filter/PjjoWytL).
2. Нажми **«Отслеживать»**. Владелец фильтра может пропустить этот шаг.
3. Выбери **T15 Expedition** в игре в разделе «Настройки → Игра». После публикации новой версии перезагрузи фильтр в игре.

Фильтр показывает все уникальные предметы. У дорогих и дешёвых уникальных вещей на одной базе может быть одинаковый сигнал. Рыночную цену конкретного набора свойств редкой вещи фильтр определить не может.

## Когда обновляются цены

[GitHub Actions](https://github.com/krovorgen/poe2-loot/actions/workflows/loot.yml) запускает пересчёт по ценам [poe.ninja](https://poe.ninja/poe2/economy/conquerorsofwraeclast/currency) каждый день в **11:00 по Казахстану**. В 11:25 повторный запуск проверяет публикацию и при необходимости пересобирает файл. При ошибке проверки рынка или правил сохраняется предыдущая сборка.

**Версию по подписке автор публикует отдельно.** На [странице фильтра](https://krovorgen.github.io/poe2-loot/#loot-filter) видны дата проверки цен и результат теста. Там же можно [скачать последнюю сборку](https://krovorgen.github.io/poe2-loot/filters/T15-Expedition.filter).

## Как проверить изменения

Постоянные правила находятся в [T15-Expedition.filter](filters/T15-Expedition.filter). Сборщик заменяет блок между `# BEGIN DAILY PRICES` и `# END DAILY PRICES`. Ценовые правила меняй в [build.py](.github/loot/build.py). При смене лиги проверь [источник цен](.github/loot/market.py) и ссылки на рынок.

Запусти команды из корня репозитория. Первая запускает тесты без сети. Вторая запрашивает цены на poe.ninja и после проверки перезаписывает локальные файлы фильтра и его описания.

```sh
python3 -B -m unittest discover -s .github/loot
python3 -B .github/loot/build.py
```

Публикуй файл фильтра и [latest.json](filters/latest.json) одним коммитом. Дата, размер и SHA-256 в описании относятся к сборке на сайте. Совместимость с клиентом отдельно проверяет редактор PoE 2.
