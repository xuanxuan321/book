'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'

interface HealthData {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: string
  version: string
  environment: string
  responseTime: number
  services: {
    database: { status: string; latency: number; error: string | null }
    storage: { status: string; latency: number; error: string | null }
    auth: { status: string; latency: number; error: string | null }
  }
  system: {
    uptime: number
    memory: {
      rss: number
      heapTotal: number
      heapUsed: number
      external: number
    }
    platform: string
    nodeVersion: string
  }
}

export default function SystemStatus() {
  const { user } = useAuth()
  const [health, setHealth] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    fetchHealthData()
    const interval = setInterval(fetchHealthData, 30000) // Update every 30 seconds
    
    return () => clearInterval(interval)
  }, [])

  async function fetchHealthData() {
    try {
      const response = await fetch('/api/health')
      if (response.ok) {
        const data = await response.json()
        setHealth(data)
        setLastUpdated(new Date())
      }
    } catch (error) {
      console.error('Failed to fetch health data:', error)
    } finally {
      setLoading(false)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100'
      case 'degraded':
        return 'text-yellow-600 bg-yellow-100'
      case 'unhealthy':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  function formatBytes(bytes: number) {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  function formatUptime(seconds: number) {
    const days = Math.floor(seconds / (24 * 3600))
    const hours = Math.floor((seconds % (24 * 3600)) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`
    if (hours > 0) return `${hours}h ${minutes}m`
    return `${minutes}m`
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-lg">Loading system status...</div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">System Status</h1>
              <p className="text-gray-600 mt-2">
                Monitor system health and performance metrics
              </p>
              {lastUpdated && (
                <p className="text-sm text-gray-500 mt-1">
                  Last updated: {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>
            
            <div className="flex items-center space-x-3">
              <Button onClick={fetchHealthData} variant="outline">
                Refresh
              </Button>
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/dashboard'}
              >
                Back to Dashboard
              </Button>
            </div>
          </div>

          {health && (
            <div className="space-y-6">
              {/* Overall Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <span>Overall System Health</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(health.status)}`}>
                      {health.status.toUpperCase()}
                    </span>
                  </CardTitle>
                  <CardDescription>
                    System version {health.version} • Environment: {health.environment}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{health.responseTime}ms</div>
                      <div className="text-sm text-gray-600">Response Time</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{formatUptime(health.system.uptime)}</div>
                      <div className="text-sm text-gray-600">Uptime</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{formatBytes(health.system.memory.heapUsed)}</div>
                      <div className="text-sm text-gray-600">Memory Used</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{health.system.nodeVersion}</div>
                      <div className="text-sm text-gray-600">Node.js</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Services Status */}
              <Card>
                <CardHeader>
                  <CardTitle>Services Status</CardTitle>
                  <CardDescription>
                    Health status of external dependencies
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(health.services).map(([serviceName, service]) => (
                      <div key={serviceName} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className={`w-3 h-3 rounded-full ${
                            service.status === 'healthy' ? 'bg-green-500' :
                            service.status === 'degraded' ? 'bg-yellow-500' : 'bg-red-500'
                          }`} />
                          <div>
                            <h3 className="font-medium text-gray-900 capitalize">
                              {serviceName.replace('_', ' ')}
                            </h3>
                            {service.error && (
                              <p className="text-sm text-red-600">{service.error}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(service.status)}`}>
                            {service.status}
                          </span>
                          <div className="text-xs text-gray-500 mt-1">
                            {service.latency}ms
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* System Resources */}
              <Card>
                <CardHeader>
                  <CardTitle>System Resources</CardTitle>
                  <CardDescription>
                    Memory usage and system information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Memory Usage</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">RSS:</span>
                          <span className="text-sm font-medium">{formatBytes(health.system.memory.rss)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Heap Total:</span>
                          <span className="text-sm font-medium">{formatBytes(health.system.memory.heapTotal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Heap Used:</span>
                          <span className="text-sm font-medium">{formatBytes(health.system.memory.heapUsed)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">External:</span>
                          <span className="text-sm font-medium">{formatBytes(health.system.memory.external)}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">System Info</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Platform:</span>
                          <span className="text-sm font-medium">{health.system.platform}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Node Version:</span>
                          <span className="text-sm font-medium">{health.system.nodeVersion}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Environment:</span>
                          <span className="text-sm font-medium">{health.environment}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Uptime:</span>
                          <span className="text-sm font-medium">{formatUptime(health.system.uptime)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}