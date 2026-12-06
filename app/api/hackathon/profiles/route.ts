import { NextResponse } from 'next/server'
import { getAdmin } from '@/lib/supabase/admin'


// GET /api/hackathon/profiles — public list of all hacker profiles
export async function GET() {
  const admin = getAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Service unavailable' }, { status: 503 })
  }

  const { data, error } = await admin
    .from('hackmate_profiles')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
