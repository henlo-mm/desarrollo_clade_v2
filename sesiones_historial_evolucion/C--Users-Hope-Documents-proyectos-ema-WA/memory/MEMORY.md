# Project Memory: ema-WA (WhatsApp Platform)

## Stack
- Backend: Node.js + Express + Sequelize (MySQL)
- Frontend: (separate dir)
- Realtime: Socket.IO
- Meta WhatsApp Cloud API

## Key Architecture: WhatsAppLine vs PhoneLine

### WhatsAppLine (whatsapp_lines table)
- Represents the WABA (WhatsApp Business Account) – one per company/WABA
- Holds API credentials: `app_id`, `business_account_id`, `phone_number_id`, `access_token`, `webhook_secret`
- Used ONLY for: credentials, automation rules scope (AutomationRule.line_id), socket rooms, backward-compat DB line_id

### PhoneLine (phone_lines table)
- Individual phone numbers under a WABA (`waba_id` FK → WhatsAppLine.business_account_id)
- Holds business config: `business_hours`, `welcome_message`, `auto_reply_message`, `out_of_hours_message`, etc.
- Primary business entity – webhook resolves this first
- Linked to WhatsAppLine via: `PhoneLine.waba_id === WhatsAppLine.business_account_id`

## Webhook Flow (post-refactor)
1. `metadata.phone_number_id` → find **PhoneLine** (primary)
2. `PhoneLine.waba_id` → find **WhatsAppLine** (for credentials only)
3. All business logic uses PhoneLine (hours, messages, etc.)
4. `line_id` in DB = WhatsAppLine.id (backward compat); `phone_line_id` = PhoneLine.id (new)

## DB Schema Notes
- `messages` table: `line_id` (FK→whatsapp_lines), `phone_line_id` (FK→phone_lines, nullable, added via migration 20260302)
- `conversation_assignments` table: `line_id` (FK→whatsapp_lines), `phone_line_id` (FK→phone_lines, nullable, added via migration 20260302)
- `AutomationRule.line_id` → still WhatsAppLine (AutomationService uses WhatsAppLine.findByPk)

## Migration files location
`backend/migrations/sequelize/` — Sequelize CLI CJS format

## Key Service Files
- `backend/src/services/WebhookService.js` – webhook processing
- `backend/src/services/MessageService.js` – CRUD for messages
- `backend/src/services/AutomationService.js` – automation rules (uses WhatsAppLine.id)
- `backend/src/models/sequelize/associations.js` – all Sequelize associations
