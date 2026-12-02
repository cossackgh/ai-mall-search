# Деплой и обслуживание

## Сервер
- **URL:** https://trc-galactica.za-vod.ru
- **GitHub:** `git@github.com:cossackgh/ai-mall-search.git`

---

## Первый деплой

```bash
git clone git@github.com:cossackgh/ai-mall-search.git /var/www/trc-galactica.za-vod.ru
cd /var/www/trc-galactica.za-vod.ru

# Создать .env.local по образцу .env.example и указать ключ Ollama Cloud
nano .env.local

# Запустить приложение
docker compose up -d --build
```

Проверить:
```bash
docker compose ps
curl http://localhost:3044
```

Подключить nginx:
```bash
cp nginx.conf /etc/nginx/sites-available/trc-galactica
ln -s /etc/nginx/sites-available/trc-galactica /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

Получить SSL-сертификат (certbot сам добавит HTTPS блок):
```bash
certbot --nginx -d trc-galactica.za-vod.ru
```

---

## Пересборка после изменений в коде

```bash
cd /var/www/trc-galactica.za-vod.ru
git pull origin main
docker compose up -d --build
```

---

## Замена API-ключа Ollama Cloud

Получите новый ключ в аккаунте Ollama Cloud. [Настройки API-ключей](https://ollama.com/settings/keys)

Обновите `OLLAMA_API_KEY` в серверном `.env.local`.

```bash
cd /var/www/trc-galactica.za-vod.ru
nano .env.local
```

После сохранения **пересоздайте контейнер `app`** из существующего образа. Compose передаёт значения из `.env.local` при создании контейнера. Команда `docker compose restart` сохраняет старое окружение.

```bash
docker compose up -d --no-deps --force-recreate --no-build app
docker compose ps app
```

Проверьте, что ассистент на сайте отвечает на вопрос о стоимости парковки.

---

## Проверка состояния

```bash
# Контейнер запущен?
docker compose ps

# Логи (последние 50 строк)
docker compose logs --tail 50

# Слушает ли порт?
ss -tlnp | grep 3044
```

---

## Структура .env.local на сервере

Контейнер сайта на московском FirstVDS обращается напрямую к Ollama Cloud. Приложение добавляет `/v1/chat/completions` к базовому адресу.

```dotenv
OLLAMA_BASE_URL=https://ollama.com
OLLAMA_MODEL=gemma4:31b
OLLAMA_API_KEY=your_ollama_cloud_api_key_here
```

---

## Обновить nginx.conf

```bash
cp /var/www/trc-galactica.za-vod.ru/nginx.conf /etc/nginx/sites-available/trc-galactica
nginx -t && systemctl reload nginx
```
