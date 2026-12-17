<?php return [
 'token'=>env('WHATSAPP_TOKEN'),
 'phone_number_id'=>env('PHONE_NUMBER_ID'),
 'verify_token'=>env('VERIFY_TOKEN','omrah-almuqim-verify'),
 'admin_phone'=>env('ADMIN_PHONE','966535886495'),
 /* سر توقيع ميتا: لو متحدد، كل طلب ويبهوك لازم يكون موقّع بـ X-Hub-Signature-256 */
 'app_secret'=>env('WHATSAPP_APP_SECRET'),
 /* بديل مؤقت لما السر مش متحدد: توكن مشترك يتحدد في .env ويتبعت في X-Webhook-Token */
 'webhook_token'=>env('WHATSAPP_WEBHOOK_TOKEN'),
];
