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

## SSH-ключ автодеплоя

Workflow `.github/workflows/deploy.yml` запускается после push в `main` и подключается к московскому FirstVDS по SSH. Параметры подключения хранятся в repository secrets GitHub.

| Secret | Назначение |
| --- | --- |
| `SSH_HOST` | `185.43.7.217` |
| `SSH_PORT` | `22` |
| `SSH_USER` | `root` |
| `SSH_PRIVATE_KEY` | Приватная часть отдельного Ed25519-ключа автодеплоя ТРЦ |

Публичная часть ключа добавлена в `/root/.ssh/authorized_keys` с ограничениями OpenSSH.

```text
restrict,command="/root/.ssh/trc-galactica-deploy.sh" ssh-ed25519 <публичная-часть-ключа> ai-mall-search-deploy-20261202
```

`restrict` отключает проброс портов, агента и X11, выделение PTY и выполнение пользовательского `~/.ssh/rc`. Опция `command` принудительно запускает серверный скрипт при подключении с этим ключом. Скрипт выполняет фиксированный набор команд от `root`; содержимое присланной SSH-команды доступно как `SSH_ORIGINAL_COMMAND`, а скрипт его игнорирует.

Скрипт `/root/.ssh/trc-galactica-deploy.sh` принадлежит `root:root` и имеет права `700`.

```bash
#!/bin/bash
set -euo pipefail
cd /var/www/trc-galactica.za-vod.ru
git pull --ff-only origin main
docker compose up -d --build
docker compose ps app
```

Таким образом, команды фактического деплоя задаются серверным скриптом. При изменении процесса выкладки нужно согласованно обновить скрипт и workflow.

### Замена SSH_PRIVATE_KEY

1. Создайте новую пару Ed25519-ключей в локальном PowerShell. Используйте отдельное имя файла, например с датой замены. Введите пустую passphrase для автоматического запуска GitHub Actions.

   ```powershell
   ssh-keygen -t ed25519 -C "ai-mall-search-deploy-YYYYMMDD" -f "$env:USERPROFILE\.ssh\ai_mall_search_deploy_YYYYMMDD"
   ```

2. Через административный SSH-доступ добавьте новую публичную часть из файла `.pub` в `/root/.ssh/authorized_keys`. Предварительно сохраните резервную копию файла. Добавляйте строку с теми же `restrict,command="/root/.ssh/trc-galactica-deploy.sh"`. Сохраните старую строку ключа до успешной проверки нового деплоя.

3. В репозитории GitHub откройте **Settings → Secrets and variables → Actions → Repository secrets → SSH_PRIVATE_KEY → Edit**. Вставьте полное содержимое нового приватного ключа, включая строки `BEGIN OPENSSH PRIVATE KEY` и `END OPENSSH PRIVATE KEY`, и сохраните.

   Через GitHub CLI из PowerShell можно передать файл напрямую, сохранив переводы строк ключа. Подставьте имя созданного файла.

   ```powershell
   cmd /c 'gh secret set SSH_PRIVATE_KEY --repo cossackgh/ai-mall-search < "%USERPROFILE%\.ssh\ai_mall_search_deploy_YYYYMMDD"'
   ```

4. В GitHub Actions выберите нужный запуск **Deploy to server** и нажмите **Re-run failed jobs**. Для ранее успешного запуска используйте **Re-run all jobs**. Дождитесь статуса `success`, проверьте коммит на сервере, `docker compose ps app` и ответ ассистента на сайте. Проверка новым ключом через `ssh` также запускает деплой, поскольку для него задана принудительная команда.

5. После успешной проверки удалите из `/root/.ssh/authorized_keys` только строку предыдущего ключа ТРЦ, сверив её публичную часть или отпечаток. Остальные строки сохраняются.

Приватный ключ хранится в локальном файле и GitHub secret. В репозитории используются только инструкции и шаблоны. [Настройки secrets репозитория](https://github.com/cossackgh/ai-mall-search/settings/secrets/actions)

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
