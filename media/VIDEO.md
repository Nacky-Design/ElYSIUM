# ELYSIUM · видео для хиро v4

В site/index.html подключён site/assets/hero.mp4. Формат H.264, 1920 × 1080 после масштабирования Lanczos, 24 кадра в секунду, 6,75 секунды без звука. Использована первая часть генерации до движения бровей, с интерполяцией и обратным ходом для петли. Не накладывать дополнительное движение камеры.

Оригинал media/wan-original.mp4 получен через https://huggingface.co/spaces/multimodalart/wan-2-2-first-last-frame. Исходные размеры 848 × 480, 81 кадр. Кадр site/assets/hero.png использован в начале и конце. Параметры генерации — 5 секунд, 8 шагов, guidance 1 и 1, seed 334814948. Проверить качество на реальном экране перед публикацией.

## Промпт
prompt="Locked-off white studio medium portrait of two adult women on the right. They stand calmly, moving naturally and independently. The woman with loose hair glances aside for a moment, turns back and smiles gently at the lens. The woman with tied hair blinks and smiles a little later, slightly shifting her shoulders. Subtle breathing. Realistic facial expressions. Steady lighting and stationary camera. Keep the left half completely empty white. Return to initial pose."
neg="moving camera, zoom, exaggerated expressions, motionless, talking, dancing, new people, changed clothing, distorted faces, distorted eyes, face swap, hands, subtitles, text, cut, jitter, grey background"
