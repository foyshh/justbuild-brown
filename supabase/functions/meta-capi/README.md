# Meta Conversions API (server side): prepared, switched OFF

Sends each website enquiry to Meta from Supabase as a `Lead`, and later the outcome Steve
picks in his dashboard (`QualifiedLead`, `WonProject`). This helps Meta find people like
the ones who became real projects. Switch it on once enquiries arrive regularly (a few a week).

## Before switching on
1. Run `supabase/meta-leads.sql` (adds phone, fbc/fbp, outcome columns). Done once.
2. Events Manager > Just Build dataset > Settings > Conversions API > Generate access token.
   Foyshal generates it. Put it only in Supabase secrets, never in this repo or a chat.
3. Supabase > Edge Functions > Deploy `meta-capi` (with "Verify JWT" off; the webhook secret protects it).
   Secrets: `META_PIXEL_ID`, `META_CAPI_TOKEN`, `WEBHOOK_SECRET` (any long random string),
   optional `META_TEST_EVENT_CODE` (from Events Manager > Test events) and `META_GRAPH_VERSION`.
4. Supabase > Database > Webhooks > new: table `enquiries`, events INSERT + UPDATE,
   HTTP POST to the function URL, header `x-webhook-secret: <WEBHOOK_SECRET>`.
5. Test with `META_TEST_EVENT_CODE` set and `META_CAPI_ENABLED=true`: send one test enquiry,
   check Test events shows the Lead from both Browser and Server, "Deduplicated".
6. Remove `META_TEST_EVENT_CODE`. Check Event Match Quality after 48 hours.

## Turning it off
Set `META_CAPI_ENABLED` to anything other than `true`. The website form keeps working either way.
