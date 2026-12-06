import { NextRequest, NextResponse } from 'next/server'
import { getAdmin } from '@/lib/supabase/admin'


async function verifyToken(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await admin.auth.getUser(token)
  return user ?? null
}

// GET /api/hackathon/profiles/me — get own profile
export async function GET(req: NextRequest) {
  const admin = getAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Service unavailable' }, { status: 503 })
  }

  const user = await verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await admin
    .from('hackmate_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (error && error.code !== 'PGRST116') {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json(data ?? null)
}

// PUT /api/hackathon/profiles/me — upsert own profile
export async function PUT(req: NextRequest) {
  const admin = getAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Service unavailable' }, { status: 503 })
  }

  const user = await verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { name, role, skills, looking_for, links, hackathon } = body

  if (!name || !role || !Array.isArray(skills) || skills.length === 0) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Sanitise links: only keep known keys with string values
  const sanitisedLinks: Record<string, string> = {}
  const allowedLinkKeys = ['github', 'portfolio', 'linkedin', 'twitter', 'other']
  if (links && typeof links === 'object') {
    for (const key of allowedLinkKeys) {
      if (typeof links[key] === 'string' && links[key].trim()) {
        sanitisedLinks[key] = links[key].trim()
      }
    }
  }

  const { data, error } = await admin
    .from('hackmate_profiles')
    .upsert({
      user_id: user.id,
      name: name.trim(),
      role,
      skills,
      looking_for: looking_for || null,
      links: sanitisedLinks,
      hackathon: hackathon || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
