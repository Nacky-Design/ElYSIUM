# ELYSIUM · Видео первого экрана

Источник — site/assets/hero.png, 1920 × 1080. Установи его в первый и последний кадры. 10 секунд, 16:9, 1080p, один план, без звука. В генераторе с управлением камерой выбери фиксированную камеру. В проекте оставь текст и кнопки отдельным слоем HTML.

## Prompt

A single locked-off white studio portrait, seamless living photograph loop. Both adult women stay exactly where they are on the right, chest up. Left half stays featureless white. Only tiny independent candid movements. Natural breathing and occasional soft blinks at different times. The woman with loose hair briefly looks just off camera and returns to the lens with a subtle relaxed closed-mouth smile. A little later the woman with tied hair glances to one side with her eyes and gently smiles, then looks back. A faint shift of shoulders. Return naturally to the opening poses. Preserve both identities, outfits, lilac rim light, white background and soft fade to white at the bottom. Static tripod, fixed framing and exposure.

## Negative prompt

camera movement, zoom, reframing, cuts, synchronised posing, talking, laughter, exaggerated facial movements, face changes, wind, hands entering shot, objects, letters, logos, captions, flicker

## Приёмка

Проверь начало, середину и стык на трёх повторах. Обе девушки сохраняют лица и пропорции, моргают в разное время. Камера и белый фон неподвижны. Взгляд ненадолго уходит от объектива. Улыбка остаётся мягкой. Слева свободное место, снизу плавное растворение без серой плашки. На мобильном проверь, что видны оба лица.

## Подготовка для сайта

Для подходящего H.264 просто скопируй исходник под именем site/assets/hero.mp4. Для другого кодека или слишком тяжёлого файла запусти из корня пакета следующую команду с исходным Full HD в input.mp4.

```bash
ffmpeg -i input.mp4 -an -c:v libx264 -pix_fmt yuv420p -preset slow -crf 19 -movflags +faststart site/assets/hero.mp4
```

Перезагрузи site/index.html. Если включено уменьшение движения или экономия трафика, останется постер.
