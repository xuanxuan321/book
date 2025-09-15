import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

export async function GET(request: NextRequest) {
  try {
    // Extract Bearer token from Authorization header
    const authorization = request.headers.get('authorization')
    
    if (!authorization) {
      return NextResponse.json(
        { error: 'unauthorized', message: 'Authorization header is required' },
        { status: 401 }
      )
    }

    const token = authorization.replace('Bearer ', '')
    
    if (!token || authorization === token) {
      return NextResponse.json(
        { error: 'unauthorized', message: 'Invalid authorization format. Use Bearer <token>' },
        { status: 401 }
      )
    }

    // Validate token with Supabase
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'unauthorized', message: 'Invalid or expired token' },
        { status: 401 }
      )
    }

    // Get user profile from our users table
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, name, subscription_tier, created_at')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      // If user not found in our table, create profile from auth user
      if (profileError?.code === 'PGRST116') { // Not found
        const newProfile: Database['public']['Tables']['users']['Insert'] = {
          id: user.id,
          email: user.email!,
          name: user.user_metadata?.name || user.email!.split('@')[0],
          subscription_tier: 'free'
        }

        const { data: createdProfile, error: createError } = await supabase
          .from('users')
          .insert(newProfile)
          .select('id, email, name, subscription_tier, created_at')
          .single()

        if (createError) {
          return NextResponse.json(
            { error: 'internal_error', message: 'Failed to create user profile' },
            { status: 500 }
          )
        }

        return NextResponse.json(createdProfile)
      }

      return NextResponse.json(
        { error: 'internal_error', message: 'Failed to fetch user profile' },
        { status: 500 }
      )
    }

    return NextResponse.json(profile)

  } catch (error) {
    console.error('Profile API error:', error)
    return NextResponse.json(
      { error: 'internal_error', message: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}