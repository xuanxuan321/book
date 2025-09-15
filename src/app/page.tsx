'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export default function Home() {
  const router = useRouter()
  const { user, loading } = useAuth()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-b from-blue-50 to-white">
      <div className="text-center max-w-4xl mx-auto">
        <h1 className="text-6xl font-bold text-gray-900 mb-6">
          Template-Cloning Report Generator
        </h1>
        <p className="text-xl text-gray-600 mb-8 leading-relaxed">
          Generate professional reports by combining template structures with knowledge base content. 
          Maintain original formatting while using your own data sources.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
          <Button 
            size="lg" 
            onClick={() => {
              if (user) {
                router.push('/dashboard')
              } else {
                router.push('/auth/login')
              }
            }}
            className="text-lg px-8 py-6"
            disabled={loading}
          >
            {loading ? 'Loading...' : (user ? 'Go to Dashboard →' : 'Get Started →')}
          </Button>
          <Button 
            variant="outline" 
            size="lg"
            onClick={() => {
              if (user) {
                router.push('/dashboard/templates')
              } else {
                router.push('/auth/login')
              }
            }}
            className="text-lg px-8 py-6"
            disabled={loading}
          >
            {user ? 'View Templates' : 'Learn More'}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left mb-16">
          <div className="p-6 rounded-lg border bg-white shadow-sm">
            <h3 className="font-semibold text-lg mb-2">📄 Structure Cloning</h3>
            <p className="text-gray-600">
              100% replicate template chapter hierarchy, headings, and organization
            </p>
          </div>
          
          <div className="p-6 rounded-lg border bg-white shadow-sm">
            <h3 className="font-semibold text-lg mb-2">🎨 Style Transfer</h3>
            <p className="text-gray-600">
              Analyze and mimic writing tone, formatting patterns, and presentation style
            </p>
          </div>
          
          <div className="p-6 rounded-lg border bg-white shadow-sm">
            <h3 className="font-semibold text-lg mb-2">📊 Content Integration</h3>
            <p className="text-gray-600">
              Fill templates with relevant content from your knowledge bases and data sources
            </p>
          </div>
        </div>

        <div className="border-t pt-16 mt-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">1</div>
              <h3 className="font-semibold mb-2">Upload Templates</h3>
              <p className="text-gray-600 text-sm">Upload your document templates in various formats (.md, .html, .docx, .pdf)</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">2</div>
              <h3 className="font-semibold mb-2">Create Knowledge Bases</h3>
              <p className="text-gray-600 text-sm">Build content sources by uploading documents or connecting to databases</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">3</div>
              <h3 className="font-semibold mb-2">Generate Reports</h3>
              <p className="text-gray-600 text-sm">Select templates and knowledge bases to create professional reports automatically</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">4</div>
              <h3 className="font-semibold mb-2">Review & Export</h3>
              <p className="text-gray-600 text-sm">Review, edit, and export your generated reports in various formats</p>
            </div>
          </div>
        </div>
        
        <div className="mt-16 pt-16 border-t">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Ready to Get Started?</h2>
            <p className="text-gray-600 mb-8">Start generating professional reports in minutes</p>
            <Button 
              size="lg" 
              onClick={() => router.push('/auth/login')}
              className="text-lg px-8 py-6"
            >
              Sign Up Now →
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}