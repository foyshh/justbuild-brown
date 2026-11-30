// Meta Conversions API for Just Build enquiries (prepared 30 Nov 2026, OFF until
// META_CAPI_ENABLED=true). Called by a Supabase Database Webhook on public.enquiries
// (INSERT and UPDATE). See README.md in this folder for setup.
//
//  INSERT -> "Lead" (same event_id as the browser Pixel's Lead, so Meta counts it once)
//  UPDATE where Steve changes the outcome in his dashboard ->
//     qualified -> "QualifiedLead",  won -> "WonProject"   (lost is not sent)
//
// Personal data is SHA-256 hashed here before it leaves Supabase. The access token
// lives only in Supabase secrets, never in the repository.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const env = (k: string, d = '') => Deno.env.get(k) ?? d;
const GRAPH = env('META_GRAPH_VERSION', 'v24.0');

async function sha256(v: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const norm = (v: unknown) => String(v ?? '').trim().toLowerCase();
const phone = (v: unknown) => { let d = String(v ?? '').replace(/\D/g, ''); if (d.length === 8) d = '65' + d; return d.length >= 8 ? d : ''; };

async function userData(r: Record<string, unknown>) {
  const parts = norm(r.name).split(/\s+/).filter(Boolean);
  const u: Record<string, unknown> = { external_id: [await sha256(String(r.id))] };
  if (norm(r.email)) u.em = [await sha256(norm(r.email))];
  if (phone(r.phone)) u.ph = [await sha256(phone(r.phone))];
  if (parts[0]) u.fn = [await sha256(parts[0])];
  if (parts.length > 1) u.ln = [await sha256(parts[parts.length - 1])];
  u.country = [await sha256('sg')];
  if (r.fbc) u.fbc = r.fbc;          // click id: sent as-is, never hashed
  if (r.fbp) u.fbp = r.fbp;
  if (r.user_agent) u.client_user_agent = r.user_agent;
  return u;
}

async function send(events: unknown[]) {
  const body: Record<string, unknown> = { data: events };
  if (env('META_TEST_EVENT_CODE')) body.test_event_code = env('META_TEST_EVENT_CODE');
  const res = await fetch(`https://graph.facebook.com/${GRAPH}/${env('META_PIXEL_ID')}/events?access_token=${encodeURIComponent(env('META_CAPI_TOKEN'))}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`Meta ${res.status}: ${text}`);
  return text;
}

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== env('WEBHOOK_SECRET') || !env('WEBHOOK_SECRET')) return new Response('forbidden', { status: 403 });
  if (env('META_CAPI_ENABLED') !== 'true') return new Response('disabled');
  const { type, table, record: r, old_record: old } = await req.json();
  if (table !== 'enquiries' || !r) return new Response('ignored');

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const createdSec = Math.floor(new Date(String(r.created_at)).getTime() / 1000);
  const now = Math.floor(Date.now() / 1000);

  try {
    if (type === 'INSERT' && !r.meta_lead_sent_at) {
      await send([{
        event_name: 'Lead', event_time: createdSec, event_id: String(r.id), action_source: 'website',
        event_source_url: r.source_url || 'https://justbuild.com.sg/contact.html',
        user_data: await userData(r), custom_data: { content_category: r.project_type },
      }]);
      await db.from('enquiries').update({ meta_lead_sent_at: new Date().toISOString() }).eq('id', r.id);
      return new Response('lead sent');
    }
    const name = ({ qualified: 'QualifiedLead', won: 'WonProject' } as Record<string, string>)[String(r.lead_status)];
    if (type === 'UPDATE' && name && old && old.lead_status !== r.lead_status) {
      await send([{
        event_name: name, event_time: now, event_id: `${r.id}-${r.lead_status}`, action_source: 'system_generated',
        user_data: await userData(r), custom_data: { content_category: r.project_type, lead_event_source: 'Just Build dashboard' },
      }]);
      await db.from('enquiries').update({ meta_status_sent_at: new Date().toISOString() }).eq('id', r.id);
      return new Response(`${name} sent`);
    }
    return new Response('nothing to send');
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 500 });
  }
});
