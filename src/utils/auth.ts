import { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function getAuthenticatedUser(request: NextRequest) {
  const authorization = request.headers.get('authorization')
  
  if (!authorization) {
    return { user: null, error: 'Authorization header is required' }
  }

  const token = authorization.replace('Bearer ', '')
  
  if (!token || authorization === token) {
    return { user: null, error: 'Invalid authorization format. Use Bearer <token>' }
  }

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return { user: null, error: 'Invalid or expired token' }
    }

    return { user, error: null }
  } catch (error) {
    return { user: null, error: 'Authentication failed' }
  }
}

export function unauthorizedResponse(message: string) {
  return Response.json(
    { error: 'unauthorized', message },
    { status: 401 }
  )
}

export function validationErrorResponse(message: string, fieldErrors: Record<string, string[]> = {}) {
  return Response.json(
    { error: 'validation_error', message, field_errors: fieldErrors },
    { status: 400 }
  )
}

export function notFoundResponse(message: string) {
  return Response.json(
    { error: 'not_found', message },
    { status: 404 }
  )
}

export function internalErrorResponse(message: string = 'An unexpected error occurred') {
  return Response.json(
    { error: 'internal_error', message },
    { status: 500 }
  )
}