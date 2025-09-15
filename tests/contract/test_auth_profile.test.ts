import { describe, it, expect } from '@jest/globals'
import { NextRequest } from 'next/server'

// Import the API route handler that doesn't exist yet
// This import will fail initially - that's expected for TDD
import { GET } from '@/app/api/auth/profile/route'

describe('GET /api/auth/profile - Contract Test', () => {
  it('should return user profile for authenticated user', async () => {
    // Mock authenticated request
    const request = new NextRequest('http://localhost:3000/api/auth/profile', {
      headers: {
        'Authorization': 'Bearer valid-jwt-token'
      }
    })

    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({
      id: expect.any(String),
      email: expect.any(String),
      name: expect.any(String),
      subscription_tier: expect.stringMatching(/^(free|pro|enterprise)$/),
      created_at: expect.any(String)
    })
  })

  it('should return 401 for unauthenticated request', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/profile')

    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data).toEqual({
      error: 'unauthorized',
      message: expect.any(String)
    })
  })

  it('should return 401 for invalid token', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/profile', {
      headers: {
        'Authorization': 'Bearer invalid-token'
      }
    })

    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data).toEqual({
      error: 'unauthorized', 
      message: expect.any(String)
    })
  })

  it('should validate response schema structure', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/profile', {
      headers: {
        'Authorization': 'Bearer valid-jwt-token'
      }
    })

    const response = await GET(request)
    const data = await response.json()

    if (response.status === 200) {
      // Validate required fields
      expect(data).toHaveProperty('id')
      expect(data).toHaveProperty('email')
      expect(data).toHaveProperty('name')
      expect(data).toHaveProperty('subscription_tier')
      expect(data).toHaveProperty('created_at')
      
      // Validate field types
      expect(typeof data.id).toBe('string')
      expect(typeof data.email).toBe('string')
      expect(typeof data.name).toBe('string')
      expect(['free', 'pro', 'enterprise']).toContain(data.subscription_tier)
      expect(typeof data.created_at).toBe('string')
      
      // Validate email format
      expect(data.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
      
      // Validate name length
      expect(data.name.length).toBeGreaterThanOrEqual(2)
      expect(data.name.length).toBeLessThanOrEqual(100)
    }
  })
})