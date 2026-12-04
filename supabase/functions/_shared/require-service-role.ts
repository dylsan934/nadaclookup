// Shared auth helper: require the exact service role key in the Authorization header.
// Returns null if authorized, or a Response (401/403) to return immediately.

export function requireServiceRole(
  req: Request,
  corsHeaders: Record<string, string> = {}
): Response | null {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  const token = authHeader.slice('Bearer '.length).trim()

  // Only the exact server-held service key is accepted. Decoded JWT claims are
  // never trusted because their signature is not verified here.
  const serviceKeyEnv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
  if (!serviceKeyEnv || token !== serviceKeyEnv) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  return null
}
