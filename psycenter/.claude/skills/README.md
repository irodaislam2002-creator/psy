# Локально подключённые скиллы

| Папка | Источник | Назначение |
|---|---|---|
| `unslop/` | https://github.com/theclaymethod/unslop (MIT) | Чистка текстов от «AI-слопа»: копирайт сайта, ответы ассистента, документация |
| `design-taste-frontend/` | https://github.com/Leonxlnx/taste-skill, сайт https://www.tasteskill.dev/ | Правила антислоп-дизайна: система, копирайт, hover/hero-анимации, проверки gate |

Из `design-taste-frontend` не скопированы тяжёлые ассеты, которые нужны только tech-сайтам:
`assets/photos/img`, `assets/objects`, `assets/scenes`. Для психологического центра они не используются.
Чтобы вернуть, скопируйте их из репозитория taste-skill, `skills/taste-skill/assets/`.

Скиллы читаются Claude Code из `.claude/skills/` проекта. Конфликты с ТЗ заказчика:
сначала ТЗ (GSAP/motion-анимации, выбранный стиль «ОПОРА»), затем правила скилла.
