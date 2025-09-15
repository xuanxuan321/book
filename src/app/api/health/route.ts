import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    services: {
      database: { status: 'unknown', latency: 0, error: null },
      storage: { status: 'unknown', latency: 0, error: null },
      auth: { status: 'unknown', latency: 0, error: null }
    },
    system: {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      platform: process.platform,
      nodeVersion: process.version
    }
  }

  try {
    // Test database connection
    const dbStart = Date.now()
    const { error: dbError } = await supabase
      .from('users')
      .select('count')
      .limit(1)
      .single()
    
    health.services.database.latency = Date.now() - dbStart
    if (dbError && dbError.code !== 'PGRST116') { // PGRST116 is "not found" which is OK for health check
      health.services.database.status = 'unhealthy'
      health.services.database.error = dbError.message
      health.status = 'degraded'
    } else {
      health.services.database.status = 'healthy'
    }

    // Test auth service
    const authStart = Date.now()
    try {
      const { data: { session } } = await supabase.auth.getSession()
      health.services.auth.latency = Date.now() - authStart
      health.services.auth.status = 'healthy'
    } catch (authError: any) {
      health.services.auth.latency = Date.now() - authStart
      health.services.auth.status = 'unhealthy'
      health.services.auth.error = authError.message
      health.status = 'degraded'
    }

    // Test storage service
    const storageStart = Date.now()
    try {
      const { data, error: storageError } = await supabase
        .storage
        .listBuckets()
      
      health.services.storage.latency = Date.now() - storageStart
      if (storageError) {
        health.services.storage.status = 'unhealthy'
        health.services.storage.error = storageError.message
        health.status = 'degraded'
      } else {
        health.services.storage.status = 'healthy'
      }
    } catch (storageError: any) {
      health.services.storage.latency = Date.now() - storageStart
      health.services.storage.status = 'unhealthy'
      health.services.storage.error = storageError.message
      health.status = 'degraded'
    }

  } catch (error: any) {
    health.status = 'unhealthy'
    console.error('Health check error:', error)
  }

  const totalLatency = Date.now() - startTime
  
  const statusCode = health.status === 'healthy' ? 200 : 
                    health.status === 'degraded' ? 200 : 503

  return NextResponse.json({
    ...health,
    responseTime: totalLatency
  }, { status: statusCode })
}