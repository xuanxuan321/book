'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Quote, 
  Code, 
  Link, 
  Image, 
  AlignLeft, 
  AlignCenter, 
  AlignRight,
  Undo,
  Redo,
  Eye,
  FileText,
  Save,
  Download,
  Upload,
  Palette,
  Type,
  Hash
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface RichEditorProps {
  value?: string
  onChange?: (value: string) => void
  onSave?: (content: string) => void
  placeholder?: string
  className?: string
  readOnly?: boolean
  showToolbar?: boolean
  showWordCount?: boolean
  showPreview?: boolean
  autoSave?: boolean
  autoSaveInterval?: number
  maxLength?: number
  features?: EditorFeature[]
}

export type EditorFeature = 
  | 'bold' | 'italic' | 'underline' 
  | 'heading' | 'list' | 'ordered-list' 
  | 'quote' | 'code' | 'link' | 'image'
  | 'align' | 'color' | 'background'
  | 'undo' | 'redo' | 'preview' | 'export'

const DEFAULT_FEATURES: EditorFeature[] = [
  'bold', 'italic', 'underline', 'heading', 'list', 
  'ordered-list', 'quote', 'code', 'link', 'align', 
  'undo', 'redo', 'preview'
]

export function RichEditor({
  value = '',
  onChange,
  onSave,
  placeholder = 'Start writing...',
  className,
  readOnly = false,
  showToolbar = true,
  showWordCount = true,
  showPreview = true,
  autoSave = false,
  autoSaveInterval = 30000,
  maxLength,
  features = DEFAULT_FEATURES
}: RichEditorProps) {
  const [content, setContent] = useState(value)
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [wordCount, setWordCount] = useState(0)
  const [characterCount, setCharacterCount] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [history, setHistory] = useState<string[]>([value])
  const [historyIndex, setHistoryIndex] = useState(0)
  
  const editorRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout>()

  // Update content when value prop changes
  useEffect(() => {
    if (value !== content) {
      setContent(value)
      updateStats(value)
    }
  }, [value, content])

  // Auto-save functionality
  useEffect(() => {
    if (autoSave && isDirty && onSave) {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
      
      autoSaveTimeoutRef.current = setTimeout(() => {
        onSave(content)
        setIsDirty(false)
      }, autoSaveInterval)
    }

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [content, isDirty, autoSave, autoSaveInterval, onSave])

  const updateStats = useCallback((text: string) => {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    const characters = text.length
    setWordCount(words)
    setCharacterCount(characters)
  }, [])

  const addToHistory = useCallback((newContent: string) => {
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1)
      newHistory.push(newContent)
      return newHistory.slice(-50) // Keep last 50 states
    })
    setHistoryIndex(prev => prev + 1)
  }, [historyIndex])

  const handleContentChange = useCallback((newContent: string) => {
    if (readOnly || (maxLength && newContent.length > maxLength)) {
      return
    }

    setContent(newContent)
    setIsDirty(true)
    updateStats(newContent)
    
    if (onChange) {
      onChange(newContent)
    }

    // Add to history after significant changes
    if (Math.abs(newContent.length - content.length) > 10) {
      addToHistory(newContent)
    }
  }, [content, onChange, readOnly, maxLength, updateStats, addToHistory])

  const applyFormat = useCallback((command: string, value?: string) => {
    if (readOnly) return

    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = content.substring(start, end)
    
    let newContent = content
    let newCursorPos = start

    switch (command) {
      case 'bold':
        if (selectedText) {
          newContent = content.substring(0, start) + `**${selectedText}**` + content.substring(end)
          newCursorPos = start + 2 + selectedText.length + 2
        } else {
          newContent = content.substring(0, start) + '****' + content.substring(end)
          newCursorPos = start + 2
        }
        break

      case 'italic':
        if (selectedText) {
          newContent = content.substring(0, start) + `*${selectedText}*` + content.substring(end)
          newCursorPos = start + 1 + selectedText.length + 1
        } else {
          newContent = content.substring(0, start) + '**' + content.substring(end)
          newCursorPos = start + 1
        }
        break

      case 'underline':
        if (selectedText) {
          newContent = content.substring(0, start) + `<u>${selectedText}</u>` + content.substring(end)
          newCursorPos = start + 3 + selectedText.length + 4
        } else {
          newContent = content.substring(0, start) + '<u></u>' + content.substring(end)
          newCursorPos = start + 3
        }
        break

      case 'heading':
        const lineStart = content.lastIndexOf('\n', start - 1) + 1
        const lineEnd = content.indexOf('\n', start)
        const currentLine = content.substring(lineStart, lineEnd === -1 ? content.length : lineEnd)
        
        let newLine = currentLine
        if (currentLine.startsWith('### ')) {
          newLine = currentLine.replace('### ', '')
        } else if (currentLine.startsWith('## ')) {
          newLine = '### ' + currentLine.replace('## ', '')
        } else if (currentLine.startsWith('# ')) {
          newLine = '## ' + currentLine.replace('# ', '')
        } else {
          newLine = '# ' + currentLine
        }
        
        newContent = content.substring(0, lineStart) + newLine + content.substring(lineEnd === -1 ? content.length : lineEnd)
        newCursorPos = start
        break

      case 'list':
        const listLineStart = content.lastIndexOf('\n', start - 1) + 1
        newContent = content.substring(0, listLineStart) + '- ' + content.substring(listLineStart)
        newCursorPos = start + 2
        break

      case 'ordered-list':
        const orderedLineStart = content.lastIndexOf('\n', start - 1) + 1
        newContent = content.substring(0, orderedLineStart) + '1. ' + content.substring(orderedLineStart)
        newCursorPos = start + 3
        break

      case 'quote':
        const quoteLineStart = content.lastIndexOf('\n', start - 1) + 1
        newContent = content.substring(0, quoteLineStart) + '> ' + content.substring(quoteLineStart)
        newCursorPos = start + 2
        break

      case 'code':
        if (selectedText) {
          if (selectedText.includes('\n')) {
            newContent = content.substring(0, start) + `\`\`\`\n${selectedText}\n\`\`\`` + content.substring(end)
          } else {
            newContent = content.substring(0, start) + `\`${selectedText}\`` + content.substring(end)
          }
        } else {
          newContent = content.substring(0, start) + '``' + content.substring(end)
          newCursorPos = start + 1
        }
        break

      case 'link':
        const linkText = selectedText || 'link text'
        const linkUrl = value || 'https://example.com'
        newContent = content.substring(0, start) + `[${linkText}](${linkUrl})` + content.substring(end)
        newCursorPos = start + linkText.length + linkUrl.length + 4
        break

      case 'image':
        const altText = selectedText || 'image'
        const imageUrl = value || 'https://example.com/image.jpg'
        newContent = content.substring(0, start) + `![${altText}](${imageUrl})` + content.substring(end)
        newCursorPos = start + altText.length + imageUrl.length + 5
        break

      default:
        return
    }

    handleContentChange(newContent)
    
    // Restore cursor position
    setTimeout(() => {
      if (textarea) {
        textarea.focus()
        textarea.setSelectionRange(newCursorPos, newCursorPos)
      }
    }, 0)
  }, [content, readOnly, handleContentChange])

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevContent = history[historyIndex - 1]
      setContent(prevContent)
      setHistoryIndex(prev => prev - 1)
      if (onChange) onChange(prevContent)
    }
  }, [history, historyIndex, onChange])

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextContent = history[historyIndex + 1]
      setContent(nextContent)
      setHistoryIndex(prev => prev + 1)
      if (onChange) onChange(nextContent)
    }
  }, [history, historyIndex, onChange])

  const handleSave = useCallback(() => {
    if (onSave) {
      onSave(content)
      setIsDirty(false)
    }
  }, [content, onSave])

  const handleExport = useCallback((format: 'markdown' | 'html' | 'text') => {
    const blob = new Blob([content], { 
      type: format === 'html' ? 'text/html' : format === 'markdown' ? 'text/markdown' : 'text/plain' 
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `document.${format === 'markdown' ? 'md' : format === 'html' ? 'html' : 'txt'}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [content])

  const renderMarkdownPreview = useMemo(() => {
    if (!isPreviewMode) return null
    
    // Simple markdown to HTML conversion (for preview only)
    let html = content
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      .replace(/<u>(.*)<\/u>/gim, '<u>$1</u>')
      .replace(/`([^`]+)`/gim, '<code>$1</code>')
      .replace(/```\n([\s\S]*?)\n```/gim, '<pre><code>$1</code></pre>')
      .replace(/^\> (.+)/gim, '<blockquote>$1</blockquote>')
      .replace(/^\- (.+)/gim, '<li>$1</li>')
      .replace(/^(\d+)\. (.+)/gim, '<li>$1. $2</li>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2" target="_blank">$1</a>')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/gim, '<img src="$2" alt="$1" style="max-width: 100%; height: auto;" />')
      .replace(/\n/gim, '<br>')

    return (
      <div 
        className="prose prose-sm max-w-none p-4 min-h-[400px] bg-background"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }, [content, isPreviewMode])

  const toolbarButtons = useMemo(() => [
    { feature: 'undo', icon: Undo, tooltip: 'Undo', onClick: undo, disabled: historyIndex === 0 },
    { feature: 'redo', icon: Redo, tooltip: 'Redo', onClick: redo, disabled: historyIndex === history.length - 1 },
    null, // Separator
    { feature: 'bold', icon: Bold, tooltip: 'Bold', onClick: () => applyFormat('bold') },
    { feature: 'italic', icon: Italic, tooltip: 'Italic', onClick: () => applyFormat('italic') },
    { feature: 'underline', icon: Underline, tooltip: 'Underline', onClick: () => applyFormat('underline') },
    null,
    { feature: 'heading', icon: Hash, tooltip: 'Heading', onClick: () => applyFormat('heading') },
    { feature: 'list', icon: List, tooltip: 'Bullet List', onClick: () => applyFormat('list') },
    { feature: 'ordered-list', icon: ListOrdered, tooltip: 'Numbered List', onClick: () => applyFormat('ordered-list') },
    { feature: 'quote', icon: Quote, tooltip: 'Quote', onClick: () => applyFormat('quote') },
    { feature: 'code', icon: Code, tooltip: 'Code', onClick: () => applyFormat('code') },
    null,
    { feature: 'link', icon: Link, tooltip: 'Link', onClick: () => applyFormat('link') },
    { feature: 'image', icon: Image, tooltip: 'Image', onClick: () => applyFormat('image') },
    null,
    { feature: 'preview', icon: Eye, tooltip: 'Preview', onClick: () => setIsPreviewMode(!isPreviewMode), active: isPreviewMode },
  ] as const, [applyFormat, undo, redo, historyIndex, history.length, isPreviewMode])

  return (
    <Card className={cn('w-full', className, isFullscreen && 'fixed inset-0 z-50 rounded-none')}>
      {showToolbar && (
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Rich Text Editor</CardTitle>
            <div className="flex items-center gap-2">
              {onSave && (
                <Button
                  size="sm"
                  variant={isDirty ? "default" : "outline"}
                  onClick={handleSave}
                  disabled={readOnly}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
              )}
              
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport('markdown')}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
          
          <div className="flex items-center gap-1 flex-wrap">
            <TooltipProvider>
              {toolbarButtons.map((button, index) => {
                if (button === null) {
                  return <Separator key={index} orientation="vertical" className="h-6 mx-1" />
                }

                if (!features.includes(button.feature)) {
                  return null
                }

                const Icon = button.icon
                
                return (
                  <Tooltip key={button.feature}>
                    <TooltipTrigger asChild>
                      <Button
                        size="sm"
                        variant={button.active ? "default" : "ghost"}
                        onClick={button.onClick}
                        disabled={button.disabled || readOnly}
                        className="h-8 w-8 p-0"
                      >
                        <Icon className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{button.tooltip}</p>
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </TooltipProvider>
          </div>
        </CardHeader>
      )}

      <CardContent className="p-0">
        <div className="relative">
          {isPreviewMode ? (
            renderMarkdownPreview
          ) : (
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder={placeholder}
              readOnly={readOnly}
              className={cn(
                "w-full min-h-[400px] p-4 border-0 resize-none focus:outline-none focus:ring-0 bg-background",
                "font-mono text-sm leading-relaxed"
              )}
              style={{ fontFamily: 'ui-monospace, Menlo, Monaco, "Cascade Code", monospace' }}
            />
          )}
        </div>

        {(showWordCount || maxLength) && (
          <div className="flex items-center justify-between px-4 py-2 border-t text-sm text-muted-foreground bg-muted/50">
            {showWordCount && (
              <div className="flex items-center gap-4">
                <span>{wordCount} words</span>
                <span>{characterCount} characters</span>
                {isDirty && <span className="text-orange-500">• Unsaved changes</span>}
              </div>
            )}
            
            {maxLength && (
              <div className={cn(
                "text-right",
                characterCount > maxLength * 0.9 && "text-orange-500",
                characterCount >= maxLength && "text-red-500"
              )}>
                {characterCount}/{maxLength}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}