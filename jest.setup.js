import '@testing-library/jest-dom'

// Polyfill for Web APIs in Node.js test environment
const { Request, Response, Headers, fetch } = require('undici')

global.Request = Request
global.Response = Response
global.Headers = Headers
global.fetch = fetch

// Mock Supabase for tests
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn()
    },
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn(),
      insert: jest.fn().mockReturnThis()
    })),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(),
        remove: jest.fn()
      }))
    }
  }
}))